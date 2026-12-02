const express = require('express');
const conversationController = require('./conversation.controller');
const authMiddleware = require('../../../middlewares/auth.middleware');
const { requireTenantMember } = require('../chatbot-website.middleware');
const {
  validateListConversations,
  validateUpdateConversation,
  validateSendMessage
} = require('./conversation.validator');

const router = express.Router({ mergeParams: true });

router.use(authMiddleware);
router.use(requireTenantMember);

router.get('/', validateListConversations, conversationController.listConversations);
router.get('/:conversationUuid', conversationController.getConversationDetail);
router.get('/:conversationUuid/messages', conversationController.getConversationMessages);
router.patch('/:conversationUuid', validateUpdateConversation, conversationController.updateConversation);
router.post('/:conversationUuid/assign', conversationController.assignConversationDirect);
router.post('/:conversationUuid/messages', validateSendMessage, conversationController.sendAgentMessage);

module.exports = router;
