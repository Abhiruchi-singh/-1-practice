const AppError = require('../../../common/errors/app-error');

const validateOnboarding = (req, res, next) => {
  const { url, widgetUuid } = req.body;

  if (!url || typeof url !== 'string' || url.trim() === '') {
    return next(new AppError('Website URL is required.', 400, '01'));
  }

  // Basic URL regex check to ensure HTTP/HTTPS protocol
  const urlRegex = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;
  if (!urlRegex.test(url.trim())) {
    return next(new AppError('URL must start with http:// or https:// and be a valid web address.', 400, '01'));
  }

  if (widgetUuid !== undefined && (typeof widgetUuid !== 'string' || widgetUuid.trim() === '')) {
    return next(new AppError('Widget UUID must be a valid non-empty string.', 400, '01'));
  }

  next();
};

const validateJobStatus = (req, res, next) => {
  const { jobUuid } = req.params;

  if (!jobUuid || typeof jobUuid !== 'string' || jobUuid.trim() === '') {
    return next(new AppError('Job UUID parameter is required.', 400, '01'));
  }

  // Simple check for UUID character length (36 characters)
  if (jobUuid.length !== 36) {
    return next(new AppError('Invalid Job UUID format.', 400, '01'));
  }

  next();
};

module.exports = {
  validateOnboarding,
  validateJobStatus
};
