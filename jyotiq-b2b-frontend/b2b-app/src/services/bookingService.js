import { getAuthItem } from '../utils/authSessionStorage.js';
import { getProductCatalogBaseUrl, getProductCatalogDirectBaseUrl } from '../utils/productCatalogBaseUrl.js';
import { toSlotApiCountryCode } from '../constants/countryCodes.js';
import { readTenantDefaults } from '../stores/tenantDefaultsStore.js';
import {
  getAstroraagApiBaseUrl,
  getAstroraagApiV2Url,
  getMarketingBaseUrl,
} from '../config/apiEndpoints.js';

const API_BASE_URL = getAstroraagApiV2Url();
const ASTRORAAG_API_BASE_URL = getAstroraagApiBaseUrl();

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

function getB2bAuthHeaders() {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  const token = getAccessToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

/** Parse product-catalog API responses (supports empty body / non-JSON on PATCH). */
async function parseProductCatalogResponse(response) {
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
      data.debugMessage || data.responseMessage || data.message || 'Failed to update order status',
    );
  }

  return data ?? { ok: true };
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

/** Valid values for POST /orders/:id/status (`orderStatus`). */
export const CATALOG_ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
];

/** User-facing status metadata for catalogue booking rows (`booking_status`). */
export const CATALOG_BOOKING_STATUS = {
  PENDING: { filterKey: 'pending', badgeVariant: 'warning' },
  CONFIRMED: { filterKey: 'pending', badgeVariant: 'info' },
  IN_PROGRESS: { filterKey: 'pending', badgeVariant: 'info' },
  COMPLETED: { filterKey: 'completed', badgeVariant: 'success' },
  CANCELLED: { filterKey: 'incomplete', badgeVariant: 'danger' },
  NO_SHOW: { filterKey: 'incomplete', badgeVariant: 'danger' },
};

export function isTerminalCatalogOrderStatus(status) {
  const key = String(status || '').toUpperCase();
  return key === 'COMPLETED' || key === 'CANCELLED';
}

export function getCatalogBookingStatusKey(status) {
  const key = String(status || 'PENDING').toUpperCase();
  return CATALOG_BOOKING_STATUS[key]?.filterKey || 'pending';
}

/** Normalized catalogue order payment_status values from product-catalog API. */
export const CATALOG_PAYMENT_STATUSES = ['PENDING', 'PARTIAL', 'PAID', 'FAILED', 'REFUNDED'];

/** Valid payment_stage values for POST .../update-payment-details. */
export const CATALOG_PAYMENT_STAGES = [
  'UNPAID',
  'ADVANCE_PAID',
  'FULLY_PAID',
  'PARTIALLY_REFUNDED',
  'REFUNDED',
];

/** Valid payment_method values for POST .../update-payment-details. */
export const CATALOG_PAYMENT_METHODS = [
  'CASH',
  'QR',
  'ONLINE',
  'PAYMENT_GATEWAY',
  'CREDIT_CARD',
  'DEBIT_CARD',
];

export function normalizeCatalogPaymentStatus(paymentStatus) {
  const key = String(paymentStatus || 'PENDING').toUpperCase();
  if (CATALOG_PAYMENT_STATUSES.includes(key)) return key;
  return 'PENDING';
}

export function normalizeCatalogPaymentStage(paymentStage) {
  const key = String(paymentStage || '').toUpperCase();
  if (CATALOG_PAYMENT_STAGES.includes(key)) return key;
  return '';
}

export function normalizeCatalogPaymentMethod(paymentMethod) {
  const key = String(paymentMethod || '').toUpperCase();
  if (CATALOG_PAYMENT_METHODS.includes(key)) return key;
  return '';
}

/** Suggest payment_stage from payment_status for the update-payment-details form. */
export function suggestCatalogPaymentStage(paymentStatus) {
  const key = normalizeCatalogPaymentStatus(paymentStatus);
  if (key === 'PAID') return 'FULLY_PAID';
  if (key === 'PARTIAL') return 'ADVANCE_PAID';
  if (key === 'REFUNDED') return 'REFUNDED';
  return 'UNPAID';
}

/** Format local datetime as `YYYY-MM-DD HH:mm:ss` for completed_payment_at. */
export function formatCatalogPaymentCompletedAt(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/**
 * Coerce any datetime we may hold (API ISO string, picker value, typed text) into the
 * `YYYY-MM-DD HH:mm:ss` the API expects. The API stores this column as a naive datetime
 * and returns it as UTC ISO, so zoned values are converted back to local wall-clock time.
 * @param {unknown} value
 * @returns {string} normalized datetime, or '' when the value cannot be parsed
 */
export function normalizeCatalogPaymentCompletedAt(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';

  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw);
  const naive = raw.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/);
  if (naive && !hasZone) {
    return `${naive[1]} ${naive[2]}:${naive[3]}:${naive[4] ?? '00'}`;
  }

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return '';
  return formatCatalogPaymentCompletedAt(parsed);
}

/** Value for a `datetime-local` input (`YYYY-MM-DDTHH:mm:ss`). */
export function toCatalogPaymentCompletedAtInput(value) {
  const normalized = normalizeCatalogPaymentCompletedAt(value);
  return normalized ? normalized.replace(' ', 'T') : '';
}

/** UI metadata for catalogue booking payment badges (dashboard rows). */
export function getCatalogPaymentStatusMeta(paymentStatus) {
  const key = normalizeCatalogPaymentStatus(paymentStatus);
  const map = {
    PAID: {
      key: 'PAID',
      labelKey: 'catalogPaymentStatusPaid',
      bg: 'bg-emerald-50',
      text: 'text-emerald-700',
      border: 'border-emerald-200',
      dot: 'bg-emerald-500',
      paid_status: 'paid',
    },
    PARTIAL: {
      key: 'PARTIAL',
      labelKey: 'catalogPaymentStatusPartial',
      bg: 'bg-amber-50',
      text: 'text-amber-800',
      border: 'border-amber-200',
      dot: 'bg-amber-500',
      paid_status: 'partial',
    },
    PENDING: {
      key: 'PENDING',
      labelKey: 'catalogPaymentStatusPending',
      bg: 'bg-rose-50',
      text: 'text-rose-700',
      border: 'border-rose-200',
      dot: 'bg-rose-400',
      paid_status: null,
    },
    FAILED: {
      key: 'FAILED',
      labelKey: 'catalogPaymentStatusFailed',
      bg: 'bg-rose-50',
      text: 'text-rose-800',
      border: 'border-rose-200',
      dot: 'bg-rose-500',
      paid_status: null,
    },
    REFUNDED: {
      key: 'REFUNDED',
      labelKey: 'catalogPaymentStatusRefunded',
      bg: 'bg-slate-100',
      text: 'text-slate-700',
      border: 'border-slate-200',
      dot: 'bg-slate-500',
      paid_status: 'refunded',
    },
  };
  return map[key] || map.PENDING;
}

/** Amount collected so far (handles API rows where amount_paid may be 0). */
export function getCatalogAmountPaid(order) {
  if (!order || typeof order !== 'object') return 0;
  const paid = parseFloat(order.amount_paid);
  if (Number.isFinite(paid) && paid > 0) return paid;

  const total = parseFloat(order.total_amount ?? order.price);
  const balance = parseFloat(order.balance_amount);
  if (Number.isFinite(total) && Number.isFinite(balance)) {
    const derived = total - balance;
    if (derived > 0) return derived;
  }

  if (normalizeCatalogPaymentStatus(order.payment_status) === 'PARTIAL') {
    const advance = parseFloat(order.advance_amount);
    if (Number.isFinite(advance) && advance > 0) return advance;
  }

  return 0;
}

export function formatCatalogMoney(amount, currencyCode) {
  const n = parseFloat(amount);
  if (!Number.isFinite(n)) return '—';
  const code = currencyCode ? String(currencyCode).toUpperCase() : '';
  return `${n.toLocaleString()}${code ? ` ${code}` : ''}`;
}

export function formatCatalogTimeRange(startTime, endTime) {
  const fmt = (timeStr) => {
    if (!timeStr || typeof timeStr !== 'string') return '';
    const parts = timeStr.split(':').map((p) => Number(p));
    const h = parts[0];
    const m = parts[1] ?? 0;
    if (Number.isNaN(h)) return timeStr;
    const period = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 || 12;
    return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
  };
  const start = fmt(startTime);
  const end = fmt(endTime);
  if (start && end) return `${start} – ${end}`;
  return start || end || '';
}

export function formatCatalogBookingDate(isoDate) {
  if (!isoDate) return '—';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function isoToScheduledDateYmd(isoDate) {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function durationMinutesFromTimeRange(startTime, endTime) {
  if (!startTime || !endTime) return '';
  const parseMins = (t) => {
    const parts = String(t).split(':').map((p) => Number(p));
    const h = parts[0];
    const m = parts[1] ?? 0;
    if (Number.isNaN(h)) return null;
    return h * 60 + m;
  };
  const start = parseMins(startTime);
  const end = parseMins(endTime);
  if (start == null || end == null) return '';
  let diff = end - start;
  if (diff < 0) diff += 24 * 60;
  return diff > 0 ? diff : '';
}

function buildCatalogServiceLabel(row) {
  const meta = row?.meta && typeof row.meta === 'object' ? row.meta : {};
  const parts = [
    row.service_name || meta.serviceName,
    row.subservice_name,
    row.variant_name || meta.variantName,
  ].filter((v) => v != null && String(v).trim() !== '');
  return parts.join(' · ') || '';
}

/**
 * Map product-catalog order row (GET /orders/tenants/:id or GET /tenants/:id/orders/:orderId)
 * → dashboard / details table shape.
 */
export function normalizeCatalogOrderToTableRow(order) {
  if (!order || typeof order !== 'object') return order;

  const meta = order.meta && typeof order.meta === 'object' ? order.meta : {};
  const catalogStatus = String(order.order_status || 'PENDING').toUpperCase();
  const paymentStatus = normalizeCatalogPaymentStatus(order.payment_status);
  const paymentMeta = getCatalogPaymentStatusMeta(paymentStatus);

  return {
    ...order,
    booking_source: 'catalogue',
    booking_id: order.id,
    order_id: order.id,
    name: (order.client_name && String(order.client_name).trim()) || 'Client',
    booking_user_email: order.client_email || '',
    booking_user_mobile_no: order.client_mobile || '',
    service_name: buildCatalogServiceLabel(order),
    scheduled_date: isoToScheduledDateYmd(order.scheduled_date),
    scheduled_time: formatCatalogTimeRange(order.scheduled_start, order.scheduled_end),
    duration:
      durationMinutesFromTimeRange(order.scheduled_start, order.scheduled_end)
      || meta.durationMinutes
      || '',
    price: order.total_amount ?? order.unit_price,
    currency: order.currency_code || 'INR',
    catalog_status: catalogStatus,
    booking_status: catalogStatus,
    payment_status: paymentStatus,
    catalog_payment_status: paymentStatus,
    payment_stage: normalizeCatalogPaymentStage(order.payment_stage),
    payment_method: normalizeCatalogPaymentMethod(
      order.payment_method || order.payment_type || order.mode || meta.paymentMethod,
    ),
    paid_status: paymentMeta.paid_status,
    is_completed: catalogStatus === 'COMPLETED' ? 'completed' : 'pending',
    meet_link: null,
    provider_name: order.provider_name || meta.resourceName || '',
  };
}

/**
 * Map catalogue API row → same shape as mobile-app rows for BookingDashboard table/cards.
 * Supports legacy astrology bookings and product-catalog orders.
 */
export function normalizeCatalogBookingToTableRow(row) {
  if (!row || typeof row !== 'object') return row;

  if (row.order_ref != null || row.catalog_type != null) {
    return normalizeCatalogOrderToTableRow(row);
  }

  const rawDate = row.booking_date ? new Date(row.booking_date) : null;
  let scheduled_date = '';
  if (rawDate && !Number.isNaN(rawDate.getTime())) {
    scheduled_date = isoToScheduledDateYmd(row.booking_date);
  }

  const catalogStatus = String(row.booking_status || 'PENDING').toUpperCase();

  return {
    ...row,
    booking_source: 'catalogue',
    booking_id: row.id,
    name: (row.client_name && String(row.client_name).trim()) || 'Client',
    booking_user_email: row.client_email || '',
    booking_user_mobile_no: row.client_mobile || '',
    service_name: row.service_name || '',
    scheduled_date,
    scheduled_time: formatCatalogTimeRange(row.start_time, row.end_time),
    duration: row.duration_minutes ?? '',
    price: row.amount_paid,
    currency: row.currency_code || 'INR',
    catalog_status: catalogStatus,
    paid_status: 'paid',
    is_completed: catalogStatus === 'COMPLETED' ? 'completed' : 'pending',
    meet_link: null,
  };
}

function getAppV2AccessToken() {
  // This API is hosted on app.astroraag.com (different from jyotiq-b2b-dev domain).
  // Try a few common storage locations to avoid sending an unrelated token.
  const direct =
    localStorage.getItem('astroraag_access_token') ||
    localStorage.getItem('astro_access_token') ||
    localStorage.getItem('app_access_token') ||
    localStorage.getItem('appAstroraagAccessToken');
  if (direct) return direct;

  try {
    const rawUser = getAuthItem('user');
    if (!rawUser) return null;
    const u = JSON.parse(rawUser);
    return (
      u?.astroraag_access_token ||
      u?.astro_access_token ||
      u?.app_access_token ||
      u?.accessToken ||
      null
    );
  } catch {
    return null;
  }
}

/** Keys under `data.bookings` from POST /astrologer-appointments */
export const BOOKING_LIST_KEYS = [
  'consultation_bookings',
  'muhurat_bookings',
  'ritual_bookings',
  'katha_bookings',
  'web_consultation_bookings',
];

function displayNameFromEmail(email) {
  if (!email || typeof email !== 'string' || !email.includes('@')) return '';
  const local = email.split('@')[0].replace(/[._]+/g, ' ').trim();
  if (!local) return '';
  return local.charAt(0).toUpperCase() + local.slice(1);
}

/**
 * Map one booking row to the shape the B2B UI expects (POST /astrologer-appointments rows):
 * - `is_completed`: API may send "done"; screens use "completed"
 * - `name`: web rows often omit; derive from email / ritual_name
 * - `service_name`: ritual rows use ritual_name
 * - `phone`: from `booking_user_mobile_no` for chips / session info
 * - `price` / `currency`: ritual rows use `ritual_prize` when `price` absent
 */
export function normalizeBookingRow(row) {
  if (!row || typeof row !== 'object') return row;
  const is_completed =
    row.is_completed === 'done' ? 'completed' : row.is_completed;
  const rawName = typeof row.name === 'string' ? row.name.trim() : row.name;
  const fromRitual =
    typeof row.ritual_name === 'string' ? row.ritual_name.trim() : '';
  const name =
    rawName ||
    displayNameFromEmail(row.booking_user_email) ||
    fromRitual ||
    'Client';

  const phoneRaw = row.phone ?? row.booking_user_mobile_no;
  const phone =
    phoneRaw != null && String(phoneRaw).trim() !== ''
      ? String(phoneRaw).trim()
      : undefined;

  let price = row.price;
  if (
    (price === undefined || price === null || price === '') &&
    row.ritual_prize != null &&
    row.ritual_prize !== ''
  ) {
    price = row.ritual_prize;
  }

  const next = { ...row, is_completed, name };
  if (phone) next.phone = phone;
  if (price !== undefined && price !== null && price !== '') next.price = price;
  if (!row.currency && row.ritual_prize != null && row.ritual_prize !== '') {
    next.currency = row.currency || 'INR';
  }
  if (!row.service_name && fromRitual) {
    next.service_name = fromRitual;
  }
  return next;
}

/** Locate a row in `data.bookings` by booking_id, ritual s_no, or katha pk_id */
export function findBookingRowById(bookings, rawId) {
  if (!bookings || rawId === undefined || rawId === null || rawId === '') return null;
  const id = Number(rawId);
  if (Number.isNaN(id)) return null;
  for (const key of BOOKING_LIST_KEYS) {
    const arr = bookings[key];
    if (!Array.isArray(arr)) continue;
    const hit = arr.find((r) => {
      const candidates = [r.booking_id, r.s_no, r.pk_id].filter(
        (v) => v !== undefined && v !== null && v !== '',
      );
      return candidates.some((v) => Number(v) === id);
    });
    if (hit) return hit;
  }
  return null;
}

/** Normalize the `bookings` object (same shape from astrologer-appointments or user-past-bookings). */
export function normalizeBookingsContainer(bookings) {
  if (!bookings || typeof bookings !== 'object') return bookings;
  const next = { ...bookings };
  for (const key of BOOKING_LIST_KEYS) {
    const arr = bookings[key];
    if (Array.isArray(arr)) {
      next[key] = arr.map(normalizeBookingRow);
    }
  }
  return next;
}

function normalizeAppointmentsPayloadData(inner) {
  if (!inner || typeof inner !== 'object' || !inner.bookings) return inner;
  return { ...inner, bookings: normalizeBookingsContainer(inner.bookings) };
}

const bookingService = {
  fetchAppointments: async (params = {}) => {
    try {
      const storedKarmeqId = getAuthItem('karmeq_id');
      const body = {
        astrologer_id: storedKarmeqId,
        filter_type: 'all',
        ...params
      };
      console.log('🚀 Request: POST /astrologer-appointments', body);
      const response = await fetch(`${API_BASE_URL}/astrologer-appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();
      if (data.status === 0 && data.data) {
        data.data = normalizeAppointmentsPayloadData(data.data);
      }
      console.log('📥 Response: /astrologer-appointments', data);
      return data;
    } catch (error) {
      console.error('Error in bookingService.fetchAppointments:', error);
      throw error;
    }
  },

  updateBookingStatus: async (payload) => {
    try {
      // Reference: fetchAppointments (same host) succeeds with plain JSON POST.
      console.log('🚀 Request: POST /booking-status/update', payload);
      const primary = await fetch(`${API_BASE_URL}/booking-status/update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload || {}),
      });

      let primaryData = null;
      try { primaryData = await primary.json(); } catch { primaryData = null; }
      console.log('📥 Response: /booking-status/update', primaryData);

      // If backend rejects unauthenticated calls, retry once with GET + Bearer.
      if ((primary.status === 401 || primary.status === 403) && payload) {
        const token = getAppV2AccessToken() || getAuthItem('accessToken');
        if (token) {
          const query = new URLSearchParams(
            Object.entries(payload).reduce((acc, [k, v]) => {
              if (v === undefined || v === null) return acc;
              acc[k] = String(v);
              return acc;
            }, {}),
          );
          const url = `${API_BASE_URL}/booking-status/update?${query.toString()}`;
          console.log('↩️ Retry: GET /booking-status/update (auth)', payload);
          const retry = await fetch(url, {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
          });
          const retryData = await retry.json();
          console.log('📥 Response (retry): /booking-status/update', retryData);
          return retryData;
        }
      }

      // Prefer returning parsed payload; fallback to status-only shape.
      return primaryData ?? { status: primary.ok ? 0 : 1, message: 'Request failed' };
    } catch (error) {
      console.error('Error in bookingService.updateBookingStatus:', error);
      throw error;
    }
  },

  fetchUserPastBookings: async (payload) => {
    try {
      console.log('🚀 Request: POST /astrologer/user-past-bookings', payload);
      const response = await fetch(`${ASTRORAAG_API_BASE_URL}/astrologer/user-past-bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      console.log('📥 Response: /astrologer/user-past-bookings', data);
      return data;
    } catch (error) {
      console.error('Error in bookingService.fetchUserPastBookings:', error);
      throw error;
    }
  },

  fetchAvailableSlots: async (payload) => {
    try {
      const body = {
        ...payload,
        country_code: toSlotApiCountryCode(
          payload?.country_code,
          readTenantDefaults().phoneCountryCode,
        ),
      };
      console.log('🚀 Request: POST /b2b/available-slots', body);
      const response = await fetch(`${ASTRORAAG_API_BASE_URL}/b2b/available-slots`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();
      console.log('📥 Response: /b2b/available-slots', data);
      return data;
    } catch (error) {
      console.error('Error in bookingService.fetchAvailableSlots:', error);
      throw error;
    }
  },

  fetchTopClients: async (params = {}) => {
    try {
      const storedKarmeqId = getAuthItem('karmeq_id');
      const body = {
        astrologer_id: storedKarmeqId,
        top_n: 10,
        filter_type: 'monthly',
        ...params,
      };
      console.log('🚀 Request: POST /astrologer/top-clients', body);
      const response = await fetch(`${ASTRORAAG_API_BASE_URL}/astrologer/top-clients`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();
      console.log('📥 Response: /astrologer/top-clients', data);
      return data;
    } catch (error) {
      console.error('Error in bookingService.fetchTopClients:', error);
      throw error;
    }
  },

  updateSlots: async (payload) => {
    try {
      console.log('🚀 Request: POST /b2b/update-slots', payload);
      const response = await fetch(`${ASTRORAAG_API_BASE_URL}/b2b/update-slots`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      console.log('📥 Response: /b2b/update-slots', data);
      return data;
    } catch (error) {
      console.error('Error in bookingService.updateSlots:', error);
      throw error;
    }
  },

  fetchScheduleConfig: async ({ astrologer_id, country_code }) => {
    try {
      const query = new URLSearchParams({
        astrologer_id: String(astrologer_id),
        country_code: String(country_code),
      });
      const url = `${ASTRORAAG_API_BASE_URL}/astrologer/schedule-config/?${query.toString()}`;
      console.log('🚀 Request: GET /astrologer/schedule-config', {
        astrologer_id,
        country_code,
      });
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      console.log('📥 Response: /astrologer/schedule-config', data);
      return data;
    } catch (error) {
      console.error('Error in bookingService.fetchScheduleConfig:', error);
      throw error;
    }
  },

  updateScheduleConfig: async (payload) => {
    try {
      console.log('🚀 Request: POST /astrologer/schedule-config', payload);
      const response = await fetch(`${ASTRORAAG_API_BASE_URL}/astrologer/schedule-config`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      console.log('📥 Response: /astrologer/schedule-config', data);
      return data;
    } catch (error) {
      console.error('Error in bookingService.updateScheduleConfig:', error);
      throw error;
    }
  },

  /**
   * Single catalogue order (GET /tenants/:tenantId/orders/:orderId).
   * @param {number|string} orderId
   * @returns {Promise<object>} Normalized booking row
   */
  fetchCatalogOrderById: async (orderId) => {
    try {
      const id = Number(orderId);
      if (!Number.isInteger(id) || id <= 0) {
        throw new Error('Invalid order id');
      }
      const tenantId = getTenantIdFromBusiness();
      const base = getProductCatalogBaseUrl();
      const url = `${base}/tenants/${tenantId}/orders/${id}`;
      console.log('🚀 Request: GET /product-catalog/tenants/:tenantId/orders/:orderId', {
        url,
        tenantId,
        orderId: id,
      });
      const response = await fetch(url, {
        method: 'GET',
        cache: 'no-store',
        headers: getB2bAuthHeaders(),
      });
      const data = await parseProductCatalogResponse(response);
      console.log('📥 Response: /product-catalog/tenants/:tenantId/orders/:orderId', data);
      const order = data?.data;
      if (!order || typeof order !== 'object') {
        throw new Error('Order not found');
      }
      return normalizeCatalogOrderToTableRow(order);
    } catch (error) {
      console.error('Error in bookingService.fetchCatalogOrderById:', error);
      throw error;
    }
  },

  /**
   * Catalogue bookings from product-catalog orders (GET /orders/tenants/:tenantId).
   * @param {{ page?: number, limit?: number }} params
   * @returns {Promise<Array>} Normalized booking rows (catalog_type BOOKING only), newest first.
   */
  fetchCatalogBookings: async (params = {}) => {
    try {
      const tenantId = getTenantIdFromBusiness();
      const page = params.page ?? 1;
      const limit = params.limit ?? 100;
      const query = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      const base = getProductCatalogBaseUrl();
      const url = `${base}/orders/tenants/${tenantId}?${query.toString()}`;
      console.log('🚀 Request: GET /product-catalog/orders/tenants/:tenantId', { url, tenantId, page, limit });
      const response = await fetch(url, {
        method: 'GET',
        cache: 'no-store',
        headers: getB2bAuthHeaders(),
      });
      const data = await parseProductCatalogResponse(response);
      console.log('📥 Response: /product-catalog/orders/tenants/:tenantId', data);

      const rows = Array.isArray(data?.data) ? data.data : [];
      return rows
        .filter((row) => String(row?.catalog_type || 'BOOKING').toUpperCase() === 'BOOKING')
        .map((row) => normalizeCatalogOrderToTableRow(row))
        .sort((a, b) => {
          const da = new Date(a.scheduled_date || a.created_at || 0).getTime();
          const db = new Date(b.scheduled_date || b.created_at || 0).getTime();
          return db - da;
        });
    } catch (error) {
      console.error('Error in bookingService.fetchCatalogBookings:', error);
      throw error;
    }
  },

  /**
 * Update referral code for a catalogue booking order (PATCH /orders/:orderId/referral).
 * @param {number|string} orderId
 * @param {{ referralCode: string }} payload
 * @returns {Promise<any>} Parsed API response
 */
  updateCatalogReferralCode: async (orderId, payload = {}) => {
    try {
      const normalizedOrderId = Number(orderId);
      const referralCode = String(payload?.referral_code ?? '').trim();

      if (!Number.isInteger(normalizedOrderId) || normalizedOrderId <= 0) {
        throw new Error('A valid orderId is required');
      }

      if (!referralCode) {
        throw new Error('Referral code is required');
      }

      const base = getProductCatalogBaseUrl();
      const url = `${base}/orders/${normalizedOrderId}/referral`;

      console.log('🚀 Request: PATCH /product-catalog/orders/:orderId/referral', {
        url,
        orderId: normalizedOrderId,
        payload: { referralCode },
      });

      const response = await fetch(url, {
        method: 'POST',
        cache: 'no-store',
        headers: getB2bAuthHeaders(),
        body: JSON.stringify({ referralCode }),
      });

      const data = await parseProductCatalogResponse(response);

      console.log('📥 Response: /product-catalog/orders/:orderId/referral', data);

      return data;
    } catch (error) {
      console.error('Error in bookingService.updateCatalogReferralCode:', error);
      throw error;
    }
  },

  /**
   * Propose three alternative slots for a catalogue booking (POST /booking/reschedule).
   */
  rescheduleCatalogBooking: async (payload) => {
    try {
      const url = `${getProductCatalogBaseUrl()}/booking/reschedule`;
      console.log('🚀 Request: POST /product-catalog/booking/reschedule', payload);
      const response = await fetch(url, {
        method: 'POST',
        cache: 'no-store',
        headers: getB2bAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await parseProductCatalogResponse(response);
      console.log('📥 Response: /product-catalog/booking/reschedule', data);
      return data;
    } catch (error) {
      console.error('Error in bookingService.rescheduleCatalogBooking:', error);
      throw error;
    }
  },

  /**
   * Extract numeric order id from create-order API response.
   * Handles the nested shape: { data: { order: { id } } }
   * as well as flatter legacy shapes.
   * @param {unknown} data
   * @returns {number|null}
   */
  resolveCreatedCatalogOrderId: (data) => {
    const candidates = [
      data?.data?.order?.id,   // { data: { order: { id } } }  ← actual API shape
      data?.data?.id,
      data?.data?.orderId,
      data?.data?.order_id,
      data?.id,
      data?.orderId,
      data?.order_id,
    ];
    for (const candidate of candidates) {
      const n = Number(candidate);
      if (Number.isInteger(n) && n > 0) return n;
    }
    return null;
  },

  /**
   * Extract additional payment data from create-order API response.
   * Returns { qrUrl, paymentUrl } for use in the payment modal.
   * @param {unknown} data
   * @returns {{ qrUrl: string|null, paymentUrl: string|null }}
   */
  resolveCreatedCatalogOrderPaymentData: (data) => {
    const order = data?.data?.order ?? data?.data ?? data ?? {};
    return {
      qrUrl: order?.payment_static_qr_url ?? null,
      paymentUrl: data?.data?.paymentUrl ?? data?.paymentUrl ?? null,
    };
  },

  /**
   * Update catalogue order booking status (POST /orders/:orderId/status).
   * Legacy combined status+payment endpoint still used by manual booking payment flows.
   * @param {number|string} orderId
   * @param {{
   *   orderStatus: string,
   *   paymentStatus?: string|null,
   *   razorpayOrderId?: string|null,
   *   razorpayPaymentId?: string|null,
   *   amountPaid?: string|number|null,
   *   mode?: string|null,
   *   paymentMethod?: string|null,
   *   extraPurchaseAmount?: string|number|null,
   * }} payload
   */
  updateCatalogOrderStatus: async (orderId, payload) => {
    try {
      const id = Number(orderId);
      if (!Number.isInteger(id) || id <= 0) {
        throw new Error('Invalid order id');
      }
      const orderStatus = String(payload?.orderStatus || '').toUpperCase();
      if (!CATALOG_ORDER_STATUSES.includes(orderStatus)) {
        throw new Error(`Invalid order status: ${orderStatus}`);
      }

      const url = `${getProductCatalogBaseUrl()}/orders/${id}/status`;
      const body = {
        orderStatus,
        paymentStatus: payload?.paymentStatus ?? null,
        razorpayOrderId: payload?.razorpayOrderId ?? String(id),
        razorpayPaymentId: payload?.razorpayPaymentId ?? null,
        amountPaid:
          payload?.amountPaid != null && payload.amountPaid !== ''
            ? String(payload.amountPaid)
            : null,
        mode: payload?.mode ? String(payload.mode).trim() : null,
      };
      if (payload?.paymentMethod) {
        body.paymentMethod = String(payload.paymentMethod).trim();
      }
      if (payload?.extraPurchaseAmount != null && payload.extraPurchaseAmount !== '') {
        const extra = Number(payload.extraPurchaseAmount);
        body.extraPurchaseAmount = Number.isFinite(extra) ? extra : 0;
      }
      console.log('🚀 Request: POST /product-catalog/orders/:id/status', { url, orderId: id, body });
      const response = await fetch(url, {
        method: 'POST',
        cache: 'no-store',
        headers: getB2bAuthHeaders(),
        body: JSON.stringify(body),
      });
      const data = await parseProductCatalogResponse(response);
      console.log('📥 Response: /product-catalog/orders/:id/status', data);
      return data;
    } catch (error) {
      console.error('Error in bookingService.updateCatalogOrderStatus:', error);
      throw error;
    }
  },

  /**
   * Update catalogue order status only
   * (POST /tenants/:tenantId/orders/:orderId/update-order-status).
   * @param {number|string} orderId
   * @param {string|{ order_status?: string, orderStatus?: string }} orderStatusOrPayload
   */
  updateTenantCatalogOrderStatus: async (orderId, orderStatusOrPayload) => {
    try {
      const id = Number(orderId);
      if (!Number.isInteger(id) || id <= 0) {
        throw new Error('Invalid order id');
      }

      const rawStatus =
        typeof orderStatusOrPayload === 'string'
          ? orderStatusOrPayload
          : orderStatusOrPayload?.order_status ?? orderStatusOrPayload?.orderStatus;
      const orderStatus = String(rawStatus || '').toUpperCase();
      if (!CATALOG_ORDER_STATUSES.includes(orderStatus)) {
        throw new Error(`Invalid order status: ${orderStatus}`);
      }

      const tenantId = getTenantIdFromBusiness();
      const url = `${getProductCatalogBaseUrl()}/tenants/${tenantId}/orders/${id}/update-order-status`;
      const body = { order_status: orderStatus };
      console.log('🚀 Request: POST /product-catalog/tenants/:tenantId/orders/:id/update-order-status', {
        url,
        tenantId,
        orderId: id,
        body,
      });
      const response = await fetch(url, {
        method: 'POST',
        cache: 'no-store',
        headers: getB2bAuthHeaders(),
        body: JSON.stringify(body),
      });
      const data = await parseProductCatalogResponse(response);
      console.log('📥 Response: .../update-order-status', data);
      return data;
    } catch (error) {
      console.error('Error in bookingService.updateTenantCatalogOrderStatus:', error);
      throw error;
    }
  },

  /**
   * Update catalogue order customer details
   * (POST /tenants/:tenantId/orders/:orderId/update-customer-details).
   * @param {number|string} orderId
   * @param {{
   *   client_name?: string,
   *   client_mobile?: string,
   *   client_email?: string,
   *   notes?: string,
   * }} payload
   */
  updateCatalogCustomerDetails: async (orderId, payload = {}) => {
    try {
      const id = Number(orderId);
      if (!Number.isInteger(id) || id <= 0) {
        throw new Error('Invalid order id');
      }

      const clientName = String(payload?.client_name ?? '').trim();
      if (!clientName) {
        throw new Error('Client name is required');
      }

      const tenantId = getTenantIdFromBusiness();
      const url = `${getProductCatalogBaseUrl()}/tenants/${tenantId}/orders/${id}/update-customer-details`;
      const body = {
        client_name: clientName,
        client_mobile: String(payload?.client_mobile ?? '').trim(),
        client_email: String(payload?.client_email ?? '').trim(),
        notes: String(payload?.notes ?? '').trim(),
      };
      console.log('🚀 Request: POST .../update-customer-details', {
        url,
        tenantId,
        orderId: id,
        body,
      });
      const response = await fetch(url, {
        method: 'POST',
        cache: 'no-store',
        headers: getB2bAuthHeaders(),
        body: JSON.stringify(body),
      });
      const data = await parseProductCatalogResponse(response);
      console.log('📥 Response: .../update-customer-details', data);
      return data;
    } catch (error) {
      console.error('Error in bookingService.updateCatalogCustomerDetails:', error);
      throw error;
    }
  },

  /**
   * Update catalogue order payment details
   * (POST /tenants/:tenantId/orders/:orderId/update-payment-details).
   * @param {number|string} orderId
   * @param {{
   *   payment_status: string,
   *   payment_stage: string,
   *   payment_method: string,
   *   completed_payment_at?: string|null,
   * }} payload
   */
  updateCatalogPaymentDetails: async (orderId, payload = {}) => {
    try {
      const id = Number(orderId);
      if (!Number.isInteger(id) || id <= 0) {
        throw new Error('Invalid order id');
      }

      const paymentStatus = String(payload?.payment_status || '').toUpperCase();
      const paymentStage = String(payload?.payment_stage || '').toUpperCase();
      const paymentMethod = String(payload?.payment_method || '').toUpperCase();

      if (!CATALOG_PAYMENT_STATUSES.includes(paymentStatus)) {
        throw new Error(`Invalid payment status: ${paymentStatus}`);
      }
      if (!CATALOG_PAYMENT_STAGES.includes(paymentStage)) {
        throw new Error(`Invalid payment stage: ${paymentStage}`);
      }
      if (!CATALOG_PAYMENT_METHODS.includes(paymentMethod)) {
        throw new Error(`Invalid payment method: ${paymentMethod}`);
      }

      const body = {
        payment_status: paymentStatus,
        payment_stage: paymentStage,
        payment_method: paymentMethod,
      };

      // Backend only accepts completed_payment_at when status is PAID or REFUNDED, and the
      // column rejects anything that is not `YYYY-MM-DD HH:mm:ss` (an ISO string errors out).
      if (paymentStatus === 'PAID' || paymentStatus === 'REFUNDED') {
        body.completed_payment_at =
          normalizeCatalogPaymentCompletedAt(payload?.completed_payment_at)
          || formatCatalogPaymentCompletedAt();
      }

      const tenantId = getTenantIdFromBusiness();
      const url = `${getProductCatalogBaseUrl()}/tenants/${tenantId}/orders/${id}/update-payment-details`;
      console.log('🚀 Request: POST .../update-payment-details', {
        url,
        tenantId,
        orderId: id,
        body,
      });
      const response = await fetch(url, {
        method: 'POST',
        cache: 'no-store',
        headers: getB2bAuthHeaders(),
        body: JSON.stringify(body),
      });
      const data = await parseProductCatalogResponse(response);
      console.log('📥 Response: .../update-payment-details', data);
      return data;
    } catch (error) {
      console.error('Error in bookingService.updateCatalogPaymentDetails:', error);
      throw error;
    }
  },

  /**
   * Create a manual catalogue booking (POST /public/orders).
   * Used by B2B staff to book on behalf of clients who cannot self-serve.
   */
  createManualCatalogOrder: async (payload) => {
    try {
      const tenantId = getTenantIdFromBusiness();
      const url = `${getProductCatalogDirectBaseUrl()}/public/orders`;
      const body = {
        tenantId: Number(tenantId),
        catalogType: 'BOOKING',
        ...payload,
        bookingMethod: 'MANUAL',
      };
      console.log('🚀 Request: POST /product-catalog/public/orders', body);
      const response = await fetch(url, {
        method: 'POST',
        cache: 'no-store',
        headers: getB2bAuthHeaders(),
        body: JSON.stringify(body),
      });
      const data = await parseProductCatalogResponse(response);
      console.log('📥 Response: /product-catalog/public/orders', data);
      return data;
    } catch (error) {
      console.error('Error in bookingService.createManualCatalogOrder:', error);
      throw error;
    }
  },

  sendRescheduleWhatsapp: async (payload) => {
    try {
      console.log('🚀 Request: POST /Whatsapp/executeTemplate', payload);
      const response = await fetch(`${getMarketingBaseUrl()}/executeTemplate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      console.log('📥 Response: /Whatsapp/executeTemplate', data);
      return data;
    } catch (error) {
      console.error('Error in bookingService.sendRescheduleWhatsapp:', error);
      throw error;
    }
  }
};


export default bookingService;
