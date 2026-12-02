const asyncHandler = require('../../common/utils/async-handler');
const { sendSuccess } = require('../../common/utils/api-response');
const subscriptionService = require('./subscription.service');

const createSubscription = asyncHandler(async (req, res) => {
  const result = await subscriptionService.createSubscription(req.body, req.user, {
    ipAddress: req.ip
  });

  return sendSuccess(res, result, 'Subscription created successfully.', 201);
});

const getActiveSubscriptionByTenant = asyncHandler(async (req, res) => {
  const result = await subscriptionService.getActiveSubscriptionByTenant(Number(req.params.tenantId));
  return sendSuccess(res, result, 'Request successful.', 200);
});

const cancelSubscription = asyncHandler(async (req, res) => {
  const result = await subscriptionService.cancelSubscription(
    {
      subscriptionId: Number(req.params.subscriptionId),
      cancelReason: req.body.cancelReason
    },
    req.user,
    { ipAddress: req.ip }
  );

  return sendSuccess(res, result, 'Subscription canceled successfully.', 200);
});

const changePlan = asyncHandler(async (req, res) => {
  const result = await subscriptionService.changePlan(
    {
      subscriptionId: Number(req.params.subscriptionId),
      newPlanId: req.body.newPlanId,
      newBillingCycle: req.body.newBillingCycle,
      newBaseAmount: req.body.newBaseAmount
    },
    req.user,
    { ipAddress: req.ip }
  );

  return sendSuccess(res, result, 'Subscription plan changed successfully.', 200);
});

const addAddon = asyncHandler(async (req, res) => {
  const result = await subscriptionService.addAddon(
    {
      subscriptionId: Number(req.params.subscriptionId),
      addonType: req.body.addonType,
      productId: req.body.productId,
      moduleId: req.body.moduleId,
      featureId: req.body.featureId,
      productEntityId: req.body.productEntityId,
      addonName: req.body.addonName,
      extraQty: req.body.extraQty,
      amount: req.body.amount,
      currencyCode: req.body.currencyCode,
      startsAt: req.body.startsAt,
      endsAt: req.body.endsAt
    },
    req.user,
    { ipAddress: req.ip }
  );

  return sendSuccess(res, result, 'Subscription addon added successfully.', 201);
});

const buyPlan = asyncHandler(async (req, res) => {
  const result = await subscriptionService.buyPlan(req.body, req.user, {
    ipAddress: req.ip
  });

  return sendSuccess(res, result, 'Plan purchase initialized successfully.', 200);
});

const buyPlanWithAddons = asyncHandler(async (req, res) => {
  const result = await subscriptionService.buyPlanWithAddons(req.body, req.user, {
    ipAddress: req.ip
  });

  return sendSuccess(res, result, 'Plan purchase initialized successfully.', 200);
});

const confirmPlanPurchase = asyncHandler(async (req, res) => {
  const result = await subscriptionService.confirmPlanPurchase(req.body, req.user, {
    ipAddress: req.ip
  });

  return sendSuccess(res, result, 'Subscription created successfully.', 201);
});

const buyAddonModule = asyncHandler(async (req, res) => {
  const result = await subscriptionService.buyAddonModule(req.body, req.user, {
    ipAddress: req.ip
  });

  return sendSuccess(res, result, 'Module addon purchase initialized successfully.', 200);
});

const buyAddonQuotaPackage = asyncHandler(async (req, res) => {
  const result = await subscriptionService.buyAddonQuotaPackages(req.body, req.user, {
    ipAddress: req.ip
  });

  return sendSuccess(res, result, 'Quota package addon purchase initialized successfully.', 200);
});

const confirmAddonModulePurchase = asyncHandler(async (req, res) => {
  const result = await subscriptionService.confirmAddonModulePurchase(
    req.body,
    req.user,
    { ipAddress: req.ip }
  );

  return sendSuccess(res, result, 'Module addon added successfully.', 201);
});

const buyAddonFeature = asyncHandler(async (req, res) => {
  const result = await subscriptionService.buyAddonFeature(req.body, req.user, {
    ipAddress: req.ip
  });

  return sendSuccess(res, result, 'Feature addon purchase initialized successfully.', 200);
});

const buyJyotiqFlames = asyncHandler(async (req, res) => {
  const result = await subscriptionService.buyJyotiqFlames(req.body, req.user, {
    ipAddress: req.ip
  });

  return sendSuccess(res, result, 'Feature addon purchase initialized successfully.', 200);
});

const confirmAddonFeaturePurchase = asyncHandler(async (req, res) => {
  const result = await subscriptionService.confirmAddonFeaturePurchase(
    req.body,
    req.user,
    { ipAddress: req.ip }
  );

  return sendSuccess(res, result, 'Feature addon added successfully.', 201);
});

module.exports = {
  createSubscription,
  getActiveSubscriptionByTenant,
  cancelSubscription,
  changePlan,
  addAddon,
  buyPlan,
  confirmPlanPurchase,
  buyAddonModule,
  confirmAddonModulePurchase,
  buyAddonFeature,
  confirmAddonFeaturePurchase,
  buyJyotiqFlames,
  buyPlanWithAddons,
  buyAddonQuotaPackage
};