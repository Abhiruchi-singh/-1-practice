const { v4: uuidv4, v5: uuidv5 } = require('uuid');
const axios = require('axios');
const { parsePhoneNumberFromString } = require('libphonenumber-js');
const db = require('../../config/db');
const AppError = require('../../../../common/errors/app-error');
const WhatsappServices = require('./whatsappServices');
const { mirrorToLegacyConversation } = require('./legacyConversationMirror');
const whatsappWarmup = require('./whatsappWarmup');
const MessagingTierLimit = require('../Campaign/messagingTierLimit.service');
const coreMessagingGuard = require('../../../core-sso/core-messaging-guard');
const callbacks = require('./whatsappCallbacks');

const version = process.env.WHATSAPP_API_VERSION || 'v21.0';

async function getCredential(tenantId, { phoneNumberId, senderPhoneNumber } = {}) {
  const hasId = phoneNumberId !== undefined;
  const hasSender = senderPhoneNumber !== undefined;
  if (hasId === hasSender || (hasId && !/^\d{5,20}$/.test(phoneNumberId))) {
    throw new AppError('Provide either phoneNumberId or senderPhoneNumber.', 400, '01');
  }
  let normalizedSender;
  if (hasSender) {
    const parsed = typeof senderPhoneNumber === 'string' && /^\+[\d\s().-]{7,30}$/.test(senderPhoneNumber)
      ? parsePhoneNumberFromString(senderPhoneNumber) : null;
    if (!parsed?.isValid()) throw new AppError('senderPhoneNumber must be a valid international number.', 400, '01');
    normalizedSender = parsed.number.slice(1);
  }
  const [[tenant]] = await db.query('SELECT prmoto_id FROM tenants WHERE id = ? AND status = ?', [tenantId, 'ACTIVE']);
  if (!tenant?.prmoto_id) throw new AppError('WhatsApp account is not connected to this tenant.', 403, '06');
  const [[credential]] = await db.query(
    `SELECT c.phone_no_id, c.business_acc_id, c.token, c.fk_user_id FROM aks_whatsapp_credentials c JOIN aks_user_login u ON u.pk_user_id = c.fk_user_id WHERE u.us_code = ? AND ${hasId ? 'c.phone_no_id' : 'c.phone_no'} = ? LIMIT 1`,
    [tenant.prmoto_id, hasId ? phoneNumberId : normalizedSender]
  );
  if (!credential?.token || !/^\d{5,20}$/.test(credential.phone_no_id || '')) {
    throw new AppError('WhatsApp phone number is not available for this tenant.', 403, '06');
  }
  return credential;
}

async function listTemplates(tenantId, { phoneNumberId, senderPhoneNumber, name, after } = {}) {
  if ((name !== undefined && !/^[a-z0-9_]{1,512}$/.test(name)) ||
    (after !== undefined && (typeof after !== 'string' || !after || after.length > 1024 || /[\x00-\x1f]/.test(after)))) {
    throw new AppError('Valid template name and page cursor are required.', 400, '01');
  }
  const credential = await getCredential(tenantId, { phoneNumberId, senderPhoneNumber });
  if (!/^\d{5,30}$/.test(credential.business_acc_id || '')) {
    throw new AppError('WhatsApp Business Account is not configured for this phone number.', 409, '01');
  }
  const params = { fields: 'id,name,language,status,category,components', limit: 100 };
  if (name) params.name = name;
  if (after) params.after = after;
  let data;
  try {
    ({ data } = await axios.get(`https://graph.facebook.com/${version}/${credential.business_acc_id}/message_templates`, {
      headers: { Authorization: `Bearer ${credential.token}` }, params, timeout: 15000
    }));
  } catch {
    throw new AppError('Unable to fetch templates from Meta.', 502, '02');
  }
  return {
    templates: (data?.data || []).map(({ id, name: templateName, language, status, category, components }) => ({ id, name: templateName, language, status, category, components })),
    nextCursor: data?.paging?.next ? data.paging.cursors?.after || null : null
  };
}

async function conversation(tenantId, phoneNumberId, contact) {
  const [result] = await db.query(
    'INSERT INTO wa_api_conversations (uuid, tenant_id, phone_number_id, contact) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)',
    [uuidv4(), tenantId, phoneNumberId, contact]
  );
  const [[row]] = await db.query('SELECT uuid FROM wa_api_conversations WHERE id = ?', [result.insertId]);
  return { id: result.insertId, uuid: row.uuid };
}

async function sendTracked(tenantId, sender, contact, content, messageType, payload) {
  if (!/^\d{7,15}$/.test(contact || '')) {
    throw new AppError('A valid international contact number is required.', 400, '01');
  }
  const credential = await getCredential(tenantId, sender);
  const phoneNumberId = credential.phone_no_id;
  // Consent gate — never send to a number that opted out (opt_in = 0).
  // ER_BAD_FIELD_ERROR means migrations-011 never ran: no opt-out data exists
  // to enforce. Any other lookup failure refuses the send.
  let optedOut;
  try {
    [[optedOut]] = await db.query(
      `SELECT 1 FROM aks_user_contacts c
       JOIN aks_user_login u ON u.pk_user_id = c.fk_user_id
       JOIN tenants t ON t.prmoto_id = u.us_code
       WHERE t.id = ? AND c.opt_in = 0
         AND CONCAT(c.country_code, c.contact_number) = ? LIMIT 1`,
      [tenantId, contact]
    );
  } catch (err) {
    if (err.code !== 'ER_BAD_FIELD_ERROR') throw err;
  }
  if (optedOut) {
    throw new AppError('Contact has opted out of WhatsApp messages.', 403, '07');
  }

  // Core billing guard — CORE-sourced tenants obey Core's suspension and
  // plan message caps. DIRECT tenants pass through; guard errors fail open.
  try {
    const msgGuard = await coreMessagingGuard.checkMessagingAllowed({ tenantId });
    if (!msgGuard.allowed) {
      throw new AppError(msgGuard.message, msgGuard.reason === 'account_suspended' ? 403 : 429, msgGuard.code);
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    // Fail-open: guard infrastructure failure must never block a send.
  }

  // Meta messaging-tier gate — enforced only when MESSAGING_TIER_LIMIT_MODE
  // is 'all' (evaluateGate returns hold=false otherwise). Fail-open: a gate
  // error never blocks the send.
  let tierDecision = null;
  try {
    tierDecision = await MessagingTierLimit.evaluateGate({
      pkUserId: credential.fk_user_id,
      contacts: [contact],
      businessAccId: credential.business_acc_id,
      phoneNumberId, token: credential.token,
      isCampaignSend: false
    });
  } catch (_) { /* fail-open */ }
  if (tierDecision && tierDecision.hold) {
    throw new AppError('Daily WhatsApp messaging limit reached — try again later.', 429, '08');
  }

  const thread = await conversation(tenantId, phoneNumberId, contact);
  const messageId = uuidv4();
  await db.query(
    'INSERT INTO wa_api_messages (uuid, tenant_id, conversation_id, phone_number_id, contact, direction, content, message_type, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [messageId, tenantId, thread.id, phoneNumberId, contact, 'outbound', content, messageType, 'pending']
  );
  let data;
  try {
    ({ data } = await axios.post(`https://graph.facebook.com/${version}/${phoneNumberId}/messages`, {
      messaging_product: 'whatsapp', recipient_type: 'individual', to: contact, ...payload
    }, { headers: { Authorization: `Bearer ${credential.token}` }, timeout: 15000 }));
  } catch (error) {
    const code = String(error.response?.data?.error?.code || 'SEND_UNKNOWN');
    const detail = error.response?.data?.error?.message || error.message;
    if (error.response) {
      await db.query('UPDATE wa_api_messages SET status = ?, status_at = NOW(), error_code = ?, error_message = ? WHERE uuid = ? AND status = ?',
        ['failed', code, String(detail).slice(0, 1000), messageId, 'pending']);
    }
    throw new AppError(`WhatsApp send failed or its outcome is unknown. Check message ${messageId} before retrying.`, 502, '02');
  }
  const metaMessageId = data?.messages?.[0]?.id;
  if (!metaMessageId) throw new AppError(`Meta did not return a message ID. Check message ${messageId} before retrying.`, 502, '02');
  await db.query('UPDATE wa_api_messages SET meta_message_id = ?, status = ?, status_at = NOW() WHERE uuid = ? AND status = ?',
    [metaMessageId, 'accepted', messageId, 'pending']);
  await mirrorToLegacyConversation({
    ownerUserId: credential.fk_user_id,
    contact,
    message: content,
    metaMessageId,
    sender: '1',
    messageType
  });
  if (tierDecision && !tierDecision.windowExempt) {
    try {
      await MessagingTierLimit.recordCountedSend({
        businessAccId: credential.business_acc_id, phoneNumberId,
        pkUserId: credential.fk_user_id, contact, metaMessageId
      });
    } catch (_) { /* fail-open — counting must never fail a send */ }
  }
  return { messageId, metaMessageId, conversationId: thread.uuid, status: 'accepted' };
}

async function sendMessage(tenantId, { phoneNumberId, senderPhoneNumber, contact, message }) {
  if (typeof message !== 'string' || !message.trim() || message.length > 4096) {
    throw new AppError('Message content is required (maximum 4096 characters).', 400, '01');
  }
  return sendTracked(tenantId, { phoneNumberId, senderPhoneNumber }, contact, message, 'text', { type: 'text', text: { body: message } });
}

async function sendTemplate(tenantId, { phoneNumberId, senderPhoneNumber, contact, templateName, languageCode, bodyParams = [], headerParams = [] }) {
  const validParams = values => Array.isArray(values) && values.length <= 10 && values.every(value => typeof value === 'string' && value.length > 0 && value.length <= 1024);
  if (!/^[a-z0-9_]{1,512}$/.test(templateName || '') || !/^[a-z]{2,3}(?:_[A-Z]{2})?$/.test(languageCode || '') || !validParams(bodyParams) || !validParams(headerParams) || headerParams.length > 1) {
    throw new AppError('Valid template name, approved language code, and text parameters are required.', 400, '01');
  }
  const components = [];
  if (headerParams.length) components.push({ type: 'header', parameters: headerParams.map(text => ({ type: 'text', text })) });
  if (bodyParams.length) components.push({ type: 'body', parameters: bodyParams.map(text => ({ type: 'text', text })) });
  const template = { name: templateName, language: { code: languageCode } };
  if (components.length) template.components = components;
  return sendTracked(tenantId, { phoneNumberId, senderPhoneNumber }, contact, templateName, 'template', { type: 'template', template });
}

function inboundContent(incoming) {
  if (incoming.type === 'text') return incoming.text?.body;
  if (incoming.type === 'interactive') return incoming.interactive?.button_reply?.title || incoming.interactive?.list_reply?.title;
  if (incoming.type === 'button' && incoming.button) return JSON.stringify({ text: incoming.button.text || null, payload: incoming.button.payload || null });
  return null;
}

function apiContent(messageType, content) {
  if (messageType === 'button' && typeof content === 'string') {
    try { return JSON.parse(content); } catch { return content; }
  }
  return content;
}

async function getMessage(tenantId, messageId) {
  const [[row]] = await db.query(
    'SELECT m.uuid AS messageId, m.meta_message_id AS metaMessageId, c.uuid AS conversationId, m.phone_number_id AS phoneNumberId, m.contact, m.direction, m.message_type AS messageType, m.content, m.status, m.status_at AS statusAt, m.error_code AS errorCode, m.error_message AS errorMessage, m.reply_to_meta_message_id AS replyToMetaMessageId, m.created_at AS createdAt FROM wa_api_messages m JOIN wa_api_conversations c ON c.id = m.conversation_id WHERE m.tenant_id = ? AND m.uuid = ? LIMIT 1',
    [tenantId, messageId]
  );
  if (!row) throw new AppError('Message not found.', 404, '04');
  return { ...row, content: apiContent(row.messageType, row.content) };
}

async function getReplies(tenantId, messageId, limit = 50, page = 1) {
  const sent = await getMessage(tenantId, messageId);
  if (sent.direction !== 'outbound') throw new AppError('A sent message ID is required.', 400, '01');
  const count = Number(limit);
  const pageNumber = Number(page);
  if (!Number.isSafeInteger(count) || count < 1 || count > 100 || !Number.isSafeInteger(pageNumber) || pageNumber < 1 || pageNumber > 100000) {
    throw new AppError('Limit must be 1-100 and page must be 1-100000.', 400, '01');
  }
  const [rows] = await db.query(
    'SELECT m.uuid AS messageId, m.meta_message_id AS metaMessageId, m.reply_to_meta_message_id AS replyToMetaMessageId, m.direction, m.message_type AS messageType, m.content, m.status, m.created_at AS createdAt FROM wa_api_messages m JOIN wa_api_conversations c ON c.id = m.conversation_id WHERE c.uuid = ? AND c.tenant_id = ? AND m.id > (SELECT id FROM wa_api_messages WHERE uuid = ? AND tenant_id = ?) AND m.direction = ? ORDER BY m.id ASC LIMIT ? OFFSET ?',
    [sent.conversationId, tenantId, messageId, tenantId, 'inbound', count + 1, (pageNumber - 1) * count]
  );
  const messages = rows.slice(0, count).map(m => ({ ...m, content: apiContent(m.messageType, m.content) }));
  return { message: sent, directReplies: messages.filter(m => m.replyToMetaMessageId === sent.metaMessageId && !!sent.metaMessageId), conversationMessages: messages, page: pageNumber, hasMore: rows.length > count };
}

// A tenant linked to a Core Business sends its events to Core's one webhook; any other tenant to its own
// registered callback, if it has one. One delivery per event either way.
async function queueEvent(tenantId, type, message, key) {
  const eventId = uuidv5(`${tenantId}:${type}:${key}`, uuidv5.DNS);
  const payload = JSON.stringify({ type, tenantId: Number(tenantId), message });
  if (await callbacks.isLinkedToCore(tenantId)) {
    await db.query('INSERT IGNORE INTO wa_api_deliveries (tenant_id, event_id, payload, target) VALUES (?, ?, ?, ?)', [tenantId, eventId, payload, 'core']);
    return;
  }
  await db.query(
    'INSERT IGNORE INTO wa_api_deliveries (tenant_id, event_id, payload, target) SELECT ?, ?, ?, ? FROM wa_api_callbacks WHERE tenant_id = ?',
    [tenantId, eventId, payload, 'tenant', tenantId]
  );
}

async function recordStatus(phoneNumberId, status) {
  const allowed = ['sent', 'delivered', 'read', 'failed'];
  if (!allowed.includes(status.status) || !status.id) return null;
  const rank = ['pending', 'accepted', 'sent', 'delivered', 'read'];
  const date = /^\d{9,12}$/.test(String(status.timestamp || '')) ? new Date(Number(status.timestamp) * 1000) : new Date();
  const timestamp = Number.isNaN(date.getTime()) ? new Date() : date;
  const error = status.errors?.[0];
  const [result] = await db.query(
    `UPDATE wa_api_messages SET status = ?, status_at = ?, error_code = ?, error_message = ?
     WHERE meta_message_id = ? AND phone_number_id = ? AND direction = 'outbound'
     AND ((status != 'failed' AND FIELD(status, 'pending','accepted','sent','delivered','read') < ?)
       OR (? = 'failed' AND status NOT IN ('failed','delivered','read')))` ,
    [status.status, timestamp, error ? String(error.code || '') : null, error?.error_data?.details || error?.message || null,
      status.id, phoneNumberId, rank.indexOf(status.status) + 1, status.status]
  );
  const [[row]] = await db.query('SELECT m.id, m.tenant_id, m.uuid, m.contact, c.uuid AS conversation_uuid, m.status FROM wa_api_messages m JOIN wa_api_conversations c ON c.id = m.conversation_id WHERE m.meta_message_id = ? AND m.phone_number_id = ?', [status.id, phoneNumberId]);
  if (row?.status === status.status) await queueEvent(row.tenant_id, 'message.status', { messageId: row.uuid, conversationId: row.conversation_uuid, metaMessageId: status.id, phoneNumberId, contact: row.contact, status: row.status }, `${status.id}:${row.status}`);
  if (result.affectedRows) {
    try {
      await db.query('UPDATE aks_user_conversation SET status = ? WHERE message_id = ?', [status.status, status.id]);
    } catch (err) {
      console.error('[whatsappApi] legacy status mirror failed:', err.message);
    }
  }
  return result.affectedRows ? row : null;
}

/**
 * Mirror a message into the legacy aks_user_* tables so the classic
 * Client Chat screen (contact list, conversation pane, unread badge) stays
 * fed. See legacyConversationMirror.js — deduped, fail-open.
 */

async function recordInbound(phoneNumberId, incoming) {
  if (!incoming?.id || !incoming?.from || !/^\d{7,15}$/.test(incoming.from)) return null;
  const [credentials] = await db.query('SELECT u.us_code AS userid, u.pk_user_id AS owner_user_id FROM aks_whatsapp_credentials c JOIN aks_user_login u ON u.pk_user_id = c.fk_user_id WHERE c.phone_no_id = ? LIMIT 2', [phoneNumberId]);
  if (credentials.length !== 1) return null;
  const [tenants] = await db.query('SELECT id FROM tenants WHERE prmoto_id = ? AND status = ?', [credentials[0].userid, 'ACTIVE']);
  if (tenants.length !== 1) return null;
  const tenantId = tenants[0].id;
  const thread = await conversation(tenantId, phoneNumberId, incoming.from);
  const content = inboundContent(incoming);
  const [result] = await db.query(
    'INSERT IGNORE INTO wa_api_messages (uuid, tenant_id, conversation_id, phone_number_id, contact, direction, meta_message_id, reply_to_meta_message_id, message_type, content, status, status_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())',
    [uuidv4(), tenantId, thread.id, phoneNumberId, incoming.from, 'inbound', incoming.id, incoming.context?.id || null, incoming.type || 'unknown', content || null, 'received']
  );
  const [[row]] = await db.query('SELECT m.id, m.tenant_id, m.uuid, m.reply_to_meta_message_id, c.uuid AS conversation_uuid FROM wa_api_messages m JOIN wa_api_conversations c ON c.id = m.conversation_id WHERE m.meta_message_id = ? AND m.phone_number_id = ?', [incoming.id, phoneNumberId]);
  if (row) await queueEvent(tenantId, 'message.received', { messageId: row.uuid, conversationId: row.conversation_uuid, metaMessageId: incoming.id, phoneNumberId, contact: incoming.from, replyToMetaMessageId: row.reply_to_meta_message_id, content: apiContent(incoming.type, content), messageType: incoming.type }, incoming.id);
  if (result.affectedRows) {
    await mirrorToLegacyConversation({
      ownerUserId: credentials[0].owner_user_id,
      contact: incoming.from,
      message: content,
      metaMessageId: incoming.id,
      sender: '2',
      messageType: incoming.type,
      replyToMetaId: incoming.context?.id || null
    });
  }
  return result.affectedRows ? row : null;
}

module.exports = { sendMessage, sendTemplate, listTemplates, getMessage, getReplies, recordStatus, recordInbound };
async function countUsedRecipients24h(phoneNumberId, options = {}) {
  const windowHours = Number(options.windowHours || 24);
  const dbClient = options.dbClient || db;

  let phoneIds = [];
  if (Array.isArray(phoneNumberId)) {
    phoneIds = phoneNumberId.filter(id => typeof id === 'string' && id.trim().length > 0);
  } else if (typeof phoneNumberId === 'string' && phoneNumberId.trim().length > 0) {
    phoneIds = [phoneNumberId.trim()];
  }

  // If businessAccountId is supplied, expand phone numbers to all associated numbers in platform credentials
  if (options.businessAccountId) {
    try {
      const [credRows] = await dbClient.query(
        'SELECT DISTINCT phone_no_id FROM aks_whatsapp_credentials WHERE business_acc_id = ? AND phone_no_id IS NOT NULL',
        [options.businessAccountId]
      );
      const extraPhones = (credRows || []).map(r => r.phone_no_id).filter(Boolean);
      phoneIds = Array.from(new Set([...phoneIds, ...extraPhones]));
    } catch (_) {
      // aks_whatsapp_credentials fallback
    }
  }

  if (phoneIds.length === 0) {
    return 0;
  }

  try {
    const [[aksRow]] = await dbClient.query(
      `SELECT COUNT(DISTINCT contact) AS usedRecipients
       FROM aks_whatsapp_logs l
       WHERE l.phone_no_id IN (?)
         AND l.indate >= (NOW() - INTERVAL ? HOUR)
         AND l.status NOT IN ('failed')
         AND (l.message_category IS NULL OR LOWER(l.message_category) NOT IN ('service', 'user_initiated'))
         AND NOT EXISTS (
           SELECT 1
           FROM aks_user_conversation c
           WHERE c.fk_client_id = l.fk_user_id
             AND (c.contact_no = l.contact OR RIGHT(c.contact_no, 10) = RIGHT(l.contact, 10))
             AND c.sender = '2'
             AND c.indate <= l.indate
             AND c.indate >= (l.indate - INTERVAL ? HOUR)
         )`,
      [phoneIds, windowHours, windowHours]
    );

    let usedCount = Number(aksRow?.usedRecipients || 0);

    try {
      const [[waApiRow]] = await dbClient.query(
        `SELECT COUNT(DISTINCT m.contact) AS usedRecipients
         FROM wa_api_messages m
         WHERE m.phone_number_id IN (?)
           AND m.created_at >= (NOW() - INTERVAL ? HOUR)
           AND m.direction = 'outbound'
           AND m.status NOT IN ('failed')
           AND NOT EXISTS (
             SELECT 1
             FROM wa_api_messages inb
             WHERE inb.phone_number_id = m.phone_number_id
               AND inb.contact = m.contact
               AND inb.direction = 'inbound'
               AND inb.created_at <= m.created_at
               AND inb.created_at >= (m.created_at - INTERVAL ? HOUR)
           )`,
        [phoneIds, windowHours, windowHours]
      );
      if (waApiRow?.usedRecipients) {
        const [[unionRow]] = await dbClient.query(
          `SELECT COUNT(DISTINCT contact) AS usedRecipients FROM (
             SELECT l.contact
             FROM aks_whatsapp_logs l
             WHERE l.phone_no_id IN (?)
               AND l.indate >= (NOW() - INTERVAL ? HOUR)
               AND l.status NOT IN ('failed')
               AND (l.message_category IS NULL OR LOWER(l.message_category) NOT IN ('service', 'user_initiated'))
               AND NOT EXISTS (
                 SELECT 1
                 FROM aks_user_conversation c
                 WHERE c.fk_client_id = l.fk_user_id
                   AND (c.contact_no = l.contact OR RIGHT(c.contact_no, 10) = RIGHT(l.contact, 10))
                   AND c.sender = '2'
                   AND c.indate <= l.indate
                   AND c.indate >= (l.indate - INTERVAL ? HOUR)
               )
             UNION
             SELECT m.contact
             FROM wa_api_messages m
             WHERE m.phone_number_id IN (?)
               AND m.created_at >= (NOW() - INTERVAL ? HOUR)
               AND m.direction = 'outbound'
               AND m.status NOT IN ('failed')
               AND NOT EXISTS (
                 SELECT 1
                 FROM wa_api_messages inb
                 WHERE inb.phone_number_id = m.phone_number_id
                   AND inb.contact = m.contact
                   AND inb.direction = 'inbound'
                   AND inb.created_at <= m.created_at
                   AND inb.created_at >= (m.created_at - INTERVAL ? HOUR)
               )
           ) combined`,
          [phoneIds, windowHours, windowHours, phoneIds, windowHours, windowHours]
        );
        usedCount = Number(unionRow?.usedRecipients || 0);
      }
    } catch (tblErr) {
      // wa_api_messages table does not exist or is not populated
    }

    return usedCount;
  } catch (err) {
    console.warn(`[countUsedRecipients24h] Failed to count usage for ${phoneIds.join(',')}:`, err.message);
    return 0;
  }
}

async function getMessagingLimit(tenantId, { phoneNumberId, senderPhoneNumber, windowHours = 24 } = {}) {
  const credential = await getCredential(tenantId, { phoneNumberId, senderPhoneNumber });
  if (!/^\d{5,30}$/.test(credential.business_acc_id || '')) {
    throw new AppError('WhatsApp Business Account is not configured for this phone number.', 409, '01');
  }
  const result = await WhatsappServices.fetchWabaMessagingLimit(credential.business_acc_id, credential.token, { version });

  if (result.status === 'RATE_LIMITED') {
    throw new AppError(result.error?.message || 'Meta API rate limit exceeded.', 429, '02');
  }
  if (result.status === 'TIMEOUT') {
    throw new AppError(result.error?.message || 'Meta API request timed out.', 504, '02');
  }
  if (result.status === 'PERMISSION_ERROR') {
    throw new AppError(result.error?.message || 'Meta WhatsApp permission or authentication failed.', 502, '02');
  }
  if (result.status === 'UPSTREAM_ERROR') {
    throw new AppError(result.error?.message || 'Meta WhatsApp service returned an error.', 502, '02');
  }
  if (result.status === 'MISSING_FIELD') {
    throw new AppError('Meta did not return messaging limit details.', 502, '02');
  }
  if (result.status === 'INVALID_WABA_ID' || result.status === 'MISSING_CREDENTIALS') {
    throw new AppError(result.error?.message || 'Invalid WhatsApp Business Account credentials.', 400, '01');
  }

  const usedRecipients = await countUsedRecipients24h(credential.phone_no_id, {
    windowHours,
    businessAccountId: credential.business_acc_id,
    dbClient: db
  });

  // Task #10/#11: warm-up ramp lowers the effective cap for new numbers —
  // same logic as GET /v1/wabaMessagingLimit. Fail-open on warmup lookup.
  let warmup = null;
  try {
    const ageInDays = await whatsappWarmup.getNumberAgeInDays(credential);
    warmup = whatsappWarmup.calculateEffectiveLimit(result.dailyLimit, ageInDays);
  } catch (_) { }

  const effectiveLimit =
    warmup && typeof warmup.effectiveDailyLimit === 'number' ? warmup.effectiveDailyLimit : null;
  let remainingAllowance = null;
  if (effectiveLimit !== null) {
    remainingAllowance = Math.max(0, effectiveLimit - usedRecipients);
  } else if (result.dailyLimit !== null && typeof result.dailyLimit === 'number') {
    remainingAllowance = Math.max(0, result.dailyLimit - usedRecipients);
  }

  return {
    ...result,
    phoneNumberId: credential.phone_no_id,
    usedRecipients,
    remainingAllowance,
    warmup,
    effectiveDailyLimit: effectiveLimit,
    windowHours: Number(windowHours),
    scope: {
      limitLevel: 'BUSINESS_PORTFOLIO',
      usageTracking: 'PLATFORM_RECORDS',
      isExact: false,
      note: 'Meta daily messaging limits apply across the entire Meta Business Portfolio. Usage and remaining allowance reflect business-initiated messages tracked in this platform and cannot account for external traffic from other phone numbers or accounts sharing this Meta Portfolio.'
    }
  };
}

/**
 * Task #27: latest persisted restriction/ban state for the tenant's sender.
 * Fail-open — returns null when the table is missing or no record exists so
 * the endpoint works before/without the migration.
 */
async function getNumberStatus(tenantId, { phoneNumberId, senderPhoneNumber } = {}) {
  const credential = await getCredential(tenantId, { phoneNumberId, senderPhoneNumber });
  try {
    const [rows] = await db.query(
      `SELECT event, ban_state, banned_at, restriction_type, restriction_expiry, remediation_text,
              violation_type, meta_error_codes, portfolio_status, app_status, bsh_screenshot_url,
              connection_state, webhook_subscribed, quality_rating, last_health_poll_at, last_event_at
       FROM wa_asset_status WHERE phone_no_id = ? ORDER BY last_event_at DESC LIMIT 1`,
      [credential.phone_no_id]
    );
    return rows && rows[0] ? { phoneNumberId: credential.phone_no_id, ...rows[0] } : null;
  } catch (_) {
    return null;
  }
}

// Task #65: business hours + away auto-reply settings.
const getBusinessHours = async (tenantId) => {
  try {
    const [rows] = await db.query(
      `SELECT away_enabled, away_message, hours_json FROM wa_business_hours WHERE tenant_id = ? LIMIT 1`,
      [String(tenantId)]
    );
    if (!rows || !rows[0]) return null;
    const r = rows[0];
    let hours = r.hours_json;
    if (typeof hours === 'string') { try { hours = JSON.parse(hours); } catch (_) { hours = null; } }
    return { away_enabled: !!r.away_enabled, away_message: r.away_message || '', hours_json: hours };
  } catch (err) {
    requestLogger.logError('whatsappApi', 'getBusinessHours', 0, '', err);
    return null; // fail-open — treat as not configured
  }
};

const saveBusinessHours = async (tenantId, { away_enabled, away_message, hours_json }) => {
  try {
    const enabled = away_enabled ? 1 : 0;
    const msg = String(away_message || '').trim() || null;
    const hours = hours_json && typeof hours_json === 'object' ? JSON.stringify(hours_json) : null;
    await db.query(
      `INSERT INTO wa_business_hours (tenant_id, away_enabled, away_message, hours_json)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE away_enabled=VALUES(away_enabled), away_message=VALUES(away_message), hours_json=VALUES(hours_json)`,
      [String(tenantId), enabled, msg, hours]
    );
    return true;
  } catch (err) {
    requestLogger.logError('whatsappApi', 'saveBusinessHours', 0, '', err);
    return false;
  }
};

// Pure check: is `date` outside the configured business hours?
// hours: {days:[0-6], open:'HH:MM', close:'HH:MM'} — missing/invalid => inside
// (never blocks). Overnight ranges (close < open) span midnight.
const isOutsideBusinessHours = (hours, date = new Date()) => {
  if (!hours || typeof hours !== 'object') return false;
  const days = Array.isArray(hours.days) && hours.days.length ? hours.days.map(Number) : [0,1,2,3,4,5,6];
  const open = typeof hours.open === 'string' ? hours.open : '00:00';
  const close = typeof hours.close === 'string' ? hours.close : '23:59';
  const toMin = (s) => { const m = String(s).split(':'); return (parseInt(m[0], 10) || 0) * 60 + (parseInt(m[1], 10) || 0); };
  const o = toMin(open), c = toMin(close);
  const day = date.getDay();
  const now = date.getHours() * 60 + date.getMinutes();
  const overnight = c <= o;
  if (!overnight && !days.includes(day)) return true;
  if (overnight && !(days.includes(day) || days.includes((day + 6) % 7))) return true;
  if (o === c) return false; // open==close => 24h open
  if (overnight) return now < o && now >= c;
  return now < o || now >= c;
};

// Task #67: chat transfer — records history + reassigns in one call.
// Returns true even if the history table is missing (fail-open).
const recordChatTransfer = async (tenantId, { contact_ref, contact_name, from_user, to_user, note }) => {
  if (!contact_ref || !to_user) return false;
  try {
    await db.query(
      `INSERT INTO wa_chat_transfers (tenant_id, contact_ref, contact_name, from_user, to_user, note)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [String(tenantId), String(contact_ref), contact_name || null, from_user || null, String(to_user), note || null]
    );
  } catch (err) {
    requestLogger.logError('whatsappApi', 'recordChatTransfer', 0, '', err);
    // history missing is non-fatal — continue to reassign below
  }
  try {
    const [pkRows] = await db.query(
      'SELECT pk_user_id FROM aks_user_login WHERE pk_user_id = ? OR us_code = ? LIMIT 1',
      [tenantId, tenantId]
    );
    const pkId = pkRows && pkRows[0] && pkRows[0].pk_user_id;
    if (pkId) {
      await db.query(
        'UPDATE aks_user_contacts SET assigned_user = ? WHERE fk_user_id = ? AND contact_number = ?',
        [String(to_user), pkId, String(contact_ref)]
      );
    }
    return true;
  } catch (err) {
    requestLogger.logError('whatsappApi', 'recordChatTransfer-reassign', 0, '', err);
    return true; // history row exists — reassign failure non-fatal for response
  }
};

const getTransferHistory = async (tenantId, contactRef, limit = 50) => {
  if (!contactRef) return [];
  const capped = Math.min(Math.max(Number(limit) || 50, 1), 200);
  try {
    const [rows] = await db.query(
      `SELECT id, contact_ref, contact_name, from_user, to_user, note, read_at, created_at
       FROM wa_chat_transfers WHERE tenant_id = ? AND contact_ref = ?
       ORDER BY created_at DESC LIMIT ?`,
      [String(tenantId), String(contactRef), capped]
    );
    return rows || [];
  } catch (err) {
    requestLogger.logError('whatsappApi', 'getTransferHistory', 0, '', err);
    return [];
  }
};

// Task #64: full-text search inside a conversation — LIKE-scoped by contact.
const searchConversation = async (tenantId, contact, query, limit = 50) => {
  const q = String(query || '').trim();
  if (!q || !contact) return [];
  const capped = Math.min(Math.max(Number(limit) || 50, 1), 200);
  try {
    const [rows] = await db.query(
      `SELECT uuid AS messageId, contact, direction, message_type AS messageType,
              content, status, created_at AS createdAt
       FROM wa_api_messages
       WHERE tenant_id = ? AND contact = ? AND content LIKE ?
       ORDER BY created_at DESC LIMIT ?`,
      [tenantId, contact, `%${q}%`, capped]
    );
    return rows || [];
  } catch (err) {
    requestLogger.logError('whatsappApi', 'searchConversation', 0, '', err);
    return [];
  }
};

module.exports = { sendMessage, sendTemplate, listTemplates, getMessage, getReplies, recordStatus, recordInbound, countUsedRecipients24h, getMessagingLimit, getNumberStatus, searchConversation, getBusinessHours, saveBusinessHours, isOutsideBusinessHours, recordChatTransfer, getTransferHistory };
