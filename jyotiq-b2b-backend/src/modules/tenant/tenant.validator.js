const AppError = require('../../common/errors/app-error');

const validateCreateTenant = (req, res, next) => {
  const { tenantCode, tenantName } = req.body;

  if (!tenantCode || !tenantName) {
    return next(new AppError('tenantCode and tenantName are required.', 400, '01'));
  }

  next();
};

const validateAddTenantUser = (req, res, next) => {
  const { userId } = req.body;

  if (!userId) {
    return next(new AppError('userId is required.', 400, '01'));
  }

  next();
};

module.exports = {
  validateCreateTenant,
  validateAddTenantUser
};