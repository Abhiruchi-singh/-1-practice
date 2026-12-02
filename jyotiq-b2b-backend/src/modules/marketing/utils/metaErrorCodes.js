/**
 * Task #32: unified Meta error-code classification.
 *
 * Single source of truth for how Grovit reacts to Meta API error codes:
 *   permanent — recipient-level dead end; suppress the contact, never retry
 *   transient — temporary; safe to retry on the next campaign tick
 *   account   — account/WABA-level problem; alert, the number itself is at risk
 *   limit     — quota/cap; handled by MessagingTierLimit holds (kept for
 *               reference so every classified code lives in one place)
 *   unknown   — unclassified; keep current behaviour (log + mark failed)
 *
 * Pure data + pure functions. No I/O, no side effects.
 */

const META_ERROR_CODES = new Map([
    // --- permanent: do not retry this send; `suppress: true` only when the
    //     code means the RECIPIENT is unreachable (never suppress for
    //     template/config problems — the contact is fine) ---
    ['131026', { class: 'permanent', suppress: true, label: 'Dead number — not a WhatsApp user' }],
    ['132001', { class: 'permanent', suppress: true, label: 'Recipient not in allowed list' }],
    // Code 100 is Meta's generic "invalid parameter" — suppressing on the
    // bare code would kill valid contacts. The webhook still suppresses the
    // true invalid-user subset via its "not a valid whatsapp user" message check.
    ['100',    { class: 'permanent', suppress: false, label: 'Invalid request parameter' }],
    ['131008', { class: 'permanent', label: 'Required parameter missing' }],
    ['132000', { class: 'permanent', label: 'Recipient count invalid' }],
    ['132012', { class: 'permanent', label: 'Template parameters mismatch' }],
    ['132015', { class: 'permanent', label: 'Template paused by Meta' }],
    ['132016', { class: 'permanent', label: 'Template disabled by Meta' }],
    ['131051', { class: 'permanent', label: 'Unsupported message type' }],

    // --- transient: retry next tick ---
    ['131047', { class: 'transient', label: '24h customer-service window closed' }],
    ['131042', { class: 'transient', label: 'Payment eligibility issue' }],
    ['131056', { class: 'transient', label: 'User marketing-messages cap reached' }],
    ['131050', { class: 'transient', label: 'User stopped marketing messages' }],
    ['80007',  { class: 'transient', label: 'Rate limit — slow down' }],

    // --- account: alert, number health at risk ---
    ['368',    { class: 'account', label: 'Spam/bulk-messaging policy violation' }],
    ['131045', { class: 'account', label: 'Account restriction — send quality issue' }],
    ['131046', { class: 'account', label: 'Account under review' }],
    ['133000', { class: 'account', label: 'WABA banned' }],
    ['133004', { class: 'account', label: 'Phone number under review' }],
    ['133010', { class: 'account', label: 'Phone number disabled' }],

    // --- limit/cap: MessagingTierLimit already handles; classified for the map ---
    ['131030', { class: 'limit', label: 'Messaging tier limit reached' }],
    ['131048', { class: 'limit', label: 'Spam-report send restriction' }],
    ['131049', { class: 'limit', label: 'Per-user marketing cap reached' }],
    ['131064', { class: 'limit', label: 'Template-classification messaging limit' }],
]);

/**
 * Classify a Meta error code.
 * @param {string|number} code
 * @returns {{ class: 'permanent'|'transient'|'account'|'limit'|'unknown', label: string }}
 */
function classifyMetaError(code) {
    const entry = META_ERROR_CODES.get(String(code || '').trim());
    return entry
        ? { class: entry.class, suppress: entry.suppress === true, label: entry.label }
        : { class: 'unknown', suppress: false, label: '' };
}

/** Human-readable reason for logs/UI; empty string for unknown codes. */
function describeMetaError(code) {
    return classifyMetaError(code).label;
}

module.exports = { META_ERROR_CODES, classifyMetaError, describeMetaError };
