const { Server } = require('socket.io');
const { v4: uuidv4 } = require('uuid');
const env = require('../../config/env');
const authService = require('../../modules/auth/auth.service');
const rbacRepository = require('../../modules/rbac/rbac.repository');
const widgetRepository = require('../../modules/chatbot-website/widget/widget.repository');
const visitorRepository = require('../../modules/chatbot-website/visitor/visitor.repository');
const conversationRepository = require('../../modules/chatbot-website/conversation/conversation.repository');
const messageRepository = require('../../modules/chatbot-website/conversation/message.repository');
const faqMatcherService = require('../../modules/chatbot-website/faq/faq-matcher.service');
const { redisClient } = require('../cache/redis-client');
const { query } = require('../database/mysql-client');

let io = null;

async function initSocketServer(httpServer) {
  if (io) return io;

  console.log('Initializing Socket.io Server...');

  io = new Server(httpServer, {
    cors: {
      origin: '*', 
      methods: ['GET', 'POST']
    }
  });

  // 1. Connection Handshake Authentication Middleware
  io.use(async (socket, next) => {
    // Support both handshake auth and URL query params (for Postman / testing clients)
    const auth = {
      ...socket.handshake.query,
      ...socket.handshake.auth
    };
    const type = auth.type;

    if (!type) {
      return next(new Error('Authentication type is required.'));
    }

    try {
      if (type === 'agent') {
        const { token, tenantId } = auth;

        if (!token) {
          return next(new Error('Token is required for agent authentication.'));
        }
        if (!tenantId) {
          return next(new Error('Tenant ID is required for agent authentication.'));
        }

        const numericTenantId = Number(tenantId);
        if (isNaN(numericTenantId)) {
          return next(new Error('Invalid Tenant ID format.'));
        }

        // Verify agent JWT access token
        const decoded = await authService.verifyAccessToken(token);
        
        // Verify tenant membership
        const tenantUser = await rbacRepository.getTenantUserByUserId(numericTenantId, decoded.userId);
        if (!tenantUser || tenantUser.membership_status !== 'ACTIVE') {
          return next(new Error('User is not an active member of this tenant.'));
        }

        // Bind agent data to socket
        socket.agentId = decoded.userId;
        socket.tenantId = numericTenantId;
        socket.userType = 'agent';
        
        return next();
      } 
      
      if (type === 'visitor') {
        const { widgetUuid, visitorUuid, conversationUuid } = auth;

        if (!widgetUuid || !visitorUuid || !conversationUuid) {
          return next(new Error('Widget UUID, Visitor UUID, and Conversation UUID are required.'));
        }

        // Retrieve and validate widget
        const widget = await widgetRepository.getWidgetByUuid(widgetUuid);
        if (!widget || widget.is_active === 0) {
          return next(new Error('Widget not found or inactive.'));
        }

        // Retrieve and validate visitor
        const visitor = await visitorRepository.getVisitorByUuid(visitorUuid);
        if (!visitor || visitor.widget_id !== widget.id) {
          return next(new Error('Visitor not found or invalid.'));
        }

        // Retrieve and validate conversation
        const conversation = await conversationRepository.getConversationByUuid(conversationUuid);
        if (!conversation || conversation.visitor_id !== visitor.id || conversation.widget_id !== widget.id) {
          return next(new Error('Conversation not found or invalid.'));
        }

        // Bind visitor data to socket
        socket.visitorId = visitor.id;
        socket.widgetId = widget.id;
        socket.widgetUuid = widgetUuid;
        socket.conversationId = conversation.id;
        socket.conversationUuid = conversationUuid;
        socket.userType = 'visitor';

        return next();
      }

      return next(new Error('Invalid authentication type.'));
    } catch (err) {
      console.error('Socket authentication failed:', err.message);
      return next(new Error(`Authentication failed: ${err.message}`));
    }
  });

  // 2. Socket Event Listeners
  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id} (type: ${socket.userType})`);

    // Setup rooms and initial presence
    if (socket.userType === 'agent') {
      socket.join(`tenant:${socket.tenantId}`);
      
      // Store presence in Redis (expires in 60 seconds)
      redisClient.set(`agent:status:${socket.agentId}`, 'online', { EX: 60 }).catch(err => {
        console.error('Failed to set agent presence in Redis:', err);
      });
      // Add to online agents set
      redisClient.sAdd(`tenant:agents:online:${socket.tenantId}`, String(socket.agentId)).catch(err => {
        console.error('Failed to add agent to online set:', err);
      });

      // Update DB and broadcast presence status
      query("UPDATE users SET chat_status = 'online', chat_last_seen_at = NOW() WHERE id = ?", [socket.agentId]).catch(err => {
        console.error('Failed to update agent database status on connection:', err);
      });
      io.to(`tenant:${socket.tenantId}`).emit('agent_presence_changed', {
        agentId: socket.agentId,
        status: 'online'
      });
    } else if (socket.userType === 'visitor') {
      socket.join(`conversation:${socket.conversationUuid}`);
      
      // Store visitor active socket in Redis (expires in 30 minutes)
      redisClient.set(`visitor:socket:${socket.visitorId}`, socket.id, { EX: 1800 }).catch(err => {
        console.error('Failed to set visitor socket in Redis:', err);
      });
    }

    // Dynamic room join/leave (for agents switching chats)
    socket.on('join_conversation', async (data) => {
      if (socket.userType === 'agent') {
        const { conversationUuid } = data || {};
        if (conversationUuid) {
          const conversation = await conversationRepository.getConversationByUuid(conversationUuid);
          if (conversation) {
            const widget = await widgetRepository.getWidgetById(conversation.widget_id);
            if (widget && widget.tenant_id === socket.tenantId) {
              socket.join(`conversation:${conversationUuid}`);
              console.log(`Agent ${socket.agentId} joined room conversation:${conversationUuid}`);
            }
          }
        }
      }
    });

    socket.on('leave_conversation', (data) => {
      if (socket.userType === 'agent') {
        const { conversationUuid } = data || {};
        if (conversationUuid) {
          socket.leave(`conversation:${conversationUuid}`);
          console.log(`Agent ${socket.agentId} left room conversation:${conversationUuid}`);
        }
      }
    });

    // Agent Presence Heartbeat
    socket.on('heartbeat', async (data) => {
      if (socket.userType === 'agent') {
        const status = data?.status === 'away' ? 'away' : 'online';
        
        // Refresh TTL in Redis to 60s
        await redisClient.set(`agent:status:${socket.agentId}`, status, { EX: 60 }).catch(err => {
          console.error('Failed to set heartbeat status in Redis:', err);
        });
        
        // Refresh set member
        await redisClient.sAdd(`tenant:agents:online:${socket.tenantId}`, String(socket.agentId)).catch(err => {
          console.error('Failed to update heartbeat set in Redis:', err);
        });

        // Sync last seen in DB
        await query("UPDATE users SET chat_last_seen_at = NOW() WHERE id = ?", [socket.agentId]).catch(err => {
          console.error('Failed to update agent last seen in DB during heartbeat:', err);
        });
      }
    });

    // Agent Presence Manual Change
    socket.on('update_presence', async (data) => {
      if (socket.userType === 'agent') {
        const { status } = data || {};
        if (status !== 'online' && status !== 'away' && status !== 'offline') {
          return socket.emit('error_msg', { message: 'Invalid presence status. Must be online, away, or offline.' });
        }

        if (status === 'offline') {
          // Manual offline
          await redisClient.del(`agent:status:${socket.agentId}`).catch(err => {
            console.error('Failed to delete presence key in Redis:', err);
          });
          await redisClient.sRem(`tenant:agents:online:${socket.tenantId}`, String(socket.agentId)).catch(err => {
            console.error('Failed to remove from online set in Redis:', err);
          });
          
          await query("UPDATE users SET chat_status = 'offline', chat_last_seen_at = NOW() WHERE id = ?", [socket.agentId]).catch(err => {
            console.error('Failed to set agent status offline in DB:', err);
          });

          io.to(`tenant:${socket.tenantId}`).emit('agent_presence_changed', {
            agentId: socket.agentId,
            status: 'offline'
          });
        } else {
          // Set to online or away
          await redisClient.set(`agent:status:${socket.agentId}`, status, { EX: 60 }).catch(err => {
            console.error('Failed to set manual status in Redis:', err);
          });
          await redisClient.sAdd(`tenant:agents:online:${socket.tenantId}`, String(socket.agentId)).catch(err => {
            console.error('Failed to add to set in Redis:', err);
          });

          await query("UPDATE users SET chat_status = ?, chat_last_seen_at = NOW() WHERE id = ?", [status, socket.agentId]).catch(err => {
            console.error('Failed to update agent status in DB:', err);
          });

          io.to(`tenant:${socket.tenantId}`).emit('agent_presence_changed', {
            agentId: socket.agentId,
            status
          });
        }
      }
    });

    // Typing indicators
    socket.on('typing_start', async (data) => {
      if (socket.userType === 'agent') {
        const { conversationUuid } = data || {};
        if (!conversationUuid) return;

        // Verify scope: Ensure the conversation belongs to the agent's tenant
        const conversation = await conversationRepository.getConversationByUuid(conversationUuid);
        if (!conversation) return;
        const widget = await widgetRepository.getWidgetById(conversation.widget_id);
        if (!widget || widget.tenant_id !== socket.tenantId) {
          return socket.emit('error_msg', { message: 'Unauthorized to send typing indicator to this conversation.' });
        }

        socket.to(`conversation:${conversationUuid}`).emit('typing_indicator', {
          senderType: 'agent',
          isTyping: true
        });
      } else {
        socket.to(`conversation:${socket.conversationUuid}`).emit('typing_indicator', {
          senderType: 'visitor',
          isTyping: true
        });
      }
    });

    socket.on('typing_stop', async (data) => {
      if (socket.userType === 'agent') {
        const { conversationUuid } = data || {};
        if (!conversationUuid) return;

        // Verify scope: Ensure the conversation belongs to the agent's tenant
        const conversation = await conversationRepository.getConversationByUuid(conversationUuid);
        if (!conversation) return;
        const widget = await widgetRepository.getWidgetById(conversation.widget_id);
        if (!widget || widget.tenant_id !== socket.tenantId) {
          return socket.emit('error_msg', { message: 'Unauthorized to send typing indicator to this conversation.' });
        }

        socket.to(`conversation:${conversationUuid}`).emit('typing_indicator', {
          senderType: 'agent',
          isTyping: false
        });
      } else {
        socket.to(`conversation:${socket.conversationUuid}`).emit('typing_indicator', {
          senderType: 'visitor',
          isTyping: false
        });
      }
    });

    // Send Message
    socket.on('send_message', async (data) => {
      try {
        const { content, contentType = 'text', attachmentUrl = null } = data || {};

        if (!content || typeof content !== 'string' || content.trim() === '') {
          return socket.emit('error_msg', { message: 'Message content is required.' });
        }

        if (socket.userType === 'visitor') {
          // A. Save visitor message in database
          const savedMessage = await messageRepository.createMessage({
            uuid: uuidv4(),
            conversationId: socket.conversationId,
            senderType: 'visitor',
            senderId: socket.visitorId,
            content,
            contentType,
            attachmentUrl
          });

          // B. Update conversation last activity
          await conversationRepository.updateConversation(socket.conversationId, {
            lastMessageAt: new Date()
          });

          // C. Broadcast message to conversation room
          io.to(`conversation:${socket.conversationUuid}`).emit('message_received', savedMessage);

          // D. FAQ Bot Fallback routing:
          // Check if the assigned agent is online
          const conversation = await conversationRepository.getConversationById(socket.conversationId);
          let agentOnline = false;

          if (conversation.assigned_agent) {
            const status = await redisClient.get(`agent:status:${conversation.assigned_agent}`);
            if (status === 'online' || status === 'away') {
              agentOnline = true;
            }
          }

          // If no agent is assigned, or the assigned agent is offline:
          if (!agentOnline) {
            // Broadcast an unassigned message alert to the tenant room
            const widget = await widgetRepository.getWidgetById(socket.widgetId);
            if (widget) {
              io.to(`tenant:${widget.tenant_id}`).emit('unassigned_message_received', {
                conversationUuid: socket.conversationUuid,
                message: savedMessage
              });
            }

            // Trigger FAQ matcher
            const botReply = await faqMatcherService.matchFAQ(content, socket.widgetId, socket.widgetUuid);

            // Save bot message in DB
            const botMessage = await messageRepository.createMessage({
              uuid: uuidv4(),
              conversationId: socket.conversationId,
              senderType: 'bot',
              content: botReply.content,
              contentType: 'text',
              matchType: botReply.matchType,
              faqId: botReply.faqId
            });

            // Update last activity
            await conversationRepository.updateConversation(socket.conversationId, {
              lastMessageAt: new Date()
            });

            // Broadcast bot reply to conversation room
            io.to(`conversation:${socket.conversationUuid}`).emit('message_received', botMessage);
          }
        } else if (socket.userType === 'agent') {
          const { conversationUuid } = data || {};
          if (!conversationUuid) {
            return socket.emit('error_msg', { message: 'Conversation UUID is required for agents.' });
          }

          const conversation = await conversationRepository.getConversationByUuid(conversationUuid);
          if (!conversation) {
            return socket.emit('error_msg', { message: 'Conversation not found.' });
          }

          // Verify scope
          const widget = await widgetRepository.getWidgetById(conversation.widget_id);
          if (!widget || widget.tenant_id !== socket.tenantId) {
            return socket.emit('error_msg', { message: 'Unauthorized to send message to this conversation.' });
          }

          // A. Save agent message in database
          const savedMessage = await messageRepository.createMessage({
            uuid: uuidv4(),
            conversationId: conversation.id,
            senderType: 'agent',
            senderId: socket.agentId,
            content,
            contentType,
            attachmentUrl
          });

          // B. Update conversation last activity
          await conversationRepository.updateConversation(conversation.id, {
            lastMessageAt: new Date()
          });

          // C. Broadcast message to conversation room
          io.to(`conversation:${conversationUuid}`).emit('message_received', savedMessage);
        }
      } catch (err) {
        console.error('Socket send_message handler failed:', err);
        socket.emit('error_msg', { message: 'Failed to process message.' });
      }
    });

    // Disconnect handler
    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
      if (socket.userType === 'agent') {
        // Remove from online presence keys
        redisClient.del(`agent:status:${socket.agentId}`).catch(err => {
          console.error('Failed to delete agent presence status:', err);
        });
        redisClient.sRem(`tenant:agents:online:${socket.tenantId}`, String(socket.agentId)).catch(err => {
          console.error('Failed to remove agent from online set:', err);
        });

        // Update DB and broadcast presence status
        query("UPDATE users SET chat_status = 'offline', chat_last_seen_at = NOW() WHERE id = ?", [socket.agentId]).catch(err => {
          console.error('Failed to update agent database status on disconnect:', err);
        });
        io.to(`tenant:${socket.tenantId}`).emit('agent_presence_changed', {
          agentId: socket.agentId,
          status: 'offline'
        });
      } else if (socket.userType === 'visitor') {
        redisClient.del(`visitor:socket:${socket.visitorId}`).catch(err => {
          console.error('Failed to delete visitor socket reference:', err);
        });
      }
    });
  });

  console.log('Socket.io Server initialized with Redis adapter.');
  return io;
}

function getIO() {
  if (!io) {
    throw new Error('Socket.io Server has not been initialized. Call initSocketServer first.');
  }
  return io;
}

module.exports = {
  initSocketServer,
  getIO
};
