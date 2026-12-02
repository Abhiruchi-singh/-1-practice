/**
 * WhatsApp QR code APIs (Jyotiq B2B).
 * POST  /qr-code
 * GET   /qr-code/tenant/:tenantId/qr-codes
 * PATCH /qr-code/:id/extend-validity
 * POST  /qr-code/tenant/:tenantId/send-qr
 */

import { handleAuthError } from './authService.js';
import { getAuthItem, getStoredBusiness, getStoredUser } from '../utils/authSessionStorage.js';
import { getB2bApiBaseUrl } from '../utils/b2bApiBaseUrl.js';
import {
  normalizeQrCodeCreateResponse,
  normalizeQrCodeList,
} from '../utils/qrCodeNormalize.js';

const API_BASE_URL = getB2bApiBaseUrl();

function isSuccessResponseCode(code) {
  return code === '00' || code === 0;
}

function resolveTenantId(tenantId) {
  const resolved = tenantId ?? getStoredBusiness()?.id;
  if (!resolved) {
    throw new Error('Please complete your business profile setup first.');
  }
  return String(resolved);
}

function resolveMarketingId(marketingId) {
  const resolved = marketingId ?? getStoredUser()?.prmoto_id;
  if (!resolved) {
    throw new Error('Marketing account ID not found. Please sign in again.');
  }
  return String(resolved);
}

async function parseJsonResponse(response) {
  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    throw new Error('Unexpected response from QR code service.');
  }
}

function assertSuccess(json, fallbackMessage = 'QR code request failed.') {
  if (json?.responseCode != null && !isSuccessResponseCode(json.responseCode)) {
    throw new Error(json.responseMessage || json.message || fallbackMessage);
  }
}

function padDatePart(value) {
  return String(value).padStart(2, '0');
}

/** API expects `YYYY-MM-DD HH:mm:ss` (local wall time). */
export function toApiDateTime(value) {
  if (!value) {
    throw new Error('Invalid date or time.');
  }

  const raw = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(raw)) return raw;

  const normalized = raw.replace('T', ' ');
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(normalized)) {
    return `${normalized}:00`;
  }

  const date = value instanceof Date ? value : new Date(raw);
  if (Number.isNaN(date.getTime())) {
    throw new Error('Invalid date or time.');
  }

  return [
    date.getFullYear(),
    padDatePart(date.getMonth() + 1),
    padDatePart(date.getDate()),
  ].join('-') + ` ${padDatePart(date.getHours())}:${padDatePart(date.getMinutes())}:${padDatePart(date.getSeconds())}`;
}

export function toDatetimeLocalValue(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return [
    date.getFullYear(),
    padDatePart(date.getMonth() + 1),
    padDatePart(date.getDate()),
  ].join('-') + `T${padDatePart(date.getHours())}:${padDatePart(date.getMinutes())}`;
}

export function splitDatetimeLocal(value) {
  if (!value) return { date: '', time: '' };
  const [date, time] = String(value).split('T');
  return { date: date || '', time: time?.slice(0, 5) || '' };
}

export function combineDatetimeLocal(date, time) {
  if (!date) return '';
  return `${date}T${time || '23:59'}`;
}

/** Next calendar day after the current QR end date — used for extend-validity defaults and minimums. */
export function getNextExtendEndDate(endDateTime) {
  if (!endDateTime) return '';
  const currentEnd = new Date(endDateTime);
  if (Number.isNaN(currentEnd.getTime())) return '';
  const next = new Date(currentEnd);
  next.setDate(next.getDate() + 1);
  return toDateInputValue(next);
}

/** `YYYY-MM-DD` for HTML date inputs. */
export function toDateInputValue(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return [
    date.getFullYear(),
    padDatePart(date.getMonth() + 1),
    padDatePart(date.getDate()),
  ].join('-');
}

export const QR_START_OF_DAY_TIME = '00:00:00';
export const QR_END_OF_DAY_TIME = '23:59:59';

/** Combines a date-only value with a fixed wall-clock time for the QR API. */
export function qrDateWithTime(dateOnly, time) {
  const date = String(dateOnly || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error('Invalid date.');
  }
  return `${date} ${time}`;
}

export function isQrEndDateOnOrAfterStart(startDate, endDate) {
  return String(endDate) >= String(startDate);
}

/** Default validity dates for the create form: today → tomorrow (end at 11:59 PM). */
export function getDefaultQrValidityDates() {
  const start = new Date();
  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  return {
    startDate: toDateInputValue(start),
    endDate: toDateInputValue(end),
  };
}

/** @deprecated Use getDefaultQrValidityDates for date-only inputs. */
export function getDefaultQrValidityLocal() {
  const { startDate, endDate } = getDefaultQrValidityDates();
  return {
    startDateTime: `${startDate}T00:00`,
    endDateTime: `${endDate}T23:59`,
  };
}

/**
 * @param {number|string} [tenantId]
 * @returns {Promise<Array<import('../utils/qrCodeNormalize.js').normalizeQrCodeRow>>}
 */
export async function fetchTenantQrCodes(tenantId) {
  const resolvedId = resolveTenantId(tenantId);
  const token = getAuthItem('accessToken');
  if (!token) {
    throw new Error('Access token not available. Please sign in again.');
  }

  const url = `${API_BASE_URL}/qr-code/tenant/${encodeURIComponent(resolvedId)}/qr-codes`;
  console.log('🚀 Request: GET /qr-code/tenant/:tenantId/qr-codes', { tenantId: resolvedId });

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (handleAuthError(response)) {
    throw new Error('Session expired. Please sign in again.');
  }

  const json = await parseJsonResponse(response);
  console.log('📥 Response: GET /qr-code/tenant/:tenantId/qr-codes', json);

  if (!response.ok) {
    throw new Error(json?.responseMessage || `QR code list request failed (${response.status}).`);
  }

  assertSuccess(json, 'Failed to load QR codes.');
  return normalizeQrCodeList(json?.data);
}

/**
 * @param {{
 *   tenantId?: number|string,
 *   qrType?: string,
 *   whatsappNumber: string,
 *   marketingId?: string,
 *   startDate: string,
 *   endDate: string,
 * }} payload
 */
export async function createQrCode(payload) {
  const tenantId = resolveTenantId(payload?.tenantId);
  const whatsappNumber = String(payload?.whatsappNumber || '').replace(/\D/g, '');
  const qrType = String(payload?.qrType || 'CATALOG').trim().toUpperCase();
  const startDate = String(payload?.startDate || '').trim();
  const endDate = String(payload?.endDate || '').trim();

  if (!whatsappNumber) {
    throw new Error('WhatsApp number is required.');
  }

  if (!startDate || !endDate) {
    throw new Error('Start and end dates are required.');
  }

  if (!isQrEndDateOnOrAfterStart(startDate, endDate)) {
    throw new Error('End date must be on or after the start date.');
  }

  const startDateTime = qrDateWithTime(startDate, QR_START_OF_DAY_TIME);
  const endDateTime = qrDateWithTime(endDate, QR_END_OF_DAY_TIME);

  const token = getAuthItem('accessToken');
  if (!token) {
    throw new Error('Access token not available. Please sign in again.');
  }

  const body = {
    tenantId: Number(tenantId) || tenantId,
    qrType,
    whatsappNumber,
    startDateTime,
    endDateTime,
  };

  if (qrType === 'CATALOG') {
    body.marketingId = resolveMarketingId(payload?.marketingId);
  }

  console.log('🚀 Request: POST /qr-code', body);

  const response = await fetch(`${API_BASE_URL}/qr-code/`, {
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

  const json = await parseJsonResponse(response);
  console.log('📥 Response: POST /qr-code', json);

  if (!response.ok) {
    throw new Error(json?.responseMessage || `QR code creation failed (${response.status}).`);
  }

  assertSuccess(json, 'Failed to generate QR code.');
  return normalizeQrCodeCreateResponse(json?.data);
}

/**
 * @param {number|string} qrCodeId
 * @param {string|Date} endDateTime
 */
export async function extendQrCodeValidity(qrCodeId, endDateTime, currentEndDateTime) {
  const id = String(qrCodeId || '').trim();
  if (!id) {
    throw new Error('QR code ID is required.');
  }

  if (currentEndDateTime && new Date(endDateTime) <= new Date(currentEndDateTime)) {
    throw new Error('New end date must be after the current end date.');
  }

  const token = getAuthItem('accessToken');
  if (!token) {
    throw new Error('Access token not available. Please sign in again.');
  }

  const body = {
    endDateTime: toApiDateTime(endDateTime),
  };

  const url = `${API_BASE_URL}/qr-code/${encodeURIComponent(id)}/extend-validity`;
  console.log('🚀 Request: PATCH /qr-code/:id/extend-validity', { id, ...body });

  const response = await fetch(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  if (handleAuthError(response)) {
    throw new Error('Session expired. Please sign in again.');
  }

  const json = await parseJsonResponse(response);
  console.log('📥 Response: PATCH /qr-code/:id/extend-validity', json);

  if (!response.ok) {
    throw new Error(json?.responseMessage || `QR validity extension failed (${response.status}).`);
  }

  assertSuccess(json, 'Failed to extend QR code validity.');
  return normalizeQrCodeCreateResponse(json?.data);
}

/**
 * @param {{
 *   tenantId?: number|string,
 *   mobileNumber: string,
 *   qrUrl: string,
 * }} payload
 */
export async function sendQrCode(payload) {
  const tenantId = resolveTenantId(payload?.tenantId);
  const mobileNumber = String(payload?.mobileNumber || '').replace(/\D/g, '');
  const qrUrl = String(payload?.qrUrl || '').trim();

  if (!mobileNumber) {
    throw new Error('Mobile number is required.');
  }

  if (!qrUrl) {
    throw new Error('QR URL is required.');
  }

  const token = getAuthItem('accessToken');
  if (!token) {
    throw new Error('Access token not available. Please sign in again.');
  }

  const body = { mobileNumber, qrUrl };
  const url = `${API_BASE_URL}/qr-code/tenant/${encodeURIComponent(tenantId)}/send-qr`;
  console.log('🚀 Request: POST /qr-code/tenant/:tenantId/send-qr', { tenantId, ...body });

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

  const json = await parseJsonResponse(response);
  console.log('📥 Response: POST /qr-code/tenant/:tenantId/send-qr', json);

  if (!response.ok) {
    throw new Error(json?.responseMessage || `Send QR request failed (${response.status}).`);
  }

  assertSuccess(json, 'Failed to send QR code.');
  return json?.data ?? json;
}

export default {
  fetchTenantQrCodes,
  createQrCode,
  extendQrCodeValidity,
  sendQrCode,
};
