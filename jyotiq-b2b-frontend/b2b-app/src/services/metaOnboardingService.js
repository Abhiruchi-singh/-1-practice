/**
 * Meta onboarding API — save/update and fetch tenant Meta setup details.
 * POST /onboarding/meta
 * GET  /onboarding/meta/:tenantId
 */

import { handleAuthError } from './authService.js';
import { getAuthItem, getStoredBusiness } from '../utils/authSessionStorage.js';
import { getB2bApiBaseUrl } from '../utils/b2bApiBaseUrl.js';
import {
  mapFormToMetaPayload,
  normalizeMetaOnboarding,
} from '../utils/metaOnboardingMapper.js';

const API_BASE_URL = getB2bApiBaseUrl();

function resolveTenantId(tenantId) {
  const resolved = tenantId ?? getStoredBusiness()?.id;
  if (!resolved) {
    throw new Error('Please complete your business profile setup first.');
  }
  return Number(resolved);
}

/**
 * @param {number|string} [tenantId]
 * @returns {Promise<object|null>} Normalized onboarding record or null if not found
 */
export async function fetchMetaOnboarding(tenantId) {
  const resolvedId = resolveTenantId(tenantId);
  const token = getAuthItem('accessToken');

  const response = await fetch(`${API_BASE_URL}/onboarding/meta/${resolvedId}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (handleAuthError(response)) return null;

  const data = await response.json();

  if (data.responseCode === '00') {
    return normalizeMetaOnboarding(data.data);
  }

  if (data.responseCode === '04' || response.status === 404) {
    return null;
  }

  throw new Error(data.responseMessage || 'Failed to load Meta onboarding details.');
}

/**
 * @param {object} formOrPayload
 * @returns {Promise<object>} Normalized saved record
 */
export async function saveMetaOnboarding(formOrPayload) {
  const tenantId = resolveTenantId(formOrPayload?.tenantId);
  const token = getAuthItem('accessToken');
  const body = mapFormToMetaPayload(formOrPayload, tenantId);

  const response = await fetch(`${API_BASE_URL}/onboarding/meta`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  if (handleAuthError(response)) {
    throw new Error('Session expired. Please sign in again.');
  }

  const data = await response.json();

  if (data.responseCode === '00') {
    return normalizeMetaOnboarding(data.data) ?? { ...body, onboardingStatus: 'PENDING' };
  }

  throw new Error(data.responseMessage || 'Failed to save Meta onboarding details.');
}

export default { fetchMetaOnboarding, saveMetaOnboarding };
