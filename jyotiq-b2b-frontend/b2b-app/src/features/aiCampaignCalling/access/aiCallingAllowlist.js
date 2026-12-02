/**
 * MVP UI gate only — hard-coded emails that may see AI Campaign Calling.
 * Replace with a backend entitlement later. Do not duplicate this email elsewhere.
 */
export const AI_CALLING_ALLOWED_EMAILS = Object.freeze([
  'amitkaushik@astroraag.com',
  'support@grovit.ai',
]);

/** @param {unknown} email */
export function normalizeAllowlistEmail(email) {
  if (typeof email !== 'string') return '';
  return email.trim().toLowerCase();
}

export const AI_CALLING_ALLOWED_EMAIL_SET = new Set(
  AI_CALLING_ALLOWED_EMAILS.map(normalizeAllowlistEmail).filter(Boolean),
);
