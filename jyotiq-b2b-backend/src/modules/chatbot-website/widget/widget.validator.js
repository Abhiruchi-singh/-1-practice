const AppError = require('../../../common/errors/app-error');

const validateCreateWidget = (req, res, next) => {
  const { name, brandColor, greetingMsg, fallbackMsg, allowedDomains, autoOpenDelay, botTimeoutSecs } = req.body;

  if (!name || name.trim() === '') {
    return next(new AppError('Widget name is required.', 400, '01'));
  }

  if (brandColor && !/^#[0-9A-F]{6}$/i.test(brandColor)) {
    return next(new AppError('brandColor must be a valid hex color code (e.g. #6366f1).', 400, '01'));
  }

  if (allowedDomains && !Array.isArray(allowedDomains)) {
    return next(new AppError('allowedDomains must be an array of strings.', 400, '01'));
  }

  if (autoOpenDelay !== undefined && (isNaN(autoOpenDelay) || autoOpenDelay < 0)) {
    return next(new AppError('autoOpenDelay must be a positive integer.', 400, '01'));
  }

  if (botTimeoutSecs !== undefined && (isNaN(botTimeoutSecs) || botTimeoutSecs < 0)) {
    return next(new AppError('botTimeoutSecs must be a positive integer.', 400, '01'));
  }

  next();
};

const validateUpdateWidget = (req, res, next) => {
  const { brandColor, allowedDomains, autoOpenDelay, botTimeoutSecs } = req.body;

  if (brandColor && !/^#[0-9A-F]{6}$/i.test(brandColor)) {
    return next(new AppError('brandColor must be a valid hex color code (e.g. #6366f1).', 400, '01'));
  }

  if (allowedDomains && !Array.isArray(allowedDomains)) {
    return next(new AppError('allowedDomains must be an array of strings.', 400, '01'));
  }

  if (autoOpenDelay !== undefined && (isNaN(autoOpenDelay) || autoOpenDelay < 0)) {
    return next(new AppError('autoOpenDelay must be a positive integer.', 400, '01'));
  }

  if (botTimeoutSecs !== undefined && (isNaN(botTimeoutSecs) || botTimeoutSecs < 0)) {
    return next(new AppError('botTimeoutSecs must be a positive integer.', 400, '01'));
  }

  next();
};

module.exports = {
  validateCreateWidget,
  validateUpdateWidget
};
