/**
 * MessagingGovernance — marketing frequency cap + quiet hours.
 *
 * Counter design: `aks_frequency_send_log` (see sql/schema/migrations-012.sql)
 * is written at dispatch time inside /executeTemplate — one row per decision.
 * Only rows with decision='sent', cs_window_exempt=0 and
 * template_category='MARKETING' count toward the cap. This table is owned by
 * this service; legacy tables are only read through columns that are already
 * referenced elsewhere in the codebase.
 *
 * Quiet hours are evaluated in the timezone stored on the settings row
 * (IANA name). The FE sends plain HH:mm with no TZ, so the timezone defaults
 * to MESSAGING_SETTINGS_DEFAULT_TZ or 'Asia/Kolkata' and is stored on the row.
 */
const db = require('../../config/db');
const { DateTime, IANAZone } = require('luxon');
const CampaignServices = require('./campaignServices');

const DAILY_CAP = 2; // hard daily guardrail — applies even at weeklyLimit = 7
const VALID_WEEKLY_LIMITS = new Set([2, 4, 7]);
const HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DEFAULT_TIMEZONE = process.env.MESSAGING_SETTINGS_DEFAULT_TZ || 'Asia/Kolkata';
const SETTINGS_CACHE_TTL_MS = 60 * 1000;
const CHUNK = 500;

const DEFAULT_SETTINGS = Object.freeze({
    frequencyCapEnabled: true,
    weeklyLimit: 2,
    quietHoursEnabled: false,
    quietHoursStart: '21:00',
    quietHoursEnd: '08:00',
    timezone: DEFAULT_TIMEZONE
});

const settingsCache = new Map(); // pkUserId -> { at, value }

/** Drop cached settings (tests / forced refresh after out-of-band updates). */
function clearSettingsCache() {
    settingsCache.clear();
}

function normalizeMobile(value) {
    return String(value == null ? '' : value).replace(/\D/g, '');
}

function hhmmToMinutes(hhmm) {
    const [h, m] = String(hhmm || '').split(':');
    return (Number(h) || 0) * 60 + (Number(m) || 0);
}

function chunks(arr, size) {
    const out = [];
    for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
    return out;
}

/**
 * Validate a saveMessagingSettings body.
 * Returns { ok: true, value } or { ok: false, error }.
 */
function validateSettingsBody(body) {
    const weeklyLimit = Number(body.weeklyLimit);
    if (!VALID_WEEKLY_LIMITS.has(weeklyLimit)) {
        return { ok: false, error: 'weeklyLimit must be one of 2, 4, 7' };
    }
    const quietHoursStart = body.quietHoursStart || DEFAULT_SETTINGS.quietHoursStart;
    const quietHoursEnd = body.quietHoursEnd || DEFAULT_SETTINGS.quietHoursEnd;
    if (!HHMM_RE.test(quietHoursStart) || !HHMM_RE.test(quietHoursEnd)) {
        return { ok: false, error: 'quietHoursStart/quietHoursEnd must be HH:mm (24h)' };
    }
    if (quietHoursStart === quietHoursEnd) {
        return { ok: false, error: 'quietHoursStart and quietHoursEnd cannot be equal' };
    }
    return {
        ok: true,
        value: {
            frequencyCapEnabled: true, // mandatory — always on
            weeklyLimit,
            quietHoursEnabled: body.quietHoursEnabled === true || body.quietHoursEnabled === 1 || body.quietHoursEnabled === '1',
            quietHoursStart,
            quietHoursEnd
        }
    };
}

/**
 * Settings for a resolved pk_user_id (cached briefly — campaign runners call
 * this once per campaign per tick).
 */
async function getSettingsByPk(pkUserId) {
    const cached = settingsCache.get(pkUserId);
    if (cached && Date.now() - cached.at < SETTINGS_CACHE_TTL_MS) return cached.value;

    let row;
    let readOk = true;
    try {
        const [rows] = await db.query(
            'SELECT * FROM aks_messaging_settings WHERE fk_user_id = ? LIMIT 1',
            [pkUserId]
        );
        row = rows[0];
    } catch (err) {
        readOk = false;
        // Fail-open: if the settings table is missing (migration not applied)
        // or the read fails, defaults apply — sends must not be blocked.
        console.error('[MessagingGovernance] getSettings read failed, using defaults:', err.message);
    }
    const value = row ? {
        pkUserId,
        frequencyCapEnabled: row.frequency_cap_enabled === 1 || row.frequency_cap_enabled === true,
        weeklyLimit: VALID_WEEKLY_LIMITS.has(Number(row.weekly_limit)) ? Number(row.weekly_limit) : DEFAULT_SETTINGS.weeklyLimit,
        quietHoursEnabled: row.quiet_hours_enabled === 1 || row.quiet_hours_enabled === true,
        quietHoursStart: HHMM_RE.test(row.quiet_hours_start || '') ? row.quiet_hours_start : DEFAULT_SETTINGS.quietHoursStart,
        quietHoursEnd: HHMM_RE.test(row.quiet_hours_end || '') ? row.quiet_hours_end : DEFAULT_SETTINGS.quietHoursEnd,
        timezone: row.timezone || DEFAULT_TIMEZONE
    } : { ...DEFAULT_SETTINGS, pkUserId };

    // Don't cache failed reads — a transient error would pin defaults for the
    // full TTL instead of retrying on the next call.
    if (readOk) settingsCache.set(pkUserId, { at: Date.now(), value });
    return value;
}

/**
 * Settings for a raw userid (us_code or pk_user_id). Defaults when no user or
 * no row exists — the FE contract says defaults are always returned.
 */
async function getSettings(userid) {
    try {
        const pkUserId = await CampaignServices.resolveUserPk(userid);
        if (!pkUserId) return { ...DEFAULT_SETTINGS, pkUserId: null };
        return await getSettingsByPk(pkUserId);
    } catch (err) {
        // Fail-open — see getSettingsByPk.
        console.error('[MessagingGovernance] getSettings resolve failed, using defaults:', err.message);
        return { ...DEFAULT_SETTINGS, pkUserId: null };
    }
}

/**
 * Upsert settings for a raw userid. Caller must have run validateSettingsBody.
 */
async function saveSettings(userid, value) {
    const pkUserId = await CampaignServices.resolveUserPk(userid);
    if (!pkUserId) throw new Error('User not found');
    await db.query(
        `INSERT INTO aks_messaging_settings
            (fk_user_id, frequency_cap_enabled, weekly_limit, quiet_hours_enabled,
             quiet_hours_start, quiet_hours_end, timezone)
         VALUES (?, 1, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
            frequency_cap_enabled = 1,
            weekly_limit = VALUES(weekly_limit),
            quiet_hours_enabled = VALUES(quiet_hours_enabled),
            quiet_hours_start = VALUES(quiet_hours_start),
            quiet_hours_end = VALUES(quiet_hours_end)`,
        [pkUserId, value.weeklyLimit, value.quietHoursEnabled ? 1 : 0,
         value.quietHoursStart, value.quietHoursEnd, DEFAULT_TIMEZONE]
    );
    settingsCache.delete(pkUserId);
    return getSettingsByPk(pkUserId);
}

/**
 * Is `now` inside the tenant's quiet-hours window? Handles overnight windows
 * (start > end). [start, end) semantics — a send at exactly quietHoursEnd
 * goes through.
 */
function isInQuietHours(settings, nowUtc = DateTime.utc()) {
    if (!settings || !settings.quietHoursEnabled) return false;
    const tz = (settings.timezone && IANAZone.isValidZone(settings.timezone))
        ? settings.timezone : DEFAULT_TIMEZONE;
    const local = nowUtc.setZone(tz);
    if (!local.isValid) return false;
    const mins = local.hour * 60 + local.minute;
    const s = hhmmToMinutes(settings.quietHoursStart);
    const e = hhmmToMinutes(settings.quietHoursEnd);
    if (s === e) return false;
    return s < e ? (mins >= s && mins < e) : (mins >= s || mins < e);
}

async function getCampaignTemplateCategory(campaignId) {
    if (!/^\d+$/.test(String(campaignId || ''))) return null;
    const [rows] = await db.query(
        'SELECT template_category FROM aks_user_campaign WHERE pk_campaign_id = ? LIMIT 1',
        [campaignId]
    );
    return rows[0] ? rows[0].template_category : null;
}

/**
 * Best-effort category lookup for non-campaign sends (no execute_type) via the
 * locally stored Meta template payload. Returns null when unresolvable — the
 * caller treats that as non-marketing (uncapped).
 */
async function getTemplateCategoryByName(templateName) {
    if (!templateName) return null;
    try {
        const [rows] = await db.query(
            'SELECT template_data FROM aks_whatsapp_templates WHERE template_name = ? LIMIT 1',
            [templateName]
        );
        const raw = rows[0] && rows[0].template_data;
        if (!raw) return null;
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        return parsed && parsed.category ? parsed.category : null;
    } catch (_) {
        return null;
    }
}

/**
 * Is there an open 24h customer-service window for (user, contact)? A window
 * is opened by the contact's last inbound message (sender='2').
 */
async function hasOpenServiceWindow(pkUserId, contactDigits) {
    const [rows] = await db.query(
        `SELECT 1 AS ok
           FROM aks_user_conversation c
           INNER JOIN aks_user_contacts ct ON ct.pk_contact_id = c.fk_contact_id
          WHERE c.fk_client_id = ?
            AND c.sender = '2'
            AND c.indate >= (NOW() - INTERVAL 24 HOUR)
            AND (ct.contact_number = ?
                 OR REPLACE(REPLACE(REPLACE(CONCAT(ct.country_code, ct.contact_number), '+', ''), ' ', ''), '-', '') = ?)
          LIMIT 1`,
        [pkUserId, contactDigits, contactDigits]
    );
    return rows.length > 0;
}

async function getSendCounts(pkUserId, contactDigits) {
    const [rows] = await db.query(
        `SELECT
            COALESCE(SUM(indate >= (NOW() - INTERVAL 24 HOUR)), 0) AS daily,
            COUNT(*) AS weekly
           FROM aks_frequency_send_log
          WHERE fk_user_id = ?
            AND contact = ?
            AND decision = 'sent'
            AND cs_window_exempt = 0
            AND template_category = 'MARKETING'
            AND indate >= (NOW() - INTERVAL 7 DAY)`,
        [pkUserId, contactDigits]
    );
    return { daily: Number(rows[0]?.daily || 0), weekly: Number(rows[0]?.weekly || 0) };
}

/**
 * Dispatch-time cap evaluation for a template send. Returns null when the cap
 * does not apply (non-marketing template or unresolvable user/contact) —
 * callers proceed normally. Otherwise returns a decision object; callers must
 * pass it back to recordSent/recordSkipped to persist the outcome.
 */
async function evaluateSend({ userid, campaignId, templateName, contacts }) {
    const contactDigits = normalizeMobile(contacts && contacts[0]);
    if (!contactDigits) return null;

    const pkUserId = await CampaignServices.resolveUserPk(userid);
    if (!pkUserId) return null;

    let category = null;
    if (campaignId) category = await getCampaignTemplateCategory(campaignId);
    if (!category) category = await getTemplateCategoryByName(templateName);
    if (String(category || '').toUpperCase() !== 'MARKETING') return null;

    const base = {
        pkUserId, userid, campaignId, templateName,
        contactDigits, templateCategory: 'MARKETING'
    };

    // Reply exemption: an open 24h CS window means the send is neither capped
    // nor counted (mirrors Meta's own rule).
    if (await hasOpenServiceWindow(pkUserId, contactDigits)) {
        return { ...base, csWindowExempt: true, skip: false };
    }

    const settings = await getSettingsByPk(pkUserId);
    if (!settings.frequencyCapEnabled) {
        return { ...base, csWindowExempt: false, skip: false };
    }

    const { daily, weekly } = await getSendCounts(pkUserId, contactDigits);
    if (daily >= DAILY_CAP) {
        return { ...base, csWindowExempt: false, skip: true, reason: 'daily_cap', message: 'Skipped: daily frequency cap reached' };
    }
    if (weekly >= settings.weeklyLimit) {
        return { ...base, csWindowExempt: false, skip: true, reason: 'weekly_cap', message: 'Skipped: weekly frequency cap reached' };
    }
    return { ...base, csWindowExempt: false, skip: false };
}

async function insertDecision(decision, {
    pkUserId, userid, campaignId, templateName, templateCategory,
    contactDigits, csWindowExempt, skipReason, metaMessageId
}) {
    await db.query(
        `INSERT INTO aks_frequency_send_log
            (fk_user_id, userid, campaign_id, contact, template_name,
             template_category, decision, skip_reason, cs_window_exempt, meta_message_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [pkUserId, String(userid), /^\d+$/.test(String(campaignId || '')) ? Number(campaignId) : null,
         contactDigits, templateName || null, templateCategory || null,
         decision, skipReason || null, csWindowExempt ? 1 : 0, metaMessageId || null]
    );
}

/** Record a Meta-accepted marketing send (call only after acceptance). */
async function recordSent(decision, metaMessageId) {
    await insertDecision('sent', { ...decision, metaMessageId });
}

/** Record a cap-skipped dispatch — non-billable audit + campaign skipped count. */
async function recordSkipped(decision) {
    await insertDecision('skipped', { ...decision, skipReason: decision.reason });
}

/**
 * Contacts that already got a real send for this campaign — used by runners
 * for duplicate-member dedup and for resume after a quiet-hours hold.
 * Returns Set<normalized-mobile>.
 */
async function getCampaignSentContacts(campaignId) {
    if (!/^\d+$/.test(String(campaignId || ''))) return new Set();
    try {
        // Only sends of the campaign's own template count as "already sent".
        // Auxiliary sends (e.g. the whatsapp_consent ask) share the campaign
        // id for log attribution — counting them here would dedupe a contact
        // out of the real send even after they grant consent.
        const [rows] = await db.query(
            `SELECT l.contact
               FROM aks_frequency_send_log l
              WHERE l.campaign_id = ? AND l.decision = 'sent'
                AND (l.template_name IS NULL OR l.template_name = COALESCE((
                     SELECT c.template_id FROM aks_user_campaign c
                      WHERE c.pk_campaign_id = ? LIMIT 1), l.template_name))`,
            [campaignId, campaignId]
        );
        return new Set(rows.map(r => normalizeMobile(r.contact)));
    } catch (err) {
        // Fail-open: no resume-protection rather than halting the runner.
        console.error('[MessagingGovernance] getCampaignSentContacts failed:', err.message);
        return new Set();
    }
}

/** Per-campaign skipped counts for getCampaigns: Map<String(campaignId), n>. */
async function getSkippedCountsByCampaign(userid) {
    const pkUserId = await CampaignServices.resolveUserPk(userid);
    const map = new Map();
    if (!pkUserId) return map;
    const [rows] = await db.query(
        `SELECT campaign_id, COUNT(*) AS skipped
           FROM aks_frequency_send_log
          WHERE fk_user_id = ? AND decision = 'skipped' AND campaign_id IS NOT NULL
          GROUP BY campaign_id`,
        [pkUserId]
    );
    for (const r of rows) map.set(String(r.campaign_id), Number(r.skipped));
    return map;
}

/**
 * Mark the per-recipient whatsapp_campaign_contacts row SKIPPED for a capped
 * send (best effort — matches on digit-normalized mobile).
 */
async function markCampaignContactSkipped(campaignId, contactDigits, reason) {
    try {
        const [rows] = await db.query(
            `SELECT id FROM whatsapp_campaign_contacts
              WHERE campaign_id = ?
                AND REPLACE(REPLACE(REPLACE(mobile, '+', ''), ' ', ''), '-', '') = ?
              LIMIT 5`,
            [campaignId, contactDigits]
        );
        for (const r of rows) {
            try {
                await CampaignServices.updateWhatsappCampaignContactStatus(r.id, campaignId, 'SKIPPED', reason || 'frequency cap');
            } catch (_) { /* keep going even if marking fails */ }
        }
    } catch (_) { /* non-fatal */ }
}

/**
 * Pre-launch preview: how many of `members` would be frequency-capped right
 * now. Read-only — no writes, no sends.
 */
async function countFrequencyCapExclusions({ userid, templateCategory, members }) {
    if (String(templateCategory || '').toUpperCase() !== 'MARKETING') {
        return { excludedCount: 0 };
    }
    const pkUserId = await CampaignServices.resolveUserPk(userid);
    if (!pkUserId) return { excludedCount: 0 };

    const settings = await getSettingsByPk(pkUserId);

    // 1) Normalize every member to digit-mobile keys; member_id resolves via
    //    aks_user_contacts (excel-uploaded contacts have no contact row — for
    //    those, member_id itself is typically the mobile).
    const keys = new Set();
    const memberIds = [];
    for (const m of members || []) {
        const mob = normalizeMobile(m && m.mobile);
        if (mob) keys.add(mob);
        // Only treat member_id as an aks_user_contacts pk when it is purely
        // numeric as sent — otherwise "C123" would wrongly resolve pk 123.
        const rawId = m && (m.member_id != null ? m.member_id : m.memberId);
        if (rawId != null && /^\d+$/.test(String(rawId).trim())) memberIds.push(String(rawId).trim());
        else {
            // Non-numeric member_id that is actually a phone (e.g. '+91...').
            const mid = normalizeMobile(rawId);
            if (mid.length >= 8) keys.add(mid);
        }
    }

    const resolvedIds = new Set();
    for (const part of chunks(memberIds, CHUNK)) {
        const placeholders = part.map(() => '?').join(',');
        const [rows] = await db.query(
            `SELECT pk_contact_id, country_code, contact_number
               FROM aks_user_contacts
              WHERE pk_contact_id IN (${placeholders})`,
            part
        );
        for (const r of rows) {
            resolvedIds.add(String(r.pk_contact_id));
            const full = normalizeMobile(`${r.country_code || ''}${r.contact_number || ''}`);
            if (full) keys.add(full);
            const num = normalizeMobile(r.contact_number);
            if (num) keys.add(num);
        }
    }
    // member_ids that aren't contact pks but look like phone numbers are used
    // as mobile keys themselves (excel path stores member_id = mobile).
    for (const mid of memberIds) {
        if (!resolvedIds.has(mid) && mid.length >= 8) keys.add(mid);
    }
    if (keys.size === 0) return { excludedCount: 0 };

    // 2) Contacts at/over either limit.
    const capped = new Set();
    const keyList = [...keys];
    for (const part of chunks(keyList, CHUNK)) {
        const placeholders = part.map(() => '?').join(',');
        const [rows] = await db.query(
            `SELECT contact,
                    COALESCE(SUM(indate >= (NOW() - INTERVAL 24 HOUR)), 0) AS daily,
                    COUNT(*) AS weekly
               FROM aks_frequency_send_log
              WHERE fk_user_id = ?
                AND decision = 'sent'
                AND cs_window_exempt = 0
                AND template_category = 'MARKETING'
                AND indate >= (NOW() - INTERVAL 7 DAY)
                AND contact IN (${placeholders})
              GROUP BY contact`,
            [pkUserId, ...part]
        );
        for (const r of rows) {
            if (Number(r.daily) >= DAILY_CAP || Number(r.weekly) >= settings.weeklyLimit) {
                capped.add(normalizeMobile(r.contact));
            }
        }
    }
    if (capped.size === 0) return { excludedCount: 0 };

    // 3) Contacts with an open 24h customer-service window are exempt.
    const exempt = new Set();
    const cappedList = [...capped];
    for (const part of chunks(cappedList, CHUNK)) {
        const placeholders = part.map(() => '?').join(',');
        const [rows] = await db.query(
            `SELECT DISTINCT
                    ct.contact_number,
                    CONCAT(ct.country_code, ct.contact_number) AS full_mobile
               FROM aks_user_conversation c
               INNER JOIN aks_user_contacts ct ON ct.pk_contact_id = c.fk_contact_id
              WHERE c.fk_client_id = ?
                AND c.sender = '2'
                AND c.indate >= (NOW() - INTERVAL 24 HOUR)
                AND (ct.contact_number IN (${placeholders})
                     OR REPLACE(REPLACE(REPLACE(CONCAT(ct.country_code, ct.contact_number), '+', ''), ' ', ''), '-', '') IN (${placeholders}))`,
            [pkUserId, ...part, ...part]
        );
        for (const r of rows) {
            const a = normalizeMobile(r.contact_number);
            const b = normalizeMobile(r.full_mobile);
            if (a) exempt.add(a);
            if (b) exempt.add(b);
        }
    }

    let excludedCount = 0;
    for (const c of capped) if (!exempt.has(c)) excludedCount++;
    return { excludedCount };
}

module.exports = {
    DAILY_CAP,
    VALID_WEEKLY_LIMITS,
    DEFAULT_SETTINGS,
    normalizeMobile,
    validateSettingsBody,
    clearSettingsCache,
    getSettings,
    getSettingsByPk,
    saveSettings,
    isInQuietHours,
    evaluateSend,
    hasOpenServiceWindow,
    recordSent,
    recordSkipped,
    getCampaignSentContacts,
    getSkippedCountsByCampaign,
    markCampaignContactSkipped,
    countFrequencyCapExclusions
};
