const express = require('express');
const authMiddleware = require('../../middlewares/auth.middleware');
const addonController = require('./addon.controller');
const { validateGetModulesWithFeatures } = require('./addon.validator');

const router = express.Router();

router.get(
  '/modules-features',
  //  authMiddleware,
  validateGetModulesWithFeatures,
  addonController.getModulesWithFeatures
);

router.get(
  '/subscriptions/:subscriptionId/modules',
  authMiddleware,
  validateGetModulesWithFeatures,
  addonController.getModulesBySubscriptionId
);


router.get(
  '/subscriptions/:subscriptionId/quota-packages',
  authMiddleware,
  addonController.getAddonsQuotaAddonsPackages
);


router.get(
  '/subscriptions/:subscriptionId/quota-packages/services/:serviceCode',
  authMiddleware,
  addonController.getAddonsQuotaAddonsPackagesByServiceCode
);


router.get(
  '/subscriptions/:subscriptionId/quota-package/:packageId',
  authMiddleware,
  addonController.getAddonsQuotaAddonsPackageById
);
module.exports = router;