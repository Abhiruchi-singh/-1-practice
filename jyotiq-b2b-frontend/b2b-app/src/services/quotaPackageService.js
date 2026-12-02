/**
 * Quota package add-ons for subscriptions.
 * GET  /addons/subscriptions/:subscriptionId/quota-packages
 * POST /subscriptions/:subscriptionId/buy-quota-package-addons
 */

import { handleAuthError } from './authService';
import { getAuthItem, getStoredBusiness } from '../utils/authSessionStorage.js';
import { getB2bApiBaseUrl } from '../utils/b2bApiBaseUrl.js';

const API_BASE_URL = getB2bApiBaseUrl();

/**
 * @param {number|string} subscriptionId
 */
export async function getQuotaPackages(subscriptionId) {
  if (subscriptionId == null || subscriptionId === '') {
    throw new Error('Subscription ID is required.');
  }

  const token = getAuthItem('accessToken');
  const url = `${API_BASE_URL}/addons/subscriptions/${subscriptionId}/quota-packages`;

  console.log(`🚀 Request: GET ${url}`);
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

  const json = await response.json();
  console.log('📥 Response: quota-packages', json);

  if (json.responseCode !== '00') {
    throw new Error(json.responseMessage || 'Failed to load quota packages.');
  }

  return json;
}

/**
 * @param {number|string} subscriptionId
 * @param {{ tenantId: number|string, subscriptionId: number|string, packageId: number|string, redirectUrl: string }} payload
 */
export async function buyQuotaPackage(subscriptionId, payload) {
  if (subscriptionId == null || subscriptionId === '') {
    throw new Error('Subscription ID is required.');
  }

  const token = getAuthItem('accessToken');
  const url = `${API_BASE_URL}/subscriptions/${subscriptionId}/buy-quota-package-addons`;

  const body = {
    tenantId: Number(payload.tenantId ?? getStoredBusiness()?.id),
    subscriptionId: Number(payload.subscriptionId ?? subscriptionId),
    packageId: Number(payload.packageId),
    redirectUrl: payload.redirectUrl,
  };

  console.log(`🚀 Request: POST ${url}`, body);
  const response = await fetch(url, {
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

  const json = await response.json();
  console.log('📥 Response: buy-quota-package-addons', json);

  if (json.responseCode !== '00') {
    throw new Error(json.responseMessage || 'Failed to initialize quota package purchase.');
  }

  return json;
}

export default { getQuotaPackages, buyQuotaPackage };
