/**
 * Billing & effective entitlements API.
 * GET /entitlements/tenants/:tenantId/effective
 * GET /pricing/billing-data/:tenantId
 */

import { handleAuthError } from './authService.js';
import tenantService from './tenantService.js';
import { getAuthItem, getStoredBusiness } from '../utils/authSessionStorage.js';
import { getB2bApiBaseUrl } from '../utils/b2bApiBaseUrl.js';
import { normalizeBillingDataResponse } from '../utils/billingDisplay.js';

const API_BASE_URL = getB2bApiBaseUrl();

/** True when tenant exists but has no active subscription (API code 04 / known messages). */
export function isNoActiveSubscriptionResponse(response) {
  if (!response) return false;
  const code = response.responseCode;
  if (code === '04' || code === 4) return true;
  const msg = String(response.responseMessage ?? response.message ?? '').toLowerCase();
  return (
    msg.includes('active subscription not found') ||
    msg.includes('no active subscription') ||
    msg.includes('subscription not found')
  );
}

/**
 * @param {number|string} [tenantId]
 * @returns {Promise<{ subscription: object|null, entitlements: Array, noActiveSubscription?: boolean }>}
 */
export async function fetchEffectiveBilling(tenantId) {
  const resolvedId = tenantId ?? getStoredBusiness()?.id;
  if (!resolvedId) {
    throw new Error('Please complete your business profile setup first.');
  }

  const response = await tenantService.getEffectiveEntitlements(resolvedId);

  if (isNoActiveSubscriptionResponse(response)) {
    return {
      subscription: null,
      entitlements: [],
      noActiveSubscription: true,
    };
  }

  if (!response || response.responseCode !== '00') {
    throw new Error(response?.responseMessage || 'Failed to load billing information.');
  }

  return {
    subscription: response.data?.subscription ?? null,
    entitlements: Array.isArray(response.data?.entitlements) ? response.data.entitlements : [],
    noActiveSubscription: false,
  };
}

/**
 * @param {number|string} [tenantId]
 * @returns {Promise<{ totalBillAmount: number, billItems: Array }>}
 */
export async function fetchBillingData(tenantId) {
  const resolvedId = tenantId ?? getStoredBusiness()?.id;
  if (!resolvedId) {
    throw new Error('Please complete your business profile setup first.');
  }

  const token = getAuthItem('accessToken');
  const url = `${API_BASE_URL}/pricing/billing-data/${resolvedId}`;

  console.log('🚀 Request: GET /pricing/billing-data/:tenantId', { tenantId: resolvedId });
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  if (handleAuthError(response)) {
    throw new Error('Session expired. Please sign in again.');
  }

  const data = await response.json();
  console.log('📥 Response: GET /pricing/billing-data/:tenantId', data);

  if (!data || data.responseCode !== '00') {
    throw new Error(data?.responseMessage || 'Failed to load pending charges.');
  }

  return normalizeBillingDataResponse(data.data);
}

export default { fetchEffectiveBilling, fetchBillingData };
