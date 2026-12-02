const { DateTime } = require('luxon');

jest.mock('../../config/db', () => ({ query: jest.fn() }));

const db = require('../../config/db');
const MessagingGovernance = require('./messagingGovernance.service');

const utc = (iso) => DateTime.fromISO(iso, { zone: 'utc' });

/**
 * Mock the aks_* queries by SQL content (same style as whatsappApi.test.js).
 * `overrides` lets each test stub specific query groups.
 */
function mockDb(overrides = {}) {
    db.query.mockImplementation(async (sql, params) => {
        if (sql.includes('FROM aks_user_login')) return [overrides.user === undefined ? [{ pk_user_id: 42 }] : overrides.user];
        if (sql.includes('FROM aks_user_campaign')) return [overrides.campaign === undefined ? [{ template_category: 'MARKETING' }] : overrides.campaign];
        if (sql.includes('FROM aks_user_conversation')) return [overrides.conversation === undefined ? [] : overrides.conversation];
        if (sql.includes('FROM aks_messaging_settings')) return [overrides.settings === undefined ? [] : overrides.settings];
        if (sql.includes('FROM aks_frequency_send_log')) return [overrides.sendLog === undefined ? [{ daily: 0, weekly: 0 }] : overrides.sendLog];
        if (sql.includes('FROM aks_user_contacts')) return [overrides.contacts === undefined ? [] : overrides.contacts];
        return [[]];
    });
}

beforeEach(() => {
    db.query.mockReset();
    MessagingGovernance.clearSettingsCache();
});

describe('normalizeMobile', () => {
    test('strips separators, + and spaces', () => {
        expect(MessagingGovernance.normalizeMobile('+91 98123-45678')).toBe('919812345678');
        expect(MessagingGovernance.normalizeMobile('  9198123  ')).toBe('9198123');
        expect(MessagingGovernance.normalizeMobile(null)).toBe('');
    });
});

describe('validateSettingsBody', () => {
    test('accepts a valid payload', () => {
        const r = MessagingGovernance.validateSettingsBody({
            weeklyLimit: 4, quietHoursEnabled: true,
            quietHoursStart: '21:00', quietHoursEnd: '08:00'
        });
        expect(r.ok).toBe(true);
        expect(r.value).toEqual({
            frequencyCapEnabled: true, weeklyLimit: 4,
            quietHoursEnabled: true, quietHoursStart: '21:00', quietHoursEnd: '08:00'
        });
    });

    test('rejects weeklyLimit outside {2,4,7}', () => {
        expect(MessagingGovernance.validateSettingsBody({ weeklyLimit: 3, quietHoursStart: '21:00', quietHoursEnd: '08:00' }).ok).toBe(false);
        expect(MessagingGovernance.validateSettingsBody({ weeklyLimit: 2, quietHoursStart: '21:00', quietHoursEnd: '08:00' }).ok).toBe(true);
        expect(MessagingGovernance.validateSettingsBody({ weeklyLimit: 7, quietHoursStart: '21:00', quietHoursEnd: '08:00' }).ok).toBe(true);
    });

    test('rejects equal start/end and bad HH:mm', () => {
        expect(MessagingGovernance.validateSettingsBody({ weeklyLimit: 2, quietHoursStart: '08:00', quietHoursEnd: '08:00' }).ok).toBe(false);
        expect(MessagingGovernance.validateSettingsBody({ weeklyLimit: 2, quietHoursStart: '25:00', quietHoursEnd: '08:00' }).ok).toBe(false);
        expect(MessagingGovernance.validateSettingsBody({ weeklyLimit: 2, quietHoursStart: '9pm', quietHoursEnd: '08:00' }).ok).toBe(false);
    });
});

describe('isInQuietHours', () => {
    const overnight = { quietHoursEnabled: true, quietHoursStart: '21:00', quietHoursEnd: '08:00', timezone: 'Asia/Kolkata' };
    const sameDay = { quietHoursEnabled: true, quietHoursStart: '12:00', quietHoursEnd: '14:00', timezone: 'UTC' };

    test('disabled → false', () => {
        expect(MessagingGovernance.isInQuietHours({ ...overnight, quietHoursEnabled: false }, utc('2026-01-01T18:00:00'))).toBe(false);
    });

    test('overnight window (start > end)', () => {
        // 23:30 IST = 18:00 UTC → inside 21:00–08:00 IST
        expect(MessagingGovernance.isInQuietHours(overnight, utc('2026-01-01T18:00:00'))).toBe(true);
        // 07:30 IST = 02:00 UTC → inside
        expect(MessagingGovernance.isInQuietHours(overnight, utc('2026-01-01T02:00:00'))).toBe(true);
        // 13:00 IST = 07:30 UTC → outside
        expect(MessagingGovernance.isInQuietHours(overnight, utc('2026-01-01T07:30:00'))).toBe(false);
    });

    test('boundaries: [start, end)', () => {
        expect(MessagingGovernance.isInQuietHours(sameDay, utc('2026-01-01T12:00:00'))).toBe(true);
        expect(MessagingGovernance.isInQuietHours(sameDay, utc('2026-01-01T14:00:00'))).toBe(false);
        expect(MessagingGovernance.isInQuietHours(sameDay, utc('2026-01-01T13:59:00'))).toBe(true);
    });

    test('invalid timezone falls back to default, no crash', () => {
        expect(MessagingGovernance.isInQuietHours({ ...sameDay, timezone: 'Not/AZone' }, utc('2026-01-01T12:30:00'))).toBe(false);
    });
});

describe('evaluateSend', () => {
    const base = { userid: 'A1001', campaignId: '100', templateName: 'promo', contacts: ['919812345678'] };

    test('returns null for non-MARKETING campaign templates (uncapped)', async () => {
        mockDb({ campaign: [{ template_category: 'UTILITY' }] });
        expect(await MessagingGovernance.evaluateSend(base)).toBeNull();
    });

    test('returns null when the user cannot be resolved', async () => {
        mockDb({ user: [] });
        expect(await MessagingGovernance.evaluateSend(base)).toBeNull();
    });

    test('skips on the hard daily guardrail even at weeklyLimit=7', async () => {
        mockDb({
            settings: [{ weekly_limit: 7, frequency_cap_enabled: 1, quiet_hours_enabled: 0 }],
            sendLog: [{ daily: 2, weekly: 2 }]
        });
        const d = await MessagingGovernance.evaluateSend(base);
        expect(d.skip).toBe(true);
        expect(d.reason).toBe('daily_cap');
    });

    test('skips when rolling-7d count reaches weeklyLimit', async () => {
        mockDb({
            settings: [{ weekly_limit: 4, frequency_cap_enabled: 1, quiet_hours_enabled: 0 }],
            sendLog: [{ daily: 0, weekly: 4 }]
        });
        const d = await MessagingGovernance.evaluateSend(base);
        expect(d.skip).toBe(true);
        expect(d.reason).toBe('weekly_cap');
    });

    test('open 24h customer-service window exempts the send', async () => {
        mockDb({
            settings: [{ weekly_limit: 2, frequency_cap_enabled: 1, quiet_hours_enabled: 0 }],
            sendLog: [{ daily: 9, weekly: 9 }],
            conversation: [{ ok: 1 }]
        });
        const d = await MessagingGovernance.evaluateSend(base);
        expect(d.skip).toBe(false);
        expect(d.csWindowExempt).toBe(true);
    });

    test('under the cap → allowed', async () => {
        mockDb({ sendLog: [{ daily: 1, weekly: 1 }] });
        const d = await MessagingGovernance.evaluateSend(base);
        expect(d.skip).toBe(false);
    });
});

describe('recordSent / recordSkipped', () => {
    test('writes a sent decision row', async () => {
        mockDb();
        await MessagingGovernance.recordSent({ pkUserId: 42, userid: 'A1001', campaignId: '100', templateName: 't', templateCategory: 'MARKETING', contactDigits: '9199', csWindowExempt: false }, 'wamid.1');
        expect(db.query).toHaveBeenCalledWith(
            expect.stringContaining('INSERT INTO aks_frequency_send_log'),
            expect.arrayContaining([42, 'A1001', 100, '9199', 'sent'])
        );
    });
});

describe('countFrequencyCapExclusions', () => {
    test('non-MARKETING category → 0 without touching the DB', async () => {
        mockDb();
        const r = await MessagingGovernance.countFrequencyCapExclusions({ userid: 'A1001', templateCategory: 'UTILITY', members: [{ mobile: '9199' }] });
        expect(r.excludedCount).toBe(0);
        expect(db.query).not.toHaveBeenCalled();
    });

    test('counts capped members, exempts open CS windows', async () => {
        mockDb({ sendLog: [{ contact: '9199', daily: 0, weekly: 5 }] });
        const r = await MessagingGovernance.countFrequencyCapExclusions({
            userid: 'A1001', templateCategory: 'MARKETING',
            members: [{ member_id: '1', mobile: '9199' }, { member_id: '2', mobile: '9199' }]
        });
        expect(r.excludedCount).toBe(1); // deduped to one distinct contact
    });

    test('resolves member_id → contact mobile via aks_user_contacts', async () => {
        mockDb({
            contacts: [{ pk_contact_id: 7, country_code: '91', contact_number: '9812345678' }],
            sendLog: [{ contact: '919812345678', daily: 2, weekly: 2 }]
        });
        const r = await MessagingGovernance.countFrequencyCapExclusions({
            userid: 'A1001', templateCategory: 'MARKETING',
            members: [{ member_id: '7' }]
        });
        expect(r.excludedCount).toBe(1);
    });
});
