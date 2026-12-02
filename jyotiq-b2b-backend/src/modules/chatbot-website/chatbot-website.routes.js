const express = require('express');
const widgetRoutes = require('./widget/widget.routes');
const onboardingRoutes = require('./onboarding/onboarding.routes');
const conversationRoutes = require('./conversation/conversation.routes');
const agentRoutes = require('./agent/presence.routes');

const router = express.Router({ mergeParams: true });

router.use('/widgets', widgetRoutes);
router.use('/onboarding', onboardingRoutes);
router.use('/conversations', conversationRoutes);
router.use('/agents', agentRoutes);

module.exports = router;
