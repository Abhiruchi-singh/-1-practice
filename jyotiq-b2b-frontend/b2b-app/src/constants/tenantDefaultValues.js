/**
 * Static tenant default values (currency, country, etc.).
 * Used as fallback until / until Zustand is hydrated from API.
 *
 * Keep this file free of store imports to avoid circular dependencies.
 *
 * @typedef {Object} TenantDefaultValues
 * @property {string} currencyCode - ISO 4217 currency (e.g. INR, BRL)
 * @property {string} countryCode - ISO 3166-1 alpha-2 (e.g. IN, BR)
 * @property {string} countryName - Display name (e.g. India, Brazil)
 * @property {string} phoneCountryCode - Dialing code without + (e.g. 91, 55)
 */

/** Used when tenant id is missing or has no explicit entry below. */
export const GLOBAL_TENANT_DEFAULTS = Object.freeze({
  currencyCode: 'INR',
  countryCode: 'IN',
  countryName: 'India',
  phoneCountryCode: '91',
});

/**
 * Tenant-specific overrides. Merge with `GLOBAL_TENANT_DEFAULTS` via helpers.
 * @type {Readonly<Record<number, Readonly<Partial<TenantDefaultValues>>>>}
 */
export const TENANT_DEFAULTS = Object.freeze({
  1: Object.freeze({
    currencyCode: 'INR',
    countryCode: 'IN',
    countryName: 'India',
    phoneCountryCode: '91',
  }),
  40: Object.freeze({
    currencyCode: 'BRL',
    countryCode: 'BR',
    countryName: 'Brazil',
    phoneCountryCode: '55',
  }),
});

/**
 * @param {unknown} tenantId
 * @returns {number|null}
 */
export function normalizeTenantId(tenantId) {
  const id = Number(tenantId);
  return Number.isFinite(id) && id > 0 ? id : null;
}

/**
 * Pure static resolution (no Zustand). Prefer `getTenantDefaults` from tenantDefaults.js.
 * @param {unknown} [tenantId]
 * @returns {Readonly<TenantDefaultValues>}
 */
export function resolveStaticTenantDefaults(tenantId) {
  const id = normalizeTenantId(tenantId);
  const overrides = id != null ? TENANT_DEFAULTS[id] : null;
  return Object.freeze({
    ...GLOBAL_TENANT_DEFAULTS,
    ...(overrides ?? {}),
  });
}
