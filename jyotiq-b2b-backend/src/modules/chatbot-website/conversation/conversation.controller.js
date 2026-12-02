const asyncHandler = require('../../../common/utils/async-handler');
const { sendSuccess } = require('../../../common/utils/api-response');
const conversationService = require('./conversation.service');

const listConversations = asyncHandler(async (req, res) => {
  const { tenantId } = req.params;
  const { status, handledBy, assignedAgent, search, fromDate, toDate, page = 1, limit = 20 } = req.query;

  const result = await conversationService.listTenantConversations(
    tenantId,
    { status, handledBy, assignedAgent, search, fromDate, toDate },
    { page, limit }
  );

  return sendSuccess(res, result, 'Conversations retrieved successfully.', 200);
});

const getConversationDetail = asyncHandler(async (req, res) => {
  const { tenantId, conversationUuid } = req.params;
  const conversation = await conversationService.getConversationDetail(tenantId, conversationUuid);
  return sendSuccess(res, conversation, 'Conversation retrieved successfully.', 200);
});

const getConversationMessages = asyncHandler(async (req, res) => {
  const { tenantId, conversationUuid } = req.params;
  const messages = await conversationService.getConversationMessages(tenantId, conversationUuid);
  return sendSuccess(res, messages, 'Conversation messages retrieved successfully.', 200);
});

const updateConversation = asyncHandler(async (req, res) => {
  const { tenantId, conversationUuid } = req.params;
  const { status, assignedAgent } = req.body;

  let result = null;

  if (assignedAgent !== undefined) {
    result = await conversationService.assignConversation(tenantId, conversationUuid, assignedAgent);
  }

  if (status !== undefined) {
    result = await conversationService.updateConversationStatus(tenantId, conversationUuid, status);
  }

  if (!result) {
    result = await conversationService.getConversationDetail(tenantId, conversationUuid);
  }

  return sendSuccess(res, result, 'Conversation updated successfully.', 200);
});

const assignConversationDirect = asyncHandler(async (req, res) => {
  const { tenantId, conversationUuid } = req.params;
  const { agentId } = req.body;
  const result = await conversationService.assignConversation(tenantId, conversationUuid, agentId);
  return sendSuccess(res, result, 'Conversation assigned successfully.', 200);
});

const sendAgentMessage = asyncHandler(async (req, res) => {
  const { tenantId, conversationUuid } = req.params;
  const agentUserId = req.user.userId;
  const message = await conversationService.sendAgentMessage(tenantId, conversationUuid, agentUserId, req.body);
  return sendSuccess(res, message, 'Message sent successfully.', 201);
});

module.exports = {
  listConversations,
  getConversationDetail,
  getConversationMessages,
  updateConversation,
  assignConversationDirect,
  sendAgentMessage
};
