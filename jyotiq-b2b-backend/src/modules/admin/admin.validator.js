const AppError = require('../../common/errors/app-error');

const validateTenantAction = (req, res, next) => {
  if (!req.body.reason) {
    return next(new AppError('reason is required.', 400, '01'));
  }

  next();
};

const validateChangeSubscriptionPlan = (req, res, next) => {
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

const validateCreateEntitlementOverride = (req, res, next) => {
  const { tenantId, accessType, accessCode, startsAt } = req.body;

  if (!tenantId || !accessType || !accessCode || !startsAt) {
    return next(new AppError('tenantId, accessType, accessCode and startsAt are required.', 400, '01'));
  }

  next();
};

const validateVoidInvoice = (req, res, next) => {
  if (!req.body.reason) {
    return next(new AppError('reason is required.', 400, '01'));
  }

  next();
};

module.exports = {
  validateTenantAction,
  validateChangeSubscriptionPlan,
  validateCancelSubscription,
  validateCreateEntitlementOverride,
  validateVoidInvoice
};