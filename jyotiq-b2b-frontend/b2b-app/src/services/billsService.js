/**
 * Tenant bills & bill payment APIs.
 * GET  /pricing/tenant/:tenantId/bills
 * GET  /pricing/bills/:billId
 * POST /pricing/bills/billPayment { tenantId, billId, redirectUrl? }
 */

import { handleAuthError } from './authService.js';
import { getAuthItem, getStoredBusiness } from '../utils/authSessionStorage.js';
import { getB2bApiBaseUrl } from '../utils/b2bApiBaseUrl.js';
import {
  normalizeBillDetail,
  normalizeTenantBillsResponse,
} from '../utils/billDisplay.js';
import {
  buildAddonPaymentReturnUrl,
  resolveGatewayPaymentUrl,
} from './paymentCollectionService.js';

const API_BASE_URL = getB2bApiBaseUrl();

function assertApiSuccess(data, fallbackMessage) {
  const isSuccess =
    data?.responseCode === '00' ||
    data?.responseCode === 0 ||
    data?.status === true;

  if (!data || !isSuccess) {
    throw new Error(data?.responseMessage || data?.message || fallbackMessage);
  }
}

/**
 * @param {number|string} [tenantId]
 * @returns {Promise<Array<object>>}
 */
export async function fetchTenantBills(tenantId) {
  const resolvedId = tenantId ?? getStoredBusiness()?.id;
  if (!resolvedId) {
    throw new Error('Please complete your business profile setup first.');
  }

  const token = getAuthItem('accessToken');
  const url = `${API_BASE_URL}/pricing/tenant/${resolvedId}/bills`;

  console.log('🚀 Request: GET /pricing/tenant/:tenantId/bills', { tenantId: resolvedId });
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
  console.log('📥 Response: GET /pricing/tenant/:tenantId/bills', data);
  assertApiSuccess(data, 'Failed to load bills.');

  return normalizeTenantBillsResponse(data.data);
}

/**
 * @param {number|string} billId
 * @returns {Promise<ReturnType<typeof normalizeBillDetail>|null>}
 */
export async function fetchBillById(billId) {
  if (billId == null || billId === '') {
    throw new Error('Bill ID is required.');
  }

  const token = getAuthItem('accessToken');
  const url = `${API_BASE_URL}/pricing/bills/${billId}`;

  console.log('🚀 Request: GET /pricing/bills/:billId', { billId });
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
  console.log('📥 Response: GET /pricing/bills/:billId', data);
  assertApiSuccess(data, 'Failed to load bill details.');

  return normalizeBillDetail(data.data);
}

/**
 * @param {{ tenantId?: number|string, billId: number|string, redirectUrl?: string }} params
 * @returns {Promise<{ paymentUrl: string, response: object }>}
 */
export async function initiateBillPayment({ tenantId, billId, redirectUrl }) {
  const resolvedTenantId = tenantId ?? getStoredBusiness()?.id;
  if (!resolvedTenantId) {
    throw new Error('Please complete your business profile setup first.');
  }
  if (billId == null || billId === '') {
    throw new Error('Bill ID is required.');
  }

  const token = getAuthItem('accessToken');
  const postPaymentRedirectUrl =
    redirectUrl || buildAddonPaymentReturnUrl('/dashboard/billing');

  const payload = {
    tenantId: Number(resolvedTenantId),
    billId: Number(billId),
    redirectUrl: postPaymentRedirectUrl,
  };

  console.log('🚀 Request: POST /pricing/bills/billPayment', payload);
  const response = await fetch(`${API_BASE_URL}/pricing/bills/billPayment`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (handleAuthError(response)) {
    throw new Error('Session expired. Please sign in again.');
  }

  const data = await response.json();
  console.log('📥 Response: POST /pricing/bills/billPayment', data);
  assertApiSuccess(data, 'Failed to start bill payment.');

  const paymentUrl = resolveGatewayPaymentUrl(data.data, postPaymentRedirectUrl);
  if (!paymentUrl) {
    throw new Error('Payment URL was not provided. Please try again or contact support.');
  }

  return { paymentUrl, response: data };
}

export default { fetchTenantBills, fetchBillById, initiateBillPayment };
