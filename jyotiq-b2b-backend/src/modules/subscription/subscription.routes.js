const express = require('express');
const authMiddleware = require('../../middlewares/auth.middleware');
const subscriptionController = require('./subscription.controller');
const {
  validateCreateSubscription,
  validateChangePlan,
  validateCancelSubscription,
  validateAddAddon,
  validateBuyAddonFeature,validateBuyAddonModule,validateBuyPlan,validateConfirmAddonFeaturePurchase,validateConfirmAddonModulePurchase,validateConfirmPlanPurchase
} = require('./subscription.validator');

const router = express.Router();

router.post('/', authMiddleware, validateCreateSubscription, subscriptionController.createSubscription);
router.post('/buy-jyotiq-flames', subscriptionController.buyJyotiqFlames);
router.get('/tenants/:tenantId/active', authMiddleware, subscriptionController.getActiveSubscriptionByTenant);
router.post('/:subscriptionId/change-plan', authMiddleware, validateChangePlan, subscriptionController.changePlan);
router.post('/:subscriptionId/cancel', authMiddleware, validateCancelSubscription, subscriptionController.cancelSubscription);
router.post('/:subscriptionId/addons', authMiddleware, validateAddAddon, subscriptionController.addAddon);
router.post('/buy-plan-addons', authMiddleware, subscriptionController.buyPlanWithAddons);
router.post('/buy-plan', authMiddleware, subscriptionController.buyPlan);
router.post('/confirm-plan-purchase', authMiddleware, subscriptionController.confirmPlanPurchase);

router.post('/:subscriptionId/buy-addon-module', authMiddleware, validateBuyAddonModule, subscriptionController.buyAddonModule);
router.post('/:subscriptionId/confirm-addon-module-purchase', authMiddleware, validateConfirmAddonModulePurchase, subscriptionController.confirmAddonModulePurchase);

router.post('/:subscriptionId/buy-addon-feature', authMiddleware, validateBuyAddonFeature, subscriptionController.buyAddonFeature);

router.post('/:subscriptionId/confirm-addon-feature-purchase', authMiddleware, validateConfirmAddonFeaturePurchase, subscriptionController.confirmAddonFeaturePurchase);

router.post('/:subscriptionId/buy-quota-package-addons', authMiddleware, subscriptionController.buyAddonQuotaPackage);

module.exports = router;