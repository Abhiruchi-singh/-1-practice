/**
 * Prmoto Subscription service access check.
 * POST /v1.0/checkServiceAccess { userid, serviceCode, requestedQty }
 */

import { getStoredUser } from '../utils/authSessionStorage.js';
import { getPrmotoSubscriptionApiBase } from '../config/apiEndpoints.js';

const SUBSCRIPTION_API_BASE = getPrmotoSubscriptionApiBase();

function getPrmotoAuth() {
  const user = getStoredUser();
  return {
    token: user?.prmoto_access_token || null,
    userid: user?.prmoto_id || null,
  };
}

/**
 * @param {{ serviceCode: string, requestedQty?: string|number, userid?: string }} params
 * @returns {Promise<object|null>} Normalized `data` payload from API
 */
export async function checkServiceAccess({ serviceCode, requestedQty = '1', userid } = {}) {
  const { token, userid: storedUserid } = getPrmotoAuth();
  const resolvedUserid = userid ?? storedUserid;

  if (!resolvedUserid) {
    throw new Error('Prmoto user ID not available. Please sign in again.');
  }
  if (!token) {
    throw new Error('Prmoto access token not available. Please sign in again.');
  }
  if (!serviceCode) {
    throw new Error('Service code is required.');
  }

  const payload = {
    userid: String(resolvedUserid),
    serviceCode: String(serviceCode),
    requestedQty: String(requestedQty ?? '1'),
  };

  const url = `${SUBSCRIPTION_API_BASE}/v1.0/checkServiceAccess`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Service access check failed (${response.status}).`);
  }

  const json = await response.json();
  const isSuccess =
    json?.responseCode === '00' ||
    json?.responseCode === 0 ||
    json?.status === true;

  if (!isSuccess) {
    throw new Error(json?.responseMessage || json?.message || 'Failed to check service access.');
  }

  return json.data ?? null;
}

/**
 * Billing preview for launching one WhatsApp campaign to N recipients.
 * @param {number} recipientCount
 */
export async function checkCampaignLaunchBilling(recipientCount) {
  const qty = Math.max(0, Number(recipientCount) || 0);

  const [campaigns, messages] = await Promise.all([
    checkServiceAccess({ serviceCode: 'campaigns', requestedQty: '1' }),
    qty > 0
      ? checkServiceAccess({ serviceCode: 'messages', requestedQty: String(qty) })
      : Promise.resolve(null),
  ]);

  return { campaigns, messages, recipientCount: qty };
}

export default { checkServiceAccess, checkCampaignLaunchBilling };
