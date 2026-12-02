const express = require('express');
const onboardingController = require('./onboarding.controller');
const authMiddleware = require('../../../middlewares/auth.middleware');
const { requireTenantMember } = require('../chatbot-website.middleware');
const { validateOnboarding, validateJobStatus } = require('./onboarding.validator');

const router = express.Router({ mergeParams: true });

// Require auth and tenant context for all onboarding actions
router.use(authMiddleware);
router.use(requireTenantMember);

router.post('/', validateOnboarding, onboardingController.startOnboarding);
router.get('/jobs/:jobUuid', validateJobStatus, onboardingController.getJobStatus);

module.exports = router;
