const express = require('express');
const reviewController = require('./review.controller');
const reviewValidator = require('./review.validator');
const authMiddleware = require('../../middlewares/auth.middleware');

const router = express.Router();

router.post(
  '/',
  reviewValidator.validateCreateReview,
  reviewController.createReview
);

router.get(
  '/',
  authMiddleware,
  reviewController.listReviews
);

router.get(
  '/:reviewId',
  authMiddleware,
  reviewController.getReviewById
);

router.put(
  '/:reviewId',
  authMiddleware,
  reviewValidator.validateUpdateReview,
  reviewController.updateReview
);

router.post(
  '/:reviewId/status',
  authMiddleware,
  reviewValidator.validateChangeReviewStatus,
  reviewController.changeReviewStatus
);

router.patch(
  '/:reviewId/admin-response',
  authMiddleware,
  reviewValidator.validateAddAdminResponse,
  reviewController.addAdminResponse
);

router.delete(
  '/:reviewId',
  authMiddleware,
  reviewController.deleteReview
);

router.post(
  '/request-review',
  authMiddleware,
  reviewController.requestReview
);

module.exports = router;