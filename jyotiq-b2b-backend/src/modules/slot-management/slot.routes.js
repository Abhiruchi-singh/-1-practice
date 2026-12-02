const express = require('express');
const router  = express.Router();
const slotController = require('./slot.controller');

// ── Resources ────────────────────────────────────────────────
router.get   ('/:tenantId/resources',                   slotController.listResources);
router.post  ('/:tenantId/resources',                   slotController.createResource);
router.put   ('/:tenantId/resources/:resourceId',       slotController.updateResource);
router.delete('/:tenantId/resources/:resourceId',       slotController.deleteResource);

// ── Resource ↔ Service Mapping ───────────────────────────────
router.get   ('/:tenantId/resources/:resourceId/services',           slotController.getResourceServices);
router.post  ('/:tenantId/resources/:resourceId/services',           slotController.addResourceService);
router.delete('/:tenantId/resources/:resourceId/services/:mappingId',slotController.removeResourceService);

// ── Schedules ────────────────────────────────────────────────
router.get   ('/:tenantId/resources/:resourceId/schedules',          slotController.getSchedules);
router.post  ('/:tenantId/resources/:resourceId/schedules',          slotController.saveSchedule);
router.put   ('/:tenantId/resources/:resourceId/schedules/:scheduleId', slotController.updateSchedule);
router.delete('/:tenantId/resources/:resourceId/schedules/:scheduleId', slotController.deleteSchedule);

// ── Overrides (Absent / Busy) ────────────────────────────────
router.get   ('/:tenantId/resources/:resourceId/overrides',             slotController.getOverrides);
router.post  ('/:tenantId/resources/:resourceId/overrides',             slotController.createOverride);
router.delete('/:tenantId/resources/:resourceId/overrides/:overrideId', slotController.deleteOverride);

// ── Availability ─────────────────────────────────────────────
// GET /tenants/:tenantId/slots/availability?serviceId=&variantIds=21,22&date=2026-07-01&interval=15
router.get('/:tenantId/availability', slotController.getAvailableSlots);

// ── Slot Bookings ────────────────────────────────────────────
router.post  ('/:tenantId/bookings',               slotController.createBooking);
router.get   ('/:tenantId/bookings/:bookingId',     slotController.getBooking);
router.patch ('/:tenantId/bookings/:bookingId/cancel', slotController.cancelBooking);

// ── Calendar View ────────────────────────────────────────────
// GET /tenants/:tenantId/slots/calendar?from=2026-07-01&to=2026-07-31&resourceId=&serviceId=
router.get('/:tenantId/calendar', slotController.getCalendarView);

// ── Tenant Schedules ─────────────────────────────────────────
router.get('/:tenantId/tenant-schedules', slotController.getTenantSchedules);
router.post('/:tenantId/tenant-schedules', slotController.createTenantSchedule);
router.post('/:tenantId/tenant-schedules/:scheduleId', slotController.updateTenantSchedule);
router.delete('/:tenantId/tenant-schedules/:scheduleId', slotController.deleteTenantSchedule);

// ── Effective Resource Schedule ──────────────────────────────
router.get('/:tenantId/tenant-schedules/effective/:resourceId', slotController.getEffectiveResourceSchedule);

// ── Tenant Schedule Overrides ─────────────────────────────────
// List / create / bulk / delete tenant-level overrides (closed days, half-days)

router.get   ('/:tenantId/schedule-overrides',                    slotController.getTenantOverrides);
router.post  ('/:tenantId/schedule-overrides',                    slotController.createTenantOverride);
router.post  ('/:tenantId/schedule-overrides/bulk',               slotController.bulkCreateTenantOverrides);
router.get   ('/:tenantId/schedule-overrides/check',              slotController.checkTenantAvailability);
router.put   ('/:tenantId/schedule-overrides/:overrideId',        slotController.updateTenantOverride);
router.delete('/:tenantId/schedule-overrides/:overrideId',        slotController.deleteTenantOverride);
router.delete('/:tenantId/schedule-overrides/date/:date',         slotController.deleteTenantOverridesByDate);

module.exports = router;