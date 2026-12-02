const AppError = require('../../common/errors/app-error');

const validateCheckAccess = (req, res, next) => {
  const { accessType, accessCode } = req.query;

  if (!accessType || !accessCode) {
    return next(new AppError('accessType and accessCode are required.', 400, '01'));
  }

  next();
};

const validateCreateOverride = (req, res, next) => {
  const { tenantId, accessType, accessCode, startsAt } = req.body;

  if (!tenantId || !accessType || !accessCode || !startsAt) {
    return next(new AppError('tenantId, accessType, accessCode and startsAt are required.', 400, '01'));
  }

  next();
};

module.exports = {
  validateCheckAccess,
  validateCreateOverride
};