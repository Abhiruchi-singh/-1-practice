const { callProcedure } = require('../../infrastructure/database/stored-procedure');

// Services
const createService = async (payload, connection) => {
  const result = await callProcedure('sp_astro_service_create', [
    payload.tenantId, payload.serviceName, payload.description || null,
    payload.icon || null, payload.createdBy
  ], connection);
  return result[0][0] || null;
};

const listServices = async (tenantId, status) => {
  const result = await callProcedure('sp_astro_service_list', [tenantId, status || null]);
  return result[0] || [];
};

const getServiceById = async (id) => {
  const result = await callProcedure('sp_astro_service_get_by_id', [id]);
  return result[0][0] || null;
};

const updateService = async (payload, connection) => {
  const result = await callProcedure('sp_astro_service_update', [
    payload.id, payload.serviceName, payload.description || null,
    payload.icon || null, payload.status
  ], connection);
  return result[0][0] || null;
};

const deleteService = async (id, connection) => {
  const result = await callProcedure('sp_astro_service_delete', [id], connection);
  return result[0][0] || null;
};

// Durations
const createDuration = async (payload, connection) => {
  const result = await callProcedure('sp_astro_duration_create', [
    payload.serviceId, payload.durationMinutes
  ], connection);
  return result[0][0] || null;
};

const listDurations = async (serviceId) => {
  const result = await callProcedure('sp_astro_duration_list', [serviceId]);
  return result[0] || [];
};

const deleteDuration = async (id, connection) => {
  const result = await callProcedure('sp_astro_duration_delete', [id], connection);
  return result[0][0] || null;
};

// Astrologers per service
const addServiceAstrologer = async (payload, connection) => {
  const result = await callProcedure('sp_astro_service_astrologer_add', [
    payload.serviceId, payload.astrologerUserId
  ], connection);
  return result[0][0] || null;
};

const listServiceAstrologers = async (serviceId) => {
  const result = await callProcedure('sp_astro_service_astrologer_list', [serviceId]);
  return result[0] || [];
};

const removeServiceAstrologer = async (payload, connection) => {
  const result = await callProcedure('sp_astro_service_astrologer_remove', [
    payload.serviceId, payload.astrologerUserId
  ], connection);
  return result[0][0] || null;
};

// Pricing
const upsertPricing = async (payload, connection) => {
  const result = await callProcedure('sp_astro_pricing_upsert', [
    payload.serviceId, payload.durationId,
    payload.astrologerUserId || null,
    payload.price, payload.currencyCode || 'INR'
  ], connection);
  return result[0][0] || null;
};

const listPricing = async (serviceId, astrologerUserId) => {
  const result = await callProcedure('sp_astro_pricing_list', [
    serviceId, astrologerUserId || null
  ]);
  return result[0] || [];
};

// Slots
const createSlot = async (payload, connection) => {
  const result = await callProcedure('sp_astro_slot_create', [
    payload.tenantId, payload.astrologerUserId || null,
    payload.dayOfWeek, payload.startTime, payload.endTime, payload.createdBy
  ], connection);
  return result[0][0] || null;
};

const listSlots = async (tenantId, astrologerUserId, dayOfWeek) => {
  const result = await callProcedure('sp_astro_slot_list', [
    tenantId, astrologerUserId || null, dayOfWeek !== undefined ? dayOfWeek : null
  ]);
  return result[0] || [];
};

const getAvailableSlots = async (tenantId, astrologerUserId, bookingDate) => {
  const result = await callProcedure('sp_astro_slot_get_available', [
    tenantId, astrologerUserId || null, bookingDate
  ]);
  return result[0] || [];
};

const deleteSlot = async (id, connection) => {
  const result = await callProcedure('sp_astro_slot_delete', [id], connection);
  return result[0][0] || null;
};

// Bookings
const createBooking = async (payload, connection) => {
  const result = await callProcedure('sp_astro_booking_create', [
    payload.tenantId, payload.serviceId, payload.durationId, payload.pricingId,
    payload.astrologerUserId || null, payload.clientUserId || null,
    payload.clientName, payload.clientMobile, payload.clientEmail || null,
    payload.bookingDate, payload.startTime, payload.endTime,
    payload.amountPaid, payload.currencyCode || 'INR',
    payload.notes || null, payload.createdBy || null
  ], connection);
  return result[0][0] || null;
};

const listBookings = async (filters) => {
  const result = await callProcedure('sp_astro_booking_list', [
    filters.tenantId,
    filters.astrologerUserId || null,
    filters.bookingStatus || null,
    filters.bookingDate || null
  ]);
  return result[0] || [];
};

const updateBookingStatus = async (id, status, connection) => {
  const result = await callProcedure('sp_astro_booking_update_status', [id, status], connection);
  return result[0][0] || null;
};

// Catalog UI
const getCatalog = async (tenantId, astrologerUserId) => {
  const result = await callProcedure('sp_astro_catalog_get', [
    tenantId, astrologerUserId || null
  ]);
  return result[0] || [];
};

const getPricingById = async (pricingId) => {
  const result = await callProcedure('sp_pricing_get_by_id', [pricingId]);
  return result[0][0] || null;
};

module.exports = {
  createService, listServices, getServiceById, updateService, deleteService,
  createDuration, listDurations, deleteDuration,
  addServiceAstrologer, listServiceAstrologers, removeServiceAstrologer,
  upsertPricing, listPricing,
  createSlot, listSlots, getAvailableSlots, deleteSlot,
  createBooking, listBookings, updateBookingStatus,
  getCatalog , getPricingById
};