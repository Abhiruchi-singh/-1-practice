/**
 * WABA Health Gate — Task #1.
 *
 * Checks a WhatsApp phone number's health against the Meta Graph API before
 * credentials are persisted, so an unhealthy number can never become sendable.
 *
 * Mode is controlled by env WA_HEALTH_GATE:
 *   'enforce'  — a FAIL verdict blocks the credential save (no token stored,
 *                so the number physically cannot send).
 *   'log_only' — (default when unset) a FAIL verdict is logged loudly but the
 *                save proceeds exactly as before. Safe rollout mode.
 *
 * Only terminal-bad states block. Transitional states (PENDING, UNVERIFIED,
 * name PENDING_REVIEW) are normal for freshly onboarded numbers — a number is
 * not CONNECTED until Meta's /register call completes — so they only warn.
 * Blocking them would break every legitimate new signup.
 */

const whatsappUtils = require('./whatsappUtils');
const commonFunction = require('./commonFunction');

const LOG_LOCATION = './logs/';
const CONTROLLER_NAME = 'wabaHealthGate';
const WHATSAPP_API_VERSION = process.env.WHATSAPP_API_VERSION || 'v17.0';

// Terminal-bad phone-number statuses — hard fail.
const BLOCKING_PHONE_STATUSES = new Set([
    'BANNED',
    'RESTRICTED',
    'FLAGGED',
    'DELETED',
    'MIGRATED'
]);

// Terminal-bad display-name statuses — hard fail.
// PENDING_REVIEW / NONE are excluded: a fresh display name is under review at
// connect time and the number still functions meanwhile.
const BLOCKING_NAME_STATUSES = new Set([
    'DECLINED',
    'EXPIRED'
]);

function safeJsonParse(str) {
    try { return JSON.parse(str); } catch (e) { return {}; }
}

function gateMode() {
    return String(process.env.WA_HEALTH_GATE || 'log_only').toLowerCase() === 'enforce'
        ? 'enforce'
        : 'log_only';
}

/**
 * Fetch phone-number health fields from Meta — the same fields the read-only
 * /v1/wabaHealth endpoint exposes.
 * @returns {Promise<object>} parsed Meta response ({} on unparseable body)
 */
async function fetchPhoneNumberHealth(phoneNoId, token, options = {}) {
    const version = options.version || WHATSAPP_API_VERSION;
    const url = `https://graph.facebook.com/${version}/${phoneNoId}?fields=quality_rating,name_status,status,code_verification_status,display_phone_number,verified_name`;
    const raw = await whatsappUtils.whatsappApiGet(url, token);
    return safeJsonParse(raw);
}

/**
 * Pure decision function — evaluates a Meta phone-number payload.
 * @returns {{verdict: 'PASS'|'WARN'|'FAIL'|'INCONCLUSIVE', failures: string[], warnings: string[], health: object|null}}
 */
function evaluateHealth(phoneData) {
    if (!phoneData || typeof phoneData !== 'object' || !phoneData.id) {
        return {
            verdict: 'INCONCLUSIVE',
            failures: [],
            warnings: ['Meta health check returned no usable data'],
            health: phoneData || null
        };
    }

    const failures = [];
    const warnings = [];

    const quality = String(phoneData.quality_rating || '').toUpperCase();
    if (quality === 'RED') {
        failures.push('quality rating is RED');
    }

    const nameStatus = String(phoneData.name_status || '').toUpperCase();
    if (BLOCKING_NAME_STATUSES.has(nameStatus)) {
        failures.push(`display name status is ${nameStatus}`);
    }

    const status = String(phoneData.status || '').toUpperCase();
    if (BLOCKING_PHONE_STATUSES.has(status)) {
        failures.push(`phone number status is ${status}`);
    } else if (status && status !== 'CONNECTED') {
        warnings.push(`phone number status is ${status} (not yet CONNECTED)`);
    }

    if (nameStatus && !BLOCKING_NAME_STATUSES.has(nameStatus) && nameStatus !== 'APPROVED' && nameStatus !== 'AVAILABLE_WITHOUT_REVIEW') {
        warnings.push(`display name status is ${nameStatus} (not yet APPROVED)`);
    }

    return {
        verdict: failures.length > 0 ? 'FAIL' : (warnings.length > 0 ? 'WARN' : 'PASS'),
        failures,
        warnings,
        health: {
            id: phoneData.id,
            displayPhoneNumber: phoneData.display_phone_number || null,
            qualityRating: phoneData.quality_rating || null,
            nameStatus: phoneData.name_status || null,
            status: phoneData.status || null,
            codeVerificationStatus: phoneData.code_verification_status || null
        }
    };
}

/**
 * Run the health gate before a credential save.
 * Never throws — any failure degrades to allow + log so onboarding cannot be
 * broken by this check itself.
 *
 * @param {object} params
 * @param {string} params.phoneNoId - Meta phone number ID being connected
 * @param {string} params.token     - Meta access token to check with
 * @param {string} [params.userid]  - tenant/user id for logging
 * @param {string} [params.context] - caller name for logging
 * @returns {Promise<{allow: boolean, mode: string, verdict: string, failures: string[], warnings: string[], health: object|null, message: string}>}
 */
async function checkOnboardingHealth({ phoneNoId, token, userid, context } = {}) {
    const mode = gateMode();
    const base = {
        allow: true,
        mode,
        verdict: 'SKIPPED',
        failures: [],
        warnings: [],
        health: null,
        message: ''
    };

    if (!phoneNoId || !token) {
        commonFunction.writeLog(
            LOG_LOCATION,
            CONTROLLER_NAME,
            `[SKIPPED] context=${context || 'unknown'} userid=${userid || 'unknown'} reason=missing phoneNoId or token`
        );
        return base;
    }

    let evaluation;
    try {
        const phoneData = await fetchPhoneNumberHealth(phoneNoId, token);
        evaluation = evaluateHealth(phoneData);
    } catch (err) {
        commonFunction.writeLog(
            LOG_LOCATION,
            CONTROLLER_NAME,
            `[INCONCLUSIVE] context=${context || 'unknown'} userid=${userid || 'unknown'} phoneNoId=${phoneNoId} error=${err.message}`
        );
        evaluation = {
            verdict: 'INCONCLUSIVE',
            failures: [],
            warnings: [`health check error: ${err.message}`],
            health: null
        };
    }

    const health = evaluation.health
        ? `quality=${evaluation.health.qualityRating} nameStatus=${evaluation.health.nameStatus} status=${evaluation.health.status}`
        : 'no-data';
    commonFunction.writeLog(
        LOG_LOCATION,
        CONTROLLER_NAME,
        `[${evaluation.verdict}] mode=${mode} context=${context || 'unknown'} userid=${userid || 'unknown'} phoneNoId=${phoneNoId} ${health} failures=${evaluation.failures.join('; ') || '-'} warnings=${evaluation.warnings.join('; ') || '-'}`
    );

    const result = {
        allow: true,
        mode,
        verdict: evaluation.verdict,
        failures: evaluation.failures,
        warnings: evaluation.warnings,
        health: evaluation.health,
        message: ''
    };

    if (evaluation.verdict === 'FAIL' && mode === 'enforce') {
        result.allow = false;
        result.message = `WhatsApp number health check failed: ${evaluation.failures.join('; ')}. Onboarding cannot continue with this number.`;
    }

    return result;
}

module.exports = {
    checkOnboardingHealth,
    fetchPhoneNumberHealth,
    evaluateHealth,
    BLOCKING_PHONE_STATUSES,
    BLOCKING_NAME_STATUSES
};
