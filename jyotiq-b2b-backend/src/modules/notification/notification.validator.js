const AppError = require('../../common/errors/app-error');

const VALID_AUDIENCES = ['USER', 'GLOBAL'];

const VALID_TYPES = [
  'SESSION',
  'ASSIGNMENT',
  'REVIEW',
  'PAYMENT',
  'SYSTEM',
  'REMINDER'
];

const validateCreateNotification = (req, res, next) => {
  const { type, title, message, audience, targetUserId } = req.body;

  if (!type || !VALID_TYPES.includes(type)) {
    return next(
      new AppError(`type must be one of: ${VALID_TYPES.join(', ')}.`, 400, '01')
    );
  }

  if (!title || !String(title).trim()) {
    return next(new AppError('title is required.', 400, '01'));
  }

  if (!message || !String(message).trim()) {
    return next(new AppError('message is required.', 400, '01'));
  }

  if (!audience || !VALID_AUDIENCES.includes(audience)) {
    return next(
      new AppError('audience must be USER or GLOBAL.', 400, '01')
    );
  }

  if (audience === 'USER' && (!targetUserId || Number.isNaN(Number(targetUserId)))) {
    return next(
      new AppError('targetUserId is required for USER audience.', 400, '01')
    );
  }

  next();
};

module.exports = {
  validateCreateNotification
};