const AppError = require('../../../common/errors/app-error');

const validateCreateFaq = (req, res, next) => {
  const { question, answer, keywords, isActive, sortOrder, source } = req.body;

  if (!question || question.trim() === '') {
    return next(new AppError('Question is required.', 400, '01'));
  }

  if (!answer || answer.trim() === '') {
    return next(new AppError('Answer is required.', 400, '01'));
  }

  if (keywords !== undefined && !Array.isArray(keywords)) {
    return next(new AppError('Keywords must be an array of strings.', 400, '01'));
  }

  if (isActive !== undefined && typeof isActive !== 'boolean') {
    return next(new AppError('isActive must be a boolean.', 400, '01'));
  }

  if (sortOrder !== undefined && (isNaN(sortOrder) || !Number.isInteger(sortOrder))) {
    return next(new AppError('sortOrder must be an integer.', 400, '01'));
  }

  if (source !== undefined && typeof source !== 'string') {
    return next(new AppError('Source must be a string.', 400, '01'));
  }

  next();
};

const validateUpdateFaq = (req, res, next) => {
  const { question, answer, keywords, isActive, sortOrder } = req.body;

  if (question !== undefined && (typeof question !== 'string' || question.trim() === '')) {
    return next(new AppError('Question cannot be empty.', 400, '01'));
  }

  if (answer !== undefined && (typeof answer !== 'string' || answer.trim() === '')) {
    return next(new AppError('Answer cannot be empty.', 400, '01'));
  }

  if (keywords !== undefined && !Array.isArray(keywords)) {
    return next(new AppError('Keywords must be an array of strings.', 400, '01'));
  }

  if (isActive !== undefined && typeof isActive !== 'boolean') {
    return next(new AppError('isActive must be a boolean.', 400, '01'));
  }

  if (sortOrder !== undefined && (isNaN(sortOrder) || !Number.isInteger(sortOrder))) {
    return next(new AppError('sortOrder must be an integer.', 400, '01'));
  }

  next();
};

module.exports = {
  validateCreateFaq,
  validateUpdateFaq
};
