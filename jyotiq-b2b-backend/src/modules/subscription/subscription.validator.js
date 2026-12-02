const AppError = require('../../common/errors/app-error');

const validateCreateSubscription = (req, res, next) => {
  const { tenantId, planId, billingCycle, baseAmount, startsAt } = req.body;

  if (!tenantId || !planId || !billingCycle || baseAmount === undefined || !startsAt) {
    return next(new AppError('tenantId, planId, billingCycle, baseAmount and startsAt are required.', 400, '01'));
  }

  next();
};

const validateChangePlan = (req, res, next) => {
  const { newPlanId, newBillingCycle, newBaseAmount } = req.body;

  if (!newPlanId || !newBillingCycle || newBaseAmount === undefined) {
    return next(new AppError('newPlanId, newBillingCycle and newBaseAmount are required.', 400, '01'));
  }

  next();
};

const validateCancelSubscription = (req, res, next) => {
  if (!req.body.cancelReason) {
    return next(new AppError('cancelReason is required.', 400, '01'));
  }

  next();
};

const validateAddAddon = (req, res, next) => {
  const { addonType, addonName, startsAt } = req.body;

  if (!addonType || !addonName || !startsAt) {
    return next(new AppError('addonType, addonName and startsAt are required.', 400, '01'));
  }

  next();
};

const validateBuyPlan = (req, res, next) => {
  const { tenantId, planId } = req.body;

  if (!tenantId || !planId) {
    return next(new AppError('tenantId and planId are required.', 400, '01'));
  }

  next();
};

const validateConfirmPlanPurchase = (req, res, next) => {
  const {
    tenantId,
    planId,
    billingCycle,
    baseAmount,
    startsAt,
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature
  } = req.body;

  if (
    !tenantId ||
    !planId ||
    !billingCycle ||
    baseAmount === undefined ||
    !startsAt ||
    !razorpayOrderId ||
    !razorpayPaymentId ||
    !razorpaySignature
  ) {
    return next(
      new AppError(
        'tenantId, planId, billingCycle, baseAmount, startsAt, razorpayOrderId, razorpayPaymentId and razorpaySignature are required.',
        400,
        '01'
      )
    );
  }

  next();
};

const validateBuyAddonModule = (req, res, next) => {
  const { tenantId, subscriptionId, moduleId, amount, startsAt } = req.body;

  if (!tenantId || !subscriptionId) {
    return next(
      new AppError(
        'tenantId, subscriptionId, moduleId, amount and startsAt are required.',
        400,
        '01'
      )
    );
  }

  next();
};

const validateConfirmAddonModulePurchase = (req, res, next) => {
  const {
    tenantId,
    subscriptionId,
    moduleId,
    amount,
    startsAt,
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature
  } = req.body;

  if (
    !tenantId ||
    !subscriptionId ||
    !moduleId ||
    amount === undefined ||
    !startsAt ||
    !razorpayOrderId ||
    !razorpayPaymentId ||
    !razorpaySignature
  ) {
    return next(
      new AppError(
        'tenantId, subscriptionId, moduleId, amount, startsAt, razorpayOrderId, razorpayPaymentId and razorpaySignature are required.',
        400,
        '01'
      )
    );
  }

  next();
};

const validateBuyAddonFeature = (req, res, next) => {
  const { tenantId, subscriptionId, featureId, amount, startsAt } = req.body;

  if (!tenantId) {
    return next(
      new AppError(
        'tenantId, subscriptionId, featureId, amount and startsAt are required.',
        400,
        '01'
      )
    );
  }

  next();
};

const validateConfirmAddonFeaturePurchase = (req, res, next) => {
  const {
    tenantId,
    subscriptionId,
    featureId,
    amount,
    startsAt,
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature
  } = req.body;

  if (
    !tenantId ||
    !subscriptionId ||
    !featureId ||
    amount === undefined ||
    !startsAt ||
    !razorpayOrderId ||
    !razorpayPaymentId ||
    !razorpaySignature
  ) {
    return next(
      new AppError(
        'tenantId, subscriptionId, featureId, amount, startsAt, razorpayOrderId, razorpayPaymentId and razorpaySignature are required.',
        400,
        '01'
      )
    );
  }

  next();
};

module.exports = {
  validateCreateSubscription,
  validateChangePlan,
  validateCancelSubscription,
  validateAddAddon,
  validateBuyPlan,
  validateConfirmPlanPurchase,
  validateBuyAddonModule,
  validateConfirmAddonModulePurchase,
  validateBuyAddonFeature,
  validateConfirmAddonFeaturePurchase
};