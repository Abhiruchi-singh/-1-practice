import { DEFAULT_SLOT_CONFIG } from '../../services/slotManagementService.js';

const SLOT_PERIODS = [
  ['morning_start', 'morning_end'],
  ['afternoon_start', 'afternoon_end'],
  ['evening_start', 'evening_end'],
];

/** Default hourly slots when the available-slots API is unavailable. */
export const FALLBACK_SLOT_START_TIMES = Object.freeze([
  '10:00:00',
  '11:00:00',
  '12:00:00',
  '13:00:00',
  '14:00:00',
  '15:00:00',
  '16:00:00',
  '17:00:00',
  '18:00:00',
  '19:00:00',
  '20:00:00',
]);

function parseMinutes(timeStr) {
  const [h, m] = String(timeStr || '00:00').split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return NaN;
  return h * 60 + m;
}

function minutesToSlotTime(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
}

function normalizeTimeForApi(time) {
  if (!time) return null;
  const t = String(time).trim();
  if (/^\d{2}:\d{2}:\d{2}$/.test(t)) return t;
  if (/^\d{2}:\d{2}$/.test(t)) return `${t}:00`;
  return t;
}

/** Resolve slot start from current and legacy availability API field names. */
function resolveSlotStartTime(slot) {
  const raw =
    slot?.start
    ?? slot?.start_local
    ?? slot?.start_utc
    ?? slot?.time
    ?? slot?.slot_time
    ?? '';
  if (!raw) return null;
  return normalizeTimeForApi(String(raw).trim());
}

function mapApiResourceToEntry(resource) {
  return {
    resourceId: resource?.resource_id ?? resource?.resourceId ?? null,
    resourceName: resource?.resource_name ?? resource?.resourceName ?? null,
    resourceColor: resource?.resource_color ?? resource?.resourceColor ?? null,
    iso: resource?.iso ?? null,
  };
}

function resolveResourceEntriesFromSlot(slot) {
  if (Array.isArray(slot?.resources) && slot.resources.length > 0) {
    return slot.resources.map(mapApiResourceToEntry);
  }

  const ids = Array.isArray(slot?.resource_ids) ? slot.resource_ids : [];
  const names = Array.isArray(slot?.resource_names) ? slot.resource_names : [];
  return ids.map((id, index) => ({
    resourceId: id,
    resourceName: names[index] ?? null,
    resourceColor: null,
    iso: null,
  }));
}

function buildCapacityFromAggregatedSlot(slot, resourceCount) {
  const total = resourceCount > 0 ? resourceCount : 1;
  const available = firstNonNegativeNumber([slot?.available_seats]) ?? total;
  const resolvedAvailable = Math.min(total, available);
  return {
    total,
    available: resolvedAvailable,
    booked: Math.max(0, total - resolvedAvailable),
    seats: null,
    hasExplicitSeats: false,
  };
}

function buildSeatsForAggregatedSlot(time, resourceEntries, capacityInfo) {
  if (resourceEntries.length > 1) {
    const availableCount = capacityInfo.available;
    return resourceEntries.map((resource, index) => ({
      id: `${time}-r-${resource.resourceId}`,
      number: index + 1,
      status: index < availableCount ? 'available' : 'booked',
      label: String(index + 1),
      resourceId: resource.resourceId,
      resourceName: resource.resourceName,
      resourceColor: resource.resourceColor,
      iso: resource.iso ?? null,
    }));
  }

  return buildSeatsForShowtime(time, capacityInfo, resourceEntries);
}

/** Display: 10:00 AM, 12:00 PM, 1:00 PM */
export function formatSlotTime12(timeStr) {
  const mins = parseMinutes(String(timeStr || '').slice(0, 5));
  if (Number.isNaN(mins)) return String(timeStr || '');
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function flattenSlots(slotsData) {
  const groups = ['morning_slots', 'afternoon_slots', 'evening_slots'];
  const out = [];
  for (const key of groups) {
    const list = Array.isArray(slotsData?.[key]) ? slotsData[key] : [];
    for (const slot of list) {
      const time = slot?.time ?? slot?.start_time ?? slot?.slot_time;
      if (time && slot?.available !== false && slot?.is_available !== false) {
        out.push({ time: normalizeTimeForApi(time), raw: slot });
      }
    }
  }
  return out;
}

/** Build slots from schedule windows when package duration is known. */
export function buildFallbackSlotsFromSchedule(
  durationMinutes = 30,
  bufferMinutes = DEFAULT_SLOT_CONFIG.buffer_minutes,
) {
  const duration = Math.max(1, Number(durationMinutes) || 30);
  const step = duration + Math.max(0, Number(bufferMinutes) || 0);
  const seen = new Set();
  const slots = [];

  for (const [startKey, endKey] of SLOT_PERIODS) {
    const start = parseMinutes(DEFAULT_SLOT_CONFIG[startKey]);
    const end = parseMinutes(DEFAULT_SLOT_CONFIG[endKey]);
    if (Number.isNaN(start) || Number.isNaN(end) || start >= end) continue;

    for (let t = start; t + duration <= end; t += step) {
      const time = minutesToSlotTime(t);
      if (seen.has(time)) continue;
      seen.add(time);
      slots.push({ time, raw: { source: 'fallback', generated: true } });
    }
  }

  return slots.sort((a, b) => a.time.localeCompare(b.time));
}

/** Hourly fallback slots from the static array. */
export function buildFallbackSlots(durationMinutes = 30) {
  const duration = Math.max(1, Number(durationMinutes) || 30);
  const dayEnd = parseMinutes('21:00');
  const fromArray = FALLBACK_SLOT_START_TIMES.filter((time) => {
    const start = parseMinutes(time);
    return !Number.isNaN(start) && start + duration <= dayEnd;
  }).map((time) => ({ time, raw: { source: 'fallback' } }));

  if (fromArray.length > 0) return fromArray;
  return buildFallbackSlotsFromSchedule(duration);
}

export function extractSlotsFromApiResponse(response) {
  if (response?.status !== 0 || !response?.data?.slots_by_date) return [];
  return flattenSlots(response.data.slots_by_date);
}

function buildAvailabilitySlotEntry(slot, resource, data) {
  const time = resolveSlotStartTime(slot);
  if (!time) return null;

  const resourceMeta = {
    resourceId: resource?.resource_id ?? null,
    resourceName: resource?.resource_name ?? null,
    resourceColor: resource?.resource_color ?? null,
    iso: slot?.iso ?? null,
  };

  return {
    time,
    raw: {
      source: 'slot-management-availability',
      iso: slot?.iso ?? null,
      start: slot?.start ?? null,
      startLocal: slot?.start_local ?? slot?.start ?? null,
      startUtc: slot?.start_utc ?? null,
      date: slot?.date ?? slot?.date_local ?? data?.date ?? null,
      dateLocal: slot?.date_local ?? slot?.date ?? null,
      utcOffset: slot?.utc_offset ?? null,
      intervalMinutes: data?.interval_minutes ?? null,
      totalDurationMinutes: data?.total_duration_minutes ?? null,
      timezone: data?.timezone ?? resource?.timezone ?? null,
      ...resourceMeta,
      resources: [resourceMeta],
    },
  };
}

function extractSlotsFromAggregatedSlots(data) {
  const aggregatedSlots = Array.isArray(data?.slots) ? data.slots : [];
  if (!aggregatedSlots.length) return [];

  return aggregatedSlots
    .map((slot) => {
      const time = resolveSlotStartTime(slot);
      if (!time) return null;

      const resourceEntries = resolveResourceEntriesFromSlot(slot);
      return {
        time,
        raw: {
          source: 'slot-management-availability',
          aggregated: true,
          date: slot?.date ?? data?.date ?? null,
          start: slot?.start ?? null,
          availableSeats: slot?.available_seats ?? null,
          resourceIds: slot?.resource_ids ?? resourceEntries.map((row) => row.resourceId),
          resourceNames: slot?.resource_names ?? resourceEntries.map((row) => row.resourceName),
          intervalMinutes: data?.interval_minutes ?? null,
          totalDurationMinutes: data?.total_duration_minutes ?? null,
          timezone: data?.timezone ?? null,
          resources: resourceEntries,
        },
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.time.localeCompare(b.time));
}

/** Map GET /slot-management/{tenantId}/availability response → flat slot list. */
export function extractSlotsFromAvailabilityResponse(data) {
  const fromAggregated = extractSlotsFromAggregatedSlots(data);
  if (fromAggregated.length > 0) return fromAggregated;

  const resources = Array.isArray(data?.resources) ? data.resources : [];
  if (!resources.length) return [];

  const byTime = new Map();

  for (const resource of resources) {
    const sessions = Array.isArray(resource?.sessions) ? resource.sessions : [];
    for (const session of sessions) {
      const available = Array.isArray(session?.available_slots) ? session.available_slots : [];
      for (const slot of available) {
        const entry = buildAvailabilitySlotEntry(slot, resource, data);
        if (!entry) continue;

        const existing = byTime.get(entry.time);
        if (!existing) {
          byTime.set(entry.time, entry);
          continue;
        }

        const resourcesForSlot = existing.raw.resources || [];
        const alreadyListed = resourcesForSlot.some(
          (row) => row.resourceId === entry.raw.resourceId,
        );
        if (!alreadyListed) {
          resourcesForSlot.push({
            resourceId: entry.raw.resourceId,
            resourceName: entry.raw.resourceName,
            resourceColor: entry.raw.resourceColor,
            iso: entry.raw.iso,
          });
        }
        existing.raw.resources = resourcesForSlot;
      }
    }
  }

  return Array.from(byTime.values()).sort((a, b) => a.time.localeCompare(b.time));
}

/** Main package + selected add-on variant IDs for GET /availability. */
export function buildAvailabilityVariantIds(mainVariantIds, selectedAddons = {}, addons = []) {
  const mains = (Array.isArray(mainVariantIds) ? mainVariantIds : [mainVariantIds])
    .map((id) => Number(id))
    .filter((id) => Number.isFinite(id) && id > 0);
  const addonIds = Object.entries(selectedAddons)
    .filter(([variantId]) => addons.some((addon) => String(addon.variantId) === variantId))
    .map(([variantId]) => Number(variantId));

  return [...new Set(
    [...mains, ...addonIds].filter((id) => Number.isFinite(id) && id > 0),
  )];
}

/** Combined service duration (main package(s) + selected add-ons). */
export function resolveTotalBookingDurationMinutes(mainPackages, selectedAddons = {}, addons = []) {
  const packages = Array.isArray(mainPackages)
    ? mainPackages
    : (mainPackages ? [mainPackages] : []);
  if (!packages.length) return null;

  let total = 0;
  for (const pkg of packages) {
    total += Number(pkg?.durationMinutes) || 0;
  }
  for (const [variantId, qty] of Object.entries(selectedAddons)) {
    const addon = addons.find((item) => String(item.variantId) === variantId);
    if (!addon) continue;
    const addonDuration = Number(addon.durationMinutes) || 0;
    const addonQty = Math.max(1, Number(qty) || 1);
    total += addonDuration * addonQty;
  }

  return total > 0 ? total : null;
}

/**
 * Prefer API slots; fall back to generated/static slots when API is empty or errored.
 * @returns {{ slots: Array<{ time: string, raw: unknown }>, source: 'api' | 'fallback' }}
 */
export function resolveAvailableSlots(apiResponse, durationMinutes) {
  const fromApi = extractSlotsFromApiResponse(apiResponse);
  if (fromApi.length > 0) {
    return { slots: fromApi, source: 'api' };
  }
  return { slots: buildFallbackSlots(durationMinutes), source: 'fallback' };
}

/**
 * Resolve slots from slot-management availability API.
 * Empty successful responses return no slots (do not fabricate availability).
 * @returns {{ slots: Array<{ time: string, raw: unknown }>, source: 'api' | 'fallback', meta?: object }}
 */
export function resolveAvailabilitySlots(apiData, durationMinutes, { allowFallback = true } = {}) {
  const theaterModel =
    apiData != null
      ? buildTheaterAvailabilityModel(apiData)
      : buildTheaterModelFromFlatSlots([]);
  const fromApi = extractSlotsFromAvailabilityResponse(apiData);
  const meta = {
    date: apiData?.date ?? null,
    timezone: apiData?.timezone ?? null,
    intervalMinutes: apiData?.interval_minutes ?? null,
    totalDurationMinutes: apiData?.total_duration_minutes ?? null,
    resourceCount: Array.isArray(apiData?.resources) ? apiData.resources.length : 0,
    slotCount: Array.isArray(apiData?.slots) ? apiData.slots.length : 0,
  };

  if (theaterModel.showtimeCount > 0) {
    return {
      slots: fromApi,
      theaterModel,
      source: 'api',
      meta,
    };
  }

  if (apiData != null) {
    return {
      slots: [],
      theaterModel,
      source: 'api',
      meta,
    };
  }

  if (allowFallback) {
    const fallbackSlots = buildFallbackSlots(durationMinutes);
    return {
      slots: fallbackSlots,
      theaterModel: buildTheaterModelFromFlatSlots(fallbackSlots),
      source: 'fallback',
    };
  }

  return {
    slots: [],
    theaterModel,
    source: 'api',
  };
}

const PERIOD_ORDER = ['morning', 'afternoon', 'evening'];

/** Classify a slot time into morning / afternoon / evening using schedule windows. */
export function getSlotPeriod(timeStr, config = DEFAULT_SLOT_CONFIG) {
  const mins = parseMinutes(String(timeStr || '').slice(0, 5));
  if (Number.isNaN(mins)) return 'evening';

  const afternoonStart = parseMinutes(config.afternoon_start);
  const eveningStart = parseMinutes(config.evening_start);

  if (!Number.isNaN(afternoonStart) && mins < afternoonStart) return 'morning';
  if (!Number.isNaN(eveningStart) && mins < eveningStart) return 'afternoon';
  return 'evening';
}

/** Group flat slot list into ordered period buckets for UI display. */
export function groupSlotsByPeriod(slots, config = DEFAULT_SLOT_CONFIG) {
  const buckets = { morning: [], afternoon: [], evening: [] };
  for (const slot of slots || []) {
    const period = getSlotPeriod(slot?.time, config);
    buckets[period].push(slot);
  }
  return PERIOD_ORDER
    .filter((id) => buckets[id].length > 0)
    .map((id) => ({ id, slots: buckets[id] }));
}

const PERIOD_LABEL_KEYS = {
  morning: 'booking.manualPeriodMorning',
  afternoon: 'booking.manualPeriodAfternoon',
  evening: 'booking.manualPeriodEvening',
};

function firstPositiveNumber(values) {
  for (const value of values) {
    const n = Number(value);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return null;
}

function firstNonNegativeNumber(values) {
  for (const value of values) {
    const n = Number(value);
    if (Number.isFinite(n) && n >= 0) return n;
  }
  return null;
}

function seatStatusFromPayload(seat) {
  const status = String(seat?.status ?? seat?.seat_status ?? '').toUpperCase();
  if (status === 'BOOKED' || status === 'OCCUPIED' || status === 'UNAVAILABLE') return 'booked';
  if (seat?.is_available === false || seat?.available === false || seat?.bookable === false) {
    return 'booked';
  }
  return 'available';
}

/** Parse capacity metadata from an availability slot payload. */
export function resolveSlotCapacityInfo(slot) {
  if (Array.isArray(slot?.seats) && slot.seats.length > 0) {
    const seats = slot.seats.map((seat, index) => {
      const number = Number(seat?.seat_number ?? seat?.number ?? index + 1);
      return {
        id: String(seat?.id ?? seat?.seat_id ?? `seat-${number}`),
        number,
        status: seatStatusFromPayload(seat),
        label: seat?.label ?? seat?.name ?? null,
        resourceId: seat?.resource_id ?? seat?.resourceId ?? null,
        resourceName: seat?.resource_name ?? seat?.resourceName ?? null,
        resourceColor: seat?.resource_color ?? seat?.resourceColor ?? null,
      };
    });
    const available = seats.filter((seat) => seat.status === 'available').length;
    return {
      total: seats.length,
      available,
      booked: seats.length - available,
      seats,
      hasExplicitSeats: true,
    };
  }

  const total = firstPositiveNumber([
    slot?.capacity,
    slot?.total_capacity,
    slot?.max_capacity,
    slot?.seat_capacity,
  ]);

  const available = firstNonNegativeNumber([
    slot?.available_capacity,
    slot?.remaining_capacity,
    slot?.available_seats,
    slot?.free_capacity,
    slot?.available_count,
  ]);

  const booked = firstNonNegativeNumber([
    slot?.booked_count,
    slot?.booked,
    slot?.occupied,
    slot?.used_capacity,
  ]);

  if (total != null) {
    const resolvedAvailable =
      available != null
        ? Math.min(total, available)
        : booked != null
          ? Math.max(0, total - booked)
          : total;
    const resolvedBooked =
      booked != null ? Math.min(total, booked) : Math.max(0, total - resolvedAvailable);
    return {
      total,
      available: resolvedAvailable,
      booked: resolvedBooked,
      seats: null,
      hasExplicitSeats: false,
    };
  }

  return {
    total: 1,
    available: 1,
    booked: 0,
    seats: null,
    hasExplicitSeats: false,
  };
}

function buildSeatsForShowtime(time, capacityInfo, resourceEntries) {
  if (capacityInfo.hasExplicitSeats) {
    return capacityInfo.seats.map((seat) => ({
      ...seat,
      id: `${time}-${seat.id}`,
      iso: resourceEntries.find((row) => row.resourceId === seat.resourceId)?.iso ?? null,
    }));
  }

  if (resourceEntries.length > 1) {
    return resourceEntries.map((resource, index) => ({
      id: `${time}-r-${resource.resourceId}`,
      number: index + 1,
      status: 'available',
      label: String(index + 1),
      resourceId: resource.resourceId,
      resourceName: resource.resourceName,
      resourceColor: resource.resourceColor,
      iso: resource.iso ?? null,
    }));
  }

  const seats = [];
  const total = Math.max(1, Number(capacityInfo.total) || 1);
  const booked = Math.min(total, Math.max(0, Number(capacityInfo.booked) || 0));
  const resource = resourceEntries[0] ?? null;

  for (let index = 1; index <= total; index += 1) {
    seats.push({
      id: `${time}-s-${index}`,
      number: index,
      status: index <= booked ? 'booked' : 'available',
      label: String(index),
      resourceId: resource?.resourceId ?? null,
      resourceName: resource?.resourceName ?? null,
      resourceColor: resource?.resourceColor ?? null,
      iso: resource?.iso ?? null,
    });
  }

  return seats;
}

function mergeCapacityInfo(current, incoming) {
  if (incoming.hasExplicitSeats) return incoming;
  if (current.hasExplicitSeats) return current;
  return {
    total: Math.max(current.total, incoming.total),
    available: Math.max(current.available, incoming.available),
    booked: Math.max(current.booked, incoming.booked),
    seats: null,
    hasExplicitSeats: false,
  };
}

function buildTheaterModelFromAggregatedSlots(data, aggregatedSlots, config = DEFAULT_SLOT_CONFIG) {
  const showtimes = aggregatedSlots
    .map((slot) => {
      const time = resolveSlotStartTime(slot);
      if (!time) return null;

      const resourceEntries = resolveResourceEntriesFromSlot(slot);
      const capacityInfo = buildCapacityFromAggregatedSlot(slot, resourceEntries.length);
      const seats = buildSeatsForAggregatedSlot(time, resourceEntries, capacityInfo);
      const availableCount = seats.filter((seat) => seat.status === 'available').length;

      return {
        time,
        timeLabel: formatSlotTime12(time),
        seats,
        availableCount,
        totalCount: seats.length,
        isFull: availableCount === 0,
        resourceEntries,
        raw: {
          slot,
          data,
        },
      };
    })
    .filter(Boolean)
    .filter((showtime) => !showtime.isFull)
    .sort((a, b) => a.time.localeCompare(b.time));

  const periodBuckets = { morning: [], afternoon: [], evening: [] };
  for (const showtime of showtimes) {
    periodBuckets[getSlotPeriod(showtime.time, config)].push(showtime);
  }

  return {
    date: data?.date ?? null,
    timezone: data?.timezone ?? null,
    intervalMinutes: data?.interval_minutes ?? null,
    totalDurationMinutes: data?.total_duration_minutes ?? null,
    totalSeatsAvailable: showtimes.reduce((sum, row) => sum + row.availableCount, 0),
    showtimeCount: showtimes.length,
    periods: PERIOD_ORDER
      .filter((id) => periodBuckets[id].length > 0)
      .map((id) => ({
        id,
        labelKey: PERIOD_LABEL_KEYS[id],
        showtimes: periodBuckets[id],
      })),
  };
}

/**
 * Map availability API data into a cinema-style showtime + seat model.
 * @returns {{
 *   date: string|null,
 *   timezone: string|null,
 *   intervalMinutes: number|null,
 *   totalDurationMinutes: number|null,
 *   totalSeatsAvailable: number,
 *   showtimeCount: number,
 *   periods: Array<{ id: string, labelKey: string, showtimes: Array<object> }>
 * }}
 */
export function buildTheaterAvailabilityModel(data, config = DEFAULT_SLOT_CONFIG) {
  const aggregatedSlots = Array.isArray(data?.slots) ? data.slots : [];
  if (aggregatedSlots.length > 0) {
    return buildTheaterModelFromAggregatedSlots(data, aggregatedSlots, config);
  }

  const resources = Array.isArray(data?.resources) ? data.resources : [];
  const showtimeMap = new Map();

  for (const resource of resources) {
    const sessions = Array.isArray(resource?.sessions) ? resource.sessions : [];
    for (const session of sessions) {
      const available = Array.isArray(session?.available_slots) ? session.available_slots : [];
      for (const slot of available) {
        const time = resolveSlotStartTime(slot);
        if (!time) continue;

        const capacityInfo = resolveSlotCapacityInfo(slot);
        const resourceEntry = {
          resourceId: resource?.resource_id ?? null,
          resourceName: resource?.resource_name ?? null,
          resourceColor: resource?.resource_color ?? null,
          iso: slot?.iso ?? null,
        };

        const existing = showtimeMap.get(time);
        if (!existing) {
          showtimeMap.set(time, {
            time,
            timeLabel: formatSlotTime12(time),
            capacityInfo,
            resourceEntries: [resourceEntry],
            raw: {
              slot,
              session,
              resource,
              data,
            },
          });
          continue;
        }

        existing.capacityInfo = mergeCapacityInfo(existing.capacityInfo, capacityInfo);
        const alreadyListed = existing.resourceEntries.some(
          (row) => row.resourceId === resourceEntry.resourceId,
        );
        if (!alreadyListed) {
          existing.resourceEntries.push(resourceEntry);
        }
      }
    }
  }

  const showtimes = Array.from(showtimeMap.values())
    .map((showtime) => {
      const seats = buildSeatsForShowtime(
        showtime.time,
        showtime.capacityInfo,
        showtime.resourceEntries,
      );
      const availableCount = seats.filter((seat) => seat.status === 'available').length;
      return {
        time: showtime.time,
        timeLabel: showtime.timeLabel,
        seats,
        availableCount,
        totalCount: seats.length,
        isFull: availableCount === 0,
        resourceEntries: showtime.resourceEntries,
        raw: showtime.raw,
      };
    })
    .filter((showtime) => !showtime.isFull)
    .sort((a, b) => a.time.localeCompare(b.time));

  const periodBuckets = { morning: [], afternoon: [], evening: [] };
  for (const showtime of showtimes) {
    periodBuckets[getSlotPeriod(showtime.time, config)].push(showtime);
  }

  const periods = PERIOD_ORDER
    .filter((id) => periodBuckets[id].length > 0)
    .map((id) => ({
      id,
      labelKey: PERIOD_LABEL_KEYS[id],
      showtimes: periodBuckets[id],
    }));

  return {
    date: data?.date ?? null,
    timezone: data?.timezone ?? null,
    intervalMinutes: data?.interval_minutes ?? null,
    totalDurationMinutes: data?.total_duration_minutes ?? null,
    totalSeatsAvailable: showtimes.reduce((sum, row) => sum + row.availableCount, 0),
    showtimeCount: showtimes.length,
    periods,
  };
}

export function buildTheaterModelFromFlatSlots(slots, config = DEFAULT_SLOT_CONFIG) {
  const showtimes = (slots || [])
    .map((slot) => {
      const time = normalizeTimeForApi(slot?.time);
      if (!time) return null;
      const capacityInfo = resolveSlotCapacityInfo(slot?.raw ?? {});
      const resourceEntries = Array.isArray(slot?.raw?.resources)
        ? slot.raw.resources.map((resource) => ({
            resourceId: resource.resourceId ?? null,
            resourceName: resource.resourceName ?? null,
            resourceColor: resource.resourceColor ?? null,
            iso: resource.iso ?? null,
          }))
        : slot?.raw?.resourceId
          ? [{
              resourceId: slot.raw.resourceId,
              resourceName: slot.raw.resourceName ?? null,
              resourceColor: slot.raw.resourceColor ?? null,
              iso: slot.raw.iso ?? null,
            }]
          : [];

      const seats = buildSeatsForShowtime(time, capacityInfo, resourceEntries);
      const availableCount = seats.filter((seat) => seat.status === 'available').length;
      return {
        time,
        timeLabel: formatSlotTime12(time),
        seats,
        availableCount,
        totalCount: seats.length,
        isFull: availableCount === 0,
        resourceEntries,
        raw: slot?.raw ?? null,
      };
    })
    .filter(Boolean)
    .filter((showtime) => !showtime.isFull)
    .sort((a, b) => a.time.localeCompare(b.time));

  const periodBuckets = { morning: [], afternoon: [], evening: [] };
  for (const showtime of showtimes) {
    periodBuckets[getSlotPeriod(showtime.time, config)].push(showtime);
  }

  return {
    date: null,
    timezone: null,
    intervalMinutes: null,
    totalDurationMinutes: null,
    totalSeatsAvailable: showtimes.reduce((sum, row) => sum + row.availableCount, 0),
    showtimeCount: showtimes.length,
    periods: PERIOD_ORDER
      .filter((id) => periodBuckets[id].length > 0)
      .map((id) => ({
        id,
        labelKey: PERIOD_LABEL_KEYS[id],
        showtimes: periodBuckets[id],
      })),
  };
}

export function isTheaterSelectionValid(model, time, seatId) {
  if (!time) return false;
  for (const period of model?.periods || []) {
    for (const showtime of period.showtimes || []) {
      if (showtime.time !== time) continue;
      if (!seatId) return showtime.availableCount > 0;
      return showtime.seats.some((seat) => seat.id === seatId && seat.status === 'available');
    }
  }
  return false;
}

export function findTheaterSeat(model, time, seatId) {
  if (!time || !seatId) return null;
  for (const period of model?.periods || []) {
    for (const showtime of period.showtimes || []) {
      if (showtime.time !== time) continue;
      const seat = showtime.seats.find((row) => row.id === seatId);
      if (seat) {
        return { ...seat, time: showtime.time, timeLabel: showtime.timeLabel };
      }
    }
  }
  return null;
}

/** First bookable showtime + seat for automatic past-date backfill. */
export function pickFirstTheaterSelection(model) {
  for (const period of model?.periods || []) {
    for (const showtime of period.showtimes || []) {
      if (showtime.availableCount === 0) continue;
      const seat = showtime.seats.find((row) => row.status === 'available');
      if (!seat) continue;
      return {
        time: showtime.time,
        timeLabel: showtime.timeLabel,
        seatId: seat.id,
        seatNumber: seat.number,
        seatLabel: seat.label || String(seat.number),
        resourceId: seat.resourceId,
        resourceName: seat.resourceName,
        resourceColor: seat.resourceColor,
        iso: seat.iso,
      };
    }
  }
  return null;
}
