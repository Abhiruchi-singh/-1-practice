const AppError = require('../../common/errors/app-error');

const validateCreate = (req, res, next) => {
  const { tenantId, fullName, email, mobile, password } = req.body;
  if (!tenantId) return next(new AppError('tenantId is required.', 400, '01'));
  if (!fullName || !String(fullName).trim()) return next(new AppError('fullName is required.', 400, '01'));
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return next(new AppError('Valid email is required.', 400, '01'));
  if (!mobile || !String(mobile).trim()) return next(new AppError('mobile is required.', 400, '01'));
  if (!password || String(password).length < 8)
    return next(new AppError('password must be at least 8 characters.', 400, '01'));
  next();
};

const validateUpdate = (req, res, next) => {
  const { fullName, mobile } = req.body;
  if (!fullName || !String(fullName).trim()) return next(new AppError('fullName is required.', 400, '01'));
  if (!mobile || !String(mobile).trim()) return next(new AppError('mobile is required.', 400, '01'));
  next();
};

module.exports = { validateCreate, validateUpdate };