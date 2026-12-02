const { v4: uuidv4 } = require('uuid');
const conversationRepository = require('./conversation.repository');
const messageRepository = require('./message.repository');
const visitorRepository = require('../visitor/visitor.repository');
const widgetRepository = require('../widget/widget.repository');
const AppError = require('../../../common/errors/app-error');
const { query } = require('../../../infrastructure/database/mysql-client');

// ==========================================
// 1. PUBLIC VISITOR API ACTIONS
// ==========================================

const startOrGetConversation = async (widgetUuid, visitorUuid, payload) => {
  const widget = await widgetRepository.getWidgetByUuid(widgetUuid);
  if (!widget) {
    throw new AppError('Widget not found.', 404, '04');
  }

  const visitor = await visitorRepository.getVisitorByUuid(visitorUuid);
  if (!visitor) {
    throw new AppError('Visitor not found.', 404, '04');
  }

  if (visitor.widget_id !== widget.id) {
    throw new AppError('Visitor does not belong to this widget.', 400, '01');
  }

  // Look for an existing open conversation
  let conversation = await conversationRepository.getActiveConversationByVisitorId(visitor.id);

  if (!conversation) {
    conversation = await conversationRepository.createConversation({
      uuid: uuidv4(),
      widgetId: widget.id,
      visitorId: visitor.id,
      status: 'open',
      handledBy: 'bot',
      pageUrl: payload.pageUrl || null,
      referrer: payload.referrer || null
    });

    // Broadcast new_conversation alert to the tenant room
    try {
      const { getIO } = require('../../../infrastructure/events/socket-server');
      const io = getIO();
      if (io) {
        io.to(`tenant:${widget.tenant_id}`).emit('new_conversation', {
          uuid: conversation.uuid,
          visitorUuid: visitor.uuid,
          visitorName: visitor.name,
          visitorEmail: visitor.email,
          status: conversation.status,
          handledBy: conversation.handled_by,
          pageUrl: conversation.page_url,
          startedAt: conversation.started_at
        });
      }
    } catch (err) {
      // Socket server might not be initialized yet (e.g. during standalone DB migrations or tests)
      console.log('Skipping real-time socket alert because socket server is not active.');
    }
  }

  return conversation;
};

const getVisitorMessageHistory = async (widgetUuid, conversationUuid) => {
  const widget = await widgetRepository.getWidgetByUuid(widgetUuid);
  if (!widget) {
    throw new AppError('Widget not found.', 404, '04');
  }

  const conversation = await conversationRepository.getConversationByUuid(conversationUuid);
  if (!conversation) {
    throw new AppError('Conversation not found.', 404, '04');
  }

  if (conversation.widget_id !== widget.id) {
    throw new AppError('Conversation does not belong to this widget.', 400, '01');
  }

  return messageRepository.getMessagesByConversationId(conversation.id);
};

const sendVisitorMessage = async (widgetUuid, conversationUuid, payload) => {
  const widget = await widgetRepository.getWidgetByUuid(widgetUuid);
  if (!widget) {
    throw new AppError('Widget not found.', 404, '04');
  }

  const conversation = await conversationRepository.getConversationByUuid(conversationUuid);
  if (!conversation) {
    throw new AppError('Conversation not found.', 404, '04');
  }

  if (conversation.widget_id !== widget.id) {
    throw new AppError('Conversation does not belong to this widget.', 400, '01');
  }

  // Create visitor message
  const message = await messageRepository.createMessage({
    uuid: uuidv4(),
    conversationId: conversation.id,
    senderType: 'visitor',
    senderId: conversation.visitor_id,
    content: payload.content,
    contentType: payload.contentType || 'text',
    attachmentUrl: payload.attachmentUrl || null
  });

  // Update conversation last activity
  await conversationRepository.updateConversation(conversation.id, {
    lastMessageAt: new Date()
  });

  return message;
};

// ==========================================
// 2. PROTECTED AGENT/DASHBOARD API ACTIONS
// ==========================================

const listTenantConversations = async (tenantId, filters, pagination) => {
  const limit = Number(pagination.limit || 20);
  const offset = (Number(pagination.page || 1) - 1) * limit;

  const list = await conversationRepository.getConversationsByTenantId(tenantId, filters, limit, offset);
  const total = await conversationRepository.getConversationsCountByTenantId(tenantId, filters);

  return {
    list,
    total,
    page: Number(pagination.page || 1),
    limit
  };
};

const getConversationDetail = async (tenantId, conversationUuid) => {
  const conversation = await conversationRepository.getConversationByUuid(conversationUuid);
  if (!conversation) {
    throw new AppError('Conversation not found.', 404, '04');
  }

  // Scope verification: retrieve widget to verify tenant ownership
  const widget = await widgetRepository.getWidgetById(conversation.widget_id);
  if (!widget || widget.tenant_id !== Number(tenantId)) {
    throw new AppError('Unauthorized access to conversation.', 403, '06');
  }

  return conversation;
};

const getConversationMessages = async (tenantId, conversationUuid) => {
  const conversation = await getConversationDetail(tenantId, conversationUuid);

  // Mark all unread visitor messages as read since agent is reading this chat
  await messageRepository.markMessagesAsRead(conversation.id, 'visitor');

  return messageRepository.getMessagesByConversationId(conversation.id);
};

const assignConversation = async (tenantId, conversationUuid, agentUserId) => {
  const conversation = await getConversationDetail(tenantId, conversationUuid);

  const updated = await conversationRepository.updateConversation(conversation.id, {
    assignedAgent: agentUserId,
    handledBy: 'agent'
  });

  // Insert conversation audit/event log
  const eventSql = `
    INSERT INTO agent_conversation_events (uuid, conversation_id, agent_id, event_type, metadata)
    VALUES (?, ?, ?, ?, ?)
  `;
  await query(eventSql, [uuidv4(), conversation.id, agentUserId, 'assigned', JSON.stringify({})]);

  return updated;
};

const updateConversationStatus = async (tenantId, conversationUuid, status) => {
  const conversation = await getConversationDetail(tenantId, conversationUuid);

  const fields = { status };
  if (status === 'resolved') {
    fields.resolvedAt = new Date();
  } else {
    fields.resolvedAt = null;
  }

  const updated = await conversationRepository.updateConversation(conversation.id, fields);

  // Insert conversation audit/event log
  const eventSql = `
    INSERT INTO agent_conversation_events (uuid, conversation_id, agent_id, event_type, metadata)
    VALUES (?, ?, ?, ?, ?)
  `;
  await query(eventSql, [uuidv4(), conversation.id, null, status, JSON.stringify({})]);

  return updated;
};

const sendAgentMessage = async (tenantId, conversationUuid, agentUserId, payload) => {
  const conversation = await getConversationDetail(tenantId, conversationUuid);

  const message = await messageRepository.createMessage({
    uuid: uuidv4(),
    conversationId: conversation.id,
    senderType: 'agent',
    senderId: agentUserId,
    content: payload.content,
    contentType: payload.contentType || 'text',
    attachmentUrl: payload.attachmentUrl || null
  });

  await conversationRepository.updateConversation(conversation.id, {
    lastMessageAt: new Date()
  });

  return message;
};

module.exports = {
  startOrGetConversation,
  getVisitorMessageHistory,
  sendVisitorMessage,
  listTenantConversations,
  getConversationDetail,
  getConversationMessages,
  assignConversation,
  updateConversationStatus,
  sendAgentMessage
};
