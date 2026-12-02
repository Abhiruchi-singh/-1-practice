const express = require('express');
const reviewController = require('./onboarding.controller');
const authMiddleware = require('../../middlewares/auth.middleware');

const router = express.Router();

router.post(
  '/meta',
  reviewController.saveOrUpdateMetaOnboardingDetails
);

router.get(
  '/meta/:tenantId',
  authMiddleware,
  reviewController.getMetaOnboardingDetails
);

module.exports = router;