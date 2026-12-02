const AppError = require('../../common/errors/app-error');

const validateCreateNote = (req, res, next) => {
  const { bookingId, noteText } = req.body;

  if (!bookingId || Number.isNaN(Number(bookingId))) {
    return next(new AppError('bookingId must be a valid number.', 400, '01'));
  }

  if (!noteText || !String(noteText).trim()) {
    return next(new AppError('noteText is required.', 400, '01'));
  }

  next();
};

module.exports = {
  validateCreateNote
};