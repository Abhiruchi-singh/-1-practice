/**
 * Resolve tenant/business profile from session or GET /tenants/my.
 */

import tenantService from '../services/tenantService.js';
import { getStoredBusiness, getStoredUser, setAuthItem } from './authSessionStorage.js';

export const MISSING_BUSINESS_PROFILE_MESSAGE =
  'Please complete your business profile setup first.';

/** @param {unknown} data - `data` field from GET /tenants/my */
export function pickTenantFromMyResponse(data) {
  if (data == null) return null;
  if (Array.isArray(data)) {
    const first = data[0];
    return first && first.id != null ? first : null;
  }
  return data && typeof data === 'object' && data.id != null ? data : null;
}

let missingProfileCached = false;
/** @type {Promise<{ status: string, business?: object, message?: string }>|null} */
let inFlightResolve = null;

/** Call after POST /tenants succeeds so the next resolve hits session, not the API. */
export function invalidateBusinessProfileCache() {
  missingProfileCached = false;
  inFlightResolve = null;
}

/**
 * @param {{ forceRefresh?: boolean }} [options]
 * @returns {Promise<
 *   | { status: 'ready', business: object }
 *   | { status: 'missing' }
 *   | { status: 'error', message: string }
 * >}
 */
export async function resolveBusinessProfile(options = {}) {
  const { forceRefresh = false } = options;

  const stored = getStoredBusiness();
  if (stored?.id != null) {
    missingProfileCached = false;
    return { status: 'ready', business: stored };
  }

  if (!forceRefresh && missingProfileCached) {
    return { status: 'missing' };
  }

  if (!forceRefresh && inFlightResolve) {
    return inFlightResolve;
  }

  inFlightResolve = (async () => {
    try {
      const res = await tenantService.getBusinessAccount();
      if (res?.responseCode !== '00') {
        return {
          status: 'error',
          message: res?.responseMessage || 'Failed to load business profile.',
        };
      }

      const tenant = pickTenantFromMyResponse(res.data);
      if (tenant?.id != null) {
        missingProfileCached = false;
        setAuthItem('business', JSON.stringify(tenant));
        return { status: 'ready', business: tenant };
      }

      missingProfileCached = true;
      return { status: 'missing' };
    } catch (err) {
      return {
        status: 'error',
        message: err?.message || 'Failed to load business profile.',
      };
    } finally {
      inFlightResolve = null;
    }
  })();

  return inFlightResolve;
}

/** Default tenant form values (email/mobile from logged-in user). */
export function getDefaultTenantFormValues() {
  const user = getStoredUser();
  return {
    tenantCode: '',
    tenantName: '',
    legalName: '',
    email: user?.email || '',
    mobile: user?.mobile || '',
  };
}
