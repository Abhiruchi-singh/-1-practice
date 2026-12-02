const slotService = require('./slot.service');
const { sendSuccess , sendError } = require('../../common/utils/api-response');

// ── Resources ─────────────────────────────────────────────────────────────

exports.listResources = async (req, res) => {
  try {
    const { tenantId } = req.params;
    const { status, resource_type } = req.query;

    const data = await slotService.listResources({
      tenantId,
      status,
      resource_type
    });

    return sendSuccess(res, data, 'Resources fetched successfully.', 200);
  } catch (err) {
    return sendError(
      res,
      err.responseCode || '01',
      err.message || 'Failed to fetch resources.',
      err.status || 400,
      err.data || null
    );
  }
};

exports.createResource = async (req, res) => {
  try {
    const { tenantId } = req.params;

    const data = await slotService.createResource({
      tenantId,
      ...req.body,
      createdBy: req.user?.id
    });

    return sendSuccess(res, data, 'Resource created successfully.', 201);
  } catch (err) {
    return sendError(
      res,
      err.responseCode || '01',
      err.message || 'Failed to create resource.',
      err.status || 400,
      err.data || null
    );
  }
};

exports.updateResource = async (req, res) => {
  try {
    const { tenantId, resourceId } = req.params;

    const data = await slotService.updateResource({
      tenantId,
      resourceId,
      ...req.body
    });

    return sendSuccess(res, data, 'Resource updated successfully.', 200);
  } catch (err) {
    return sendError(
      res,
      err.responseCode || '01',
      err.message || 'Failed to update resource.',
      err.status || 400,
      err.data || null
    );
  }
};

exports.deleteResource = async (req, res) => {
  try {
    const { tenantId, resourceId } = req.params;

    await slotService.deleteResource({ tenantId, resourceId });

    return sendSuccess(res, { deleted: true }, 'Resource deleted successfully.', 200);
  } catch (err) {
    return sendError(
      res,
      err.responseCode || '01',
      err.message || 'Failed to delete resource.',
      err.status || 400,
      err.data || null
    );
  }
};

// ── Resource ↔ Service Mapping ─────────────────────────────────────────────

exports.getResourceServices = async (req, res) => {
  try {
    const { tenantId, resourceId } = req.params;

    const data = await slotService.getResourceServices({
      tenantId,
      resourceId
    });

    return sendSuccess(res, data, 'Resource services fetched successfully.', 200);
  } catch (err) {
    return sendError(
      res,
      err.responseCode || '01',
      err.message || 'Failed to fetch resource services.',
      err.status || 400,
      err.data || null
    );
  }
};

exports.addResourceService = async (req, res) => {
  try {
    const { tenantId, resourceId } = req.params;

    const data = await slotService.addResourceService({
      tenantId,
      resourceId,
      ...req.body
    });

    return sendSuccess(res, data, 'Service mapped to resource successfully.', 201);
  } catch (err) {
    return sendError(
      res,
      err.responseCode || '01',
      err.message || 'Failed to map service to resource.',
      err.status || 400,
      err.data || null
    );
  }
};

exports.removeResourceService = async (req, res) => {
  try {
    const { tenantId, resourceId, mappingId } = req.params;

    await slotService.removeResourceService({
      tenantId,
      resourceId,
      mappingId
    });

    return sendSuccess(res, { deleted: true }, 'Resource service mapping deleted successfully.', 200);
  } catch (err) {
    return sendError(
      res,
      err.responseCode || '01',
      err.message || 'Failed to delete resource service mapping.',
      err.status || 400,
      err.data || null
    );
  }
};

// ── Schedules ──────────────────────────────────────────────────────────────

exports.getSchedules = async (req, res) => {
  try {
    const { tenantId, resourceId } = req.params;
    const { date, session, timezone } = req.query;

    const data = await slotService.getSchedules({
      tenantId,
      resourceId,
      date,
      session,
      timezone
    });

    return sendSuccess(res, data, 'Schedules fetched successfully.', 200);
  } catch (err) {
    return sendError(
      res,
      err.responseCode || '01',
      err.message || 'Failed to fetch schedules.',
      err.status || 400,
      err.data || null
    );
  }
};

exports.saveSchedule = async (req, res) => {
  try {
    const { tenantId, resourceId } = req.params;

    const data = await slotService.saveSchedule({
      tenantId,
      resourceId,
      ...req.body,
      createdBy: req.user?.id
    });

    return sendSuccess(res, data, 'Schedule created successfully.', 201);
  } catch (err) {
    return sendError(
      res,
      err.responseCode || '01',
      err.message || 'Failed to create schedule.',
      err.status || 400,
      err.data || null
    );
  }
};

exports.updateSchedule = async (req, res) => {
  try {
    const { tenantId, resourceId, scheduleId } = req.params;

    const data = await slotService.updateSchedule({
      tenantId,
      resourceId,
      scheduleId,
      ...req.body
    });

    return sendSuccess(res, data, 'Schedule updated successfully.', 200);
  } catch (err) {
    return sendError(
      res,
      err.responseCode || '01',
      err.message || 'Failed to update schedule.',
      err.status || 400,
      err.data || null
    );
  }
};

exports.deleteSchedule = async (req, res) => {
  try {
    const { tenantId, resourceId, scheduleId } = req.params;

    await slotService.deleteSchedule({
      tenantId,
      resourceId,
      scheduleId
    });

    return sendSuccess(res, { deleted: true }, 'Schedule deleted successfully.', 200);
  } catch (err) {
    return sendError(
      res,
      err.responseCode || '01',
      err.message || 'Failed to delete schedule.',
      err.status || 400,
      err.data || null
    );
  }
};

// ── Overrides ──────────────────────────────────────────────────────────────

exports.getOverrides = async (req, res) => {
  try {
    const { tenantId, resourceId } = req.params;
    const { date_from, date_to, timezone } = req.query;

    const data = await slotService.getOverrides({
      tenantId,
      resourceId,
      date_from,
      date_to,
      timezone
    });

    return sendSuccess(res, data, 'Overrides fetched successfully.', 200);
  } catch (err) {
    return sendError(
      res,
      err.responseCode || '01',
      err.message || 'Failed to fetch overrides.',
      err.status || 400,
      err.data || null
    );
  }
};

exports.createOverride = async (req, res) => {
  try {
    const { tenantId, resourceId } = req.params;

    const data = await slotService.createOverride({
      tenantId,
      resourceId,
      ...req.body,
      createdBy: req.user?.id
    });

    return sendSuccess(res, data, 'Override created successfully.', 201);
  } catch (err) {
    return sendError(
      res,
      err.responseCode || '01',
      err.message || 'Failed to create override.',
      err.status || 400,
      err.data || null
    );
  }
};

exports.deleteOverride = async (req, res) => {
  try {
    const { tenantId, resourceId, overrideId } = req.params;

    await slotService.deleteOverride({
      tenantId,
      resourceId,
      overrideId
    });

    return sendSuccess(res, { deleted: true }, 'Override deleted successfully.', 200);
  } catch (err) {
    return sendError(
      res,
      err.responseCode || '01',
      err.message || 'Failed to delete override.',
      err.status || 400,
      err.data || null
    );
  }
};

// ── Availability ───────────────────────────────────────────────────────────

exports.getAvailableSlots = async (req, res) => {
  try {
    const { tenantId } = req.params;
    const {
      serviceId,
      variantIds,
      date,
      interval = 30,
      timezone = 'UTC'
    } = req.query;

    if (!serviceId || !variantIds || !date) {
      return sendError(
        res,
        '01',
        'serviceId, variantIds and date are required',
        400,
        null
      );
    }

    const variantIdArray = String(variantIds)
      .split(',')
      .map(Number)
      .filter(Boolean);

    const data = await slotService.getAvailableSlots({
      tenantId,
      serviceId: Number(serviceId),
      variantIds: variantIdArray,
      date,
      intervalMinutes: 30 , // Number(interval),
      timezone
    });

    return sendSuccess(res, data, 'Available slots fetched successfully.', 200);
  } catch (err) {
    return sendError(
      res,
      err.responseCode || '01',
      err.message || 'Failed to fetch available slots.',
      err.status || 400,
      err.data || null
    );
  }
};

// ── Slot Bookings ──────────────────────────────────────────────────────────

exports.createBooking = async (req, res) => {
  try {
    const { tenantId } = req.params;

    const data = await slotService.createBooking({
      tenantId,
      ...req.body,
      createdBy: req.user?.id
    });

    return sendSuccess(res, data, 'Booking created successfully.', 201);
  } catch (err) {
    return sendError(
      res,
      err.responseCode || '01',
      err.message || 'Failed to create booking.',
      err.status || 400,
      err.data || null
    );
  }
};

exports.getBooking = async (req, res) => {
  try {
    const { tenantId, bookingId } = req.params;
    const { timezone } = req.query;

    const data = await slotService.getBookingById({
      tenantId,
      bookingId,
      timezone
    });

    if (!data) {
      return sendError(res, '01', 'Booking not found', 404, null);
    }

    return sendSuccess(res, data, 'Booking fetched successfully.', 200);
  } catch (err) {
    return sendError(
      res,
      err.responseCode || '01',
      err.message || 'Failed to fetch booking.',
      err.status || 400,
      err.data || null
    );
  }
};

exports.cancelBooking = async (req, res) => {
  try {
    const { tenantId, bookingId } = req.params;

    await slotService.cancelBooking({
      tenantId,
      bookingId
    });

    return sendSuccess(res, { cancelled: true }, 'Booking cancelled successfully.', 200);
  } catch (err) {
    return sendError(
      res,
      err.responseCode || '01',
      err.message || 'Failed to cancel booking.',
      err.status || 400,
      err.data || null
    );
  }
};

// ── Calendar View ──────────────────────────────────────────────────────────

exports.getCalendarView = async (req, res) => {
  try {
    const { tenantId } = req.params;
    const {
      from,
      to,
      resourceId,
      serviceId,
      timezone = 'UTC'
    } = req.query;

    if (!from || !to) {
      return sendError(
        res,
        '01',
        '`from` and `to` date params are required',
        400,
        null
      );
    }

    const data = await slotService.getCalendarView({
      tenantId,
      from,
      to,
      resourceId: resourceId ? Number(resourceId) : null,
      serviceId: serviceId ? Number(serviceId) : null,
      timezone
    });

    return sendSuccess(res, data, 'Calendar view fetched successfully.', 200);
  } catch (err) {
    return sendError(
      res,
      err.responseCode || '01',
      err.message || 'Failed to fetch calendar view.',
      err.status || 400,
      err.data || null
    );
  }
};

exports.getTenantSchedules = async (req, res) => {
  try {
    const { tenantId } = req.params;
    const { timezone } = req.query;

    const data = await slotService.getTenantSchedules({
      tenantId,
      timezone
    });

    return sendSuccess(res, data, 'Tenant schedules fetched successfully.', 200);
  } catch (err) {
    return sendError(
      res,
      err.responseCode || '01',
      err.message || 'Failed to fetch tenant schedules.',
      err.status || 400,
      err.data || null
    );
  }
};

exports.createTenantSchedule = async (req, res) => {
  try {
    const { tenantId } = req.params;

    const data = await slotService.createTenantSchedule({
      tenantId,
      ...req.body,
      createdBy: req.user?.id
    });

    return sendSuccess(res, data, 'Tenant schedule created successfully.', 201);
  } catch (err) {
    return sendError(
      res,
      err.responseCode || '01',
      err.message || 'Failed to create tenant schedule.',
      err.status || 400,
      err.data || null
    );
  }
};

exports.updateTenantSchedule = async (req, res) => {
  try {
    const { tenantId, scheduleId } = req.params;

    const data = await slotService.updateTenantSchedule({
      tenantId,
      scheduleId,
      ...req.body
    });

    return sendSuccess(res, data, 'Tenant schedule updated successfully.', 200);
  } catch (err) {
    return sendError(
      res,
      err.responseCode || '01',
      err.message || 'Failed to update tenant schedule.',
      err.status || 400,
      err.data || null
    );
  }
};

exports.deleteTenantSchedule = async (req, res) => {
  try {
    const { tenantId, scheduleId } = req.params;

    const data = await slotService.deleteTenantSchedule({
      tenantId,
      scheduleId
    });

    return sendSuccess(res, data, 'Tenant schedule deleted successfully.', 200);
  } catch (err) {
    return sendError(
      res,
      err.responseCode || '01',
      err.message || 'Failed to delete tenant schedule.',
      err.status || 400,
      err.data || null
    );
  }
};

exports.getEffectiveResourceSchedule = async (req, res) => {
  try {
    const { tenantId, resourceId } = req.params;
    const { date, timezone } = req.query;

    const data = await slotService.getEffectiveResourceSchedule({
      tenantId,
      resourceId,
      date,
      timezone
    });

    return sendSuccess(res, data, 'Effective resource schedule fetched successfully.', 200);
  } catch (err) {
    return sendError(
      res,
      err.responseCode || '01',
      err.message || 'Failed to fetch effective resource schedule.',
      err.status || 400,
      err.data || null
    );
  }
};

// ── Tenant Schedule Overrides ──────────────────────────────────────────────

/**
 * GET /:tenantId/schedule-overrides
 * Query: from, to, type (optional)
 */
exports.getTenantOverrides = async (req, res) => {
  try {
    const { tenantId } = req.params;
    const { from, to, type } = req.query;

    if (!from || !to) {
      return sendError(res, { message: '`from` and `to` query params are required', status: 400 });
    }
    const data = await slotService.getTenantOverrides({ tenantId, from, to, type: type || null });
    return sendSuccess(res, data);
  } catch (err) { return sendError(res, err); }
};

/**
 * POST /:tenantId/schedule-overrides
 * Body: { override_date, override_type, start_time?, end_time?, reason?, label?, timezone? }
 */
exports.createTenantOverride = async (req, res) => {
  try {
    const { tenantId } = req.params;
    const data = await slotService.createTenantOverride({
      tenantId, ...req.body, createdBy: req.user?.id
    });
    return sendSuccess(res, data, 201);
  } catch (err) { return sendError(res, err); }
};

/**
 * POST /:tenantId/schedule-overrides/bulk
 * Body: { dates: ['2026-12-25','2026-12-26'], override_type, reason?, label?, timezone? }
 */
exports.bulkCreateTenantOverrides = async (req, res) => {
  try {
    const { tenantId } = req.params;
    const data = await slotService.bulkCreateTenantOverrides({
      tenantId, ...req.body, createdBy: req.user?.id
    });
    return sendSuccess(res, data, 201);
  } catch (err) { return sendError(res, err); }
};

/**
 * GET /:tenantId/schedule-overrides/check
 * Query: date=YYYY-MM-DD
 * Returns whether tenant is open/closed and any partial blocks
 */
exports.checkTenantAvailability = async (req, res) => {
  try {
    const { tenantId } = req.params;
    const { date } = req.query;
    if (!date) return sendError(res, { message: '`date` query param is required', status: 400 });
    const data = await slotService.checkTenantAvailabilityForDate({ tenantId, date });
    return sendSuccess(res, data);
  } catch (err) { return sendError(res, err); }
};

/**
 * PUT /:tenantId/schedule-overrides/:overrideId
 */
exports.updateTenantOverride = async (req, res) => {
  try {
    const { tenantId, overrideId } = req.params;
    const data = await slotService.updateTenantOverride({ tenantId, overrideId, ...req.body });
    return sendSuccess(res, data);
  } catch (err) { return sendError(res, err); }
};

/**
 * DELETE /:tenantId/schedule-overrides/:overrideId
 */
exports.deleteTenantOverride = async (req, res) => {
  try {
    const { tenantId, overrideId } = req.params;
    await slotService.deleteTenantOverride({ tenantId, overrideId });
    return sendSuccess(res, { deleted: true });
  } catch (err) { return sendError(res, err); }
};

/**
 * DELETE /:tenantId/schedule-overrides/date/:date
 * Removes ALL overrides for a specific date (full wipe of that day's overrides)
 */
exports.deleteTenantOverridesByDate = async (req, res) => {
  try {
    const { tenantId, date } = req.params;
    const data = await slotService.deleteTenantOverridesByDate({ tenantId, date });
    return sendSuccess(res, data);
  } catch (err) { return sendError(res, err); }
};