const AppError = require('../../common/errors/app-error');

const validateCreateReview = (req, res, next) => {
  const { tenantId, rating, reviewText, productId, moduleId, featureId } = req.body;

  if (!tenantId || !rating || !reviewText) {
    return next(new AppError('tenantId, rating and reviewText are required.', 400, '01'));
  }

  if (rating < 1 || rating > 5) {
    return next(new AppError('rating must be between 1 and 5.', 400, '01'));
  }

  if (!productId && !moduleId && !featureId) {
    return next(new AppError('At least one of productId, moduleId or featureId is required.', 400, '01'));
  }

  next();
};

const validateUpdateReview = (req, res, next) => {
  const { rating, reviewText } = req.body;

  if (!rating || !reviewText) {
    return next(new AppError('rating and reviewText are required.', 400, '01'));
  }

  if (rating < 1 || rating > 5) {
    return next(new AppError('rating must be between 1 and 5.', 400, '01'));
  }

  next();
};

const validateChangeReviewStatus = (req, res, next) => {
  const { reviewStatus } = req.body;

  if (!reviewStatus) {
    return next(new AppError('reviewStatus is required.', 400, '01'));
  }

  if (!['PENDING', 'APPROVED', 'REJECTED', 'HIDDEN'].includes(reviewStatus)) {
    return next(new AppError('reviewStatus must be PENDING, APPROVED, REJECTED or HIDDEN.', 400, '01'));
  }

  next();
};

const validateAddAdminResponse = (req, res, next) => {
  const { adminResponse } = req.body;

  if (!adminResponse) {
    return next(new AppError('adminResponse is required.', 400, '01'));
  }

  next();
};



module.exports = {
  validateCreateReview,
  validateUpdateReview,
  validateChangeReviewStatus,
  validateAddAdminResponse
};