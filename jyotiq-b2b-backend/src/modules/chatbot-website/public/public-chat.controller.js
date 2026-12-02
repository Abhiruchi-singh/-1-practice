const asyncHandler = require('../../../common/utils/async-handler');
const { sendSuccess } = require('../../../common/utils/api-response');
const visitorService = require('../visitor/visitor.service');
const conversationService = require('../conversation/conversation.service');

const registerVisitor = asyncHandler(async (req, res) => {
  const { widgetUuid } = req.params;
  const ipAddress = req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'] || null;

  const visitor = await visitorService.registerVisitor(widgetUuid, {
    ...req.body,
    ipAddress,
    userAgent
  });

  return sendSuccess(res, visitor, 'Visitor registered successfully.', 201);
});

const updateVisitorProfile = asyncHandler(async (req, res) => {
  const { widgetUuid, visitorUuid } = req.params;
  const visitor = await visitorService.updateVisitorProfile(widgetUuid, visitorUuid, req.body);
  return sendSuccess(res, visitor, 'Visitor profile updated successfully.', 200);
});

const startConversation = asyncHandler(async (req, res) => {
  const { widgetUuid, visitorUuid } = req.params;
  const conversation = await conversationService.startOrGetConversation(widgetUuid, visitorUuid, req.body);
  return sendSuccess(res, conversation, 'Conversation initialized successfully.', 201);
});

const getMessageHistory = asyncHandler(async (req, res) => {
  const { widgetUuid, conversationUuid } = req.params;
  const messages = await conversationService.getVisitorMessageHistory(widgetUuid, conversationUuid);
  return sendSuccess(res, messages, 'Message history retrieved successfully.', 200);
});

const sendVisitorMessage = asyncHandler(async (req, res) => {
  const { widgetUuid, conversationUuid } = req.params;
  const message = await conversationService.sendVisitorMessage(widgetUuid, conversationUuid, req.body);
  return sendSuccess(res, message, 'Message sent successfully.', 201);
});

module.exports = {
  registerVisitor,
  updateVisitorProfile,
  startConversation,
  getMessageHistory,
  sendVisitorMessage
};
