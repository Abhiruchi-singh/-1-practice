const express = require('express');
const crypto = require('crypto');
const authMiddleware = require('../../middlewares/auth.middleware');
const { requireTenantMember } = require('../chatbot-website/chatbot-website.middleware');
const { sendSuccess } = require('../../common/utils/api-response');
const asyncHandler = require('../../common/utils/async-handler');
const AppError = require('../../common/errors/app-error');
const db = require('./config/db');
const api = require('./services/Whatsapp/whatsappApi');
const callbacks = require('./services/Whatsapp/whatsappCallbacks');
const { handleWebhook } = require('./services/chatbot/whatsappWebhook');

const router = express.Router({ mergeParams: true });

router.get('/webhook', (req, res) => {
  const token = process.env.WA_VERIFY_TOKEN;
  if (!token) return res.sendStatus(503);
  if (req.query['hub.mode'] !== 'subscribe' || req.query['hub.verify_token'] !== token) return res.sendStatus(403);
  return res.status(200).type('text/plain').send(req.query['hub.challenge'] || '');
});

router.post('/webhook', asyncHandler(async (req, res) => {
  const secret = process.env.META_APP_SECRET;
  const signature = req.headers['x-hub-signature-256'];
  if (!secret || !req.rawBody) return res.sendStatus(503);
  const expected = crypto.createHmac('sha256', secret).update(req.rawBody).digest();
  if (typeof signature !== 'string' || !/^sha256=[a-f\d]{64}$/i.test(signature)) return res.sendStatus(403);
  const received = Buffer.from(signature.slice(7), 'hex');
  if (!crypto.timingSafeEqual(expected, received)) return res.sendStatus(403);
  req.metaVerified = true;
  if (req.body?.object === 'whatsapp_business_account') {
    for (const entry of req.body.entry || []) {
      for (const change of entry.changes || []) {
        if (change.field !== 'messages') continue;
        const phoneNumberId = change.value?.metadata?.phone_number_id;
        if (!phoneNumberId) continue;
        for (const status of change.value.statuses || []) await api.recordStatus(phoneNumberId, status);
        for (const message of change.value.messages || []) await api.recordInbound(phoneNumberId, message);
      }
    }
  }
  return handleWebhook(req, res);
}));

router.use('/:tenantId', authMiddleware, requireTenantMember);

router.post('/:tenantId/messages', asyncHandler(async (req, res) => {
  const message = await api.sendMessage(req.tenantId, req.body);
  return sendSuccess(res, message, 'WhatsApp message accepted.', 201);
}));

router.get('/:tenantId/templates', asyncHandler(async (req, res) => {
  return sendSuccess(res, await api.listTemplates(req.tenantId, req.query));
}));

router.get('/:tenantId/messaging-limit', asyncHandler(async (req, res) => {
  return sendSuccess(res, await api.getMessagingLimit(req.tenantId, req.query));
}));

// Task #65: business hours + away auto-reply settings
router.get('/:tenantId/business-hours', asyncHandler(async (req, res) => {
    const data = await api.getBusinessHours(req.params.tenantId);
    res.json({ responseCode: '00', responseMessage: 'SUCCESS', data });
}));

router.put('/:tenantId/business-hours', asyncHandler(async (req, res) => {
    const ok = await api.saveBusinessHours(req.params.tenantId, req.body || {});
    res.json({ responseCode: ok ? '00' : '02', responseMessage: ok ? 'SUCCESS' : 'SAVE_FAILED' });
}));

// Task #67: chat transfer — record history + reassign; read history.
router.post('/:tenantId/transfer-chat', asyncHandler(async (req, res) => {
    const ok = await api.recordChatTransfer(req.params.tenantId, req.body || {});
    res.json({ responseCode: ok ? '00' : '02', responseMessage: ok ? 'SUCCESS' : 'TRANSFER_FAILED' });
}));

router.get('/:tenantId/transfer-history', asyncHandler(async (req, res) => {
    const { contact, limit } = req.query || {};
    const data = await api.getTransferHistory(req.params.tenantId, contact, limit);
    res.json({ responseCode: '00', responseMessage: 'SUCCESS', data });
}));

// Task #64: keyword search inside a conversation
router.post('/:tenantId/search-conversation', asyncHandler(async (req, res) => {
    const { contact, query, limit } = req.body || {};
    const results = await api.searchConversation(req.params.tenantId, contact, query, limit);
    res.json({ responseCode: '00', responseMessage: 'SUCCESS', data: results });
}));

router.get('/:tenantId/number-status', asyncHandler(async (req, res) => {
  return sendSuccess(res, await api.getNumberStatus(req.tenantId, req.query));
}));

router.post('/:tenantId/templates', asyncHandler(async (req, res) => {
  const message = await api.sendTemplate(req.tenantId, req.body);
  return sendSuccess(res, message, 'WhatsApp template accepted.', 201);
}));

router.get('/:tenantId/messages/:messageId', asyncHandler(async (req, res) => {
  return sendSuccess(res, await api.getMessage(req.tenantId, req.params.messageId));
}));

router.get('/:tenantId/messages/:messageId/replies', asyncHandler(async (req, res) => {
  return sendSuccess(res, await api.getReplies(req.tenantId, req.params.messageId, req.query.limit || 50, req.query.page || 1));
}));

router.put('/:tenantId/callback', asyncHandler(async (req, res) => {
  const [[owner]] = await db.query('SELECT is_owner FROM tenant_users WHERE tenant_id = ? AND user_id = ? AND membership_status = ?', [req.tenantId, req.user.userId, 'ACTIVE']);
  if (!owner?.is_owner) throw new AppError('Only a tenant owner can configure the callback.', 403, '06');
  const result = await callbacks.registerCallback(req.tenantId, req.body.url);
  return sendSuccess(res, result, 'Save the signing secret; it will not be shown again.');
}));

module.exports = router;
