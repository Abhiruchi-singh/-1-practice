jest.mock('../../config/db', () => ({ query: jest.fn() }));
const db = require('../../config/db');
const { mirrorToLegacyConversation, resolveOwnerUserId } = require('./legacyConversationMirror');
const ChatbotServices = require('../chatbot/chatbotServices');

beforeEach(() => jest.clearAllMocks());

test('inbound mirror creates contact, inserts conversation and starts unread at 1', async () => {
  const calls = [];
  db.query.mockImplementation(async (sql, params) => {
    calls.push(sql);
    if (sql.includes('SELECT pk_contact_id FROM aks_user_contacts')) return [[]];
    if (sql.includes('INSERT INTO aks_user_contacts')) {
      expect(params[4]).toBe('hello there');           // last_conversation
      expect(params[5]).toBe(1);                        // unread_count starts at 1
      return [{ insertId: 77 }];
    }
    if (sql.includes('INSERT INTO aks_user_conversation')) return [{ affectedRows: 1 }];
    throw new Error(`Unexpected SQL: ${sql}`);
  });
  await mirrorToLegacyConversation({
    ownerUserId: 52, contact: '917524807719', message: 'hello there',
    metaMessageId: 'wamid.in1', sender: '2', messageType: 'text'
  });
  expect(calls.filter(s => s.includes('INSERT INTO aks_user_conversation'))).toHaveLength(1);
  // contact was just created with unread=1 — no separate bump needed
  expect(calls.some(s => s.includes('UPDATE aks_user_contacts'))).toBe(false);
});

test('inbound mirror on existing contact bumps unread only when the row lands', async () => {
  const calls = [];
  db.query.mockImplementation(async (sql, params) => {
    calls.push({ sql, params });
    if (sql.includes('SELECT pk_contact_id FROM aks_user_contacts')) return [[{ pk_contact_id: 77 }]];
    if (sql.includes('INSERT INTO aks_user_conversation')) return [{ affectedRows: 1 }];
    if (sql.includes('UPDATE aks_user_contacts')) return [{ affectedRows: 1 }];
    throw new Error(`Unexpected SQL: ${sql}`);
  });
  await mirrorToLegacyConversation({
    ownerUserId: 52, contact: '917524807719', message: 'hi',
    metaMessageId: 'wamid.in2', sender: '2', messageType: 'text'
  });
  const bump = calls.find(c => c.sql.includes('UPDATE aks_user_contacts'));
  expect(bump).toBeTruthy();
  expect(bump.params[1]).toBe(1);                       // +1 unread for inbound
  expect(bump.params[2]).toBe(77);
});

test('outbound mirror refreshes preview without touching unread', async () => {
  const calls = [];
  db.query.mockImplementation(async (sql, params) => {
    calls.push({ sql, params });
    if (sql.includes('SELECT pk_contact_id FROM aks_user_contacts')) return [[{ pk_contact_id: 77 }]];
    if (sql.includes('INSERT INTO aks_user_conversation')) return [{ affectedRows: 1 }];
    if (sql.includes('UPDATE aks_user_contacts')) return [{ affectedRows: 1 }];
    throw new Error(`Unexpected SQL: ${sql}`);
  });
  await mirrorToLegacyConversation({
    ownerUserId: 52, contact: '917524807719', message: 'reply text',
    metaMessageId: 'wamid.out1', sender: '1', messageType: 'text'
  });
  const bump = calls.find(c => c.sql.includes('UPDATE aks_user_contacts'));
  expect(bump.params[1]).toBe(0);                       // no unread bump for outbound
});

test('duplicate delivery does not double-count unread', async () => {
  const calls = [];
  db.query.mockImplementation(async (sql, params) => {
    calls.push(sql);
    if (sql.includes('SELECT pk_contact_id FROM aks_user_contacts')) return [[{ pk_contact_id: 77 }]];
    if (sql.includes('INSERT INTO aks_user_conversation')) return [{ affectedRows: 0 }]; // NOT EXISTS hit
    if (sql.includes('UPDATE aks_user_contacts')) return [{ affectedRows: 1 }];
    throw new Error(`Unexpected SQL: ${sql}`);
  });
  await mirrorToLegacyConversation({
    ownerUserId: 52, contact: '917524807719', message: 'hi',
    metaMessageId: 'wamid.dup', sender: '2', messageType: 'text'
  });
  expect(calls.some(s => s.includes('UPDATE aks_user_contacts'))).toBe(false);
});

test('resolveOwnerUserId handles us_code, pk and phone_no_id forms', async () => {
  db.query.mockImplementation(async (sql, params) => {
    if (sql.includes('FROM aks_user_login')) {
      return params[0] === 'A1035' || params[1] === 52 ? [[{ pk_user_id: 52 }]] : [[]];
    }
    if (sql.includes('FROM aks_whatsapp_credentials')) return [[{ pk_user_id: 52 }]];
    throw new Error(`Unexpected SQL: ${sql}`);
  });
  expect(await resolveOwnerUserId('A1035')).toBe(52);   // us_code
  expect(await resolveOwnerUserId(52)).toBe(52);        // pk_user_id
  expect(await resolveOwnerUserId('1226269220564163')).toBe(52); // phone_no_id fallback
});

test('session window opens when a recent inbound exists even if SP misses it', async () => {
  db.query.mockImplementation(async (sql, params) => {
    if (sql.includes('sp_chatbot_get_session_window')) return [[[]]];      // SP: no session
    if (sql.includes('FROM aks_user_conversation')) return [[{ last_inbound: new Date() }]];
    throw new Error(`Unexpected SQL: ${sql}`);
  });
  const session = await ChatbotServices.getSessionWindow('1226269220564163', 'A1035', '917524807719');
  expect(session.is_window_open).toBe(1);
  expect(session.must_send_template).toBe(0);
  expect(session.seconds_left_to_expire).toBeGreaterThan(23 * 3600);
});

test('session stays closed when no inbound exists in 24h', async () => {
  db.query.mockImplementation(async (sql) => {
    if (sql.includes('sp_chatbot_get_session_window')) return [[[]]];
    if (sql.includes('FROM aks_user_conversation')) return [[{ last_inbound: null }]];
    throw new Error(`Unexpected SQL: ${sql}`);
  });
  const session = await ChatbotServices.getSessionWindow('1226269220564163', 'A1035', '917524807719');
  expect(session).toBeNull();
});

test('an open SP session is returned untouched (no fallback queries)', async () => {
  const spSession = { is_expired: 0, is_window_open: 1, seconds_left_to_expire: 100 };
  db.query.mockImplementation(async (sql) => {
    if (sql.includes('sp_chatbot_get_session_window')) return [[[spSession]]];
    throw new Error(`Unexpected SQL: ${sql}`);
  });
  const session = await ChatbotServices.getSessionWindow('1226269220564163', 'A1035', '917524807719');
  expect(session).toBe(spSession);
});

test('conversation fetch resets the contact unread badge', async () => {
  const calls = [];
  db.query.mockImplementation(async (sql, params) => {
    calls.push({ sql, params });
    if (sql.includes('sp_anlook_get_whatsapp_conversation_v1')) return [[[{ message_id: 1 }]]];
    if (sql.includes('UPDATE aks_user_contacts')) return [{ affectedRows: 1 }];
    throw new Error(`Unexpected SQL: ${sql}`);
  });
  const WhatsappServices = require('./whatsappServices');
  const rows = await WhatsappServices.getWhatsappConversationV1('A1035', '917524807719', 1, 20);
  expect(rows).toHaveLength(1);
  const reset = calls.find(c => c.sql.includes('UPDATE aks_user_contacts'));
  expect(reset).toBeTruthy();
  expect(reset.sql).toContain('unread_count = 0');
});
