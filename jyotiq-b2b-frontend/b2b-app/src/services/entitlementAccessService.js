/**
 * Effective entitlements (`GET /entitlements/tenants/:id/effective`).
 * Unlock checks use `accessCode` + `isEnabled: true` from API.
 */

/**
 * @param {Array|null|undefined} entitlements
 * @param {string} accessCode
 * @returns {boolean}
 */
export function isEntitlementEnabled(entitlements, accessCode) {
  if (!accessCode || !Array.isArray(entitlements)) return false;
  const code = String(accessCode).trim();
  return entitlements.some(
    (entry) => String(entry?.accessCode) === code && entry?.isEnabled === true,
  );
}

/**
 * @param {Array|null|undefined} entitlements
 * @param {{ accessCode?: string, accessCodeAliases?: string[], featureId?: number }} featureConfig
 * @returns {boolean}
 */
export function isPremiumFeatureUnlocked(entitlements, featureConfig) {
  if (!featureConfig || !Array.isArray(entitlements)) return false;

  const codes = [
    featureConfig.accessCode,
    ...(Array.isArray(featureConfig.accessCodeAliases) ? featureConfig.accessCodeAliases : []),
  ].filter(Boolean);

  if (codes.some((code) => isEntitlementEnabled(entitlements, code))) {
    return true;
  }

  const featureId = featureConfig.featureId;
  if (featureId == null) return false;

  return entitlements.some((entry) => {
    if (!entry?.isEnabled) return false;
    const fid = entry.featureId ?? entry.feature_id;
    return fid != null && Number(fid) === Number(featureId);
  });
}

/**
 * @param {Array|null|undefined} entitlements
 * @param {string} accessCode
 * @returns {object|null}
 */
export function findEntitlementByAccessCode(entitlements, accessCode) {
  if (!accessCode || !Array.isArray(entitlements)) return null;
  const code = String(accessCode).trim();
  return entitlements.find((entry) => String(entry?.accessCode) === code) ?? null;
}
