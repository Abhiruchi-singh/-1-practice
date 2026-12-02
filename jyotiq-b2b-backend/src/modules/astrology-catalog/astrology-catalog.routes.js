const express = require('express');
const authMiddleware = require('../../middlewares/auth.middleware');
const ctrl = require('./astrology-catalog.controller');
const v = require('./astrology-catalog.validator');

const router = express.Router();

// --- CATALOG UI (public-facing) ---
router.get('/catalog/tenants/:tenantId', ctrl.getCatalog);
router.get('/catalog/tenants/:tenantId/slots/available', ctrl.getAvailableSlots);
router.post('/catalog/bookings', v.validateCreateBooking, ctrl.createBooking);

// --- SERVICES CRUD ---
router.post('/services', authMiddleware, v.validateCreateService, ctrl.createService);
router.get('/services/tenants/:tenantId', authMiddleware, ctrl.listServices);
router.get('/services/:serviceId', authMiddleware, ctrl.getServiceById);
router.put('/services/:serviceId', authMiddleware, ctrl.updateService);
router.delete('/services/:serviceId', authMiddleware, ctrl.deleteService);

// --- DURATIONS CRUD ---
router.post('/durations', authMiddleware, v.validateCreateDuration, ctrl.createDuration);
router.get('/durations/services/:serviceId', authMiddleware, ctrl.listDurations);
router.delete('/durations/:durationId', authMiddleware, ctrl.deleteDuration);

// --- ASTROLOGERS PER SERVICE ---
router.post('/services/astrologers/add', authMiddleware, ctrl.addServiceAstrologer);
router.get('/services/:serviceId/astrologers', authMiddleware, ctrl.listServiceAstrologers);
router.delete('/services/astrologers/remove', authMiddleware, ctrl.removeServiceAstrologer);

// --- PRICING ---
router.post('/pricing', authMiddleware, v.validateUpsertPricing, ctrl.upsertPricing);
router.get('/pricing/services/:serviceId', authMiddleware, ctrl.listPricing);

// --- SLOTS ---
router.post('/slots', authMiddleware, v.validateCreateSlot, ctrl.createSlot);
router.get('/slots/tenants/:tenantId', authMiddleware, ctrl.listSlots);
router.delete('/slots/:slotId', authMiddleware, ctrl.deleteSlot);

// --- BOOKINGS ---
router.get('/bookings/tenants/:tenantId', authMiddleware, ctrl.listBookings);
router.patch('/bookings/:bookingId/status', authMiddleware, ctrl.updateBookingStatus);

module.exports = router;