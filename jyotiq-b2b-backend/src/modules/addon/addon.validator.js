const AppError = require('../../common/errors/app-error');

const validateGetModulesWithFeatures = (req, res, next) => {
  const { productId, status } = req.query;

  if (productId && Number.isNaN(Number(productId))) {
    return next(new AppError('productId must be a valid number.', 400, '01'));
  }

  if (status && !['ACTIVE', 'INACTIVE'].includes(status)) {
    return next(new AppError('status must be ACTIVE or INACTIVE.', 400, '01'));
  }

  next();
};

module.exports = {
  validateGetModulesWithFeatures
};