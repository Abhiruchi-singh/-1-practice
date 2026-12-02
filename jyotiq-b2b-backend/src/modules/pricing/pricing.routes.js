const express = require('express');
const router  = express.Router();
const pricingController = require('./pricing.controller');
const authMiddleware = require('../../middlewares/auth.middleware');

router.get('/getSubscriptionPlans',          /* authenticate, */ pricingController.getSubscriptionPlans);
router.get('/usage',          /* authenticate, */ pricingController.getUsage);
router.get('/limits',         /* authenticate, */ pricingController.getLimits);
router.post('/check-access',  /* authenticate, */ pricingController.checkServiceAccess);
router.post('/increment',     /* authenticate, */ pricingController.incrementUsage);
router.post('/decrement',     /* authenticate, */ pricingController.decrementUsage);
router.post('/addon-limit',   /* authenticate, isAdmin, */ pricingController.increaseAddonLimit);
router.get('/tenant/:tenantId/bills', authMiddleware, /* authenticate, isAdmin, */ pricingController.getOverageBillsByTenantId);
router.get('/bills/:billId', authMiddleware, /* authenticate, isAdmin, */ pricingController.getBillDetailsById);
router.post('/modules/details', authMiddleware, /* authenticate, isAdmin, */ pricingController.getModuleAddonPricingById);
router.post('/features/details', authMiddleware, /* authenticate, isAdmin, */ pricingController.getFeatureAddonPricingById);
router.post('/bills/billPayment', authMiddleware, /* authenticate, isAdmin, */ pricingController.billPayment);
router.get('/billing-data/:tenantId', authMiddleware,  /* authenticate, isAdmin, */ pricingController.getBillingData);
router.get(
  '/plan-matrix',
  pricingController.getModulesWithFeaturesAndPlans
);

module.exports = router;