import { handleAuthError } from './authService.js';
import { getAuthItem } from '../utils/authSessionStorage.js';
import { getSlotManagementBaseUrl } from '../utils/slotManagementBaseUrl.js';

const TRANSIENT_HTTP_STATUSES = new Set([408, 425, 429, 500, 502, 503, 504]);
const MAX_GET_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 350;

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

function getAuthHeaders() {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
  const token = getAccessToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export function getTenantId() {
  try {
    const raw = getAuthItem('business');
    const b = raw ? JSON.parse(raw) : null;
    const id = b?.id ?? b?.tenantId ?? b?.tenant_id;
    if (id != null && String(id).trim() !== '') return String(id);
  } catch {
    /* ignore */
  }
  return '1';
}

function buildUrl(resourcePath) {
  const tenantId = getTenantId();
  const base = getSlotManagementBaseUrl();
  const path = resourcePath.startsWith('/') ? resourcePath : `/${resourcePath}`;
  return `${base}/${tenantId}${path}`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function canRetryMethod(method) {
  const m = String(method || 'GET').toUpperCase();
  // Retry reads and write retries for identical payloads (gateway 502s are common on this API).
  return m === 'GET' || m === 'HEAD' || m === 'PUT' || m === 'DELETE' || m === 'POST';
}

function shouldRetryStatus(status) {
  return TRANSIENT_HTTP_STATUSES.has(Number(status));
}

async function request(url, options = {}, attempt = 1) {
  const method = options.method || 'GET';
  console.log(`🚀 Request: ${method} ${url}`, options.body ? JSON.parse(options.body) : undefined);

  let response;
  try {
    response = await fetch(url, {
      ...options,
      cache: 'no-store',
      headers: { ...getAuthHeaders(), ...options.headers },
    });
  } catch (networkError) {
    if (canRetryMethod(method) && attempt < MAX_GET_RETRIES) {
      await sleep(RETRY_BASE_DELAY_MS * attempt);
      return request(url, options, attempt + 1);
    }
    throw networkError;
  }

  if (handleAuthError(response)) {
    throw new Error('Session expired');
  }

  if (!response.ok && shouldRetryStatus(response.status) && canRetryMethod(method) && attempt < MAX_GET_RETRIES) {
    await sleep(RETRY_BASE_DELAY_MS * attempt);
    return request(url, options, attempt + 1);
  }

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  console.log(`📥 Response: ${method} ${url}`, data);

  if (!response.ok) {
    const msg =
      (data && (data.responseMessage || data.message || data.error)) ||
      `Request failed (${response.status})`;
    throw new Error(msg);
  }

  if (data?.responseCode != null && String(data.responseCode) !== '00') {
    throw new Error(data.responseMessage || data.message || 'Request failed');
  }

  return data ?? { ok: true };
}

// ── Resources (staff) ─────────────────────────────────────────────────────────

export async function fetchResources(status) {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  const data = await request(buildUrl(`/resources${query}`));
  return Array.isArray(data?.data) ? data.data : [];
}

export async function createResource(payload) {
  const data = await request(buildUrl('/resources'), {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data?.data ?? null;
}

export async function updateResource(resourceId, payload) {
  const data = await request(buildUrl(`/resources/${resourceId}`), {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return data?.data ?? null;
}

// ── Resource services ─────────────────────────────────────────────────────────

export async function fetchResourceServices(resourceId) {
  const data = await request(buildUrl(`/resources/${resourceId}/services`));
  return Array.isArray(data?.data) ? data.data : [];
}

export async function assignResourceService(resourceId, { service_id, variant_id = null }) {
  const data = await request(buildUrl(`/resources/${resourceId}/services`), {
    method: 'POST',
    body: JSON.stringify({ service_id, variant_id }),
  });
  return data?.data ?? null;
}

export async function removeResourceService(resourceId, mapId) {
  return request(buildUrl(`/resources/${resourceId}/services/${mapId}`), {
    method: 'DELETE',
  });
}

// ── Schedules ─────────────────────────────────────────────────────────────────

export async function fetchSchedules(resourceId) {
  const data = await request(buildUrl(`/resources/${resourceId}/schedules`));
  return Array.isArray(data?.data) ? data.data : [];
}

export async function createSchedule(resourceId, payload) {
  const data = await request(buildUrl(`/resources/${resourceId}/schedules`), {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data?.data ?? null;
}

export async function deleteSchedule(resourceId, scheduleId) {
  return request(buildUrl(`/resources/${resourceId}/schedules/${scheduleId}`), {
    method: 'DELETE',
  });
}

// ── Overrides ─────────────────────────────────────────────────────────────────

export async function fetchOverrides(resourceId) {
  const data = await request(buildUrl(`/resources/${resourceId}/overrides`));
  return Array.isArray(data?.data) ? data.data : [];
}

export async function createOverride(resourceId, payload) {
  const data = await request(buildUrl(`/resources/${resourceId}/overrides`), {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data?.data ?? null;
}

export async function deleteOverride(resourceId, overrideId) {
  return request(buildUrl(`/resources/${resourceId}/overrides/${overrideId}`), {
    method: 'DELETE',
  });
}

// ── Tenant schedule overrides (holidays, closures, custom hours) ──────────────

export const SCHEDULE_OVERRIDE_TYPES = {
  FULL_DAY_CLOSED: 'FULL_DAY_CLOSED',
  HALF_DAY_CLOSED: 'HALF_DAY_CLOSED',
  CUSTOM_HOURS: 'CUSTOM_HOURS',
};

export async function fetchScheduleOverrides({ from, to } = {}) {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const query = params.toString();
  const data = await request(buildUrl(`/schedule-overrides${query ? `?${query}` : ''}`));
  return Array.isArray(data?.data) ? data.data : [];
}

export async function createScheduleOverride(payload) {
  const data = await request(buildUrl('/schedule-overrides'), {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data?.data?.data ?? data?.data ?? null;
}

export async function createBulkScheduleOverrides(payload) {
  const data = await request(buildUrl('/schedule-overrides/bulk'), {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data?.data ?? null;
}

export async function deleteScheduleOverride(overrideId) {
  return request(buildUrl(`/schedule-overrides/${overrideId}`), {
    method: 'DELETE',
  });
}

export function scheduleOverrideNeedsTimes(overrideType) {
  return (
    overrideType === SCHEDULE_OVERRIDE_TYPES.HALF_DAY_CLOSED ||
    overrideType === SCHEDULE_OVERRIDE_TYPES.CUSTOM_HOURS
  );
}

// ── Tenant schedules (business-wide working hours) ────────────────────────────

/** ISO weekday: Monday = 1 … Sunday = 7 */
export const TENANT_WEEKDAYS = [
  { value: 1, labelKey: 'booking.dayMonday' },
  { value: 2, labelKey: 'booking.dayTuesday' },
  { value: 3, labelKey: 'booking.dayWednesday' },
  { value: 4, labelKey: 'booking.dayThursday' },
  { value: 5, labelKey: 'booking.dayFriday' },
  { value: 6, labelKey: 'booking.daySaturday' },
  { value: 7, labelKey: 'booking.daySunday' },
];

export const TENANT_SESSIONS = ['MORNING', 'AFTERNOON', 'EVENING'];

export const DEFAULT_TENANT_TIMEZONE = 'Asia/Kolkata';

export function tenantDayOfWeekFromDate(dateYmd) {
  const d = new Date(`${dateYmd}T12:00:00`);
  const jsDay = d.getDay();
  return jsDay === 0 ? 7 : jsDay;
}

export function tenantScheduleLocalTime(row, kind) {
  const localKey = kind === 'start' ? 'local_start' : 'local_end';
  const utcKey = kind === 'start' ? 'start_time' : 'end_time';
  const local = row?.[localKey];
  if (local) return normalizeTimeInputValue(local);
  if (row?.[utcKey]) return normalizeTimeInputValue(row[utcKey]);
  return '';
}

export function toTenantApiTime(value) {
  if (!value) return '';
  const t = String(value).trim();
  if (/^\d{2}:\d{2}:\d{2}$/.test(t)) return t;
  if (/^\d{2}:\d{2}$/.test(t)) return `${t}:00`;
  return t;
}

/** API may use ISO 1–7 (Mon–Sun) or 0–6 (Mon–Sun). Normalize to ISO 1–7. */
export function normalizeTenantDayOfWeek(value) {
  const n = Number(value);
  if (Number.isNaN(n)) return null;
  if (n >= 1 && n <= 7) return n;
  if (n >= 0 && n <= 6) return n + 1;
  return null;
}

/** Resolve tenant schedule primary key from API row shape (GET /tenant-schedules). */
export function getTenantScheduleId(row) {
  if (!row) return null;
  const raw = row.id ?? row.tenant_schedule_id ?? row.tenantScheduleId;
  if (raw == null || raw === '') return null;
  const id = Number(raw);
  return Number.isNaN(id) ? null : id;
}

function tenantSessionDraftKey(draft) {
  if (!draft) return '';
  return JSON.stringify({
    enabled: Boolean(draft.enabled),
    start: normalizeTimeInputValue(draft.start) || '',
    end: normalizeTimeInputValue(draft.end) || '',
  });
}

export function isTenantSessionDraftDirty(draft, baseline) {
  return tenantSessionDraftKey(draft) !== tenantSessionDraftKey(baseline);
}

function isNotFoundApiError(error) {
  const msg = String(error?.message || '').toLowerCase();
  return (
    msg.includes('not found') ||
    msg.includes('404') ||
    msg.includes('route not found') ||
    msg.includes('no route')
  );
}

export function findTenantDaySessionSchedule(schedules, dayOfWeek, session) {
  const day = normalizeTenantDayOfWeek(dayOfWeek);
  if (!day || !session) return null;
  const matches = (schedules || []).filter((row) => {
    if (row.schedule_type !== 'DAY_OF_WEEK') return false;
    if (row.session !== session) return false;
    return normalizeTenantDayOfWeek(row.day_of_week) === day;
  });
  if (!matches.length) return null;
  const active = matches.find((row) => isScheduleActive(row));
  return active ?? matches[0];
}

function listTenantDaySessionSchedules(schedules, dayOfWeek, session) {
  const day = normalizeTenantDayOfWeek(dayOfWeek);
  if (!day || !session) return [];
  return (schedules || []).filter((row) => {
    if (row.schedule_type !== 'DAY_OF_WEEK') return false;
    if (row.session !== session) return false;
    return normalizeTenantDayOfWeek(row.day_of_week) === day;
  });
}

export function groupTenantSchedulesByDay(schedules) {
  const grouped = {};
  for (const day of TENANT_WEEKDAYS) {
    grouped[day.value] = { MORNING: null, AFTERNOON: null, EVENING: null };
  }
  for (const row of schedules || []) {
    if (row.schedule_type !== 'DAY_OF_WEEK') continue;
    if (row.day_of_week == null) continue;
    const day = normalizeTenantDayOfWeek(row.day_of_week);
    const session = row.session;
    if (!day || !grouped[day] || !TENANT_SESSIONS.includes(session)) continue;

    const current = grouped[day][session];
    if (!current || (isScheduleActive(row) && !isScheduleActive(current))) {
      grouped[day][session] = row;
    }
  }
  return grouped;
}

/** Weekdays (ISO 1=Mon … 7=Sun) with no active working-hour sessions — recurring weekly off. */
export function getWeeklyOffWeekdays(schedules) {
  const grouped = groupTenantSchedulesByDay(schedules);
  return TENANT_WEEKDAYS.filter(
    (day) => !TENANT_SESSIONS.some((session) => grouped[day.value]?.[session]),
  );
}

export function getWeeklyOffDayValues(schedules) {
  return getWeeklyOffWeekdays(schedules).map((day) => day.value);
}

export function isWeeklyOffDate(dateYmd, weeklyOffDayValues) {
  if (!dateYmd || !weeklyOffDayValues?.length) return false;
  return weeklyOffDayValues.includes(tenantDayOfWeekFromDate(dateYmd));
}

/** Full Mon–Sun picture from tenant DAY_OF_WEEK schedules (open sessions vs weekly off). */
export function buildTenantWeeklySchedule(schedules) {
  const grouped = groupTenantSchedulesByDay(schedules);
  return TENANT_WEEKDAYS.map((day) => {
    const sessions = TENANT_SESSIONS.filter((session) => grouped[day.value]?.[session]).map(
      (session) => {
        const row = grouped[day.value][session];
        return {
          session,
          start: tenantScheduleLocalTime(row, 'start'),
          end: tenantScheduleLocalTime(row, 'end'),
        };
      },
    );
    return {
      value: day.value,
      labelKey: day.labelKey,
      isOpen: sessions.length > 0,
      isWeeklyOff: sessions.length === 0,
      sessions,
    };
  });
}

export function getWeeklyOffDaySet(schedulesOrDayValues) {
  if (!schedulesOrDayValues) return new Set();
  if (Array.isArray(schedulesOrDayValues) && schedulesOrDayValues[0]?.labelKey) {
    return new Set(schedulesOrDayValues.map((day) => day.value));
  }
  if (Array.isArray(schedulesOrDayValues) && typeof schedulesOrDayValues[0] === 'number') {
    return new Set(schedulesOrDayValues);
  }
  return new Set(getWeeklyOffDayValues(schedulesOrDayValues));
}

/** Calendar column index 0=Mon … 6=Sun maps to ISO weekday 1–7. */
export function isoWeekdayFromCalendarColumn(columnIndex) {
  return columnIndex + 1;
}

export function buildTenantSessionDraftsForDay(daySchedules) {
  const drafts = {};
  for (const session of TENANT_SESSIONS) {
    const row = daySchedules?.[session];
    drafts[session] = {
      id: getTenantScheduleId(row),
      enabled: Boolean(row) && isScheduleActive(row),
      start: row ? tenantScheduleLocalTime(row, 'start') : '',
      end: row ? tenantScheduleLocalTime(row, 'end') : '',
    };
  }
  return drafts;
}

export async function fetchTenantSchedules() {
  const data = await request(buildUrl('/tenant-schedules'));
  return Array.isArray(data?.data) ? data.data : [];
}

export async function createTenantSchedule(payload) {
  const data = await request(buildUrl('/tenant-schedules'), {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data?.data ?? null;
}

export async function updateTenantSchedule(scheduleId, payload) {
  const data = await request(buildUrl(`/tenant-schedules/${scheduleId}`), {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return data?.data ?? null;
}

export async function deleteTenantSchedule(scheduleId) {
  const id = getTenantScheduleId({ id: scheduleId });
  if (!id) {
    throw new Error('Invalid tenant schedule id');
  }
  return request(buildUrl(`/tenant-schedules/${id}`), {
    method: 'DELETE',
  });
}

async function deleteTenantScheduleIfExists(scheduleId) {
  try {
    await deleteTenantSchedule(scheduleId);
  } catch (e) {
    if (isNotFoundApiError(e)) return;
    throw e;
  }
}

function buildTenantScheduleCreatePayload(day, session, draft, timezone) {
  return {
    schedule_type: 'DAY_OF_WEEK',
    day_of_week: day,
    session,
    start_time: toTenantApiTime(draft.start),
    end_time: toTenantApiTime(draft.end),
    timezone,
    is_active: 1,
  };
}

/**
 * Backend tenant-schedules API supports GET/POST/DELETE only (no PUT/PATCH update route).
 * Time/session changes are applied by deleting existing row(s) then creating the new one.
 */
async function replaceTenantDaySessionSchedule(workingSchedules, day, session, createPayload) {
  const existingRows = listTenantDaySessionSchedules(workingSchedules, day, session);
  for (const row of existingRows) {
    const id = getTenantScheduleId(row);
    if (id) await deleteTenantScheduleIfExists(id);
  }

  const created = await createTenantSchedule(createPayload);
  let nextSchedules = (workingSchedules || []).filter((row) => {
    if (row.schedule_type !== 'DAY_OF_WEEK') return true;
    if (row.session !== session) return true;
    return normalizeTenantDayOfWeek(row.day_of_week) !== day;
  });
  if (created) nextSchedules = [...nextSchedules, created];
  return { created, workingSchedules: nextSchedules };
}

/**
 * Persist changed session toggles/times for one weekday.
 * Uses POST create + DELETE remove (no PUT — route is not available on slot-management API).
 */
export async function saveTenantSchedulesForDay({
  dayOfWeek,
  sessionDrafts,
  baselineDrafts = null,
  timezone = DEFAULT_TENANT_TIMEZONE,
  schedules = [],
}) {
  const day = normalizeTenantDayOfWeek(dayOfWeek);
  if (!day) {
    throw new Error('Invalid day of week');
  }

  let workingSchedules = Array.isArray(schedules) ? [...schedules] : [];

  for (const session of TENANT_SESSIONS) {
    const draft = sessionDrafts?.[session];
    if (!draft) continue;

    const baseline = baselineDrafts?.[session];
    if (baselineDrafts && !isTenantSessionDraftDirty(draft, baseline)) {
      continue;
    }

    const existingRows = listTenantDaySessionSchedules(workingSchedules, day, session);
    const existingId = getTenantScheduleId(existingRows[0]);

    if (!draft.enabled) {
      for (const row of existingRows) {
        const id = getTenantScheduleId(row);
        if (!id) continue;
        await deleteTenantScheduleIfExists(id);
        workingSchedules = workingSchedules.filter((r) => getTenantScheduleId(r) !== id);
      }
      continue;
    }

    const createPayload = buildTenantScheduleCreatePayload(day, session, draft, timezone);

    if (existingId || existingRows.length > 0) {
      const replaced = await replaceTenantDaySessionSchedule(
        workingSchedules,
        day,
        session,
        createPayload,
      );
      workingSchedules = replaced.workingSchedules;
    } else {
      const created = await createTenantSchedule(createPayload);
      if (created) workingSchedules.push(created);
    }
  }

  return workingSchedules;
}

export async function fetchEffectiveTenantSchedule(resourceId, { date, timezone } = {}) {
  const params = new URLSearchParams();
  if (date) params.set('date', date);
  if (timezone) params.set('timezone', timezone);
  const query = params.toString();
  const data = await request(
    buildUrl(`/tenant-schedules/effective/${resourceId}${query ? `?${query}` : ''}`),
  );
  return data?.data ?? null;
}

// ── Calendar (pre-computed slots for a date range) ─────────────────────────────

const PERIOD_SLOT_KEYS = {
  morning: 'morning_slots',
  afternoon: 'afternoon_slots',
  evening: 'evening_slots',
};

export function monthDateRange(dateYmd) {
  const [y, m] = dateYmd.split('-').map(Number);
  if (!y || !m) return { from: dateYmd, to: dateYmd };
  const lastDay = new Date(y, m, 0).getDate();
  const pad = (n) => String(n).padStart(2, '0');
  return {
    from: `${y}-${pad(m)}-01`,
    to: `${y}-${pad(m)}-${pad(lastDay)}`,
  };
}

export async function fetchAvailability({
  serviceId,
  variantIds,
  date,
  interval = 15,
} = {}) {
  const params = new URLSearchParams();
  if (serviceId != null && serviceId !== '') {
    params.set('serviceId', String(serviceId));
  }
  if (variantIds != null && variantIds !== '') {
    const ids = Array.isArray(variantIds) ? variantIds : [variantIds];
    const joined = ids.filter((id) => id != null && id !== '').join(',');
    if (joined) params.set('variantIds', joined);
  }
  if (date) params.set('date', date);
  if (interval != null) params.set('interval', String(interval));
  const query = params.toString();
  const data = await request(buildUrl(`/availability${query ? `?${query}` : ''}`));
  return data?.data ?? null;
}

export async function fetchCalendar({
  from,
  to,
  resourceId,
  duration,
  bufferMinutes,
} = {}) {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  if (resourceId != null && resourceId !== '') params.set('resource_id', String(resourceId));
  if (duration != null) params.set('duration', String(duration));
  if (bufferMinutes != null) params.set('buffer_minutes', String(bufferMinutes));
  const query = params.toString();
  const data = await request(buildUrl(`/calendar${query ? `?${query}` : ''}`));
  return data?.data ?? null;
}

function inferTimeCategory(slot, periodKey) {
  if (slot?.time_category) return String(slot.time_category).toLowerCase();
  if (slot?.session) {
    return SESSION_TO_CATEGORY[slot.session] || 'morning';
  }
  if (periodKey) return periodKey.replace('_slots', '');
  return 'morning';
}

function slotAvailability(slot) {
  if (slot?.is_available != null) return Boolean(slot.is_available);
  if (slot?.available != null) return Boolean(slot.available);
  if (slot?.bookable != null) return Boolean(slot.bookable);
  if (slot?.status === 'AVAILABLE') return true;
  if (slot?.status === 'UNAVAILABLE' || slot?.status === 'BUSY') return false;
  return true;
}

function normalizeCalendarSlot(slot, dateYmd, periodKey, duration) {
  const startRaw = slot?.start_time ?? slot?.local_start ?? slot?.time ?? slot?.slot_time ?? '';
  const endRaw = slot?.end_time ?? slot?.local_end ?? '';
  const start = String(startRaw).slice(0, 5);
  const end = endRaw ? String(endRaw).slice(0, 5) : '';
  const category = inferTimeCategory(slot, periodKey);
  return {
    id: slot?.id || `${dateYmd}-${category}-${start}-${end || start}`,
    start_time: start,
    end_time: end,
    formatted_start_time: slot?.formatted_start_time || formatTime12(start),
    formatted_end_time: slot?.formatted_end_time || (end ? formatTime12(end) : ''),
    time_category: category,
    is_available: slotAvailability(slot),
    duration: slot?.duration ?? duration,
    schedule_id: slot?.schedule_id ?? null,
    blocked_by_override_id: slot?.blocked_by_override_id ?? slot?.override_id ?? null,
    block_reason: slot?.block_reason ?? slot?.blocked_reason ?? null,
  };
}

function emptyDaySlots() {
  return { morning_slots: [], afternoon_slots: [], evening_slots: [] };
}

function normalizeDaySlots(dayNode, dateYmd, duration) {
  const source = dayNode?.slots && typeof dayNode.slots === 'object' ? dayNode.slots : dayNode;
  if (!source || typeof source !== 'object') return emptyDaySlots();

  const out = emptyDaySlots();
  for (const [period, key] of Object.entries(PERIOD_SLOT_KEYS)) {
    const list = Array.isArray(source[key])
      ? source[key]
      : Array.isArray(source[period])
        ? source[period]
        : [];
    out[key] = list.map((slot) => normalizeCalendarSlot(slot, dateYmd, key, duration));
  }

  if (Array.isArray(source.slots)) {
    for (const slot of source.slots) {
      const category = inferTimeCategory(slot);
      const key = PERIOD_SLOT_KEYS[category] || 'morning_slots';
      out[key].push(normalizeCalendarSlot(slot, dateYmd, key, duration));
    }
  }

  return out;
}

export function parseCalendarDays(calendarData, resourceId, duration = 90) {
  const root = calendarData?.calendar ?? calendarData?.days ?? calendarData ?? {};
  const days = {};

  if (Array.isArray(root)) {
    for (const row of root) {
      const date = String(row?.date ?? row?.local_date ?? '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
      const rowResourceId = row?.resource_id ?? row?.resourceId;
      if (
        resourceId != null &&
        rowResourceId != null &&
        Number(rowResourceId) !== Number(resourceId)
      ) {
        continue;
      }
      days[date] = normalizeDaySlots(row, date, duration);
    }
    return days;
  }

  if (typeof root !== 'object' || root == null) return days;

  for (const [key, value] of Object.entries(root)) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(key)) {
      days[key] = normalizeDaySlots(value, key, duration);
      continue;
    }

    if (
      resourceId != null &&
      String(key) === String(resourceId) &&
      value &&
      typeof value === 'object' &&
      !Array.isArray(value)
    ) {
      for (const [date, dayValue] of Object.entries(value)) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
          days[date] = normalizeDaySlots(dayValue, date, duration);
        }
      }
    }
  }

  return days;
}

export function resolveSlotsDataForDate({
  calendarDays,
  selectedDate,
  schedules,
  overrides,
  duration,
  bufferMinutes,
}) {
  if (calendarDays && Object.prototype.hasOwnProperty.call(calendarDays, selectedDate)) {
    const day = calendarDays[selectedDate];
    return {
      morning_slots: day.morning_slots ?? [],
      afternoon_slots: day.afternoon_slots ?? [],
      evening_slots: day.evening_slots ?? [],
    };
  }

  const all = buildSlotsForDate(schedules, overrides, selectedDate, duration, bufferMinutes);
  return {
    morning_slots: all.filter((s) => s.time_category === 'morning'),
    afternoon_slots: all.filter((s) => s.time_category === 'afternoon'),
    evening_slots: all.filter((s) => s.time_category === 'evening'),
  };
}

// ── Slot helpers (derive display from schedules + overrides responses) ───────────

const SESSION_TO_CATEGORY = {
  MORNING: 'morning',
  AFTERNOON: 'afternoon',
  EVENING: 'evening',
};

export function isScheduleActive(schedule) {
  return Number(schedule?.is_active) !== 0;
}

export function parseTimeToMinutes(timeStr) {
  if (!timeStr) return NaN;
  const parts = String(timeStr).split(':');
  const h = Number(parts[0]);
  const m = Number(parts[1] ?? 0);
  if (Number.isNaN(h) || Number.isNaN(m)) return NaN;
  return h * 60 + m;
}

export function minutesToTimeStr(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Normalize API / user time strings to HH:mm for inputs and pickers. */
export function normalizeTimeInputValue(value) {
  if (value == null || value === '') return '';
  const s = String(value).trim();
  const match = s.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (match) {
    const h = Number(match[1]);
    const m = Number(match[2]);
    if (h >= 0 && h < 24 && m >= 0 && m < 60) {
      return minutesToTimeStr(h * 60 + m);
    }
  }
  const mins = parseTimeToMinutes(s);
  if (!Number.isNaN(mins) && mins >= 0 && mins < 24 * 60) {
    return minutesToTimeStr(mins);
  }
  return '';
}

export function splitTime12(value) {
  const normalized = normalizeTimeInputValue(value);
  if (!normalized) {
    return { hour12: 9, minute: 0, period: 'AM' };
  }
  const mins = parseTimeToMinutes(normalized);
  const h24 = Math.floor(mins / 60);
  const minute = mins % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const hour12 = h24 % 12 || 12;
  return { hour12, minute, period };
}

export function composeTimeFrom12(hour12, minute, period) {
  const h = Number(hour12);
  const m = Number(minute);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 1 || h > 12 || m < 0 || m > 59) {
    return '';
  }
  let h24 = h % 12;
  if (period === 'PM') h24 += 12;
  return minutesToTimeStr(h24 * 60 + m);
}

export function formatTime12(timeStr, periodLabels) {
  const mins = parseTimeToMinutes(timeStr);
  if (Number.isNaN(mins)) return timeStr || '';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const periodKey = h >= 12 ? 'PM' : 'AM';
  const period = periodLabels?.[periodKey] || periodKey;
  const hour12 = h % 12 || 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

/** API uses Monday = 0 */
export function apiDayOfWeek(dateYmd) {
  const d = new Date(`${dateYmd}T12:00:00`);
  return (d.getDay() + 6) % 7;
}

function toLocalYmd(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function scheduleLocalDate(schedule) {
  if (schedule.local_date) return String(schedule.local_date).slice(0, 10);
  if (schedule.specific_date) {
    const d = new Date(schedule.specific_date);
    if (!Number.isNaN(d.getTime())) return toLocalYmd(d);
    return String(schedule.specific_date).slice(0, 10);
  }
  return null;
}

function normalizeOverrideYmd(value) {
  if (value == null || value === '') return '';
  const match = String(value).trim().match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : '';
}

export function overrideLocalDate(override) {
  if (!override) return '';

  const fromOverrideDate2 = normalizeOverrideYmd(override.override_date_2);
  if (fromOverrideDate2) return fromOverrideDate2;

  const fromLocalDate = normalizeOverrideYmd(override.local_date);
  if (fromLocalDate) return fromLocalDate;

  const fromOverrideDateUtc = normalizeOverrideYmd(override.override_date_utc);
  if (fromOverrideDateUtc) return fromOverrideDateUtc;

  if (override.override_date) {
    const d = new Date(override.override_date);
    if (!Number.isNaN(d.getTime())) return toLocalYmd(d);
    return normalizeOverrideYmd(override.override_date);
  }

  return '';
}

export const RESOURCE_OVERRIDE_TYPES = {
  ABSENT: 'ABSENT',
  BUSY: 'BUSY',
};

export const SHIFT_OVERRIDE_REASON_PREFIX = 'shift:';
const SHIFT_OVERRIDE_REASON_TAG_RE = /^shift:(MORNING|AFTERNOON|EVENING)\|/i;
const LEGACY_SHIFT_ABSENT_REASON_RE = /^(Morning|Afternoon|Evening) shift off$/i;

/** Normalize session on a resource override row (MORNING | AFTERNOON | EVENING). */
export function getOverrideSession(override) {
  if (override?.session) {
    const session = String(override.session).trim().toUpperCase();
    if (TENANT_SESSIONS.includes(session)) return session;
  }

  const reason = String(override?.reason || '');
  const tagged = reason.match(SHIFT_OVERRIDE_REASON_TAG_RE);
  if (tagged) return tagged[1].toUpperCase();

  const legacy = reason.match(LEGACY_SHIFT_ABSENT_REASON_RE);
  if (legacy) {
    const map = { morning: 'MORNING', afternoon: 'AFTERNOON', evening: 'EVENING' };
    return map[legacy[1].toLowerCase()] || null;
  }

  return null;
}

export function formatShiftOverrideReason(session, displayReason) {
  return `${SHIFT_OVERRIDE_REASON_PREFIX}${session}|${displayReason}`;
}

export function isShiftBusyOverride(override) {
  return (
    override?.override_type === RESOURCE_OVERRIDE_TYPES.BUSY && Boolean(getOverrideSession(override))
  );
}

export function isStaffUnavailabilityOverride(override) {
  if (isAbsentOverride(override)) return true;
  return isShiftBusyOverride(override);
}

export function isFullDayAbsentOverride(override) {
  return override?.override_type === RESOURCE_OVERRIDE_TYPES.ABSENT && !getOverrideSession(override);
}

export function isSessionAbsentOverride(override) {
  return override?.override_type === RESOURCE_OVERRIDE_TYPES.ABSENT && Boolean(getOverrideSession(override));
}

export function isAbsentOverride(override) {
  return override?.override_type === RESOURCE_OVERRIDE_TYPES.ABSENT;
}

/** Group staff unavailability overrides by local date for custom availability UI. */
export function groupAbsentOverridesByDate(overrides) {
  const map = {};
  for (const row of overrides || []) {
    if (!isStaffUnavailabilityOverride(row)) continue;
    const dateYmd = overrideLocalDate(row);
    if (!dateYmd) continue;
    if (!map[dateYmd]) {
      map[dateYmd] = { fullDay: null, sessions: {} };
    }
    const session = getOverrideSession(row);
    if (session) {
      map[dateYmd].sessions[session] = row;
    } else if (isAbsentOverride(row)) {
      map[dateYmd].fullDay = row;
    }
  }
  return map;
}

export function buildFullDayAbsentOverridePayload({ override_date, reason, timezone }) {
  return {
    override_date,
    override_type: RESOURCE_OVERRIDE_TYPES.ABSENT,
    start_time: null,
    end_time: null,
    reason: reason || 'Custom unavailability',
    ...(timezone ? { timezone } : {}),
  };
}

export function buildSessionBusyOverridePayload({
  override_date,
  session,
  reason,
  start_time,
  end_time,
  timezone,
}) {
  if (!TENANT_SESSIONS.includes(session)) {
    throw new Error('Invalid session');
  }
  if (!start_time || !end_time) {
    throw new Error('Session window times required');
  }
  return {
    override_date,
    override_type: RESOURCE_OVERRIDE_TYPES.BUSY,
    start_time: toTenantApiTime(start_time),
    end_time: toTenantApiTime(end_time),
    reason: formatShiftOverrideReason(session, reason),
    ...(timezone ? { timezone } : {}),
  };
}

/** @deprecated Backend does not persist session on ABSENT — use buildSessionBusyOverridePayload. */
export function buildSessionAbsentOverridePayload({ override_date, session, reason, timezone }) {
  if (!TENANT_SESSIONS.includes(session)) {
    throw new Error('Invalid session');
  }
  return {
    override_date,
    override_type: RESOURCE_OVERRIDE_TYPES.ABSENT,
    session,
    start_time: null,
    end_time: null,
    reason: reason || 'Custom shift unavailability',
    ...(timezone ? { timezone } : {}),
  };
}

function slotMatchesOverrideSession(slot, session) {
  if (!session) return false;
  const slotSession = String(slot?.session || '').trim().toUpperCase();
  if (slotSession === session) return true;
  const category = SESSION_TO_CATEGORY[session];
  return Boolean(category && slot?.time_category === category);
}

export function getActiveSchedulesForDate(schedules, dateYmd) {
  const list = Array.isArray(schedules) ? schedules : [];
  const dow = apiDayOfWeek(dateYmd);
  const specific = list.filter(
    (s) =>
      s.schedule_type === 'SPECIFIC_DATE' &&
      isScheduleActive(s) &&
      scheduleLocalDate(s) === dateYmd,
  );
  const dayOfWeek = list.filter(
    (s) =>
      s.schedule_type === 'DAY_OF_WEEK' && isScheduleActive(s) && Number(s.day_of_week) === dow,
  );
  const allDays = list.filter((s) => s.schedule_type === 'ALL_DAYS' && isScheduleActive(s));

  const sessions = ['MORNING', 'AFTERNOON', 'EVENING'];
  const picked = [];
  for (const session of sessions) {
    let row = specific.find((s) => s.session === session);
    if (!row) row = dayOfWeek.find((s) => s.session === session);
    if (!row) row = allDays.find((s) => s.session === session);
    if (row) picked.push(row);
  }
  return picked;
}

function scheduleTime(schedule, key) {
  const local = schedule[`local_${key === 'start_time' ? 'start' : 'end'}`];
  if (local) return String(local).slice(0, 5);
  if (schedule[key]) return String(schedule[key]).slice(0, 5);
  return '';
}

export function generateSlotsFromSchedules(activeSchedules, dateYmd, duration, bufferMinutes) {
  const slots = [];
  const step = Math.max(1, Number(duration) + Number(bufferMinutes || 0));

  for (const sched of activeSchedules) {
    const start = parseTimeToMinutes(scheduleTime(sched, 'start_time'));
    const end = parseTimeToMinutes(scheduleTime(sched, 'end_time'));
    const category = SESSION_TO_CATEGORY[sched.session] || 'morning';
    if (Number.isNaN(start) || Number.isNaN(end) || start >= end) continue;

    for (let t = start; t + duration <= end; t += step) {
      const slotStart = minutesToTimeStr(t);
      const slotEnd = minutesToTimeStr(t + duration);
      slots.push({
        id: `${dateYmd}-${category}-${slotStart}-${slotEnd}`,
        start_time: slotStart,
        end_time: slotEnd,
        formatted_start_time: formatTime12(slotStart),
        formatted_end_time: formatTime12(slotEnd),
        time_category: category,
        is_available: true,
        duration,
        schedule_id: sched.id,
      });
    }
  }

  return slots;
}

function timesOverlap(slotStart, slotEnd, busyStart, busyEnd) {
  return slotStart < busyEnd && slotEnd > busyStart;
}

export function applyOverridesToSlots(slots, overrides, dateYmd) {
  const dayOverrides = (overrides || []).filter((o) => overrideLocalDate(o) === dateYmd);
  const fullDayAbsent = dayOverrides.find((o) => isFullDayAbsentOverride(o));
  if (fullDayAbsent) {
    return slots.map((slot) => ({
      ...slot,
      is_available: false,
      blocked_by_override_id: fullDayAbsent.id,
      block_reason: 'ABSENT',
    }));
  }

  const sessionAbsents = dayOverrides.filter((o) => isSessionAbsentOverride(o));
  const busyOverrides = dayOverrides.filter((o) => o.override_type === RESOURCE_OVERRIDE_TYPES.BUSY);
  return slots.map((slot) => {
    for (const absent of sessionAbsents) {
      const session = getOverrideSession(absent);
      if (slotMatchesOverrideSession(slot, session)) {
        return {
          ...slot,
          is_available: false,
          blocked_by_override_id: absent.id,
          block_reason: 'ABSENT',
        };
      }
    }

    const sStart = parseTimeToMinutes(slot.start_time);
    const sEnd = parseTimeToMinutes(slot.end_time);
    for (const busy of busyOverrides) {
      const bStart = parseTimeToMinutes(busy.local_start || busy.start_time);
      const bEnd = parseTimeToMinutes(busy.local_end || busy.end_time);
      if (Number.isNaN(bStart) || Number.isNaN(bEnd)) continue;
      if (timesOverlap(sStart, sEnd, bStart, bEnd)) {
        return {
          ...slot,
          is_available: false,
          blocked_by_override_id: busy.id,
          block_reason: 'BUSY',
        };
      }
    }
    return slot;
  });
}

export function buildSlotsForDate(schedules, overrides, dateYmd, duration, bufferMinutes) {
  const active = getActiveSchedulesForDate(schedules, dateYmd);
  const base = generateSlotsFromSchedules(active, dateYmd, duration, bufferMinutes);
  return applyOverridesToSlots(base, overrides, dateYmd);
}

export const DEFAULT_SLOT_CONFIG = {
  morning_start: '09:00',
  morning_end: '12:00',
  afternoon_start: '12:00',
  afternoon_end: '17:00',
  evening_start: '17:00',
  evening_end: '21:00',
  buffer_minutes: 30,
};

export function schedulesToConfig(schedules) {
  const config = { ...DEFAULT_SLOT_CONFIG };
  const scheduleIds = { morning: null, afternoon: null, evening: null };
  const allDays = (schedules || []).filter(
    (s) => s.schedule_type === 'ALL_DAYS' && isScheduleActive(s),
  );

  for (const row of allDays) {
    const start = scheduleTime(row, 'start_time');
    const end = scheduleTime(row, 'end_time');
    if (row.session === 'MORNING') {
      config.morning_start = start || config.morning_start;
      config.morning_end = end || config.morning_end;
      scheduleIds.morning = row.id;
    } else if (row.session === 'AFTERNOON') {
      config.afternoon_start = start || config.afternoon_start;
      config.afternoon_end = end || config.afternoon_end;
      scheduleIds.afternoon = row.id;
    } else if (row.session === 'EVENING') {
      config.evening_start = start || config.evening_start;
      config.evening_end = end || config.evening_end;
      scheduleIds.evening = row.id;
    }
  }

  return { config, scheduleIds };
}

export function getPeriodWindow(config, periodId) {
  const map = {
    morning: ['morning_start', 'morning_end'],
    afternoon: ['afternoon_start', 'afternoon_end'],
    evening: ['evening_start', 'evening_end'],
  };
  const keys = map[periodId];
  if (!keys) return { start: '', end: '' };
  return { start: config[keys[0]], end: config[keys[1]] };
}

export function resolveSessionWindowFromEffective(effectivePreview, session) {
  if (!effectivePreview || !session) return { start: '', end: '' };

  let row = null;
  if (Array.isArray(effectivePreview)) {
    row = effectivePreview.find((r) => r.session === session);
  } else {
    row = effectivePreview[session] || effectivePreview[session.toLowerCase()];
  }
  if (!row) return { start: '', end: '' };

  return {
    start: tenantScheduleLocalTime(row, 'start'),
    end: tenantScheduleLocalTime(row, 'end'),
  };
}

export function resolveSessionWindowFromSchedules(schedules, dateYmd, session) {
  const active = getActiveSchedulesForDate(schedules, dateYmd);
  const row = active.find((s) => s.session === session);
  if (!row) return { start: '', end: '' };
  return {
    start: tenantScheduleLocalTime(row, 'start'),
    end: tenantScheduleLocalTime(row, 'end'),
  };
}

export function resolveSessionWindow({ effectivePreview, schedules, dateYmd, session }) {
  const fromEffective = resolveSessionWindowFromEffective(effectivePreview, session);
  if (fromEffective.start && fromEffective.end) return fromEffective;

  const fromSchedules = resolveSessionWindowFromSchedules(schedules, dateYmd, session);
  if (fromSchedules.start && fromSchedules.end) return fromSchedules;

  const periodId = SESSION_TO_CATEGORY[session];
  if (!periodId) return { start: '', end: '' };
  return getPeriodWindow(DEFAULT_SLOT_CONFIG, periodId);
}

export async function createShiftBusyOverride(
  resourceId,
  { override_date, session, reason, schedules, effectivePreview, timezone },
) {
  const window = resolveSessionWindow({
    effectivePreview,
    schedules,
    dateYmd: override_date,
    session,
  });
  if (!window.start || !window.end) {
    throw new Error(`No working hours for ${session} on ${override_date}`);
  }
  return createOverride(
    resourceId,
    buildSessionBusyOverridePayload({
      override_date,
      session,
      reason,
      start_time: window.start,
      end_time: window.end,
      timezone,
    }),
  );
}

const slotManagementService = {
  getTenantId,
  fetchResources,
  createResource,
  updateResource,
  fetchResourceServices,
  assignResourceService,
  removeResourceService,
  fetchSchedules,
  createSchedule,
  deleteSchedule,
  fetchOverrides,
  createOverride,
  deleteOverride,
  SCHEDULE_OVERRIDE_TYPES,
  fetchScheduleOverrides,
  createScheduleOverride,
  createBulkScheduleOverrides,
  deleteScheduleOverride,
  scheduleOverrideNeedsTimes,
  fetchTenantSchedules,
  createTenantSchedule,
  updateTenantSchedule,
  deleteTenantSchedule,
  fetchEffectiveTenantSchedule,
  fetchAvailability,
  TENANT_WEEKDAYS,
  TENANT_SESSIONS,
  DEFAULT_TENANT_TIMEZONE,
  tenantDayOfWeekFromDate,
  tenantScheduleLocalTime,
  toTenantApiTime,
  normalizeTenantDayOfWeek,
  getTenantScheduleId,
  findTenantDaySessionSchedule,
  isTenantSessionDraftDirty,
  saveTenantSchedulesForDay,
  groupTenantSchedulesByDay,
  getWeeklyOffWeekdays,
  getWeeklyOffDayValues,
  isWeeklyOffDate,
  buildTenantWeeklySchedule,
  getWeeklyOffDaySet,
  isoWeekdayFromCalendarColumn,
  buildTenantSessionDraftsForDay,
  fetchCalendar,
  monthDateRange,
  parseCalendarDays,
  resolveSlotsDataForDate,
  buildSlotsForDate,
  schedulesToConfig,
  getPeriodWindow,
  overrideLocalDate,
  RESOURCE_OVERRIDE_TYPES,
  getOverrideSession,
  isFullDayAbsentOverride,
  isSessionAbsentOverride,
  isAbsentOverride,
  groupAbsentOverridesByDate,
  buildFullDayAbsentOverridePayload,
  buildSessionAbsentOverridePayload,
  buildSessionBusyOverridePayload,
  createShiftBusyOverride,
  resolveSessionWindow,
  isStaffUnavailabilityOverride,
  isShiftBusyOverride,
  formatShiftOverrideReason,
  SHIFT_OVERRIDE_REASON_PREFIX,
  getActiveSchedulesForDate,
};

export default slotManagementService;
