/**
 * Jyotiq B2B usage summary API.
 * GET /pricing/usage?tenantId=:tenantId
 */

import { handleAuthError } from './authService.js';
import { getAuthItem, getStoredBusiness } from '../utils/authSessionStorage.js';
import { getB2bApiBaseUrl } from '../utils/b2bApiBaseUrl.js';
import { normalizeUsageSummaryResponse } from '../utils/usageSummaryDisplay.js';

const API_BASE_URL = getB2bApiBaseUrl();

/**
 * @param {number|string} [tenantId]
 * @returns {Promise<{ plan: object|null, services: Array, totalOverageCost: number }>}
 */
export async function fetchUsageSummary(tenantId) {
  const resolvedId = tenantId ?? getStoredBusiness()?.id;
  if (!resolvedId) {
    throw new Error('Please complete your business profile setup first.');
  }

  const token = getAuthItem('accessToken');
  if (!token) {
    throw new Error('Access token not available. Please sign in again.');
  }

  const url = `${API_BASE_URL}/pricing/usage?tenantId=${encodeURIComponent(resolvedId)}`;

  console.log('🚀 Request: GET /pricing/usage', { tenantId: resolvedId });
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

  if (!response.ok) {
    throw new Error(`Usage summary request failed (${response.status}).`);
  }

  const data = await response.json();
  console.log('📥 Response: GET /pricing/usage', data);

  const isSuccess =
    data?.responseCode === '00' ||
    data?.responseCode === 0 ||
    data?.status === true;

  if (!isSuccess) {
    throw new Error(data?.responseMessage || data?.message || 'Failed to load usage summary.');
  }

  return normalizeUsageSummaryResponse(data.data);
}

export default { fetchUsageSummary };
