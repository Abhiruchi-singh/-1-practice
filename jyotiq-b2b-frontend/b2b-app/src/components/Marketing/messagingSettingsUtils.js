/**
 * Tenant messaging limits (per-contact marketing frequency cap + quiet hours).
 * Shared by MessagingSettingsPage (configuration) and CreateCampaign (warnings/previews).
 * Enforcement happens server-side — these helpers only normalize the API contract
 * and evaluate quiet-hour windows for UI hints.
 */

import { getAuthItem, getStoredBusiness } from '../../utils/authSessionStorage.js';
import { getB2bApiBaseUrl } from '../../config/apiEndpoints.js';
import { handleAuthError } from '../../services/authService.js';
import { getWhatsappNumbers } from '../../services/marketingService.js';

/** Fixed per-day safety guardrail — enforced by the backend, shown as info-only here. */
export const DAILY_MARKETING_LIMIT = 2;

/** Selectable weekly presets for the per-contact marketing cap. */
export const WEEKLY_LIMIT_OPTIONS = [2, 4, 7];

export const DEFAULT_MESSAGING_SETTINGS = {
  frequencyCapEnabled: true,
  weeklyLimit: 2,
  quietHoursEnabled: false,
  quietHoursStart: '21:00',
  quietHoursEnd: '08:00',
};

const toBool = (value, fallback) => {
  if (value === true || value === 'true' || value === 'Y' || value === 1 || value === '1') return true;
  if (value === false || value === 'false' || value === 'N' || value === 0 || value === '0') return false;
  return fallback;
};

/** Normalize 'H:MM' / 'HH:MM' / 'HH:MM:SS' → 'HH:mm'. Returns null when unparsable. */
export const normalizeHHmm = (value) => {
  const match = String(value ?? '').trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 23 || m > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

const toMinutes = (hhmm) => {
  const normalized = normalizeHHmm(hhmm);
  if (!normalized) return null;
  const [h, m] = normalized.split(':').map(Number);
  return h * 60 + m;
};

/** 'HH:mm' → localized short display, e.g. '9:00 PM'. */
export const formatQuietTime = (hhmm) => {
  const normalized = normalizeHHmm(hhmm);
  if (!normalized) return String(hhmm ?? '');
  return new Date(`2000-01-01T${normalized}:00`).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
};

/** Accepts the API envelope ({ responseCode, response | data | ... }) or a bare settings object. */
export const normalizeMessagingSettings = (raw) => {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_MESSAGING_SETTINGS };
  const source =
    (raw.response && typeof raw.response === 'object' && raw.response)
    || (raw.data && typeof raw.data === 'object' && raw.data)
    || raw;

  const weekly = Number(
    source.weeklyLimit ?? source.weeklyCap ?? source.maxMarketingPerWeek ?? source.maxPerWeek,
  );

  return {
    frequencyCapEnabled: toBool(
      source.frequencyCapEnabled ?? source.capEnabled,
      DEFAULT_MESSAGING_SETTINGS.frequencyCapEnabled,
    ),
    weeklyLimit:
      Number.isFinite(weekly) && weekly > 0
        ? Math.floor(weekly)
        : DEFAULT_MESSAGING_SETTINGS.weeklyLimit,
    quietHoursEnabled: toBool(
      source.quietHoursEnabled ?? source.quietHours,
      DEFAULT_MESSAGING_SETTINGS.quietHoursEnabled,
    ),
    quietHoursStart:
      normalizeHHmm(source.quietHoursStart ?? source.quietStart)
      || DEFAULT_MESSAGING_SETTINGS.quietHoursStart,
    quietHoursEnd:
      normalizeHHmm(source.quietHoursEnd ?? source.quietEnd)
      || DEFAULT_MESSAGING_SETTINGS.quietHoursEnd,
  };
};

/**
 * True when `timeHHmm` falls inside [start, end). Handles overnight windows
 * (e.g. 21:00 → 08:00) and returns false for invalid/empty windows.
 */
export const isWithinQuietHours = (timeHHmm, startHHmm, endHHmm) => {
  const t = toMinutes(timeHHmm);
  const s = toMinutes(startHHmm);
  const e = toMinutes(endHHmm);
  if (t == null || s == null || e == null || s === e) return false;
  return s < e ? t >= s && t < e : t >= s || t < e;
};

/** Extract the excluded-recipient count from the cap-preview response (tolerant of shapes). */
export const parseCapExclusionCount = (res, depth = 0) => {
  const r = res?.response ?? res?.data ?? res;
  if (!r || typeof r !== 'object') return 0;
  const numeric = Number(r.excludedCount ?? r.frequencyCapExcludedCount ?? r.excluded);
  if (Number.isFinite(numeric)) return Math.max(0, Math.floor(numeric));
  const list = r.excludedContacts ?? r.excludedMembers ?? r.excluded ?? r.data;
  if (Array.isArray(list)) return list.length;
  // Unwrap one nested envelope, e.g. { response: { data: { excludedCount } } }
  if (depth === 0 && (r.data || r.response)) return parseCapExclusionCount(r, depth + 1);
  return 0;
};

/** Payload shape sent to POST /Campaign/v1.0/saveMessagingSettings. */
export const buildMessagingSettingsPayload = (settings) => ({
  frequencyCapEnabled: Boolean(settings?.frequencyCapEnabled),
  weeklyLimit: Number(settings?.weeklyLimit) || DEFAULT_MESSAGING_SETTINGS.weeklyLimit,
  quietHoursEnabled: Boolean(settings?.quietHoursEnabled),
  quietHoursStart: normalizeHHmm(settings?.quietHoursStart) || DEFAULT_MESSAGING_SETTINGS.quietHoursStart,
  quietHoursEnd: normalizeHHmm(settings?.quietHoursEnd) || DEFAULT_MESSAGING_SETTINGS.quietHoursEnd,
});

/* ─── Meta portfolio messaging limit ─────────────────────────────────────────
 * Meta sets this, we only display it. Since Oct 2025 the limit is per business
 * portfolio (shared by all its numbers) and counts unique recipients reached
 * outside the 24h window. Ordered ladder from
 * whatsapp_business_manager_messaging_limit (messaging_limit_tier is deprecated).
 */
export const META_MESSAGING_TIERS = [
  { key: 'TIER_250', limit: 250 },
  { key: 'TIER_2K', limit: 2000 },
  { key: 'TIER_10K', limit: 10000 },
  { key: 'TIER_100K', limit: 100000 },
  { key: 'TIER_UNLIMITED', limit: Infinity },
];

/**
 * Pick the tenant's sender WhatsApp number from POST /v1.0/getWhatsappNumbers —
 * prefers the first active (status 'Y') entry, falling back to the first listed.
 * Shape: [{ phone_no_id, phone_no, display_phone_number, status }]
 */
const resolveWhatsappSender = async () => {
  const res = await getWhatsappNumbers();
  const list = res?.response ?? res?.data ?? [];
  if (!Array.isArray(list) || list.length === 0) return null;
  const sender =
    list.find((n) => String(n?.status ?? 'Y').toUpperCase() === 'Y') || list[0];
  return {
    phoneNumberId:
      sender?.phone_no_id ?? sender?.phoneNumberId ?? sender?.phone_number_id ?? null,
    senderPhoneNumber: sender?.display_phone_number ?? sender?.phone_no ?? null,
  };
};

/**
 * Meta's daily messaging limit, resolved live from the backend.
 * GET {b2bApi}/whatsapp/{tenantId}/messaging-limit — tenant-scoped, Bearer accessToken.
 * Exactly one sender identifier is sent: phoneNumberId (preferred) or senderPhoneNumber.
 *
 * Only two response fields are used, per the API contract:
 *   data.rawLimit   → tier  — string tier label, displayed as-is (e.g. "TIER_250")
 *   data.dailyLimit → limit — rolling-24h cap; null for TIER_UNLIMITED / UNTIERED
 * Every other response field is intentionally ignored.
 *
 * @returns {Promise<{ tier: string|null, limit: number|null }>}
 */
export const getMetaMessagingLimit = async () => {
  const tenantId = getStoredBusiness()?.id;
  if (!tenantId) {
    throw new Error('Tenant not available — complete business profile setup first.');
  }

  const token = getAuthItem('accessToken');
  if (!token) {
    throw new Error('Access token not available. Please sign in again.');
  }

  const sender = await resolveWhatsappSender();
  const query = sender?.phoneNumberId
    ? `phoneNumberId=${encodeURIComponent(sender.phoneNumberId)}`
    : sender?.senderPhoneNumber
      ? `senderPhoneNumber=${encodeURIComponent(sender.senderPhoneNumber)}`
      : null;
  if (!query) {
    throw new Error('No WhatsApp sender number configured for this tenant.');
  }

  const url = `${getB2bApiBaseUrl()}/whatsapp/${encodeURIComponent(tenantId)}/messaging-limit?${query}`;
  console.log('🚀 Request: GET /whatsapp/{tenantId}/messaging-limit', { tenantId });
  const response = await fetch(url, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });

  if (handleAuthError(response)) {
    throw new Error('Session expired. Please sign in again.');
  }
  if (!response.ok) {
    throw new Error(`Messaging limit request failed (${response.status})`);
  }

  const data = await response.json();
  console.log('📥 Response: /messaging-limit', data);
  if (data?.responseCode !== '00' || !data?.data) {
    throw new Error(data?.responseMessage || 'Failed to load Meta messaging limit.');
  }

  // Number(null) is 0, not NaN — guard explicitly so an API `null`
  // (e.g. unlimited tier → remainingAllowance null) doesn't become a
  // fake "0 remaining" quota warning.
  const numOrNull = (v) => (v !== null && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
  const dailyLimit = Number(data.data.dailyLimit);
  return {
    tier: data.data.rawLimit ?? null,
    limit: Number.isFinite(dailyLimit) ? dailyLimit : null,
    usedRecipients: numOrNull(data.data.usedRecipients),
    remainingAllowance: numOrNull(data.data.remainingAllowance),
    effectiveDailyLimit: numOrNull(data.data.effectiveDailyLimit),
    warmup: data.data.warmup && typeof data.data.warmup === 'object' ? data.data.warmup : null,
  };
};

/**
 * Task #27: latest persisted Meta restriction/ban state for the tenant's
 * sender number. Returns null when no record exists — callers render nothing.
 */
export const getNumberStatus = async () => {
  const tenantId = getStoredBusiness()?.id;
  if (!tenantId) return null;
  const token = getAuthItem('accessToken');
  if (!token) return null;

  const sender = await resolveWhatsappSender();
  const query = sender?.phoneNumberId
    ? `phoneNumberId=${encodeURIComponent(sender.phoneNumberId)}`
    : sender?.senderPhoneNumber
      ? `senderPhoneNumber=${encodeURIComponent(sender.senderPhoneNumber)}`
      : null;
  if (!query) return null;

  const url = `${getB2bApiBaseUrl()}/whatsapp/${encodeURIComponent(tenantId)}/number-status?${query}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (handleAuthError(response) || !response.ok) return null;
  const data = await response.json();
  return data?.responseCode === '00' ? (data.data || null) : null;
};

/** Task #65: business hours + away auto-reply — GET/PUT /whatsapp/{tenantId}/business-hours. */
export const getBusinessHours = async () => {
  const tenantId = getStoredBusiness()?.id;
  const token = getAuthItem('accessToken');
  if (!tenantId || !token) return null;
  const url = `${getB2bApiBaseUrl()}/whatsapp/${encodeURIComponent(tenantId)}/business-hours`;
  const response = await fetch(url, { method: 'GET', headers: { Authorization: `Bearer ${token}` } });
  if (handleAuthError(response) || !response.ok) return null;
  const data = await response.json();
  return data?.responseCode === '00' ? (data.data || null) : null;
};

export const saveBusinessHours = async (payload) => {
  const tenantId = getStoredBusiness()?.id;
  const token = getAuthItem('accessToken');
  if (!tenantId || !token) return false;
  const url = `${getB2bApiBaseUrl()}/whatsapp/${encodeURIComponent(tenantId)}/business-hours`;
  const response = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload || {}),
  });
  if (handleAuthError(response) || !response.ok) return false;
  const data = await response.json();
  return data?.responseCode === '00';
};

/**
 * Resolve a { tier, limit } payload into ladder position.
 * Falls back to matching a raw numeric `limit` when the tier key is unknown
 * (e.g. TIER_50 / UNTIERED responses Meta can return).
 */
export const resolveMetaTier = (meta) => {
  if (!meta || typeof meta !== 'object') return { index: -1, tier: null, prev: null, next: null };
  let index = META_MESSAGING_TIERS.findIndex((t) => t.key === meta.tier);
  if (index < 0 && Number.isFinite(Number(meta.limit))) {
    index = META_MESSAGING_TIERS.findIndex((t) => t.limit === Number(meta.limit));
  }
  return {
    index,
    tier: index >= 0 ? META_MESSAGING_TIERS[index] : null,
    prev: index > 0 ? META_MESSAGING_TIERS[index - 1] : null,
    next: index >= 0 && index < META_MESSAGING_TIERS.length - 1 ? META_MESSAGING_TIERS[index + 1] : null,
  };
};

/** 250 → '250', 10000 → '10,000', Infinity → null (caller renders the localized "Unlimited"). */
export const formatMetaTierLimit = (limit) =>
  Number.isFinite(limit) ? Number(limit).toLocaleString() : null;
