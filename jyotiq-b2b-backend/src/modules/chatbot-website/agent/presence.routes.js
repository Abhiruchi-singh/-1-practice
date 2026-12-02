const express = require('express');
const presenceController = require('./presence.controller');
const authMiddleware = require('../../../middlewares/auth.middleware');
const { requireTenantMember } = require('../chatbot-website.middleware');

const router = express.Router({ mergeParams: true });

router.use(authMiddleware);
router.use(requireTenantMember);

router.get('/presence', presenceController.getOnlineAgents);

module.exports = router;
