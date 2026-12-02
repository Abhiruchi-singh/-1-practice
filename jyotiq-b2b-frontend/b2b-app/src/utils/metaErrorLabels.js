/**
 * Task #32 (frontend): human-readable labels for Meta error codes.
 * Mirrors backend utils/metaErrorCodes.js — keep the two maps in sync.
 * Returns '' for unknown codes so callers can fall back to raw text.
 */
const META_ERROR_LABELS = new Map([
  ['131026', 'Dead number — not a WhatsApp user'],
  ['132001', 'Recipient not in allowed list'],
  ['100', 'Invalid request parameter'],
  ['131008', 'Required parameter missing'],
  ['132000', 'Recipient count invalid'],
  ['132012', 'Template parameters mismatch'],
  ['132015', 'Template paused by Meta'],
  ['132016', 'Template disabled by Meta'],
  ['131047', '24h customer-service window closed'],
  ['131042', 'Payment eligibility issue'],
  ['131056', 'User marketing-messages cap reached'],
  ['131050', 'User stopped marketing messages'],
  ['80007', 'Rate limit — slow down'],
  ['131051', 'Unsupported message type'],
  ['368', 'Spam/bulk-messaging policy violation'],
  ['131045', 'Account restriction — send quality issue'],
  ['131046', 'Account under review'],
  ['133000', 'WABA banned'],
  ['133004', 'Phone number under review'],
  ['133010', 'Phone number disabled'],
  ['131030', 'Messaging tier limit reached'],
  ['131048', 'Spam-report send restriction'],
  ['131049', 'Per-user marketing cap reached'],
  ['131064', 'Template-classification messaging limit'],
]);

export const describeMetaError = (code) =>
  META_ERROR_LABELS.get(String(code || '').trim()) || '';
