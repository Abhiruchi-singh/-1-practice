const crypto = require('crypto');
const express = require('express');
const request = require('supertest');

// In-memory wa_api_* store
const mockMessages = [];
let mockMsgAutoId = 0;
const mockDeliveries = [];

jest.mock('../auth/auth.service', () => ({ verifyAccessToken: jest.fn() }));
jest.mock('../rbac/rbac.repository', () => ({ getTenantUserByUserId: jest.fn() }));
jest.mock('./config/db', () => ({
  query: jest.fn(async (sql, params = []) => {
    if (sql.includes('FROM aks_whatsapp_credentials')) return [[{ userid: 'MERCHANT-45' }]];
    if (sql.includes('FROM tenants')) return [[{ id: 45, prmoto_id: 'MERCHANT-45' }]];
    if (sql.includes('INSERT INTO wa_api_conversations')) return [{ insertId: 99 }];
    if (sql.includes('FROM wa_api_conversations') && !sql.includes('wa_api_messages')) return [[{ uuid: 'conv-uuid-45' }]];
    if (sql.includes('INSERT IGNORE INTO wa_api_messages')) {
      const [uuid, tenant_id, conversation_id, phone_number_id, contact, direction, meta_message_id, reply_to_meta_message_id, message_type, content, status] = params;
      mockMessages.push({
        id: ++mockMsgAutoId, uuid, tenant_id, conversation_id, phone_number_id, contact, direction,
        meta_message_id, reply_to_meta_message_id, message_type, content, status, created_at: new Date()
      });
      return [{ affectedRows: 1 }];
    }
    if (sql.includes('FROM wa_api_messages') && sql.includes('meta_message_id = ?')) {
      const row = mockMessages.find(m => m.meta_message_id === params[0] && m.phone_number_id === params[1]);
      return [row ? [{ id: row.id, tenant_id: row.tenant_id, uuid: row.uuid, reply_to_meta_message_id: row.reply_to_meta_message_id, conversation_uuid: 'conv-uuid-45' }] : []];
    }
    if (sql.includes('INSERT IGNORE INTO wa_api_deliveries')) {
      mockDeliveries.push(JSON.parse(params[2]));
      return [{ affectedRows: 1 }];
    }
    throw new Error(`Unexpected SQL: ${sql.slice(0, 120)}`);
  })
}));
jest.mock('./services/Whatsapp/whatsappServices', () => ({
  getWhatsappCredentials2: jest.fn(async () => [{ userid: 'MERCHANT-45', token: 'tok', business_acc_id: '1920424661980236' }]),
  insertWhatsappConversationV3: jest.fn(async () => []),
  updateWhatsappLogs: jest.fn(async () => {}),
  updateWhatsappLogsV1: jest.fn(async () => {}),
  getCredentialsByWabaId: jest.fn(async () => null),
  fetchTemplateStatus: jest.fn(async () => ({
    status: 'APPROVED', language: 'en',
    components: [{ type: 'BODY', text: 'Hi {{1}}, do you consent to WhatsApp updates?' }]
  }))
}));
jest.mock('./services/Campaign/campaignServices', () => ({
  addContactInAudienceList: jest.fn(async () => {}),
  optOutContact: jest.fn(async () => 0),
  optInContact: jest.fn(async () => 0),
  getConsentAskByMessageId: jest.fn(async () => null),
  getContactConsentStatus: jest.fn(async () => ({ opt_in: 1 })),
  getConsentAsk: jest.fn(async () => null),
  getRecentConsentAskForMobile: jest.fn(async () => null),
  recordInboundConsentAsk: jest.fn(async () => {}),
  recordConsentAskAttempt: jest.fn(async () => {})
}));
jest.mock('./utils/whatsappUtils', () => ({
  ...jest.requireActual('./utils/whatsappUtils'),
  sendMessage: jest.fn(async () => JSON.stringify({ messages: [{ id: 'wamid.CONSENT_SENT_1' }] }))
}));
jest.mock('./services/chatbot/chatbotEngine', () => ({ processMessage: jest.fn(async () => {}) }));
jest.mock('./utils/commonFunction', () => ({ writeLog: jest.fn() }));
jest.mock('./services/Pricing/subscriptionAddonService', () => ({ decrementUsage: jest.fn(async () => {}) }));
jest.mock('./websocket/wsManager', () => ({ broadcastToPhoneNumber: jest.fn(() => 1) }));

const WhatsappServices = require('./services/Whatsapp/whatsappServices');
const CampaignServices = require('./services/Campaign/campaignServices');
const whatsappUtils = require('./utils/whatsappUtils');
const chatbotEngine = require('./services/chatbot/chatbotEngine');
const wsManager = require('./websocket/wsManager');
const router = require('./whatsapp-api.routes');

const app = express();
app.use(express.json({ verify: (req, res, body) => { req.rawBody = Buffer.from(body); } }));
app.use('/api/whatsapp', router);

beforeEach(() => {
  mockMessages.length = 0;
  mockDeliveries.length = 0;
  mockMsgAutoId = 0;
  jest.clearAllMocks();
  // Baseline: opted-in contact, no pending ask, clean consent send —
  // mockResolvedValue leaks between tests (clearAllMocks only clears calls).
  CampaignServices.getContactConsentStatus.mockResolvedValue({ opt_in: 1 });
  CampaignServices.getConsentAsk.mockResolvedValue(null);
  CampaignServices.getRecentConsentAskForMobile.mockResolvedValue(null);
  whatsappUtils.sendMessage.mockResolvedValue(JSON.stringify({ messages: [{ id: 'wamid.CONSENT_SENT_1' }] }));
  process.env.META_APP_SECRET = 'test-app-secret';
});
afterAll(() => { delete process.env.META_APP_SECRET; });

function signedPost(payload) {
  const body = JSON.stringify(payload);
  const signature = crypto.createHmac('sha256', process.env.META_APP_SECRET).update(body).digest('hex');
  return request(app).post('/api/whatsapp/webhook')
    .set('Content-Type', 'application/json')
    .set('x-hub-signature-256', `sha256=${signature}`)
    .send(body);
}

// handleWebhook returns 200 first, then processes asynchronously — give the
// in-flight handler a tick before asserting or calls leak between tests.
const flushWebhook = () => new Promise(r => setTimeout(r, 30));

// Exact shape Meta sends when a template quick-reply button is tapped
const metaButtonWebhook = {
  object: 'whatsapp_business_account',
  entry: [{
    id: '9876543210',
    changes: [{
      field: 'messages',
      value: {
        messaging_product: 'whatsapp',
        metadata: { display_phone_number: '919211225865', phone_number_id: '1226269220564163' },
        contacts: [{ profile: { name: 'Radha' }, wa_id: '917524807719' }],
        messages: [{
          from: '917524807719',
          id: 'wamid.BUTTON_REPLY_1',
          timestamp: '1760000000',
          type: 'button',
          button: { text: 'Yes, I Consent', payload: 'Yes, I Consent' },
          context: { from: '919211225865', id: 'wamid.TEMPLATE_SENT' }
        }]
      }
    }]
  }]
};

test('button tap webhook: new API stores {text,payload} and legacy pipeline persists the message', async () => {
  await signedPost(metaButtonWebhook).expect(200);
  await flushWebhook();

  // --- New API path (recordInbound) ---
  const stored = mockMessages.find(m => m.meta_message_id === 'wamid.BUTTON_REPLY_1');
  expect(stored).toBeTruthy();
  expect(stored.message_type).toBe('button');
  expect(JSON.parse(stored.content)).toEqual({ text: 'Yes, I Consent', payload: 'Yes, I Consent' });
  expect(stored.reply_to_meta_message_id).toBe('wamid.TEMPLATE_SENT');

  // --- message.received webhook event carries the parsed object ---
  const evt = mockDeliveries.find(d => d.type === 'message.received');
  expect(evt.message.messageType).toBe('button');
  expect(evt.message.content).toEqual({ text: 'Yes, I Consent', payload: 'Yes, I Consent' });
  expect(evt.message.replyToMetaMessageId).toBe('wamid.TEMPLATE_SENT');

  // --- Legacy path (handleWebhook) ---
  expect(WhatsappServices.insertWhatsappConversationV3).toHaveBeenCalledWith(
    'MERCHANT-45', '917524807719', 'Yes, I Consent', 'wamid.BUTTON_REPLY_1', '2', 'button', 'Yes, I Consent'
  );

  const wsPayload = wsManager.broadcastToPhoneNumber.mock.calls
    .map(c => c[1]).find(p => p.type === 'incoming_message');
  expect(wsPayload).toMatchObject({ messageType: 'button', messageBody: 'Yes, I Consent', buttonId: 'Yes, I Consent' });

  // Consent/opt-in replies are consumed by the consent flow — the chatbots
  // must not answer them (no "Welcome back" chatter after a consent tap).
  expect(chatbotEngine.processMessage).not.toHaveBeenCalled();
});

test('"Yes, I Consent" button tap opts the contact in (two-phase consent)', async () => {
  await signedPost(metaButtonWebhook).expect(200);
  await flushWebhook();
  expect(CampaignServices.optInContact).toHaveBeenCalledWith(
    'MERCHANT-45', expect.anything(), expect.anything(), 'whatsapp_button_opt_in'
  );
  expect(CampaignServices.optOutContact).not.toHaveBeenCalled();
});

test('plain-text "Yes, I consent" also opts in', async () => {
  const payload = JSON.parse(JSON.stringify(metaButtonWebhook));
  const msg = payload.entry[0].changes[0].value.messages[0];
  msg.id = 'wamid.TEXT_CONSENT';
  msg.type = 'text';
  delete msg.button;
  msg.text = { body: 'Yes, I consent' };

  await signedPost(payload).expect(200);
  await flushWebhook();
  expect(CampaignServices.optInContact).toHaveBeenCalled();
});

test('consent reply matched by context.id opts in — payload-agnostic', async () => {
  // Merchant renamed the button → payload matches no keyword, but context.id
  // points at the stored consent ask's wamid → still opts in.
  CampaignServices.getConsentAskByMessageId.mockResolvedValueOnce(
    { id: 5, campaign_id: 42, mobile: '917524807719', state: 'ASKED' }
  );
  const payload = JSON.parse(JSON.stringify(metaButtonWebhook));
  const msg = payload.entry[0].changes[0].value.messages[0];
  msg.id = 'wamid.CUSTOM_BTN';
  msg.button = { text: 'Confirm 👍', payload: 'btn_confirm_x7' };
  msg.context = { from: '919211225865', id: 'wamid.CONSENT_SENT' };

  await signedPost(payload).expect(200);
  await flushWebhook();
  expect(CampaignServices.getConsentAskByMessageId).toHaveBeenCalledWith('wamid.CONSENT_SENT');
  expect(CampaignServices.optInContact).toHaveBeenCalledWith(
    'MERCHANT-45', expect.anything(), expect.anything(), 'whatsapp_button_opt_in'
  );
});

test('decline button on a consent template opts out, never in', async () => {
  CampaignServices.getConsentAskByMessageId.mockResolvedValueOnce(
    { id: 6, campaign_id: 42, mobile: '917524807719', state: 'ASKED' }
  );
  const payload = JSON.parse(JSON.stringify(metaButtonWebhook));
  const msg = payload.entry[0].changes[0].value.messages[0];
  msg.id = 'wamid.DECLINE_BTN';
  msg.button = { text: 'No thanks', payload: 'btn_no_x7' };
  msg.context = { from: '919211225865', id: 'wamid.CONSENT_SENT' };

  await signedPost(payload).expect(200);
  await flushWebhook();
  expect(CampaignServices.optOutContact).toHaveBeenCalled();
  expect(CampaignServices.optInContact).not.toHaveBeenCalled();
});

test('"No, I Do Not Consent" tap stores its own payload, not the other button\'s', async () => {
  const payload = JSON.parse(JSON.stringify(metaButtonWebhook));
  payload.entry[0].changes[0].value.messages[0].id = 'wamid.BUTTON_REPLY_2';
  payload.entry[0].changes[0].value.messages[0].button = { text: 'No, I Do Not Consent', payload: 'no_consent' };

  await signedPost(payload).expect(200);
  await flushWebhook();

  const stored = mockMessages.find(m => m.meta_message_id === 'wamid.BUTTON_REPLY_2');
  expect(JSON.parse(stored.content)).toEqual({ text: 'No, I Do Not Consent', payload: 'no_consent' });
  expect(WhatsappServices.insertWhatsappConversationV3).toHaveBeenCalledWith(
    'MERCHANT-45', '917524807719', 'No, I Do Not Consent', 'wamid.BUTTON_REPLY_2', '2', 'button', 'no_consent'
  );
});

test('text and interactive replies still work after the change', async () => {
  const payload = {
    object: 'whatsapp_business_account',
    entry: [{
      changes: [{
        field: 'messages',
        value: {
          metadata: { phone_number_id: '1226269220564163' },
          contacts: [{ profile: { name: 'Radha' }, wa_id: '917524807719' }],
          messages: [
            { from: '917524807719', id: 'wamid.TXT', timestamp: '1', type: 'text', text: { body: 'Hello' } },
            { from: '917524807719', id: 'wamid.INT', timestamp: '2', type: 'interactive', interactive: { type: 'button_reply', button_reply: { id: 'btn_1', title: 'Pick me' } } }
          ]
        }
      }]
    }]
  };

  await signedPost(payload).expect(200);
  await flushWebhook();

  expect(mockMessages.find(m => m.meta_message_id === 'wamid.TXT').content).toBe('Hello');
  expect(mockMessages.find(m => m.meta_message_id === 'wamid.INT').content).toBe('Pick me');
});

// --- First-touch consent gate: ask before the bots ever reply ---
const textWebhook = (body = 'Hello', wamid = 'wamid.TEXT_FIRST') => ({
  object: 'whatsapp_business_account',
  entry: [{
    id: '9876543210',
    changes: [{
      field: 'messages',
      value: {
        messaging_product: 'whatsapp',
        metadata: { display_phone_number: '919211225865', phone_number_id: '1226269220564163' },
        contacts: [{ profile: { name: 'Radha' }, wa_id: '917524807719' }],
        messages: [{
          from: '917524807719', id: wamid, timestamp: '1760000000',
          type: 'text', text: { body }
        }]
      }
    }]
  }]
});

const templateSendPayloads = () => whatsappUtils.sendMessage.mock.calls
  .map(c => { try { return JSON.parse(c[2]); } catch { return null; } })
  .filter(p => p && p.type === 'template');

test('first message from unconsented contact sends consent template, suppresses bots', async () => {
  CampaignServices.getContactConsentStatus.mockResolvedValue({ opt_in: null });

  await signedPost(textWebhook()).expect(200);
  await flushWebhook();

  const sent = templateSendPayloads();
  expect(sent.length).toBe(1);
  expect(sent[0].to).toBe('917524807719');
  expect(sent[0].template.name).toBe('whatsapp_consent');
  expect(CampaignServices.recordInboundConsentAsk).toHaveBeenCalledWith(
    expect.objectContaining({
      mobile: '917524807719', template: 'whatsapp_consent',
      consentMessageId: 'wamid.CONSENT_SENT_1'
    })
  );
  expect(chatbotEngine.processMessage).not.toHaveBeenCalled();
});

test('first message from a contact with NO contact row also triggers consent', async () => {
  CampaignServices.getContactConsentStatus.mockResolvedValue(null);

  await signedPost(textWebhook('Hi, I want to book', 'wamid.TEXT_NOROW')).expect(200);
  await flushWebhook();

  expect(templateSendPayloads().length).toBe(1);
  expect(chatbotEngine.processMessage).not.toHaveBeenCalled();
});

test('opted-in contact skips the consent gate and reaches the bots', async () => {
  // baseline mock: opt_in = 1
  await signedPost(textWebhook()).expect(200);
  await flushWebhook();

  expect(templateSendPayloads().length).toBe(0);
  expect(CampaignServices.recordInboundConsentAsk).not.toHaveBeenCalled();
  expect(chatbotEngine.processMessage).toHaveBeenCalled();
});

test('pending consent ask suppresses bots silently — no resend', async () => {
  CampaignServices.getContactConsentStatus.mockResolvedValue({ opt_in: null });
  CampaignServices.getConsentAsk.mockResolvedValue({ state: 'ASKED', age_seconds: 60 });

  await signedPost(textWebhook('are you there?')).expect(200);
  await flushWebhook();

  expect(whatsappUtils.sendMessage).not.toHaveBeenCalled();
  expect(CampaignServices.recordInboundConsentAsk).not.toHaveBeenCalled();
  expect(chatbotEngine.processMessage).not.toHaveBeenCalled();
});

test('declined inbound consent lets the bots serve normally', async () => {
  CampaignServices.getContactConsentStatus.mockResolvedValue({ opt_in: null });
  CampaignServices.getConsentAsk.mockResolvedValue({ state: 'DECLINED', age_seconds: 3600 });

  await signedPost(textWebhook()).expect(200);
  await flushWebhook();

  expect(whatsappUtils.sendMessage).not.toHaveBeenCalled();
  expect(chatbotEngine.processMessage).toHaveBeenCalled();
});

test('missing consent table fails open — bots still answer', async () => {
  CampaignServices.getContactConsentStatus.mockResolvedValue({ opt_in: null });
  CampaignServices.getConsentAsk.mockResolvedValue({ state: 'TRACKING_UNAVAILABLE' });

  await signedPost(textWebhook()).expect(200);
  await flushWebhook();

  expect(whatsappUtils.sendMessage).not.toHaveBeenCalled();
  expect(chatbotEngine.processMessage).toHaveBeenCalled();
});

test('failed consent send records ASK_FAILED and fails open to the bots', async () => {
  CampaignServices.getContactConsentStatus.mockResolvedValue({ opt_in: null });
  whatsappUtils.sendMessage.mockResolvedValue('{"error":{"message":"no window"}}');

  await signedPost(textWebhook()).expect(200);
  await flushWebhook();

  expect(CampaignServices.recordConsentAskAttempt).toHaveBeenCalledWith(
    0, '917524807719', expect.anything()
  );
  expect(CampaignServices.recordInboundConsentAsk).not.toHaveBeenCalled();
  expect(chatbotEngine.processMessage).toHaveBeenCalled();
});
