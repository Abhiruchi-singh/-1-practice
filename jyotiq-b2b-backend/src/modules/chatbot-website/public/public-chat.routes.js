const express = require('express');
const publicChatController = require('./public-chat.controller');
const {
  validateRegisterVisitor,
  validateStartConversation,
  validateSendMessage
} = require('./public-chat.validator');

const router = express.Router({ mergeParams: true });

// Route definitions scoped under: /api/public/chatbot-website/widgets/:widgetUuid
router.post('/visitors', validateRegisterVisitor, publicChatController.registerVisitor);
router.put('/visitors/:visitorUuid', validateRegisterVisitor, publicChatController.updateVisitorProfile);
router.post('/visitors/:visitorUuid/conversations', validateStartConversation, publicChatController.startConversation);
router.get('/conversations/:conversationUuid/messages', publicChatController.getMessageHistory);
router.post('/conversations/:conversationUuid/messages', validateSendMessage, publicChatController.sendVisitorMessage);

module.exports = router;
