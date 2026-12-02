jest.mock('../../config/db', () => ({ query: jest.fn() }));
jest.mock('../Whatsapp/whatsappServices', () => ({
    fetchWabaMessagingLimit: jest.fn(),
    getWhatsappCredentials: jest.fn()
}));

/**
 * Load a FRESH copy of the service (env is read at require time) plus fresh
 * mocks after resetModules. `mode` sets MESSAGING_TIER_LIMIT_MODE.
 */
function fresh(mode, dbOverrides = {}) {
    jest.resetModules();
    if (mode === undefined) delete process.env.MESSAGING_TIER_LIMIT_MODE;
    else process.env.MESSAGING_TIER_LIMIT_MODE = mode;
    const db = require('../../config/db');
    const ws = require('../Whatsapp/whatsappServices');
    db.query.mockImplementation(async (sql) => {
        if (sql.includes('FROM aks_user_login')) return [dbOverrides.user === undefined ? [{ pk_user_id: 42 }] : dbOverrides.user];
        if (sql.includes('FROM aks_user_conversation')) return [dbOverrides.conversation === undefined ? [] : dbOverrides.conversation];
        if (sql.includes('COUNT(*) AS c FROM aks_messaging_tier_usage')) {
            return [[{ c: dbOverrides.consumed === undefined ? 0 : dbOverrides.consumed }]];
        }
        if (sql.includes('INTO aks_messaging_tier_usage')) return [{ affectedRows: 1, insertId: 1 }];
        if (sql.includes('DELETE FROM aks_messaging_tier_usage')) return [{ affectedRows: 3 }];
        return [[]];
    });
    ws.fetchWabaMessagingLimit.mockResolvedValue(
        dbOverrides.tier === undefined
            ? { status: 'SUCCESS', dailyLimit: 250, isUnlimited: false, rawLimit: 'TIER_250' }
            : dbOverrides.tier
    );
    ws.getWhatsappCredentials.mockResolvedValue(
        dbOverrides.cred === undefined
            ? [{ Id: 'Y', business_acc_id: '99999', phone_no_id: '12345', token: 'tk' }]
            : dbOverrides.cred
    );
    const svc = require('./messagingTierLimit.service');
    return { db, ws, svc };
}

afterEach(() => { delete process.env.MESSAGING_TIER_LIMIT_MODE; });

describe('mode / env parsing', () => {
    test('defaults to count when unset or invalid', () => {
        expect(fresh(undefined).svc.getMode()).toBe('count');
        expect(fresh('bogus').svc.getMode()).toBe('count');
    });
    test('respects off/campaign/all', () => {
        expect(fresh('off').svc.getMode()).toBe('off');
        expect(fresh('campaign').svc.getMode()).toBe('campaign');
        expect(fresh('all').svc.getMode()).toBe('all');
    });
    test('enforcementApplies: campaign sends held in campaign/all only', () => {
        expect(fresh('count').svc.enforcementApplies(true)).toBe(false);
        expect(fresh('campaign').svc.enforcementApplies(true)).toBe(true);
        expect(fresh('campaign').svc.enforcementApplies(false)).toBe(false);
        expect(fresh('all').svc.enforcementApplies(false)).toBe(true);
    });
});

describe('helpers', () => {
    test('isLimitErrorCode', () => {
        const { svc } = fresh('count');
        expect(svc.isLimitErrorCode(131030)).toBe(true);
        expect(svc.isLimitErrorCode('131048')).toBe(true);
        expect(svc.isLimitErrorCode('131064')).toBe(true);
        expect(svc.isLimitErrorCode('131047')).toBe(false);
        expect(svc.isLimitErrorCode('')).toBe(false);
    });
    test('effectiveLimit applies 90% buffer', () => {
        const { svc } = fresh('count');
        expect(svc.effectiveLimit(250)).toBe(225);
        expect(svc.effectiveLimit(2000)).toBe(1800);
        expect(svc.effectiveLimit(null)).toBeNull();
        expect(svc.effectiveLimit(0)).toBeNull();
    });
    test('scopeKey prefers WABA over phone', () => {
        const { svc } = fresh('count');
        expect(svc.scopeKey('99999', '12345')).toBe('99999');
        expect(svc.scopeKey('', '12345')).toBe('phone:12345');
        expect(svc.scopeKey(null, null)).toBeNull();
        expect(svc.scopeKey('abc', null)).toBeNull();
    });
});

describe('evaluateGate', () => {
    const base = { contacts: ['919812345678'], businessAccId: '99999', phoneNumberId: '12345', token: 'tk', userid: 'u1' };

    test('window-exempt sends are never held and never consume (marketing govDecision)', async () => {
        const { db, svc } = fresh('all', { consumed: 250 });
        const d = await svc.evaluateGate({ ...base, govDecision: { csWindowExempt: true } });
        expect(d.windowExempt).toBe(true);
        expect(d.hold).toBe(false);
        expect(d.consumed).toBeNull(); // never even counted
        expect(db.query.mock.calls.some(c => String(c[0]).includes('aks_messaging_tier_usage'))).toBe(false);
    });

    test('open CS window detected for non-marketing sends too', async () => {
        const { svc } = fresh('all', { consumed: 250, conversation: [{ ok: 1 }] });
        const d = await svc.evaluateGate(base);
        expect(d.windowExempt).toBe(true);
        expect(d.hold).toBe(false);
    });

    test('over budget → hold in all mode, wouldHold in count mode', async () => {
        let r = fresh('all', { consumed: 225 });
        let d = await r.svc.evaluateGate({ ...base, isCampaignSend: false });
        expect(d.hold).toBe(true);
        expect(d.reason).toBe('messaging_limit');
        expect(d.effectiveLimit).toBe(225);

        r = fresh('count', { consumed: 225 });
        d = await r.svc.evaluateGate({ ...base, isCampaignSend: true });
        expect(d.hold).toBe(false);
        expect(d.wouldHold).toBe(true);
    });

    test('campaign mode holds campaign sends only', async () => {
        const { svc } = fresh('campaign', { consumed: 225 });
        expect((await svc.evaluateGate({ ...base, isCampaignSend: true })).hold).toBe(true);
        expect((await svc.evaluateGate({ ...base, isCampaignSend: false })).hold).toBe(false);
    });

    test('under budget never holds', async () => {
        const { svc } = fresh('all', { consumed: 10 });
        const d = await svc.evaluateGate(base);
        expect(d.hold).toBe(false);
        expect(d.wouldHold).toBe(false);
        expect(d.consumed).toBe(10);
        expect(d.limit).toBe(250);
    });

    test('unlimited tier never holds', async () => {
        const { svc } = fresh('all', { consumed: 999999, tier: { status: 'SUCCESS', dailyLimit: null, isUnlimited: true, rawLimit: 'TIER_UNLIMITED' } });
        const d = await svc.evaluateGate(base);
        expect(d.hold).toBe(false);
        expect(d.consumed).toBeNull();
    });

    test('unknown tier falls back to 250', async () => {
        const { svc } = fresh('all', { consumed: 224, tier: { status: 'MISSING_FIELD', dailyLimit: null, isUnlimited: false } });
        const d = await svc.evaluateGate(base);
        expect(d.limit).toBe(250);
        expect(d.hold).toBe(false); // 224 < 225
    });

    test('off mode is fully inert — no DB queries', async () => {
        const { db, svc } = fresh('off', { consumed: 225 });
        const d = await svc.evaluateGate(base);
        expect(d.hold).toBe(false);
        expect(db.query).not.toHaveBeenCalled();
    });
});

describe('recordCountedSend + getConsumed', () => {
    test('upserts one row per contact and bumps the consumption cache', async () => {
        const { db, svc } = fresh('count', { consumed: 7 });
        expect(await svc.getConsumed('99999')).toBe(7); // DB read + cache
        await svc.recordCountedSend({ businessAccId: '99999', phoneNumberId: '12345', contact: '+91 98123-45678', metaMessageId: 'wamid.1' });
        const ins = db.query.mock.calls.find(c => String(c[0]).includes('INTO aks_messaging_tier_usage'));
        expect(ins[1]).toEqual(['99999', null, '919812345678', 'wamid.1']);
        expect(await svc.getConsumed('99999')).toBe(8); // cached bump, no re-query
        expect(db.query.mock.calls.filter(c => String(c[0]).includes('COUNT(*) AS c FROM aks_messaging_tier_usage')).length).toBe(1);
    });

    test('skips writes for unresolvable scope/contact', async () => {
        const { db, svc } = fresh('count');
        await svc.recordCountedSend({ businessAccId: null, phoneNumberId: null, contact: '9198' });
        await svc.recordCountedSend({ businessAccId: '99999', contact: '' });
        expect(db.query.mock.calls.some(c => String(c[0]).includes('INTO aks_messaging_tier_usage'))).toBe(false);
    });
});

describe('getBudgetForUser', () => {
    test('computes remaining = effective - consumed', async () => {
        const { svc } = fresh('campaign', { consumed: 100 });
        const b = await svc.getBudgetForUser('u1');
        expect(b).toMatchObject({ remaining: 125, consumed: 100, limit: 250, effectiveLimit: 225, unlimited: false });
    });
    test('unlimited → remaining null', async () => {
        const { svc } = fresh('campaign', { tier: { status: 'SUCCESS', dailyLimit: null, isUnlimited: true } });
        const b = await svc.getBudgetForUser('u1');
        expect(b.unlimited).toBe(true);
        expect(b.remaining).toBeNull();
    });
    test('missing credential → null (fail-open)', async () => {
        const { svc } = fresh('campaign', { cred: [] });
        expect(await svc.getBudgetForUser('u1')).toBeNull();
    });
    test('remaining clamps at 0', async () => {
        const { svc } = fresh('campaign', { consumed: 300 });
        expect((await svc.getBudgetForUser('u1')).remaining).toBe(0);
    });
});

describe('getCachedLimit', () => {
    test('caches the tier and does not refetch within TTL', async () => {
        const { ws, svc } = fresh('count');
        const a = await svc.getCachedLimit('99999', 'tk');
        const b = await svc.getCachedLimit('99999', 'tk');
        expect(a.dailyLimit).toBe(250);
        expect(b).toBe(a);
        expect(ws.fetchWabaMessagingLimit).toHaveBeenCalledTimes(1);
    });
    test('fetch failure returns null without throwing', async () => {
        const { ws, svc } = fresh('count', { tier: undefined });
        ws.fetchWabaMessagingLimit.mockRejectedValueOnce(new Error('boom'));
        expect(await svc.getCachedLimit('99999', 'tk')).toBeNull();
    });
});
