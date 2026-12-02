const express = require('express');
const authMiddleware = require('../../middlewares/auth.middleware');
const entitlementController = require('./entitlement.controller');
const {
  validateCheckAccess,
  validateCreateOverride
} = require('./entitlement.validator');

const router = express.Router();

router.get('/tenants/:tenantId/effective', authMiddleware, entitlementController.getEffectiveEntitlements);
router.get('/tenants/:tenantId/check-access', authMiddleware, validateCheckAccess, entitlementController.checkAccess);
router.post('/overrides', authMiddleware, validateCreateOverride, entitlementController.createOverride);

module.exports = router;