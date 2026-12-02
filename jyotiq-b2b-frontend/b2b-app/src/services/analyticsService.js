import { getAuthItem } from '../utils/authSessionStorage.js';
import { getBookingAnalyticsUrl } from '../config/apiEndpoints.js';

const BOOKING_ANALYTICS_URL = getBookingAnalyticsUrl();

function getAccessToken() {
  let raw = getAuthItem('accessToken');
  if (!raw) return null;
  raw = String(raw).trim();
  if (raw.startsWith('"') && raw.endsWith('"')) {
    try {
      raw = JSON.parse(raw);
    } catch {
      /* use raw */
    }
  }
  if (String(raw).toLowerCase().startsWith('bearer ')) {
    return String(raw).slice(7).trim();
  }
  return String(raw);
}

function getTenantIdFromBusiness() {
  try {
    const raw = getAuthItem('business');
    const b = raw ? JSON.parse(raw) : null;
    return b?.id ?? b?.tenantId ?? b?.tenant_id ?? 1;
  } catch {
    return 1;
  }
}

function getAnalyticsAuthHeaders() {
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  const token = getAccessToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const tenantId = getTenantIdFromBusiness();
  if (tenantId != null) headers['x-tenant-id'] = String(tenantId);
  return headers;
}

/**
 * POST /api/analytics/booking-analytics
 * Fetches server-aggregated booking analytics for a date range.
 *
 * @param {Object} params
 * @param {string} params.fromDate       ISO date (YYYY-MM-DD).
 * @param {string} params.toDate         ISO date (YYYY-MM-DD).
 * @param {string} [params.reportType]   'SUMMARY' | 'DAILY_TREND' (default SUMMARY).
 * @param {string} [params.catalogType]  'BOOKING' | 'ORDER' | 'PURCHASE' | 'VISIT'.
 * @param {string|number|null} [params.serviceId]
 * @param {string} [params.currencyCode] e.g. 'INR'.
 * @returns {Promise<Object>} raw API response (with .data array).
 */
export async function fetchBookingAnalytics({
  fromDate,
  toDate,
  reportType = 'SUMMARY',
  catalogType = 'BOOKING',
  serviceId = null,
  currencyCode = 'INR',
} = {}) {
  if (!fromDate || !toDate) {
    const err = new Error('fromDate and toDate are required for booking analytics');
    err.code = 'VALIDATION';
    throw err;
  }

  const tenantId = getTenantIdFromBusiness();
  const payload = {
    tenantId,
    reportType,
    fromDate,
    toDate,
    catalogType,
    serviceId: serviceId ?? null,
    currencyCode,
  };

  const response = await fetch(BOOKING_ANALYTICS_URL, {
    method: 'POST',
    headers: getAnalyticsAuthHeaders(),
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const err = new Error(`Booking analytics request failed (${response.status})`);
    err.code = 'HTTP';
    throw err;
  }

  const data = await response.json();
  if (data.responseCode !== '00') {
    const err = new Error(data.responseMessage || 'Booking analytics request failed');
    err.code = 'API';
    throw err;
  }

  return data;
}

export { getAnalyticsAuthHeaders, getTenantIdFromBusiness };
