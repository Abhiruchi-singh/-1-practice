/**
 * Task #36: scheduled per-number health poll (fallback for tenants whose
 * WABA is not webhook-subscribed).
 *
 * Every poll reads Meta's phone-number fields for each credential with a
 * token and upserts connection_state + quality_rating + last_health_poll_at
 * into wa_asset_status (one row per phone_no_id).
 *
 * States: CONNECTED / FLAGGED / RESTRICTED / BANNED
 *   - Meta status BANNED|DELETED|MIGRATED        -> BANNED
 *   - Meta status RESTRICTED|FLAGGED            -> RESTRICTED / FLAGGED
 *   - quality_rating RED                        -> RESTRICTED
 *   - anything else (incl. CONNECTED/unknown)   -> CONNECTED
 *
 * Everything fails open — one bad credential or a missing table can never
 * stop the poll loop or throw into the scheduler.
 */

const db = require('../../config/db');
const whatsappUtils = require('../../utils/whatsappUtils');
const requestLogger = require('../../config/requestLogger');

const CONTROLLER_NAME = 'numberHealthPoller';
const POLL_BATCH_DELAY_MS = 250;

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

function deriveConnectionState(status, qualityRating) {
    const s = String(status || '').toUpperCase();
    if (['BANNED', 'DELETED', 'MIGRATED'].includes(s)) return 'BANNED';
    if (s === 'RESTRICTED') return 'RESTRICTED';
    if (s === 'FLAGGED') return 'FLAGGED';
    if (String(qualityRating || '').toUpperCase() === 'RED') return 'RESTRICTED';
    return 'CONNECTED';
}

/** Polls Meta for one credential row and upserts health state. Never throws. */
async function pollCredential(cred) {
    const phoneNoId = String(cred.phone_no_id || '').trim();
    const token = cred.token;
    if (!phoneNoId || !token) return;

    try {
        const raw = await whatsappUtils.whatsappApiGet(
            `https://graph.facebook.com/v21.0/${phoneNoId}?fields=status,quality_rating,code_verification_status`, token);
        let body = raw;
        if (typeof raw === 'string') { try { body = JSON.parse(raw); } catch (_) { body = null; } }
        if (!body || typeof body !== 'object') return;

        const state = deriveConnectionState(body.status, body.quality_rating);
        await db.query(
            `INSERT INTO wa_asset_status (phone_no_id, waba_id, event, connection_state, quality_rating, last_health_poll_at, last_event_at)
             VALUES (?, ?, 'health_poll', ?, ?, NOW(), NOW())
             ON DUPLICATE KEY UPDATE connection_state=VALUES(connection_state), quality_rating=VALUES(quality_rating), last_health_poll_at=NOW()`,
            [phoneNoId, cred.business_acc_id || null, state, body.quality_rating || null]
        );
    } catch (err) {
        requestLogger.logError(CONTROLLER_NAME, 'health-poll-credential', 0, '', `${phoneNoId}: ${err.message}`);
    }
}

/** One pass over all credentials holding a token. Never throws. */
async function pollAllNumberHealth() {
    try {
        const [creds] = await db.query(
            `SELECT phone_no_id, business_acc_id, token FROM aks_whatsapp_credentials
             WHERE phone_no_id IS NOT NULL AND phone_no_id != '' AND token IS NOT NULL AND token != ''`
        );
        for (const cred of creds || []) {
            await pollCredential(cred);
            await sleep(POLL_BATCH_DELAY_MS);
        }
        requestLogger.logRequest(CONTROLLER_NAME, 'health-poll-complete', 0, '', { numbers: (creds || []).length });
    } catch (err) {
        requestLogger.logError(CONTROLLER_NAME, 'health-poll', 0, '', err);
    }
}

module.exports = { pollAllNumberHealth, deriveConnectionState };
