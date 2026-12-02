/**
 * Per-tenant default values (currency, country, etc.) for UI and API fallbacks.
 *
 * Reads from the Zustand tenant-defaults store when hydrated; otherwise resolves
 * from static maps and hydrates the store. Existing imports keep working.
 *
 * @typedef {import('./tenantDefaultValues.js').TenantDefaultValues} TenantDefaultValues
 */

import { getStoredBusiness } from '../utils/authSessionStorage.js';
import { readTenantDefaults } from '../stores/tenantDefaultsStore.js';
import {
  GLOBAL_TENANT_DEFAULTS,
  TENANT_DEFAULTS,
  normalizeTenantId,
  resolveStaticTenantDefaults,
} from './tenantDefaultValues.js';

export {
  GLOBAL_TENANT_DEFAULTS,
  TENANT_DEFAULTS,
  normalizeTenantId,
  resolveStaticTenantDefaults,
};

/**
 * Resolved defaults for a tenant (Zustand store, with static fallback hydration).
 * @param {unknown} [tenantId]
 * @returns {Readonly<TenantDefaultValues>}
 */
export function getTenantDefaults(tenantId) {
  return Object.freeze(readTenantDefaults(tenantId));
}

/** Defaults for the tenant stored in session (`business.id`). */
export function getCurrentTenantDefaults() {
  return getTenantDefaults(getStoredBusiness()?.id);
}

/**
 * @param {unknown} tenantId
 * @param {keyof TenantDefaultValues} key
 * @returns {string}
 */
export function getTenantDefault(tenantId, key) {
  return getTenantDefaults(tenantId)[key];
}

export function getTenantCurrencyCode(tenantId) {
  return getTenantDefault(tenantId, 'currencyCode');
}

export function getTenantCountryCode(tenantId) {
  return getTenantDefault(tenantId, 'countryCode');
}

export function getTenantCountryName(tenantId) {
  return getTenantDefault(tenantId, 'countryName');
}

export function getTenantPhoneCountryCode(tenantId) {
  return getTenantDefault(tenantId, 'phoneCountryCode');
}
