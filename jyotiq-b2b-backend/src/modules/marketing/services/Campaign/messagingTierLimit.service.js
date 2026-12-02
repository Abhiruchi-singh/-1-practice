/**
 * MessagingTierLimit — Meta portfolio-level messaging-tier gate.
 *
 * Meta enforces a rolling-24h cap on the number of UNIQUE recipients a
 * business can deliver messages to OUTSIDE the 24h customer-service window.
 * The limit is set per Business Portfolio (WABA) — shared by all phone
 * numbers in the portfolio — and reported via the
 * `whatsapp_business_manager_messaging_limit` field (TIER_250 → TIER_2K →
 * TIER_10K → TIER_100K → TIER_UNLIMITED).
 *
 * Counter design: `aks_messaging_tier_usage` (see sql/schema/migrations-013.sql)
 * holds one row per (limit_scope, contact), upserted on Meta-accepted
 * outside-window sends. The rolling unique-recipient count is rows with
 * sent_at in the last 24h — the unique key gives dedup for free.
 *
 * Modes (env MESSAGING_TIER_LIMIT_MODE):
 *   'off'      — fully inert, no counting, no evaluation.
 *   'count'    — DEFAULT. Evaluates and logs ('wouldHold') but never blocks.
 *                Deploy-safe shadow mode; verify counters before enforcing.
 *   'campaign' — holds sends where execute_type/campaignId is set (bulk).
 *   'all'      — holds every send path including single/manual sends.
 *
 * Safety buffer: effective limit = floor(tier * MESSAGING_TIER_BUFFER_PCT/100),
 * default 90%. The tier is cached in-process for MESSAGING_TIER_LIMIT_TTL_MS
 * (default 6h — Meta applies upgrades within ~6h) so no Meta call ever happens
 * inside a send path beyond the cached daily refresh.
 *
 * Everything here must FAIL OPEN: any internal error leaves behaviour exactly
 * as it was before this service existed. Callers are still expected to wrap
 * evaluation in try/catch, matching the MessagingGovernance pattern.
 */
const db = require('../../config/db');
const CampaignServices = require('./campaignServices');
const MessagingGovernance = require('./messagingGovernance.service');
const WhatsappServices = require('../Whatsapp/whatsappServices');
const whatsappWarmup = require('../Whatsapp/whatsappWarmup');

const VALID_MODES = new Set(['off', 'count', 'campaign', 'all']);
const rawMode = String(process.env.MESSAGING_TIER_LIMIT_MODE || 'count').toLowerCase();
const MODE = VALID_MODES.has(rawMode) ? rawMode : 'count';

const DEFAULT_TIER = 250; // Meta's starting limit — used when tier is unknown
const clampPct = (v, dflt) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 50 && n <= 100 ? n : dflt;
};
const BUFFER_PCT = clampPct(process.env.MESSAGING_TIER_BUFFER_PCT, 90);
const LIMIT_TTL_MS = Math.max(parseInt(process.env.MESSAGING_TIER_LIMIT_TTL_MS || '', 10) || 6 * 60 * 60 * 1000, 60000);
const CONSUMED_TTL_MS = Math.max(parseInt(process.env.MESSAGING_TIER_CONSUMED_TTL_MS || '', 10) || 60000, 5000);

/**
 * Meta send errors that mean "this account is capped right now". Surfaced to
 * the campaign runner via `limitReached` so a drifting counter still stops
 * the run safely instead of hammering rejected sends.
 *   131030 messaging/tier limit reached (reported by BSPs; absent from Meta's
 *          current public error table — kept alongside `details` matching)
 *   131048 send restrictions from blocks/spam reports
 *   131064 messaging limit imposed for template classification violations
 */
const LIMIT_ERROR_CODES = new Set(['131030', '131048', '131064']);

const limitCache = new Map();    // businessAccId -> { at, value: {dailyLimit,isUnlimited}|null }
const consumedCache = new Map(); // scope -> { at, value }

function getMode() {
    return MODE;
}

/** True when this send is actually enforced under the current mode. */
function enforcementApplies(isCampaignSend) {
    return MODE === 'all' || (MODE === 'campaign' && !!isCampaignSend);
}

function isLimitErrorCode(code) {
    return LIMIT_ERROR_CODES.has(String(code || ''));
}

function effectiveLimit(limit) {
    if (typeof limit !== 'number' || !Number.isFinite(limit) || limit <= 0) return null;
    return Math.floor(limit * BUFFER_PCT / 100);
}

/**
 * Task #11: apply the new-number warm-up ramp on top of the tier cap.
 * The warm-up curve is the stricter cap during the first ~2 weeks of a
 * number's sending life. Fail-open: any lookup error returns the
 * unadjusted buffered limit so sends are never blocked by this check.
 */
async function warmupAdjustedEffectiveLimit(limit, credLike) {
    const buffered = effectiveLimit(limit);
    try {
        const ageInDays = await whatsappWarmup.getNumberAgeInDays(credLike);
        const warmup = whatsappWarmup.calculateEffectiveLimit(limit, ageInDays);
        if (warmup && warmup.isWarmupActive && typeof warmup.effectiveDailyLimit === 'number') {
            const capped = Math.floor(warmup.effectiveDailyLimit * BUFFER_PCT / 100);
            return buffered === null ? capped : Math.min(buffered, capped);
        }
    } catch (_) { }
    return buffered;
}

/** Portfolio scope key — the level Meta actually enforces at. */
function scopeKey(businessAccId, phoneNumberId) {
    const b = String(businessAccId || '').trim();
    if (/^\d{5,32}$/.test(b)) return b;
    const p = String(phoneNumberId || '').trim();
    if (/^\d{5,32}$/.test(p)) return `phone:${p}`;
    return null;
}

/** Test helper — drop both caches. */
function clearCaches() {
    limitCache.clear();
    consumedCache.clear();
}

/**
 * Tier for a WABA, cached for LIMIT_TTL_MS. Never throws; never exposes the
 * token. Returns { dailyLimit, isUnlimited } or null when unknown — unknown
 * means the caller falls back to DEFAULT_TIER (conservative) rather than
 * assuming unlimited.
 */
async function getCachedLimit(businessAccId, token) {
    const key = String(businessAccId || '').trim();
    if (!key || !token) return null;
    const cached = limitCache.get(key);
    if (cached && Date.now() - cached.at < LIMIT_TTL_MS) return cached.value;

    let value = cached ? cached.value : null;
    try {
        const r = await WhatsappServices.fetchWabaMessagingLimit(key, token);
        if (r && r.status === 'SUCCESS') {
            value = { dailyLimit: r.dailyLimit, isUnlimited: r.isUnlimited === true };
        }
    } catch (_) { /* keep stale/null */ }

    // Cache the attempt even on failure — a Meta hiccup must not turn into a
    // per-send Graph API call.
    limitCache.set(key, { at: Date.now(), value });
    return value;
}

/** Rolling-24h counted recipients for a scope. 60s cached; callers catch. */
async function getConsumed(scope) {
    const cached = consumedCache.get(scope);
    if (cached && Date.now() - cached.at < CONSUMED_TTL_MS) return cached.value;
    const [[row]] = await db.query(
        'SELECT COUNT(*) AS c FROM aks_messaging_tier_usage WHERE limit_scope = ? AND sent_at >= (NOW() - INTERVAL 24 HOUR)',
        [scope]
    );
    const value = Number(row?.c || 0);
    consumedCache.set(scope, { at: Date.now(), value });
    return value;
}

/**
 * Record a Meta-accepted send that consumed tier capacity. Call ONLY after
 * acceptance (wamid returned) and ONLY when the send was outside the
 * customer-service window. Resends to the same contact just refresh sent_at —
 * which matches Meta's "unique recipients in a moving 24h window" semantics.
 * Throws on DB error — caller must catch (fail-open).
 */
async function recordCountedSend({ businessAccId, phoneNumberId, pkUserId, contact, metaMessageId }) {
    const scope = scopeKey(businessAccId, phoneNumberId);
    const contactDigits = MessagingGovernance.normalizeMobile(contact);
    if (!scope || !contactDigits) return;
    await db.query(
        `INSERT INTO aks_messaging_tier_usage (limit_scope, fk_user_id, contact, meta_message_id)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE sent_at = CURRENT_TIMESTAMP, meta_message_id = VALUES(meta_message_id)`,
        [scope, pkUserId || null, contactDigits, metaMessageId || null]
    );
    const cached = consumedCache.get(scope);
    if (cached) cached.value++; // bounded over-count on same-contact resends — safe direction
}

/**
 * Dispatch-time gate for one send. Returns a decision object — the caller
 * decides what to do with `hold`. `wouldHold` is set whenever the budget is
 * exhausted even in 'count' mode, for shadow-mode observability.
 *
 * Never blocks inside-window sends (Meta doesn't count them). Returns
 * hold=false on any unresolvable input — fail-open.
 */
async function evaluateGate({ userid, pkUserId, contacts, businessAccId, phoneNumberId, token, isCampaignSend, govDecision }) {
    const out = {
        hold: false, wouldHold: false, windowExempt: false,
        consumed: null, limit: null, effectiveLimit: null, reason: null
    };
    if (MODE === 'off') return out;

    const contactDigits = MessagingGovernance.normalizeMobile(contacts && contacts[0]);
    if (!contactDigits) return out;

    // An open 24h service window means this send costs nothing against the
    // tier. When a marketing-cap decision exists it already evaluated the
    // window (and resolved pkUserId) — reuse it, no second lookups.
    if (govDecision) {
        out.windowExempt = govDecision.csWindowExempt === true;
    } else {
        let pk = pkUserId || null;
        if (!pk && userid) {
            try { pk = await CampaignServices.resolveUserPk(userid); } catch (_) { pk = null; }
        }
        if (pk) out.windowExempt = await MessagingGovernance.hasOpenServiceWindow(pk, contactDigits);
    }
    if (out.windowExempt) return out;

    const limitInfo = await getCachedLimit(businessAccId, token);
    if (limitInfo && limitInfo.isUnlimited) return out;
    out.limit = (limitInfo && typeof limitInfo.dailyLimit === 'number' && limitInfo.dailyLimit > 0)
        ? limitInfo.dailyLimit
        : DEFAULT_TIER;
    out.effectiveLimit = await warmupAdjustedEffectiveLimit(out.limit, { phone_no_id: phoneNumberId, fk_user_id: pkUserId });

    const scope = scopeKey(businessAccId, phoneNumberId);
    if (!scope || out.effectiveLimit === null) return out;

    out.consumed = await getConsumed(scope);
    const over = out.consumed >= out.effectiveLimit;
    out.wouldHold = over;
    out.hold = over && enforcementApplies(isCampaignSend);
    if (out.hold) out.reason = 'messaging_limit';
    return out;
}

/**
 * Per-user remaining budget for the campaign runner. Resolves the user's
 * WhatsApp credential, tier and current consumption. Returns null when it
 * can't be computed (missing credential, unlimited tier, errors) — the
 * runner treats null as "no cap", i.e. fail-open.
 */
async function getBudgetForUser(userid) {
    if (MODE === 'off') return null;
    const creds = await WhatsappServices.getWhatsappCredentials(userid, '');
    const cred = creds && creds[0];
    if (!cred || cred.Id !== 'Y') return null;

    const limitInfo = await getCachedLimit(cred.business_acc_id, cred.token);
    if (limitInfo && limitInfo.isUnlimited) {
        return { remaining: null, consumed: null, limit: null, effectiveLimit: null, unlimited: true };
    }
    const limit = (limitInfo && typeof limitInfo.dailyLimit === 'number' && limitInfo.dailyLimit > 0)
        ? limitInfo.dailyLimit
        : DEFAULT_TIER;
    const scope = scopeKey(cred.business_acc_id, cred.phone_no_id);
    if (!scope) return null;
    const consumed = await getConsumed(scope);
    const effective = await warmupAdjustedEffectiveLimit(limit, cred);
    return {
        remaining: Math.max(0, effective - consumed),
        consumed, limit, effectiveLimit: effective, unlimited: false,
        businessAccId: cred.business_acc_id, phoneNumberId: cred.phone_no_id
    };
}

/** Housekeeping — drops rows far outside any rolling window. Never throws. */
async function cleanupOldRows() {
    if (MODE === 'off') return;
    try {
        await db.query('DELETE FROM aks_messaging_tier_usage WHERE sent_at < (NOW() - INTERVAL 7 DAY)');
    } catch (err) {
        console.error('[MessagingTierLimit] cleanup failed:', err.message);
    }
}

module.exports = {
    DEFAULT_TIER,
    LIMIT_ERROR_CODES,
    getMode,
    enforcementApplies,
    isLimitErrorCode,
    effectiveLimit,
    scopeKey,
    clearCaches,
    getCachedLimit,
    getConsumed,
    recordCountedSend,
    evaluateGate,
    getBudgetForUser,
    cleanupOldRows
};
