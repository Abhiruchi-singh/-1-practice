/**
 * Invoices API.
 * POST /invoices/list { tenantId }
 */

import { handleAuthError } from './authService.js';
import { getAuthItem, getStoredBusiness } from '../utils/authSessionStorage.js';
import { getB2bApiBaseUrl } from '../utils/b2bApiBaseUrl.js';
import { normalizeInvoiceListResponse } from '../utils/invoiceDisplay.js';

const API_BASE_URL = getB2bApiBaseUrl();

/**
 * @param {number|string} [tenantId]
 * @returns {Promise<Array<import('../utils/invoiceDisplay.js').NormalizedInvoice>>}
 */
export async function fetchInvoicesList(tenantId) {
  const resolvedId = tenantId ?? getStoredBusiness()?.id;
  if (!resolvedId) {
    throw new Error('Please complete your business profile setup first.');
  }

  const token = getAuthItem('accessToken');
  const payload = { tenantId: Number(resolvedId) };

  console.log('🚀 Request: POST /invoices/list', payload);
  const response = await fetch(`${API_BASE_URL}/invoices/list`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (handleAuthError(response)) return [];

  const data = await response.json();
  console.log('📥 Response: POST /invoices/list', data);

  const isSuccess =
    data?.status === true ||
    data?.responseCode === '00' ||
    data?.responseCode === 0;

  if (!data || !isSuccess) {
    throw new Error(data?.responseMessage || data?.message || 'Failed to load invoices.');
  }

  return normalizeInvoiceListResponse(data.data);
}

export default { fetchInvoicesList };
