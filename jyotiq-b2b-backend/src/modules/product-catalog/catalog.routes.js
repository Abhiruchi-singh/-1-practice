// catalog.routes.js
const express = require('express');
const authMiddleware = require('../../middlewares/auth.middleware');
const ctrl = require('./catalog.controller');

const router = express.Router();

// ── Public ──────────────────────────────────────────────────────────────
router.get('/public/tenants/:tenantId', ctrl.getPublicCatalog);
router.post('/public/orders', ctrl.createOrder);
router.post('/public/previewOrderSummary', ctrl.previewOrderSummary);
router.get('/public/tenants/:tenantId/booked-slot', ctrl.bookedSlot);

// ── Services ─────────────────────────────────────────────────────────────
router.post('/services', authMiddleware, ctrl.createService);
router.get('/services/tenants/:tenantId', authMiddleware, ctrl.listServices);
router.put('/services/:id', authMiddleware, ctrl.updateService);
router.delete('/services/:id', authMiddleware, ctrl.deleteService);

// ── Subservices (same controller, parentId in body/query) ────────────────
router.post('/subservices', authMiddleware, ctrl.createService);
router.get('/subservices/service/:tenantId', authMiddleware, ctrl.listServices);

// ── Providers ─────────────────────────────────────────────────────────────
router.post('/providers', authMiddleware, ctrl.createProvider);
router.get('/providers/tenants/:tenantId', authMiddleware, ctrl.listProviders);
router.put('/providers/:id', authMiddleware, ctrl.updateProvider);
router.post('/services/:serviceId/providers/assign', authMiddleware, ctrl.assignProvider);
router.post('/services/:serviceId/providers/unassign', authMiddleware, ctrl.unassignProvider);

// ── Variants ──────────────────────────────────────────────────────────────
router.post('/services/:serviceId/variants', authMiddleware, ctrl.createVariant);
router.get('/services/:serviceId/variants', authMiddleware, ctrl.listVariants);
router.put('/variants/:id', authMiddleware, ctrl.updateVariant);

// ── Offers ────────────────────────────────────────────────────────────────
router.post('/offers', authMiddleware, ctrl.createOffer);
router.get('/offers/tenants/:tenantId', authMiddleware, ctrl.listAllOffers);
router.post(
    '/offers/tenants/:tenantId/:offerId/status',
    authMiddleware,
    ctrl.updateOfferStatus
);

// ── Orders ────────────────────────────────────────────────────────────────
router.get('/orders/tenants/:tenantId', authMiddleware, ctrl.listOrders);
router.get('/tenants/:tenantId/orders/:orderId', ctrl.getOrderDetails);
router.patch('/orders/:id/status', authMiddleware, ctrl.updateOrderStatus);
router.post('/orders/:id/status', authMiddleware, ctrl.updateOrderStatus);

// ── Webhooks ──────────────────────────────────────────────────────────────
router.post('/webhooks', authMiddleware, ctrl.upsertWebhook);
router.get('/webhooks/tenants/:tenantId', authMiddleware, ctrl.listWebhooks);
router.post('/booking/reschedule', authMiddleware, ctrl.rescheduleBooking);

router.post('/orders/:orderId/referral', authMiddleware, ctrl.updateOrderReferral);

// --- Payment Method Configurations -------------------------------
router.get('/tenant-payment-method-fees/:tenantId',authMiddleware, ctrl.getTenantPaymentMethodFees);
router.post('/tenant-payment-method-fees',authMiddleware, ctrl.addOrUpdateTenantPaymentMethodFee);
router.delete('/tenant-payment-method-fees/:tenantId/:paymentMethod',authMiddleware, ctrl.deleteTenantPaymentMethodFee);

router.post('/tenants/:tenantId/orders/:orderId/update-customer-details', ctrl.updateOrderCustomerDetails);
router.post('/tenants/:tenantId/orders/:orderId/update-payment-details', ctrl.updateOrderPaymentDetails);
router.post('/tenants/:tenantId/orders/:orderId/update-order-status', ctrl.updateOrderStatusDetails);

module.exports = router;