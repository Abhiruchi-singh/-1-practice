const db = require('../../config/db');

// ── Resources ─────────────────────────────────────────────────────────────

exports.findResources = (tenantId, filters = {}) => {
  let sql = `
    SELECT id, tenant_id, name, resource_type, description, color, is_owner, status,
           created_at, updated_at
    FROM slot_resources
    WHERE tenant_id = ?`;
  const params = [tenantId];
  if (filters.status)        { sql += ' AND status = ?';        params.push(filters.status); }
  if (filters.resource_type) { sql += ' AND resource_type = ?'; params.push(filters.resource_type); }
  sql += ' ORDER BY name';
  return db.query(sql, params);
};

exports.findResourceById = (tenantId, resourceId) =>
  db.query(
    'SELECT * FROM slot_resources WHERE id = ? AND tenant_id = ?',
    [resourceId, tenantId]
  );

exports.findTenantConfiguration = (tenantId) =>
  db.query(
    'SELECT * FROM tenant_configurations WHERE tenant_id = ?',
    [tenantId]
  );

exports.insertResource = (data) =>
  db.query(
    `INSERT INTO slot_resources
      (tenant_id, name, resource_type, description, color, is_owner, status, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [data.tenantId, data.name, data.resource_type || 'WORKER', data.description || null,
     data.color || null, data.is_owner || 0, data.status || 'ACTIVE', data.createdBy || null]
  );

  exports.callCreateResourceWithAllServices = async ({
  tenantId,
  name,
  resource_type,
  description,
  color,
  is_owner,
  status,
  createdBy
}) => {
  await db.query(
    `CALL sp_create_resource_with_all_services(?, ?, ?, ?, ?, ?, ?, ?, @result, @resource_id)`,
    [
      tenantId,
      name,
      resource_type || 'WORKER',
      description || null,
      color || null,
      is_owner || 0,
      status || 'ACTIVE',
      createdBy || null
    ]
  );

  const [[row]] = await db.query(
    `SELECT @result AS result, @resource_id AS resourceId`
  );

  return row;
};

exports.updateResource = (tenantId, resourceId, fields) => {
  const allowed = ['name', 'resource_type', 'description', 'color', 'is_owner', 'status'];
  const setClauses = [];
  const params = [];
  allowed.forEach(f => {
    if (fields[f] !== undefined) { setClauses.push(`${f} = ?`); params.push(fields[f]); }
  });
  if (!setClauses.length) return Promise.resolve([{ affectedRows: 0 }]);
  params.push(resourceId, tenantId);
  return db.query(
    `UPDATE slot_resources SET ${setClauses.join(', ')} WHERE id = ? AND tenant_id = ?`,
    params
  );
};

exports.deleteResource = (tenantId, resourceId) =>
  db.query(
    'DELETE FROM slot_resources WHERE id = ? AND tenant_id = ?',
    [resourceId, tenantId]
  );

// ── Resource ↔ Service Mapping ─────────────────────────────────────────────

exports.findResourceServices = (tenantId, resourceId) =>
  db.query(
    `SELECT srs.id, srs.resource_id, srs.service_id, srs.variant_id,
            cs.name AS service_name, cv.name AS variant_name
     FROM slot_resource_services srs
     JOIN catalog_services cs ON cs.id = srs.service_id
     LEFT JOIN catalog_variants cv ON cv.id = srs.variant_id
     WHERE srs.tenant_id = ? AND srs.resource_id = ?`,
    [tenantId, resourceId]
  );

exports.insertResourceService = (tenantId, resourceId, serviceId, variantId = null) =>
  db.query(
    `INSERT IGNORE INTO slot_resource_services (tenant_id, resource_id, service_id, variant_id)
     VALUES (?, ?, ?, ?)`,
    [tenantId, resourceId, serviceId, variantId]
  );

exports.deleteResourceService = (tenantId, resourceId, mappingId) =>
  db.query(
    'DELETE FROM slot_resource_services WHERE id = ? AND resource_id = ? AND tenant_id = ?',
    [mappingId, resourceId, tenantId]
  );

// ── Schedules ──────────────────────────────────────────────────────────────

exports.findSchedules = (tenantId, resourceId, filters = {}) => {
  let sql = `
    SELECT * FROM slot_schedules
    WHERE tenant_id = ? AND resource_id = ?`;
  const params = [tenantId, resourceId];
  if (filters.session) { sql += ' AND session = ?'; params.push(filters.session); }
  sql += ' ORDER BY FIELD(session,"MORNING","AFTERNOON","EVENING","NIGHT"), start_time';
  return db.query(sql, params);
};

exports.findScheduleWorkingWindows = (tenantId, resourceId, date) =>
  db.query('CALL sp_get_resource_working_windows(?, ?, ?)', [tenantId, resourceId, date]);

exports.insertSchedule = (data) =>
  db.query(
    `INSERT INTO slot_schedules
      (tenant_id, resource_id, schedule_type, day_of_week, specific_date,
       session, start_time, end_time, timezone, is_active, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.tenantId,
      data.resourceId,
      data.schedule_type,
      data.day_of_week ?? null,
      data.specific_date ?? null,
      data.session,
      data.start_time,
      data.end_time,
      data.timezone || 'UTC',
      data.is_active ?? 1,
      data.createdBy ?? null
    ]
  );

exports.updateSchedule = (tenantId, resourceId, scheduleId, fields) => {
  const allowed = ['schedule_type', 'day_of_week', 'specific_date', 'session', 'start_time', 'end_time', 'timezone', 'is_active'];
  const setClauses = [];
  const params = [];

  allowed.forEach((f) => {
    if (fields[f] !== undefined) {
      setClauses.push(`${f} = ?`);
      params.push(fields[f]);
    }
  });

  if (!setClauses.length) return Promise.resolve([{ affectedRows: 0 }]);

  params.push(scheduleId, resourceId, tenantId);

  return db.query(
    `UPDATE slot_schedules SET ${setClauses.join(', ')}
     WHERE id = ? AND resource_id = ? AND tenant_id = ?`,
    params
  );
};

exports.deleteSchedule = (tenantId, resourceId, scheduleId) =>
  db.query(
    'DELETE FROM slot_schedules WHERE id = ? AND resource_id = ? AND tenant_id = ?',
    [scheduleId, resourceId, tenantId]
  );

// ── Overrides ──────────────────────────────────────────────────────────────

exports.findOverrides = (tenantId, resourceId, dateFrom, dateTo) => {
  let sql = `
    SELECT * ,DATE_FORMAT(override_date, '%Y-%m-%d') AS 'override_date_2' FROM slot_overrides
    WHERE tenant_id = ? AND resource_id = ?`;
  const params = [tenantId, resourceId];
  if (dateFrom) { sql += ' AND override_date >= ?'; params.push(dateFrom); }
  if (dateTo)   { sql += ' AND override_date <= ?'; params.push(dateTo); }
  sql += ' ORDER BY override_date, start_time';
  return db.query(sql, params);
};

exports.insertOverride = (data) =>
  db.query(
    `INSERT INTO slot_overrides
      (tenant_id, resource_id, override_date, override_type, start_time, end_time, reason, timezone, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.tenantId,
      data.resourceId,
      data.override_date,
      data.override_type,
      data.start_time ?? null,
      data.end_time ?? null,
      data.reason ?? null,
      data.timezone || 'UTC',
      data.createdBy ?? null
    ]
  );

exports.deleteOverride = (tenantId, resourceId, overrideId) =>
  db.query(
    'DELETE FROM slot_overrides WHERE id = ? AND resource_id = ? AND tenant_id = ?',
    [overrideId, resourceId, tenantId]
  );

// ── Availability ───────────────────────────────────────────────────────────

exports.callGetAvailableSlots = (tenantId, serviceId, variantIdsJson, date, intervalMinutes) =>
  db.query('CALL sp_get_available_slots(?, ?, ?, ?, ?)',
    [tenantId, serviceId, variantIdsJson, date, intervalMinutes]
  );

// ── Slot Bookings ──────────────────────────────────────────────────────────

exports.callCreateSlotBooking = async (
  tenantId,
  orderId,
  serviceId,
  variantId,
  date,
  startTime,
  createdBy
) => {

  console.log({ tenantId,
  orderId,
  serviceId,
  variantId,
  date,
  startTime,
  createdBy});
  
  const [results] = await db.query(
    `CALL sp_create_slot_booking(?, ?, ?, ?, ?, ?, ?)`,
    [tenantId, orderId, serviceId, variantId, date, startTime, createdBy]
  );

  console.log(results[0][0]);
  

  return results[0][0];
};

exports.findBookingById = (tenantId, bookingId) =>
  db.query(
    `SELECT sb.*, sr.name AS resource_name, sr.resource_type,
            co.order_ref, co.client_name, co.client_mobile, co.order_status, co.payment_status,
            cs.name AS service_name, cv.name AS variant_name
     FROM slot_bookings sb
     JOIN slot_resources  sr ON sr.id = sb.resource_id
     JOIN catalog_orders  co ON co.id = sb.order_id
     JOIN catalog_services cs ON cs.id = sb.service_id
     JOIN catalog_variants cv ON cv.id = sb.variant_id
     WHERE sb.id = ? AND sb.tenant_id = ?`,
    [bookingId, tenantId]
  );

exports.cancelBooking = (tenantId, bookingId) =>
  db.query(
    `UPDATE slot_bookings SET status = 'CANCELLED'
     WHERE id = ? AND tenant_id = ? AND status = 'CONFIRMED'`,
    [bookingId, tenantId]
  );

exports.callGetBookedSlotsForDate = (tenantId, date, resourceId, serviceId) =>
  db.query('CALL sp_get_booked_slots_for_date(?, ?, ?, ?)',
    [tenantId, date, resourceId ?? null, serviceId ?? null]
  );

// ── Calendar View ──────────────────────────────────────────────────────────

exports.callGetCalendarView = (tenantId, from, to, resourceId, serviceId) =>
  db.query('CALL sp_get_calendar_view(?, ?, ?, ?, ?)',
    [tenantId, from, to, resourceId ?? null, serviceId ?? null]
  );


  exports.findTenantSchedules = (tenantId) =>
  db.query(
    `SELECT * FROM tenant_schedules
     WHERE tenant_id = ?
     ORDER BY FIELD(session,'MORNING','AFTERNOON','EVENING','NIGHT'), start_time`,
    [tenantId]
  );

exports.insertTenantSchedule = (data) =>
  db.query(
    `INSERT INTO tenant_schedules
      (tenant_id, schedule_type, day_of_week, specific_date, session, start_time, end_time, timezone, is_active, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.tenantId,
      data.schedule_type,
      data.day_of_week ?? null,
      data.specific_date ?? null,
      data.session,
      data.start_time,
      data.end_time,
      data.timezone || 'UTC',
      data.is_active ?? 1,
      data.createdBy ?? null
    ]
  );

exports.updateTenantSchedule = (tenantId, scheduleId, fields) => {
  const allowed = ['schedule_type','day_of_week','specific_date','session','start_time','end_time','timezone','is_active'];
  const setClauses = [];
  const params = [];

  allowed.forEach((f) => {
    if (fields[f] !== undefined) {
      setClauses.push(`${f} = ?`);
      params.push(fields[f]);
    }
  });

  if (!setClauses.length) return Promise.resolve([{ affectedRows: 0 }]);

  params.push(scheduleId, tenantId);

  return db.query(
    `UPDATE tenant_schedules
     SET ${setClauses.join(', ')}
     WHERE id = ? AND tenant_id = ?`,
    params
  );
};

exports.deleteTenantSchedule = (tenantId, scheduleId) =>
  db.query(
    `DELETE FROM tenant_schedules WHERE id = ? AND tenant_id = ?`,
    [scheduleId, tenantId]
  );

exports.getEffectiveResourceSchedule = (tenantId, resourceId, date) =>
  db.query(
    `CALL sp_get_effective_resource_working_windows(?, ?, ?)`,
    [tenantId, resourceId, date]
  );

  // ── Tenant Schedule Overrides ──────────────────────────────────────────────

exports.callGetTenantOverrides = (tenantId, dateFrom, dateTo, overrideType) =>
  db.query('CALL sp_get_tenant_overrides(?, ?, ?, ?)',
    [tenantId, dateFrom, dateTo, overrideType ?? null]
  );

exports.callUpsertTenantOverride = async (tenantId, overrideDate, overrideType, startTime, endTime, reason, label, timezone, createdBy) => {
  await db.query(
    `CALL sp_upsert_tenant_schedule_override(?, ?, ?, ?, ?, ?, ?, ?, ?, @result, @override_id)`,
    [tenantId, overrideDate, overrideType, startTime ?? null, endTime ?? null,
     reason ?? null, label ?? null, timezone ?? 'UTC', createdBy ?? null]
  );
  const [[row]] = await db.query('SELECT @result AS result, @override_id AS overrideId');
  return row;
};

exports.callBulkCreateTenantOverrides = async (tenantId, datesJson, overrideType, startTime, endTime, reason, label, timezone, createdBy) => {
  await db.query(
    `CALL sp_bulk_create_tenant_overrides(?, ?, ?, ?, ?, ?, ?, ?, ?, @inserted_count)`,
    [tenantId, datesJson, overrideType, startTime ?? null, endTime ?? null,
     reason ?? null, label ?? null, timezone ?? 'UTC', createdBy ?? null]
  );
  const [[row]] = await db.query('SELECT @inserted_count AS insertedCount');
  return row;
};

exports.callCheckTenantAvailability = (tenantId, date) =>
  db.query('CALL sp_check_tenant_availability_for_date(?, ?)', [tenantId, date]);

exports.findTenantOverrideById = (tenantId, overrideId) =>
  db.query(
    'SELECT * FROM tenant_schedule_overrides WHERE id = ? AND tenant_id = ?',
    [overrideId, tenantId]
  );

exports.updateTenantOverride = (tenantId, overrideId, fields) => {
  const allowed = ['override_type', 'override_date', 'start_time', 'end_time', 'reason', 'label', 'timezone'];
  const setClauses = [];
  const params = [];
  allowed.forEach(f => {
    if (fields[f] !== undefined) { setClauses.push(`${f} = ?`); params.push(fields[f]); }
  });
  if (!setClauses.length) return Promise.resolve([{ affectedRows: 0 }]);
  params.push(overrideId, tenantId);
  return db.query(
    `UPDATE tenant_schedule_overrides SET ${setClauses.join(', ')} WHERE id = ? AND tenant_id = ?`,
    params
  );
};

exports.deleteTenantOverride = (tenantId, overrideId) =>
  db.query(
    'DELETE FROM tenant_schedule_overrides WHERE id = ? AND tenant_id = ?',
    [overrideId, tenantId]
  );

exports.deleteTenantOverridesByDate = (tenantId, date) =>
  db.query(
    'DELETE FROM tenant_schedule_overrides WHERE tenant_id = ? AND override_date = ?',
    [tenantId, date]
  );