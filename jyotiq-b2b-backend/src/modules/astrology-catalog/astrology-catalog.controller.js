const asyncHandler = require('../../common/utils/async-handler');
const { sendSuccess } = require('../../common/utils/api-response');
const svc = require('./astrology-catalog.service');

// Services
const createService = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.createService(req.body, req.user, { ipAddress: req.ip }), 'Service created successfully.', 201));

const listServices = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.listServices(Number(req.params.tenantId), req.query), 'Request successful.', 200));

const getServiceById = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.getServiceById(Number(req.params.serviceId)), 'Request successful.', 200));

const updateService = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.updateService({ id: Number(req.params.serviceId), ...req.body }, req.user, { ipAddress: req.ip }), 'Service updated successfully.', 200));

const deleteService = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.deleteService(Number(req.params.serviceId), req.user, { ipAddress: req.ip }), 'Service deleted successfully.', 200));

// Durations
const createDuration = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.createDuration(req.body, req.user), 'Duration added successfully.', 201));

const listDurations = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.listDurations(Number(req.params.serviceId)), 'Request successful.', 200));

const deleteDuration = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.deleteDuration(Number(req.params.durationId), req.user, { ipAddress: req.ip }), 'Duration deleted successfully.', 200));

// Astrologers
const addServiceAstrologer = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.addServiceAstrologer(req.body, req.user), 'Astrologer added successfully.', 201));

const listServiceAstrologers = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.listServiceAstrologers(Number(req.params.serviceId)), 'Request successful.', 200));

const removeServiceAstrologer = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.removeServiceAstrologer(req.body, req.user), 'Astrologer removed successfully.', 200));

// Pricing
const upsertPricing = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.upsertPricing(req.body, req.user), 'Pricing saved successfully.', 200));

const listPricing = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.listPricing(Number(req.params.serviceId), req.query), 'Request successful.', 200));

// Slots
const createSlot = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.createSlot(req.body, req.user, { ipAddress: req.ip }), 'Slot created successfully.', 201));

const listSlots = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.listSlots(Number(req.params.tenantId), req.query), 'Request successful.', 200));

const getAvailableSlots = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.getAvailableSlots(Number(req.params.tenantId), req.query), 'Request successful.', 200));

const deleteSlot = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.deleteSlot(Number(req.params.slotId), req.user), 'Slot deleted successfully.', 200));

// Bookings
const createBooking = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.createBooking(req.body, req.user, { ipAddress: req.ip }), 'Booking created successfully.', 201));

const listBookings = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.listBookings({ tenantId: Number(req.params.tenantId), ...req.query }), 'Request successful.', 200));

const updateBookingStatus = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.updateBookingStatus(Number(req.params.bookingId), req.body.bookingStatus, req.user, { ipAddress: req.ip }), 'Booking status updated successfully.', 200));

// Catalog UI
const getCatalog = asyncHandler(async (req, res) =>
  sendSuccess(res, await svc.getCatalog(Number(req.params.tenantId), req.query), 'Request successful.', 200));

module.exports = {
  createService, listServices, getServiceById, updateService, deleteService,
  createDuration, listDurations, deleteDuration,
  addServiceAstrologer, listServiceAstrologers, removeServiceAstrologer,
  upsertPricing, listPricing,
  createSlot, listSlots, getAvailableSlots, deleteSlot,
  createBooking, listBookings, updateBookingStatus,
  getCatalog
};