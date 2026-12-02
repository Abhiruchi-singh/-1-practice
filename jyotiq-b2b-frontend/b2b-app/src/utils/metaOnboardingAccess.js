/**
 * Meta onboarding access — reads `meta_onboarding` from tenant (/tenants/my).
 * Values observed in API: DONE | PENDING
 */

import { getStoredBusiness, setAuthItem } from './authSessionStorage.js';

export const META_ONBOARDING_DONE = 'DONE';

/**
 * @param {object|null|undefined} business
 * @returns {string|null}
 */
export function getMetaOnboardingStatus(business = getStoredBusiness()) {
  if (!business || typeof business !== 'object') return null;
  const raw = business.meta_onboarding ?? business.metaOnboarding ?? null;
  if (raw == null || raw === '') return null;
  return String(raw).trim().toUpperCase();
}

/**
 * @param {object|null|undefined} [business]
 * @returns {boolean}
 */
export function isMetaOnboardingComplete(business = getStoredBusiness()) {
  return getMetaOnboardingStatus(business) === META_ONBOARDING_DONE;
}

/**
 * Merge tenant payload into session `business` (preserves shape from /tenants/my).
 * @param {object|object[]|null|undefined} tenantPayload
 * @returns {object|null}
 */
export function syncStoredBusinessFromTenantResponse(tenantPayload) {
  const business = Array.isArray(tenantPayload) ? tenantPayload[0] : tenantPayload;
  if (!business || typeof business !== 'object' || !business.id) return null;
  setAuthItem('business', JSON.stringify(business));
  return business;
}
