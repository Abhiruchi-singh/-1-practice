/**
 * Zustand store for tenant default values (currency, country, phone code, etc.).
 *
 * For now this is the single shared cache of defaults used across pages.
 * Hydrates from static fallbacks; later can be filled from
 * GET /api/tenants/:id/configuration via `setFromApiConfiguration`.
 */

import { useEffect } from 'react';
import { create } from 'zustand';
import {
  GLOBAL_TENANT_DEFAULTS,
  normalizeTenantId,
  resolveStaticTenantDefaults,
} from '../constants/tenantDefaultValues.js';
import { getStoredBusiness } from '../utils/authSessionStorage.js';

/**
 * @typedef {import('../constants/tenantDefaultValues.js').TenantDefaultValues} TenantDefaultValues
 */

/**
 * @typedef {'idle' | 'static' | 'api'} TenantDefaultsSource
 */

/**
 * @param {Partial<TenantDefaultValues>|null|undefined} partial
 * @param {TenantDefaultValues} [base]
 * @returns {TenantDefaultValues}
 */
function mergeDefaults(partial, base = GLOBAL_TENANT_DEFAULTS) {
  if (!partial || typeof partial !== 'object') {
    return { ...base };
  }

  return {
    currencyCode: pickString(partial.currencyCode, base.currencyCode),
    countryCode: pickString(partial.countryCode, base.countryCode),
    countryName: pickString(partial.countryName, base.countryName),
    phoneCountryCode: pickString(partial.phoneCountryCode, base.phoneCountryCode),
  };
}

/**
 * @param {unknown} value
 * @param {string} fallback
 */
function pickString(value, fallback) {
  if (value == null) return fallback;
  const s = String(value).trim();
  return s !== '' ? s : fallback;
}

/**
 * Map GET/POST /tenants/:id/configuration payload → TenantDefaultValues.
 * Extra API fields are ignored until UI needs them.
 *
 * @param {Record<string, unknown>|null|undefined} config
 * @returns {Partial<TenantDefaultValues>}
 */
export function mapConfigurationToTenantDefaults(config) {
  if (!config || typeof config !== 'object') return {};

  const currencyCode = pickString(
    config.defaultCurrencyCode ?? config.currencyCode,
    '',
  );
  const countryCode = pickString(
    config.defaultMobileCountryIso2 ??
      config.defaultTaxCountryCode ??
      config.countryCode,
    '',
  );
  const phoneCountryCode = pickString(
    config.defaultWhatsappCountryCode ??
      config.defaultCountryCode ??
      config.phoneCountryCode,
    '',
  );

  /** @type {Partial<TenantDefaultValues>} */
  const mapped = {};
  if (currencyCode) mapped.currencyCode = currencyCode.toUpperCase();
  if (countryCode) mapped.countryCode = countryCode.toUpperCase();
  if (phoneCountryCode) mapped.phoneCountryCode = phoneCountryCode.replace(/^\+/, '');

  return mapped;
}

/**
 * @typedef {Object} TenantDefaultsState
 * @property {number|null} tenantId
 * @property {TenantDefaultValues} defaults
 * @property {TenantDefaultsSource} source
 * @property {boolean} isHydrated
 * @property {(tenantId: unknown) => TenantDefaultValues} hydrateForTenant
 * @property {(partial: Partial<TenantDefaultValues>) => void} setDefaults
 * @property {(tenantId: unknown, config: Record<string, unknown>|null|undefined) => TenantDefaultValues} setFromApiConfiguration
 * @property {() => void} clearDefaults
 * @property {() => TenantDefaultValues} getDefaults
 */

/** @type {import('zustand').UseBoundStore<import('zustand').StoreApi<TenantDefaultsState>>} */
export const useTenantDefaultsStore = create((set, get) => ({
  tenantId: null,
  defaults: { ...GLOBAL_TENANT_DEFAULTS },
  source: /** @type {TenantDefaultsSource} */ ('idle'),
  isHydrated: false,

  /**
   * Load static defaults for a tenant into the store (no-op if already hydrated for same id from API).
   * @param {unknown} tenantId
   * @returns {TenantDefaultValues}
   */
  hydrateForTenant(tenantId) {
    const id = normalizeTenantId(tenantId);
    const state = get();

    if (id != null && state.tenantId === id && state.isHydrated && state.source === 'api') {
      return state.defaults;
    }

    if (id != null && state.tenantId === id && state.isHydrated && state.source === 'static') {
      return state.defaults;
    }

    const defaults = resolveStaticTenantDefaults(id);
    set({
      tenantId: id,
      defaults,
      source: 'static',
      isHydrated: true,
    });
    return defaults;
  },

  /**
   * Patch current defaults in memory (e.g. after a partial form edit).
   * @param {Partial<TenantDefaultValues>} partial
   */
  setDefaults(partial) {
    const state = get();
    set({
      defaults: mergeDefaults(partial, state.defaults),
      source: state.source === 'idle' ? 'static' : state.source,
      isHydrated: true,
    });
  },

  /**
   * Replace defaults from tenant configuration API response.
   * @param {unknown} tenantId
   * @param {Record<string, unknown>|null|undefined} config
   * @returns {TenantDefaultValues}
   */
  setFromApiConfiguration(tenantId, config) {
    const id = normalizeTenantId(tenantId);
    const base = resolveStaticTenantDefaults(id);
    const mapped = mapConfigurationToTenantDefaults(config);
    const defaults = mergeDefaults(mapped, base);

    set({
      tenantId: id,
      defaults,
      source: 'api',
      isHydrated: true,
    });

    return defaults;
  },

  clearDefaults() {
    set({
      tenantId: null,
      defaults: { ...GLOBAL_TENANT_DEFAULTS },
      source: 'idle',
      isHydrated: false,
    });
  },

  /** Snapshot of current defaults (always a plain object copy). */
  getDefaults() {
    return { ...get().defaults };
  },
}));

/**
 * React hook: subscribe to defaults for the session tenant (auto-hydrates static fallback).
 * @returns {TenantDefaultValues}
 */
export function useTenantDefaults() {
  const defaults = useTenantDefaultsStore((s) => s.defaults);
  const sessionTenantId = getStoredBusiness()?.id;

  useEffect(() => {
    const id = normalizeTenantId(sessionTenantId);
    if (id == null) return;
    const state = useTenantDefaultsStore.getState();
    if (state.tenantId !== id || !state.isHydrated) {
      state.hydrateForTenant(id);
    }
  }, [sessionTenantId]);

  return defaults;
}

/**
 * React hook: subscribe to one default key.
 * @param {keyof TenantDefaultValues} key
 * @returns {string}
 */
export function useTenantDefault(key) {
  const value = useTenantDefaultsStore((s) => s.defaults[key]);
  const sessionTenantId = getStoredBusiness()?.id;

  useEffect(() => {
    const id = normalizeTenantId(sessionTenantId);
    if (id == null) return;
    const state = useTenantDefaultsStore.getState();
    if (state.tenantId !== id || !state.isHydrated) {
      state.hydrateForTenant(id);
    }
  }, [sessionTenantId]);

  return value;
}

/**
 * Non-React access (services, utils). Ensures static hydration for the given tenant.
 * @param {unknown} [tenantId]
 * @returns {TenantDefaultValues}
 */
export function readTenantDefaults(tenantId) {
  const id = normalizeTenantId(tenantId ?? getStoredBusiness()?.id);
  const state = useTenantDefaultsStore.getState();

  if (id != null) {
    if (state.tenantId === id && state.isHydrated) {
      return state.getDefaults();
    }
    return state.hydrateForTenant(id);
  }

  if (state.isHydrated) {
    return state.getDefaults();
  }

  return { ...GLOBAL_TENANT_DEFAULTS };
}

/**
 * Load GET /tenants/:id/configuration into Zustand once per tenant session.
 * Safe to call from dashboard layout; keeps static hydration if the API fails.
 * @returns {Promise<TenantDefaultValues>}
 */
export async function ensureTenantConfigurationLoaded() {
  const id = normalizeTenantId(getStoredBusiness()?.id);
  if (id == null) {
    return { ...GLOBAL_TENANT_DEFAULTS };
  }

  const state = useTenantDefaultsStore.getState();
  if (state.tenantId === id && state.isHydrated && state.source === 'api') {
    return state.getDefaults();
  }

  state.hydrateForTenant(id);

  try {
    const { default: tenantService } = await import('../services/tenantService.js');
    const res = await tenantService.getTenantConfiguration(id);
    const configData = res?.data ?? res;
    return useTenantDefaultsStore.getState().setFromApiConfiguration(id, configData);
  } catch (error) {
    console.warn('Tenant configuration load skipped; using hydrated defaults.', error?.message || error);
    return useTenantDefaultsStore.getState().getDefaults();
  }
}
