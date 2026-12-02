const express = require('express');
const authMiddleware = require('../../middlewares/auth.middleware');
const adminController = require('./admin.controller');
const {
  validateTenantAction,
  validateChangeSubscriptionPlan,
  validateCancelSubscription,
  validateCreateEntitlementOverride,
  validateVoidInvoice
} = require('./admin.validator');

const router = express.Router();

router.get('/tenants', adminController.searchTenants);
router.get('/tenants/:tenantId', authMiddleware, adminController.getTenantDetail);
router.post('/tenants/:tenantId/pause', authMiddleware, validateTenantAction, adminController.pauseTenant);
router.post('/tenants/:tenantId/activate', authMiddleware, validateTenantAction, adminController.activateTenant);

router.get('/subscriptions/:subscriptionId', authMiddleware, adminController.getSubscriptionDetail);
router.post('/subscriptions/:subscriptionId/cancel', authMiddleware, validateCancelSubscription, adminController.cancelSubscription);
router.post('/subscriptions/:subscriptionId/change-plan', authMiddleware, validateChangeSubscriptionPlan, adminController.changeSubscriptionPlan);

router.get('/entitlements/:tenantId', adminController.getTenantEntitlements);
router.post('/entitlements/overrides', authMiddleware, validateCreateEntitlementOverride, adminController.createEntitlementOverride);

router.get('/usage/:tenantId', adminController.getTenantUsageSummary);

router.get('/invoices/:invoiceId', authMiddleware, adminController.getInvoiceDetail);
router.post('/invoices/:invoiceId/void', authMiddleware, validateVoidInvoice, adminController.voidInvoice);

router.get('/payments/:tenantId', adminController.getTenantPayments);

router.get('/audit-logs', authMiddleware, adminController.getAuditLogs);

module.exports = router;