const AppError = require('../../common/errors/app-error');

const validateRecordUsage = (req, res, next) => {
  const {
    tenantId,
    subscriptionId,
    productId,
    productEntityId,
    accessCode,
    referenceType,
    referenceId,
    usageQty
  } = req.body;

  if (
    !tenantId ||
    !subscriptionId ||
    !productId ||
    !productEntityId ||
    !accessCode ||
    !referenceType ||
    !referenceId ||
    usageQty === undefined
  ) {
    return next(new AppError(
      'tenantId, subscriptionId, productId, productEntityId, accessCode, referenceType, referenceId and usageQty are required.',
      400,
      '01'
    ));
  }

  next();
};

module.exports = {
  validateRecordUsage
};