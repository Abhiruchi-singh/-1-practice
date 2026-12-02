const slotRepo = require('./slot.repository');
const { DateTime } = require('luxon');

// ── Helpers ────────────────────────────────────────────────────────────────

function normalizeTimezone(timezone) {
  const tz = timezone || 'UTC';
  const dt = DateTime.now().setZone(tz);
  if (!dt.isValid) {
    throw { message: `Invalid timezone: ${tz}`, status: 400 };
  }
  return tz;
}

function toDateString(date) {
  if (!date) return null;
  if (typeof date === 'string') return date.slice(0, 10);
  if (date instanceof Date) return date.toISOString().slice(0, 10);
  return String(date).slice(0, 10);
}

function normalizeTimeString(time) {
  if (!time) return null;
  const value = String(time).trim();
  if (value.length === 5) return `${value}:00`;
  return value.slice(0, 8);
}

function hhmm(time) {
  if (!time) return null;
  return String(time).slice(0, 5);
}

function validateTimeOrder(startTime, endTime) {
  const s = normalizeTimeString(startTime);
  const e = normalizeTimeString(endTime);
  if (s && e && e <= s) {
    throw { message: 'start_time must be before end_time', status: 400 };
  }
}

async function getTenantTimezone(tenantId) {
  const [rows] = await slotRepo.findTenantConfiguration(tenantId);
  const config = rows?.[0];
  return normalizeTimezone(config?.default_timezone || 'UTC');
}

function formatScheduleRow(row, timezone) {
  
  return {
    ...row,
    timezone: row.timezone || timezone,
    local_start: hhmm(row.start_time),
    local_end: hhmm(row.end_time),
    local_date: row.specific_date ? toDateString(row.specific_date) : null
  };
}

function formatOverrideRow(row, timezone) {
  return {
    ...row,
    timezone: row.timezone || timezone,
    override_date: toDateString(row.override_date),
    local_date: toDateString(row.override_date),
    local_start: row.start_time ? hhmm(row.start_time) : null,
    local_end: row.end_time ? hhmm(row.end_time) : null
  };
}

function formatBookingRow(row, timezone) {
  return {
    ...row,
    timezone: row.timezone || timezone,
    booking_date: toDateString(row.booking_date),
    local_date: toDateString(row.booking_date),
    local_start: hhmm(row.start_time),
    local_end: hhmm(row.end_time)
  };
}

function validateScheduleType(data) {
  if (data.schedule_type === 'DAY_OF_WEEK' && data.day_of_week == null) {
    throw { message: 'day_of_week is required for DAY_OF_WEEK schedule_type', status: 400 };
  }

  if (data.schedule_type === 'SPECIFIC_DATE' && !data.specific_date) {
    throw { message: 'specific_date is required for SPECIFIC_DATE schedule_type', status: 400 };
  }

  if (!data.start_time || !data.end_time) {
    throw { message: 'start_time and end_time are required', status: 400 };
  }

  validateTimeOrder(data.start_time, data.end_time);
}

const VALID_OVERRIDE_TYPES = ['FULL_DAY_CLOSED', 'HALF_DAY_CLOSED', 'CUSTOM_HOURS'];

function validateOverridePayload({ override_date, override_type, start_time, end_time }) {
  if (!override_date) {
    throw { message: 'override_date is required', status: 400 };
  }

  if (!override_type || !VALID_OVERRIDE_TYPES.includes(override_type)) {
    throw {
      message: `override_type must be one of: ${VALID_OVERRIDE_TYPES.join(', ')}`,
      status: 400
    };
  }

  if (override_type === 'FULL_DAY_CLOSED' && (start_time || end_time)) {
    throw { message: 'FULL_DAY_CLOSED should not have start_time or end_time', status: 400 };
  }

  if (override_type !== 'FULL_DAY_CLOSED') {
    if (!start_time || !end_time) {
      throw { message: `start_time and end_time are required for ${override_type}`, status: 400 };
    }
    validateTimeOrder(start_time, end_time);
  }
}

function generateAvailableStartTimes(windowStart, windowEnd, durationMinutes, busyBlocks = [], intervalMinutes = 15) {
  const toMins = (t) => {
    const parts = String(t || '00:00:00').split(':').map(Number);
    const h = parts[0] || 0;
    const m = parts[1] || 0;
    return h * 60 + m;
  };

  console.log(busyBlocks);

  const toTime = (mins) => {
    const h = Math.floor(mins / 60).toString().padStart(2, '0');
    const m = (mins % 60).toString().padStart(2, '0');
    return `${h}:${m}`;
  };

  const wsMin = toMins(windowStart);
  const weMin = toMins(windowEnd);
  const busy = busyBlocks.map((b) => ({ s: toMins(b.start), e: toMins(b.end) }));
  const slots = [];

  for (let t = wsMin; t + durationMinutes <= weMin; t += intervalMinutes) {
    const slotEnd = t + durationMinutes;
    const blocked = busy.some((b) => t < b.e && slotEnd > b.s);
    console.log(blocked ? "Blocked" : "Unblocked");

    if (!blocked) slots.push(toTime(t));
  }

  return slots;
}

// ── Resources ──────────────────────────────────────────────────────────────

exports.listResources = async ({ tenantId, status, resource_type }) => {
  const [rows] = await slotRepo.findResources(tenantId, { status, resource_type });
  return rows;
};

exports.createResource = async (data) => {
  const { result, resourceId } = await slotRepo.callCreateResourceWithAllServices({
    tenantId: data.tenantId,
    name: data.name,
    resource_type: data.resource_type,
    description: data.description,
    color: data.color,
    is_owner: data.is_owner,
    status: data.status,
    createdBy: data.createdBy
  });

  if (result !== 'SUCCESS') {
    throw { message: 'Failed to create resource', status: 500 };
  }

  const [[resource]] = await slotRepo.findResourceById(data.tenantId, resourceId);
  return resource;
};

exports.updateResource = async ({ tenantId, resourceId, ...fields }) => {
  await slotRepo.updateResource(tenantId, resourceId, fields);
  const [[resource]] = await slotRepo.findResourceById(tenantId, resourceId);
  return resource;
};

exports.deleteResource = async ({ tenantId, resourceId }) => {
  const [result] = await slotRepo.deleteResource(tenantId, resourceId);
  if (!result.affectedRows) throw { message: 'Resource not found', status: 404 };
};

// ── Resource ↔ Service Mapping ─────────────────────────────────────────────

exports.getResourceServices = async ({ tenantId, resourceId }) => {
  const [rows] = await slotRepo.findResourceServices(tenantId, resourceId);
  return rows;
};

exports.addResourceService = async ({ tenantId, resourceId, service_id, variant_id }) => {
  await slotRepo.insertResourceService(tenantId, resourceId, service_id, variant_id ?? null);
  const [rows] = await slotRepo.findResourceServices(tenantId, resourceId);
  return rows;
};

exports.removeResourceService = async ({ tenantId, resourceId, mappingId }) => {
  const [result] = await slotRepo.deleteResourceService(tenantId, resourceId, mappingId);
  if (!result.affectedRows) throw { message: 'Mapping not found', status: 404 };
};

// ── Schedules ──────────────────────────────────────────────────────────────

exports.getSchedules = async ({ tenantId, resourceId, date, session }) => {
  const [[resource]] = await slotRepo.findResourceById(tenantId, resourceId);
  if (!resource) throw { message: 'Resource not found', status: 404 };

  const tenantTimezone = await getTenantTimezone(tenantId);

  if (date) {
    const [results] = await slotRepo.findScheduleWorkingWindows(tenantId, resourceId, toDateString(date));
    const rows = results[0] || [];

    return rows.map((row) => ({
      ...row,
      timezone: tenantTimezone,
      local_date: toDateString(date),
      local_start: hhmm(row.start_time),
      local_end: hhmm(row.end_time)
    }));
  }

  const [rows] = await slotRepo.findSchedules(tenantId, resourceId, { session });
  return rows.map((row) => formatScheduleRow(row, tenantTimezone));
};

exports.saveSchedule = async ({ tenantId, resourceId, ...data }) => {
  if (data.schedule_type === 'DAY_OF_WEEK' && data.day_of_week == null) {
    throw { message: 'day_of_week is required for DAY_OF_WEEK schedule_type', status: 400 };
  }

  if (data.schedule_type === 'SPECIFIC_DATE' && !data.specific_date) {
    throw { message: 'specific_date is required for SPECIFIC_DATE schedule_type', status: 400 };
  }

  if (!data.start_time || !data.end_time) {
    throw { message: 'start_time and end_time are required', status: 400 };
  }

  validateTimeOrder(data.start_time, data.end_time);

  const [[resource]] = await slotRepo.findResourceById(tenantId, resourceId);
  if (!resource) throw { message: 'Resource not found', status: 404 };

  const tenantTimezone = await getTenantTimezone(tenantId);

  const [result] = await slotRepo.insertSchedule({
    tenantId,
    resourceId,
    ...data,
    specific_date: data.specific_date ? toDateString(data.specific_date) : null,
    start_time: normalizeTimeString(data.start_time),
    end_time: normalizeTimeString(data.end_time),
    timezone: tenantTimezone
  });

  const [rows] = await slotRepo.findSchedules(tenantId, resourceId, {});
  const inserted = rows.find((r) => r.id === result.insertId);

  if (!inserted) return null;
  return formatScheduleRow(inserted, tenantTimezone);
};

exports.updateSchedule = async ({ tenantId, resourceId, scheduleId, ...fields }) => {
  const [[resource]] = await slotRepo.findResourceById(tenantId, resourceId);
  if (!resource) throw { message: 'Resource not found', status: 404 };

  const [rows] = await slotRepo.findSchedules(tenantId, resourceId, {});
  const existing = rows.find((r) => r.id === Number(scheduleId));
  if (!existing) throw { message: 'Schedule not found', status: 404 };

  if (fields.start_time !== undefined) fields.start_time = normalizeTimeString(fields.start_time);
  if (fields.end_time !== undefined) fields.end_time = normalizeTimeString(fields.end_time);
  if (fields.specific_date !== undefined && fields.specific_date !== null) {
    fields.specific_date = toDateString(fields.specific_date);
  }

  const finalStart = fields.start_time ?? existing.start_time;
  const finalEnd = fields.end_time ?? existing.end_time;
  validateTimeOrder(finalStart, finalEnd);

  await slotRepo.updateSchedule(tenantId, resourceId, scheduleId, fields);

  const [updatedRows] = await slotRepo.findSchedules(tenantId, resourceId, {});
  const updated = updatedRows.find((r) => r.id === Number(scheduleId));

  if (!updated) return null;

  const tenantTimezone = await getTenantTimezone(tenantId);
  return formatScheduleRow(updated, tenantTimezone);
};

exports.deleteSchedule = async ({ tenantId, resourceId, scheduleId }) => {
  const [result] = await slotRepo.deleteSchedule(tenantId, resourceId, scheduleId);
  if (!result.affectedRows) throw { message: 'Schedule not found', status: 404 };
};

// ── Overrides ──────────────────────────────────────────────────────────────

exports.getOverrides = async ({ tenantId, resourceId, date_from, date_to }) => {
  const [[resource]] = await slotRepo.findResourceById(tenantId, resourceId);
  if (!resource) throw { message: 'Resource not found', status: 404 };

  const tenantTimezone = await getTenantTimezone(tenantId);
  const [rows] = await slotRepo.findOverrides(
    tenantId,
    resourceId,
    date_from ? toDateString(date_from) : null,
    date_to ? toDateString(date_to) : null
  );

  return rows.map((row) => formatOverrideRow(row, tenantTimezone));
};

exports.createOverride = async ({ tenantId, resourceId, ...data }) => {
  if (!data.override_date) {
    throw { message: 'override_date is required', status: 400 };
  }

  if (data.start_time && !data.end_time) {
    throw { message: 'end_time is required when start_time is set', status: 400 };
  }

  if (!data.start_time && data.end_time) {
    throw { message: 'start_time is required when end_time is set', status: 400 };
  }

  if (data.start_time && data.end_time) {
    validateTimeOrder(data.start_time, data.end_time);
  }

  const [[resource]] = await slotRepo.findResourceById(tenantId, resourceId);
  if (!resource) throw { message: 'Resource not found', status: 404 };

  const tenantTimezone = await getTenantTimezone(tenantId);

  const [result] = await slotRepo.insertOverride({
    tenantId,
    resourceId,
    ...data,
    override_date: toDateString(data.override_date),
    start_time: data.start_time ? normalizeTimeString(data.start_time) : null,
    end_time: data.end_time ? normalizeTimeString(data.end_time) : null,
    timezone: tenantTimezone
  });

  return {
    id: result.insertId,
    resource_id: resourceId,
    timezone: tenantTimezone,
    override_date: toDateString(data.override_date),
    local_date: toDateString(data.override_date),
    start_time: data.start_time ? normalizeTimeString(data.start_time) : null,
    end_time: data.end_time ? normalizeTimeString(data.end_time) : null,
    local_start: data.start_time ? hhmm(data.start_time) : null,
    local_end: data.end_time ? hhmm(data.end_time) : null,
    override_type: data.override_type,
    reason: data.reason ?? null
  };
};

exports.deleteOverride = async ({ tenantId, resourceId, overrideId }) => {
  const [result] = await slotRepo.deleteOverride(tenantId, resourceId, overrideId);
  if (!result.affectedRows) throw { message: 'Override not found', status: 404 };
};

// ── Availability ───────────────────────────────────────────────────────────

exports.getAvailableSlots = async ({
  tenantId,
  serviceId,
  variantIds,
  date,
  intervalMinutes
}) => {
  const tenantTimezone = await getTenantTimezone(tenantId);
  const localDate = toDateString(date);
  const variantIdsJson = JSON.stringify(variantIds || []);

  const [results] = await slotRepo.callGetAvailableSlots(
    tenantId,
    serviceId,
    variantIdsJson,
    localDate,
    intervalMinutes
  );

  const windows = results[0] || [];

  if (windows.length && windows[0].result_type === 'ERROR') {
    return {
      date: localDate,
      timezone: tenantTimezone,
      service_id: serviceId,
      variant_ids: variantIds,
      total_duration_minutes: 0,
      interval_minutes: intervalMinutes,
      resources: [],
      slots: []
    };
  }

  if (!windows.length) {
    return {
      date: localDate,
      timezone: tenantTimezone,
      service_id: serviceId,
      variant_ids: variantIds,
      total_duration_minutes: 0,
      interval_minutes: intervalMinutes,
      resources: [],
      slots: []
    };
  }

  const requiredDuration = Number(windows[0].required_duration_minutes || 0);
  const resourceMap = {};
  const slotMap = new Map();

  // For "today", start times already in the past must not be offered — the
  // booking path rejects them, so read and write stay consistent.
  const nowLocal = DateTime.now().setZone(tenantTimezone);
  const nowCutoffMins = localDate === nowLocal.toISODate()
    ? nowLocal.hour * 60 + nowLocal.minute
    : null;

  for (const row of windows) {
    let busyBlocks = [];

    console.log("busy_blocks");
    

    console.log(JSON.stringify(row.busy_blocks));
    

    try {
      busyBlocks = row.busy_blocks; // ? JSON.parse(row.busy_blocks) : [];
    } catch (_) {
      console.log(_);
      
      busyBlocks = [];
    }

    busyBlocks = Array.isArray(busyBlocks)
      ? busyBlocks.filter((b) => b && b.start && b.end)
      : [];

      console.log("busyBlocks");

      console.log(JSON.stringify(busyBlocks));

    let availableSlots = generateAvailableStartTimes(
      row.window_start,
      row.window_end,
      requiredDuration,
      busyBlocks,
      intervalMinutes
    );

    if (nowCutoffMins != null) {
      availableSlots = availableSlots.filter((slot) => {
        const [h, m] = String(slot).split(':').map(Number);
        return (h || 0) * 60 + (m || 0) > nowCutoffMins;
      });
    }

    if (!resourceMap[row.resource_id]) {
      resourceMap[row.resource_id] = {
        resource_id: row.resource_id,
        resource_name: row.resource_name,
        resource_color: row.resource_color,
        timezone: tenantTimezone,
        sessions: []
      };
    }

    resourceMap[row.resource_id].sessions.push({
      session: row.session,
      date: localDate,
      window_start: hhmm(row.window_start),
      window_end: hhmm(row.window_end),
      busy_blocks: busyBlocks.map((b) => ({
        start: hhmm(b.start),
        end: hhmm(b.end)
      })),
      available_slots: availableSlots.map((slot) => ({
        date: localDate,
        start: slot
      }))
    });

    for (const slot of availableSlots) {
      const key = `${localDate}__${slot}`;

      if (!slotMap.has(key)) {
        slotMap.set(key, {
          date: localDate,
          start: slot,
          available_seats: 0,
          resource_ids: [],
          resource_names: [],
          resources: []
        });
      }

      const existing = slotMap.get(key);
      existing.available_seats += 1;
      existing.resource_ids.push(row.resource_id);
      existing.resource_names.push(row.resource_name);
      existing.resources.push({
        resource_id: row.resource_id,
        resource_name: row.resource_name,
        resource_color: row.resource_color
      });
    }
  }

  const slots = Array.from(slotMap.values()).sort((a, b) => a.start.localeCompare(b.start));

  return {
    date: localDate,
    timezone: tenantTimezone,
    service_id: serviceId,
    variant_ids: variantIds,
    total_duration_minutes: requiredDuration,
    interval_minutes: intervalMinutes,
    resources: Object.values(resourceMap),
    slots
  };
};

// ── Slot Bookings ──────────────────────────────────────────────────────────

exports.createBooking = async ({
  tenantId,
  order_id,
  service_id,
  variant_id,
  date,
  start_time,
  createdBy
}) => {
  if (!order_id || !service_id || !variant_id || !date || !start_time) {
    throw {
      message: 'order_id, service_id, variant_id, date and start_time are required',
      status: 400
    };
  }

  const tenantTimezone = await getTenantTimezone(tenantId);
  const bookingDate = toDateString(date);
  const bookingStartTime = normalizeTimeString(start_time);

  const now = new Date();
  const tenantNowString = new Intl.DateTimeFormat('en-CA', {
    timeZone: tenantTimezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(now);

  const tenantTimeString = new Intl.DateTimeFormat('en-GB', {
    timeZone: tenantTimezone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).format(now);

  const currentTenantDateTime = `${tenantNowString}T${tenantTimeString}`;
  const requestedDateTime = `${bookingDate}T${bookingStartTime}`;

  if (requestedDateTime < currentTenantDateTime) {
    return null;
  }

  const bookingResult = await slotRepo.callCreateSlotBooking(
    tenantId,
    order_id,
    service_id,
    variant_id,
    bookingDate,
    bookingStartTime,
    createdBy
  );

  const errorMessages = {
    INVALID_VARIANT: 'Variant not found or zero duration',
    RESOURCE_NOT_CAPABLE: 'No resource can perform the requested service/variant',
    OUTSIDE_WORKING_HOURS: 'Requested time is outside working hours',
    RESOURCE_UNAVAILABLE: 'Resource is absent or busy at the requested time',
    SLOT_ALREADY_BOOKED: 'This slot is already booked',
    NO_RESOURCE_AVAILABLE: 'No resource available for the selected time',
    TENANT_UNAVAILABLE: 'Tenant is unavailable for the selected time',
    ERROR: 'An unexpected error occurred while creating the booking'
  };

  if (!bookingResult || bookingResult.result !== 'SUCCESS') {
    const resultCode = bookingResult?.result || 'ERROR';

    throw {
      message: bookingResult?.message || errorMessages[resultCode] || resultCode,
      status: ['SLOT_ALREADY_BOOKED', 'NO_RESOURCE_AVAILABLE'].includes(resultCode) ? 409 : 400
    };
  }

  const [[booking]] = await slotRepo.findBookingById(tenantId, bookingResult.booking_id);

  if (!booking) {
    throw {
      message: 'Booking created but could not be fetched',
      status: 500
    };
  }

  return formatBookingRow(booking, tenantTimezone);
};

exports.getBookingById = async ({ tenantId, bookingId }) => {
  const [[booking]] = await slotRepo.findBookingById(tenantId, bookingId);
  if (!booking) return null;

  const tenantTimezone = await getTenantTimezone(tenantId);
  return formatBookingRow(booking, tenantTimezone);
};

exports.cancelBooking = async ({ tenantId, bookingId }) => {
  const [result] = await slotRepo.cancelBooking(tenantId, bookingId);
  if (!result.affectedRows) {
    throw { message: 'Booking not found or already cancelled', status: 400 };
  }
};

// ── Calendar View ──────────────────────────────────────────────────────────

exports.getCalendarView = async ({ tenantId, from, to, resourceId, serviceId }) => {
  const tenantTimezone = await getTenantTimezone(tenantId);
  const localFrom = toDateString(from);
  const localTo = toDateString(to);

  const [results] = await slotRepo.callGetCalendarView(
    tenantId,
    localFrom,
    localTo,
    resourceId,
    serviceId
  );

  const bookings = results[0] || [];
  const calendar = {};

  for (const b of bookings) {
    const localDate = toDateString(b.booking_date);
    if (localDate < localFrom || localDate > localTo) continue;

    if (!calendar[localDate]) calendar[localDate] = [];

    calendar[localDate].push({
      booking_id: b.id || b.booking_id,
      booking_date: localDate,
      local_date: localDate,
      local_start: hhmm(b.start_time),
      local_end: hhmm(b.end_time),
      timezone: b.timezone || tenantTimezone,
      duration_minutes: b.duration_minutes,
      booking_status: b.status || b.booking_status,
      resource_id: b.resource_id,
      resource_name: b.resource_name,
      resource_type: b.resource_type,
      resource_color: b.resource_color,
      order_id: b.order_id,
      order_ref: b.order_ref,
      client_name: b.client_name,
      client_mobile: b.client_mobile,
      order_status: b.order_status,
      payment_status: b.payment_status,
      service_name: b.service_name,
      variant_name: b.variant_name,
      variant_duration: b.variant_duration
    });
  }

  Object.keys(calendar).forEach((day) => {
    calendar[day].sort((a, b) => a.local_start.localeCompare(b.local_start));
  });

  return {
    from: localFrom,
    to: localTo,
    timezone: tenantTimezone,
    total_bookings: bookings.length,
    calendar
  };
};

// ── Tenant Schedules ───────────────────────────────────────────────────────

exports.getTenantSchedules = async ({ tenantId }) => {
  const tenantTimezone = await getTenantTimezone(tenantId);
  const [rows] = await slotRepo.findTenantSchedules(tenantId);
  return rows.map((row) => formatScheduleRow(row, tenantTimezone));
};

exports.createTenantSchedule = async ({ tenantId, ...data }) => {
  validateScheduleType(data);

  const tenantTimezone = await getTenantTimezone(tenantId);

  const [result] = await slotRepo.insertTenantSchedule({
    tenantId,
    ...data,
    day_of_week: data.schedule_type === 'DAY_OF_WEEK' ? data.day_of_week : null,
    specific_date: data.schedule_type === 'SPECIFIC_DATE' ? toDateString(data.specific_date) : null,
    start_time: normalizeTimeString(data.start_time),
    end_time: normalizeTimeString(data.end_time),
    timezone: tenantTimezone
  });

  const [rows] = await slotRepo.findTenantSchedules(tenantId);
  const inserted = rows.find((r) => r.id === result.insertId);

  if (!inserted) return null;
  return formatScheduleRow(inserted, tenantTimezone);
};

exports.updateTenantSchedule = async ({ tenantId, scheduleId, ...fields }) => {
  const [rows] = await slotRepo.findTenantSchedules(tenantId);
  const existing = rows.find((r) => r.id === Number(scheduleId));

  if (!existing) {
    throw { message: 'Tenant schedule not found', status: 404 };
  }

  const merged = { ...existing, ...fields };
  validateScheduleType(merged);

  if (fields.start_time !== undefined) fields.start_time = normalizeTimeString(fields.start_time);
  if (fields.end_time !== undefined) fields.end_time = normalizeTimeString(fields.end_time);
  if (fields.specific_date !== undefined && fields.specific_date !== null) {
    fields.specific_date = toDateString(fields.specific_date);
  }

  if (merged.schedule_type === 'ALL_DAYS') {
    fields.day_of_week = null;
    fields.specific_date = null;
  }

  if (merged.schedule_type === 'DAY_OF_WEEK') {
    fields.specific_date = null;
  }

  if (merged.schedule_type === 'SPECIFIC_DATE') {
    fields.day_of_week = null;
  }

  const finalStart = fields.start_time ?? existing.start_time;
  const finalEnd = fields.end_time ?? existing.end_time;
  validateTimeOrder(finalStart, finalEnd);

  await slotRepo.updateTenantSchedule(tenantId, scheduleId, fields);

  const [updatedRows] = await slotRepo.findTenantSchedules(tenantId);
  const updated = updatedRows.find((r) => r.id === Number(scheduleId));

  if (!updated) return null;

  const tenantTimezone = await getTenantTimezone(tenantId);
  return formatScheduleRow(updated, tenantTimezone);
};

exports.deleteTenantSchedule = async ({ tenantId, scheduleId }) => {
  const [result] = await slotRepo.deleteTenantSchedule(tenantId, scheduleId);

  if (!result.affectedRows) {
    throw { message: 'Tenant schedule not found', status: 404 };
  }

  return { deleted: true };
};

exports.getEffectiveResourceSchedule = async ({ tenantId, resourceId, date }) => {
  if (!date) {
    throw { message: 'date query param is required', status: 400 };
  }

  const [[resource]] = await slotRepo.findResourceById(tenantId, resourceId);
  if (!resource) {
    throw { message: 'Resource not found', status: 404 };
  }

  const tenantTimezone = await getTenantTimezone(tenantId);
  const [results] = await slotRepo.getEffectiveResourceSchedule(tenantId, resourceId, toDateString(date));
  const rows = results[0] || [];

  return {
    tenantId,
    resourceId,
    date: toDateString(date),
    timezone: tenantTimezone,
    schedules: rows.map((row) => ({
      ...row,
      timezone: tenantTimezone,
      local_date: toDateString(date),
      local_start: hhmm(row.start_time),
      local_end: hhmm(row.end_time)
    }))
  };
};

// ── Tenant Schedule Overrides ──────────────────────────────────────────────

exports.getTenantOverrides = async ({ tenantId, from, to, type }) => {
  const [results] = await slotRepo.callGetTenantOverrides(
    tenantId,
    from ? toDateString(from) : null,
    to ? toDateString(to) : null,
    type
  );

  const tenantTimezone = await getTenantTimezone(tenantId);
  const rows = results[0] || [];

  console.log(rows);
  

  return rows.map((row) => ({
    ...row,
    timezone: row.timezone || tenantTimezone,
    override_date: toDateString(row.override_date),
    local_date: toDateString(row.override_date),
    local_start: row.start_time ? hhmm(row.start_time) : null,
    local_end: row.end_time ? hhmm(row.end_time) : null
  }));
};

exports.createTenantOverride = async ({
  tenantId,
  override_date,
  override_type,
  start_time,
  end_time,
  reason,
  label,
  createdBy
}) => {
  validateOverridePayload({ override_date, override_type, start_time, end_time });

  const tenantTimezone = await getTenantTimezone(tenantId);

  const { result, overrideId } = await slotRepo.callUpsertTenantOverride(
    tenantId,
    toDateString(override_date),
    override_type,
    start_time ? normalizeTimeString(start_time) : null,
    end_time ? normalizeTimeString(end_time) : null,
    reason ?? null,
    label ?? null,
    tenantTimezone,
    createdBy ?? null
  );

  if (result === 'FULL_DAY_OVERRIDE_EXISTS') {
    throw {
      message: 'A FULL_DAY_CLOSED override already exists for this date. Remove it first to add partial overrides.',
      status: 409
    };
  }

  if (result === 'ERROR') {
    throw { message: 'Failed to create override', status: 500 };
  }

  const [[record]] = await slotRepo.findTenantOverrideById(tenantId, overrideId);

  return {
    action: result.toLowerCase(),
    data: {
      ...record,
      timezone: record.timezone || tenantTimezone,
      override_date: toDateString(record.override_date),
      local_date: toDateString(record.override_date),
      local_start: record.start_time ? hhmm(record.start_time) : null,
      local_end: record.end_time ? hhmm(record.end_time) : null
    }
  };
};

exports.bulkCreateTenantOverrides = async ({
  tenantId,
  dates,
  override_type,
  start_time,
  end_time,
  reason,
  label,
  createdBy
}) => {
  if (!Array.isArray(dates) || !dates.length) {
    throw { message: '`dates` must be a non-empty array of date strings', status: 400 };
  }

  validateOverridePayload({
    override_date: dates[0],
    override_type,
    start_time,
    end_time
  });

  const tenantTimezone = await getTenantTimezone(tenantId);
  const datesJson = JSON.stringify(dates.map(toDateString));

  const { insertedCount } = await slotRepo.callBulkCreateTenantOverrides(
    tenantId,
    datesJson,
    override_type,
    start_time ? normalizeTimeString(start_time) : null,
    end_time ? normalizeTimeString(end_time) : null,
    reason ?? null,
    label ?? null,
    tenantTimezone,
    createdBy ?? null
  );

  return {
    requested: dates.length,
    inserted: Number(insertedCount),
    skipped: dates.length - Number(insertedCount),
    override_type,
    dates: dates.map(toDateString)
  };
};

exports.checkTenantAvailabilityForDate = async ({ tenantId, date }) => {
  const localDate = toDateString(date);
  const [results] = await slotRepo.callCheckTenantAvailability(tenantId, localDate);
  const rows = results[0];

  if (!rows || !rows.length) {
    return {
      date: localDate,
      is_open: true,
      override_type: null,
      blocked_windows: [],
      message: 'No override — business is open as scheduled'
    };
  }

  const fullDayClosed = rows.find((r) => r.is_full_day_closed);
  if (fullDayClosed) {
    return {
      date: localDate,
      is_open: false,
      override_type: 'FULL_DAY_CLOSED',
      blocked_windows: [],
      label: fullDayClosed.label,
      reason: fullDayClosed.reason,
      message: `Business is fully closed: ${fullDayClosed.label || fullDayClosed.reason || 'No reason given'}`
    };
  }

  return {
    date: localDate,
    is_open: true,
    override_type: 'PARTIAL',
    blocked_windows: rows.map((r) => ({
      override_type: r.override_type,
      start_time: r.start_time ? hhmm(r.start_time) : null,
      end_time: r.end_time ? hhmm(r.end_time) : null,
      label: r.label,
      reason: r.reason
    })),
    message: `Business has ${rows.length} partial override(s) for this date`
  };
};

exports.updateTenantOverride = async ({ tenantId, overrideId, ...fields }) => {
  const [[existing]] = await slotRepo.findTenantOverrideById(tenantId, overrideId);
  if (!existing) throw { message: 'Override not found', status: 404 };

  const merged = {
    ...existing,
    ...fields
  };

  validateOverridePayload({
    override_date: merged.override_date,
    override_type: merged.override_type,
    start_time: merged.start_time,
    end_time: merged.end_time
  });

  if (fields.override_date !== undefined && fields.override_date !== null) {
    fields.override_date = toDateString(fields.override_date);
  }
  if (fields.start_time !== undefined && fields.start_time !== null) {
    fields.start_time = normalizeTimeString(fields.start_time);
  }
  if (fields.end_time !== undefined && fields.end_time !== null) {
    fields.end_time = normalizeTimeString(fields.end_time);
  }

  await slotRepo.updateTenantOverride(tenantId, overrideId, fields);

  const [[record]] = await slotRepo.findTenantOverrideById(tenantId, overrideId);
  if (!record) throw { message: 'Override not found', status: 404 };

  const tenantTimezone = await getTenantTimezone(tenantId);

  return {
    ...record,
    timezone: record.timezone || tenantTimezone,
    override_date: toDateString(record.override_date),
    local_date: toDateString(record.override_date),
    local_start: record.start_time ? hhmm(record.start_time) : null,
    local_end: record.end_time ? hhmm(record.end_time) : null
  };
};

exports.deleteTenantOverride = async ({ tenantId, overrideId }) => {
  const [result] = await slotRepo.deleteTenantOverride(tenantId, overrideId);
  if (!result.affectedRows) throw { message: 'Override not found', status: 404 };
};

exports.deleteTenantOverridesByDate = async ({ tenantId, date }) => {
  const [result] = await slotRepo.deleteTenantOverridesByDate(tenantId, toDateString(date));
  return { date: toDateString(date), deleted_count: result.affectedRows };
};