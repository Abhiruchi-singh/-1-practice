/**
 * Pricing access check API.
 * POST /pricing/check-access { tenantId, serviceCode, requestedQuantity }
 */

import { handleAuthError } from './authService';
import { getAuthItem, getStoredBusiness } from '../utils/authSessionStorage.js';
import { getB2bApiBaseUrl } from '../utils/b2bApiBaseUrl.js';

const API_BASE_URL = getB2bApiBaseUrl();

/**
 * @param {{ tenantId?: number|string, serviceCode: string, requestedQuantity?: number }} params
 * @returns {Promise<{
 *   allowed: boolean,
 *   withinQuota: boolean,
 *   responseCode: string,
 *   responseMessage: string,
 *   effectiveLimit: number|null,
 *   currentUsage: number,
 *   requestedQuantity: number,
 *   quota: object|null,
 *   overageUnits: number,
 *   overageCost: number,
 *   breakdown: Array<object>,
 * }>}
 */
export async function checkPricingAccess({
  tenantId,
  serviceCode,
  requestedQuantity = 1,
} = {}) {
  const resolvedTenantId = tenantId ?? getStoredBusiness()?.id;
  if (!resolvedTenantId) {
    throw new Error('Tenant ID not found. Please re-login.');
  }
  if (!serviceCode) {
    throw new Error('Service code is required.');
  }

  const token = getAuthItem('accessToken');
  const payload = {
    tenantId: Number(resolvedTenantId),
    serviceCode: String(serviceCode),
    requestedQuantity: Math.max(1, Number(requestedQuantity) || 1),
  };

  console.log('🚀 Request: POST /pricing/check-access', payload);
  const response = await fetch(`${API_BASE_URL}/pricing/check-access`, {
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

  const json = await response.json();
  console.log('📥 Response: POST /pricing/check-access', json);

  const quota = json.data?.quota ?? null;
  const effectiveLimit =
    quota?.effective_limit ??
    json.data?.effectiveLimit ??
    json.data?.effective_limit ??
    null;
  const currentUsage =
    quota?.current_usage ??
    json.data?.currentUsage ??
    json.data?.current_usage ??
    0;

  const allowed =
    json.responseCode === '00' && json.data?.allowed !== false;

  return {
    allowed,
    withinQuota: json.data?.withinQuota ?? allowed,
    responseCode: json.responseCode,
    responseMessage: json.responseMessage || '',
    effectiveLimit: effectiveLimit == null ? null : Number(effectiveLimit),
    currentUsage: Number(currentUsage) || 0,
    requestedQuantity: payload.requestedQuantity,
    quota,
    overageUnits: Number(json.data?.overageUnits ?? 0),
    overageCost: Number(json.data?.overageCost ?? 0),
    breakdown: Array.isArray(json.data?.breakdown) ? json.data.breakdown : [],
  };
}

/**
 * Module add-on pricing for locked-module purchase modals.
 * POST /pricing/modules/details { moduleId, subscriptionId }
 *
 * @param {{ moduleId: number|string, subscriptionId: number|string }} params
 * @returns {Promise<{
 *   responseCode: string,
 *   responseMessage: string,
 *   id: number,
 *   productId: number,
 *   moduleCode: string,
 *   moduleName: string,
 *   baseAmount: string,
 *   currencyCode: string,
 *   taxName: string,
 *   taxPercentage: string,
 *   taxAmount: string,
 *   totalAmount: string,
 *   countryCode: string,
 *   status: string,
 * }>}
 */
export async function getModulePricingDetails({ moduleId, subscriptionId } = {}) {
  if (moduleId == null || moduleId === '') {
    throw new Error('Module ID is required.');
  }
  if (subscriptionId == null || subscriptionId === '') {
    throw new Error('Subscription ID is required.');
  }

  const token = getAuthItem('accessToken');
  const payload = {
    moduleId: String(moduleId),
    subscriptionId: String(subscriptionId),
  };

  console.log('🚀 Request: POST /pricing/modules/details', payload);
  const response = await fetch(`${API_BASE_URL}/pricing/modules/details`, {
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

  const json = await response.json();
  console.log('📥 Response: POST /pricing/modules/details', json);

  if (json.responseCode !== '00' || !json.data) {
    throw new Error(json.responseMessage || 'Failed to load module pricing.');
  }

  const data = json.data;
  return {
    responseCode: json.responseCode,
    responseMessage: json.responseMessage || '',
    id: data.id,
    productId: data.product_id ?? data.productId,
    moduleCode: data.module_code ?? data.moduleCode,
    moduleName: data.module_name ?? data.moduleName,
    baseAmount: data.base_amount ?? data.baseAmount,
    currencyCode: data.currency_code ?? data.currencyCode ?? 'INR',
    taxName: data.tax_name ?? data.taxName ?? 'Tax',
    taxPercentage: data.tax_percentage ?? data.taxPercentage,
    taxAmount: data.tax_amount ?? data.taxAmount,
    totalAmount: data.total_amount ?? data.totalAmount,
    countryCode: data.country_code ?? data.countryCode,
    status: data.status,
  };
}

/**
 * Feature add-on pricing for locked-feature purchase modals.
 * POST /pricing/features/details { featureId, subscriptionId }
 *
 * @param {{ featureId: number|string, subscriptionId: number|string }} params
 */
export async function getFeaturePricingDetails({ featureId, subscriptionId } = {}) {
  if (featureId == null || featureId === '') {
    throw new Error('Feature ID is required.');
  }
  if (subscriptionId == null || subscriptionId === '') {
    throw new Error('Subscription ID is required.');
  }

  const token = getAuthItem('accessToken');
  const payload = {
    featureId: String(featureId),
    subscriptionId: String(subscriptionId),
  };

  console.log('🚀 Request: POST /pricing/features/details', payload);
  const response = await fetch(`${API_BASE_URL}/pricing/features/details`, {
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

  const json = await response.json();
  console.log('📥 Response: POST /pricing/features/details', json);

  if (json.responseCode !== '00' || !json.data) {
    throw new Error(json.responseMessage || 'Failed to load feature pricing.');
  }

  const data = json.data;
  const featureName = data.feature_name ?? data.featureName;
  return {
    responseCode: json.responseCode,
    responseMessage: json.responseMessage || '',
    id: data.id,
    productId: data.product_id ?? data.productId,
    moduleId: data.module_id ?? data.moduleId,
    featureCode: data.feature_code ?? data.featureCode,
    featureName,
    moduleName: featureName,
    baseAmount: data.base_amount ?? data.baseAmount,
    currencyCode: data.currency_code ?? data.currencyCode ?? 'INR',
    taxName: data.tax_name ?? data.taxName ?? 'Tax',
    taxPercentage: data.tax_percentage ?? data.taxPercentage,
    taxAmount: data.tax_amount ?? data.taxAmount,
    totalAmount: data.total_amount ?? data.totalAmount,
    countryCode: data.country_code ?? data.countryCode,
    status: data.status,
  };
}

/**
 * Plan × module × feature comparison matrix for the public pricing compare section.
 * GET /pricing/plan-matrix
 *
 * @returns {Promise<{ modules: Array }>}
 */
export async function getPlanMatrix() {
  console.log('🚀 Request: GET /pricing/plan-matrix');
  const response = await fetch(`${API_BASE_URL}/pricing/plan-matrix`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  const json = await response.json();
  console.log('📥 Response: GET /pricing/plan-matrix', json);

  if (!response.ok || json.responseCode !== '00' || !json.data) {
    throw new Error(json?.responseMessage || 'Failed to load plan comparison matrix.');
  }

  return {
    modules: Array.isArray(json.data.modules) ? json.data.modules : [],
  };
}

export default {
  checkPricingAccess,
  getModulePricingDetails,
  getFeaturePricingDetails,
  getPlanMatrix,
};
