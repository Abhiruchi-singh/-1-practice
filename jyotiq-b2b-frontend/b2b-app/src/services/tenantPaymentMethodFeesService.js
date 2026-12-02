/**
 * Tenant payment-method fees (product-catalog).
 * GET    /tenant-payment-method-fees/:tenantId
 * POST   /tenant-payment-method-fees
 * DELETE /tenant-payment-method-fees/:tenantId/:paymentMethod
 */

import { getAuthItem } from '../utils/authSessionStorage.js';
import { getProductCatalogBaseUrl } from '../utils/productCatalogBaseUrl.js';

export const PAYMENT_METHOD_FEE_TYPES = ['PERCENTAGE', 'FIXED'];
export const PAYMENT_METHOD_FEE_STATUSES = ['ACTIVE', 'INACTIVE'];

export const PAYMENT_METHOD_FEE_METHODS = [
  'CASH',
  'QR',
  'ONLINE',
  'PAYMENT_GATEWAY',
  'CREDIT_CARD',
  'DEBIT_CARD',
];

function getAccessToken() {
  let raw = getAuthItem('accessToken');
  if (!raw) return null;
  raw = String(raw).trim();
  if (raw.startsWith('"') && raw.endsWith('"')) {
    try {
      raw = JSON.parse(raw);
    } catch {
      /* keep raw */
    }
  }
  if (String(raw).toLowerCase().startsWith('bearer ')) {
    return String(raw).slice(7).trim();
  }
  return String(raw);
}

function getAuthHeaders() {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  const token = getAccessToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function parseResponse(response) {
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!response.ok) {
    const msg =
      (data && (data.debugMessage || data.responseMessage || data.message || data.error)) ||
      `Request failed (${response.status})`;
    throw new Error(msg);
  }

  if (data?.responseCode != null && String(data.responseCode) !== '00') {
    throw new Error(
      data.debugMessage || data.responseMessage || data.message || 'Request failed',
    );
  }

  return data ?? { ok: true };
}

function normalizeTenantId(tenantId) {
  const n = Number(tenantId);
  if (!Number.isInteger(n) || n <= 0) {
    throw new Error('Valid tenant id is required.');
  }
  return n;
}

function normalizePaymentMethod(paymentMethod) {
  const key = String(paymentMethod || '').trim().toUpperCase();
  if (!PAYMENT_METHOD_FEE_METHODS.includes(key)) {
    throw new Error(`Invalid payment method: ${paymentMethod || ''}`);
  }
  return key;
}

function normalizeFeeType(feeType) {
  const key = String(feeType || '').trim().toUpperCase();
  if (!PAYMENT_METHOD_FEE_TYPES.includes(key)) {
    throw new Error(`Invalid fee type: ${feeType || ''}`);
  }
  return key;
}

function normalizeFeeStatus(status) {
  const key = String(status || 'ACTIVE').trim().toUpperCase();
  if (!PAYMENT_METHOD_FEE_STATUSES.includes(key)) {
    throw new Error(`Invalid fee status: ${status || ''}`);
  }
  return key;
}

function normalizeFeeValue(feeValue) {
  const n = Number(feeValue);
  if (!Number.isFinite(n) || n < 0) {
    throw new Error('Fee value must be a non-negative number.');
  }
  return n;
}

/** Normalize a single fee row from API. */
export function normalizePaymentMethodFee(row) {
  if (!row || typeof row !== 'object') return null;
  const paymentMethod = String(
    row.paymentMethod ?? row.payment_method ?? '',
  )
    .trim()
    .toUpperCase();
  if (!paymentMethod) return null;

  const feeType = String(row.feeType ?? row.fee_type ?? 'PERCENTAGE')
    .trim()
    .toUpperCase();
  const status = String(row.status ?? 'ACTIVE')
    .trim()
    .toUpperCase();
  const feeValueRaw = row.feeValue ?? row.fee_value ?? 0;
  const feeValue = Number(feeValueRaw);

  return {
    tenantId: Number(row.tenantId ?? row.tenant_id) || null,
    paymentMethod,
    feeType: PAYMENT_METHOD_FEE_TYPES.includes(feeType) ? feeType : 'PERCENTAGE',
    feeValue: Number.isFinite(feeValue) ? feeValue : 0,
    status: PAYMENT_METHOD_FEE_STATUSES.includes(status) ? status : 'ACTIVE',
    raw: row,
  };
}

function extractFeeList(payload) {
  const root = payload?.data ?? payload;
  if (Array.isArray(root)) return root;
  if (!root || typeof root !== 'object') return [];
  if (Array.isArray(root.fees)) return root.fees;
  if (Array.isArray(root.items)) return root.items;
  if (Array.isArray(root.records)) return root.records;
  if (Array.isArray(root.list)) return root.list;
  return [];
}

/**
 * @param {number|string} tenantId
 * @returns {Promise<object[]>} normalized fee rows
 */
export async function listTenantPaymentMethodFees(tenantId) {
  const id = normalizeTenantId(tenantId);
  const url = `${getProductCatalogBaseUrl()}/tenant-payment-method-fees/${id}`;
  const response = await fetch(url, {
    method: 'GET',
    cache: 'no-store',
    headers: getAuthHeaders(),
  });

  // No fees configured yet — treat as empty list.
  if (response.status === 404) {
    return [];
  }

  const data = await parseResponse(response);
  return extractFeeList(data)
    .map(normalizePaymentMethodFee)
    .filter(Boolean);
}

/**
 * Create or update a payment-method fee.
 * @param {{
 *   tenantId: number|string,
 *   paymentMethod: string,
 *   feeType: string,
 *   feeValue: number|string,
 *   status?: string,
 * }} payload
 */
export async function upsertTenantPaymentMethodFee(payload = {}) {
  const body = {
    tenantId: normalizeTenantId(payload.tenantId),
    paymentMethod: normalizePaymentMethod(payload.paymentMethod),
    feeType: normalizeFeeType(payload.feeType),
    feeValue: normalizeFeeValue(payload.feeValue),
    status: normalizeFeeStatus(payload.status),
  };

  const url = `${getProductCatalogBaseUrl()}/tenant-payment-method-fees`;
  const response = await fetch(url, {
    method: 'POST',
    cache: 'no-store',
    headers: getAuthHeaders(),
    body: JSON.stringify(body),
  });
  const data = await parseResponse(response);
  const row = data?.data ?? data;
  return normalizePaymentMethodFee(row) || { ...body, raw: row };
}

/**
 * @param {number|string} tenantId
 * @param {string} paymentMethod
 */
export async function deleteTenantPaymentMethodFee(tenantId, paymentMethod) {
  const id = normalizeTenantId(tenantId);
  const method = normalizePaymentMethod(paymentMethod);
  const url = `${getProductCatalogBaseUrl()}/tenant-payment-method-fees/${id}/${encodeURIComponent(method)}`;
  const response = await fetch(url, {
    method: 'DELETE',
    cache: 'no-store',
    headers: getAuthHeaders(),
  });
  return parseResponse(response);
}

const tenantPaymentMethodFeesService = {
  listTenantPaymentMethodFees,
  upsertTenantPaymentMethodFee,
  deleteTenantPaymentMethodFee,
};

export default tenantPaymentMethodFeesService;
