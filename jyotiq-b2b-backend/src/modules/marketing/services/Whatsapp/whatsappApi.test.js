jest.mock('../../config/db', () => ({ query: jest.fn() }));
jest.mock('axios', () => ({ post: jest.fn(), get: jest.fn() }));

const db = require('../../config/db');
const axios = require('axios');
const api = require('./whatsappApi');

beforeEach(() => {
  jest.clearAllMocks();
});

test('fetches named templates directly from the tenant-owned Meta business account without returning credentials', async () => {
  db.query.mockImplementation(async (sql, params) => {
    if (sql.includes('FROM tenants')) return [[{ prmoto_id: 'MERCHANT-1' }]];
    if (sql.includes('FROM aks_whatsapp_credentials')) {
      expect(params).toEqual(['MERCHANT-1', '1226269220564163']);
      expect(sql).toContain('JOIN aks_user_login u ON u.pk_user_id = c.fk_user_id');
      expect(sql).toContain('u.us_code = ?');
      return [[{ phone_no_id: '1226269220564163', business_acc_id: '9876543210', token: 'private-token' }]];
    }
    throw new Error(`Unexpected SQL: ${sql}`);
  });
  axios.get.mockResolvedValue({ data: { data: [{ id: 'template-1', name: 'whatsapp_consent', language: 'hi', status: 'APPROVED', components: [] }], paging: { cursors: { after: 'cursor-1' }, next: 'https://graph.facebook.com/next?access_token=secret' } } });
  const result = await api.listTemplates(2, { phoneNumberId: '1226269220564163', name: 'whatsapp_consent' });
  expect(axios.get).toHaveBeenCalledWith(expect.stringContaining('/9876543210/message_templates'), expect.objectContaining({
    headers: { Authorization: 'Bearer private-token' }, params: expect.objectContaining({ name: 'whatsapp_consent' }), timeout: 15000
  }));
  expect(result).toEqual({ templates: [{ id: 'template-1', name: 'whatsapp_consent', language: 'hi', status: 'APPROVED', components: [] }], nextCursor: 'cursor-1' });
  expect(JSON.stringify(result)).not.toContain('private-token');
  expect(JSON.stringify(result)).not.toContain('access_token');
});

test('sends using only credentials assigned to the tenant and returns the Meta message ID', async () => {
  db.query.mockImplementation(async (sql) => {
    if (sql.includes('FROM tenants')) return [[{ prmoto_id: 'MERCHANT-1' }]];
    if (sql.includes('FROM aks_whatsapp_credentials')) return [[{ userid: 'MERCHANT-1', phone_no_id: '12345', token: 'private-token' }]];
    if (sql.includes('aks_user_contacts')) return [[]];
    if (sql.includes('INSERT INTO wa_api_conversations')) return [{ insertId: 9 }];
    if (sql.includes('FROM wa_api_conversations')) return [[{ uuid: 'conversation-uuid' }]];
    if (sql.includes('INSERT INTO wa_api_messages') || sql.includes('UPDATE wa_api_messages')) return [{ affectedRows: 1 }];
    throw new Error(`Unexpected SQL: ${sql}`);
  });
  axios.post.mockResolvedValue({ data: { messages: [{ id: 'wamid.test' }] } });
  const result = await api.sendMessage(2, { phoneNumberId: '12345', contact: '155512345567', message: 'Hi' });
  expect(result.metaMessageId).toBe('wamid.test');
  expect(result.conversationId).toBe('conversation-uuid');
  expect(axios.post).toHaveBeenCalledWith(expect.stringContaining('/12345/messages'), expect.objectContaining({ to: '155512345567' }), expect.objectContaining({ headers: { Authorization: 'Bearer private-token' }, timeout: 15000 }));
});

test('sends an approved template through the tenant-owned Meta phone ID and tracks its ID', async () => {
  db.query.mockImplementation(async (sql, params) => {
    if (sql.includes('FROM tenants')) return [[{ prmoto_id: 'MERCHANT-1' }]];
    if (sql.includes('FROM aks_whatsapp_credentials')) {
      expect(params).toEqual(['MERCHANT-1', '1226269220564163']);
      return [[{ userid: 'MERCHANT-1', phone_no_id: '1226269220564163', token: 'private-token' }]];
    }
    if (sql.includes('aks_user_contacts')) return [[]];
    if (sql.includes('INSERT INTO wa_api_conversations')) return [{ insertId: 9 }];
    if (sql.includes('FROM wa_api_conversations')) return [[{ uuid: 'conversation-uuid' }]];
    if (sql.includes('INSERT INTO wa_api_messages')) {
      expect(params).toContain('template');
      expect(params).toContain('whatsapp_consent');
      return [{ affectedRows: 1 }];
    }
    if (sql.includes('UPDATE wa_api_messages')) return [{ affectedRows: 1 }];
    throw new Error(`Unexpected SQL: ${sql}`);
  });
  axios.post.mockResolvedValue({ data: { messages: [{ id: 'wamid.template' }] } });
  const result = await api.sendTemplate(2, {
    phoneNumberId: '1226269220564163', contact: '917524807719', templateName: 'whatsapp_consent', languageCode: 'en_US'
  });
  expect(result).toEqual(expect.objectContaining({ metaMessageId: 'wamid.template', status: 'accepted' }));
  expect(axios.post).toHaveBeenCalledWith(expect.stringContaining('/1226269220564163/messages'), expect.objectContaining({
    to: '917524807719', type: 'template', template: { name: 'whatsapp_consent', language: { code: 'en_US' } }
  }), expect.objectContaining({ headers: { Authorization: 'Bearer private-token' } }));
});

test('resolves a formatted sender number within the tenant and sends with its Meta phone ID', async () => {
  db.query.mockImplementation(async (sql, params) => {
    if (sql.includes('FROM tenants')) return [[{ prmoto_id: 'MERCHANT-1' }]];
    if (sql.includes('FROM aks_whatsapp_credentials')) {
      expect(sql).toContain('c.phone_no = ?');
      expect(params).toEqual(['MERCHANT-1', '919211225865']);
      return [[{ phone_no_id: '1226269220564163', token: 'private-token' }]];
    }
    if (sql.includes('aks_user_contacts')) return [[]];
    if (sql.includes('INSERT INTO wa_api_conversations')) {
      expect(params).toContain('1226269220564163');
      return [{ insertId: 9 }];
    }
    if (sql.includes('FROM wa_api_conversations')) return [[{ uuid: 'conversation-uuid' }]];
    if (sql.includes('INSERT INTO wa_api_messages') || sql.includes('UPDATE wa_api_messages')) return [{ affectedRows: 1 }];
    throw new Error(`Unexpected SQL: ${sql}`);
  });
  axios.post.mockResolvedValue({ data: { messages: [{ id: 'wamid.new' }] } });
  const result = await api.sendTemplate(2, {
    senderPhoneNumber: '+91 92112 25865', contact: '917524807719', templateName: 'whatsapp_consent', languageCode: 'en', bodyParams: ['Customer']
  });
  expect(result.metaMessageId).toBe('wamid.new');
  expect(axios.post).toHaveBeenCalledWith(expect.stringContaining('/1226269220564163/messages'), expect.objectContaining({
    to: '917524807719', type: 'template', template: { name: 'whatsapp_consent', language: { code: 'en' }, components: [{ type: 'body', parameters: [{ type: 'text', text: 'Customer' }] }] }
  }), expect.objectContaining({ headers: { Authorization: 'Bearer private-token' } }));
});

test('lists templates using the sender display number instead of the Meta phone ID', async () => {
  db.query.mockImplementation(async (sql, params) => {
    if (sql.includes('FROM tenants')) return [[{ prmoto_id: 'MERCHANT-1' }]];
    if (sql.includes('FROM aks_whatsapp_credentials')) {
      expect(sql).toContain('c.phone_no = ?');
      expect(params).toEqual(['MERCHANT-1', '919211225865']);
      return [[{ phone_no_id: '1226269220564163', business_acc_id: '9876543210', token: 'private-token' }]];
    }
    throw new Error(`Unexpected SQL: ${sql}`);
  });
  axios.get.mockResolvedValue({ data: { data: [{ name: 'whatsapp_consent', language: 'en', status: 'APPROVED' }] } });
  const result = await api.listTemplates(2, { senderPhoneNumber: '+91 92112 25865', name: 'whatsapp_consent' });
  expect(result.templates[0].name).toBe('whatsapp_consent');
  expect(axios.get).toHaveBeenCalledWith(expect.stringContaining('/9876543210/message_templates'), expect.objectContaining({ headers: { Authorization: 'Bearer private-token' } }));
});

test('sends text with a sender display number using the resolved Meta phone ID', async () => {
  db.query.mockImplementation(async (sql) => {
    if (sql.includes('FROM tenants')) return [[{ prmoto_id: 'MERCHANT-1' }]];
    if (sql.includes('FROM aks_whatsapp_credentials')) return [[{ phone_no_id: '1226269220564163', token: 'private-token' }]];
    if (sql.includes('aks_user_contacts')) return [[]];
    if (sql.includes('INSERT INTO wa_api_conversations')) return [{ insertId: 9 }];
    if (sql.includes('FROM wa_api_conversations')) return [[{ uuid: 'conversation-uuid' }]];
    if (sql.includes('INSERT INTO wa_api_messages') || sql.includes('UPDATE wa_api_messages')) return [{ affectedRows: 1 }];
    throw new Error(`Unexpected SQL: ${sql}`);
  });
  axios.post.mockResolvedValue({ data: { messages: [{ id: 'wamid.text' }] } });
  const result = await api.sendMessage(2, { senderPhoneNumber: '+91 92112 25865', contact: '917524807719', message: 'Hello' });
  expect(result.metaMessageId).toBe('wamid.text');
  expect(axios.post).toHaveBeenCalledWith(expect.stringContaining('/1226269220564163/messages'), expect.objectContaining({ type: 'text', to: '917524807719' }), expect.any(Object));
});

test('rejects both selectors or an invalid sender number before accessing credentials', async () => {
  await expect(api.sendTemplate(2, { phoneNumberId: '1226269220564163', senderPhoneNumber: '+91 92112 25865', contact: '917524807719', templateName: 'whatsapp_consent', languageCode: 'en' })).rejects.toMatchObject({ statusCode: 400 });
  await expect(api.sendTemplate(2, { senderPhoneNumber: '+91 00000 00000', contact: '917524807719', templateName: 'whatsapp_consent', languageCode: 'en' })).rejects.toMatchObject({ statusCode: 400 });
  expect(db.query).not.toHaveBeenCalled();
  expect(axios.post).not.toHaveBeenCalled();
});

test('rejects a sender number not owned by this tenant without sending', async () => {
  db.query.mockImplementation(async sql => sql.includes('FROM tenants') ? [[{ prmoto_id: 'MERCHANT-1' }]] : [[]]);
  await expect(api.sendTemplate(2, { senderPhoneNumber: '+91 92112 25865', contact: '917524807719', templateName: 'whatsapp_consent', languageCode: 'en' })).rejects.toMatchObject({ statusCode: 403 });
  expect(axios.post).not.toHaveBeenCalled();
});

test('rejects malformed template parameters without looking up a token or sending', async () => {
  await expect(api.sendTemplate(2, {
    phoneNumberId: '1226269220564163', contact: '917524807719', templateName: 'whatsapp_consent', languageCode: 'en_US', bodyParams: [{}]
  })).rejects.toMatchObject({ statusCode: 400 });
  expect(db.query).not.toHaveBeenCalled();
  expect(axios.post).not.toHaveBeenCalled();
});

test('rejects a phone number that is not assigned to the tenant without sending', async () => {
  db.query.mockImplementation(async (sql) => sql.includes('FROM tenants') ? [[{ prmoto_id: 'MERCHANT-1' }]] : [[]]);
  await expect(api.sendMessage(2, { phoneNumberId: '99999', contact: '155512345567', message: 'Hi' })).rejects.toMatchObject({ statusCode: 403 });
  expect(axios.post).not.toHaveBeenCalled();
});

test('records status by Meta ID and phone number only when status advances', async () => {
  db.query.mockResolvedValueOnce([{ affectedRows: 1 }]).mockResolvedValueOnce([[{ id: 5, tenant_id: 2, uuid: 'message-uuid', conversation_uuid: 'conversation-uuid', status: 'read' }]]).mockResolvedValueOnce([{ affectedRows: 1 }]);
  const result = await api.recordStatus('12345', { id: 'wamid.test', status: 'read', timestamp: '1760000000' });
  expect(result.status).toBe('read');
  expect(db.query.mock.calls[0][1]).toEqual(expect.arrayContaining(['wamid.test', '12345']));
});

describe('where a status event is queued', () => {
  const statusQueries = (linked, onDelivery) => async (sql, params) => {
    if (sql.startsWith('UPDATE wa_api_messages')) return [{ affectedRows: 1 }];
    if (sql.includes('FROM wa_api_messages')) return [[{ id: 5, tenant_id: 47, uuid: 'message-uuid', contact: '919811111111', conversation_uuid: 'conversation-uuid', status: 'read' }]];
    if (sql.includes('FROM core_business_provisioning')) {
      expect(params).toEqual([47]);
      return [linked ? [{ 1: 1 }] : []];
    }
    if (sql.includes('INSERT IGNORE INTO wa_api_deliveries')) return onDelivery(sql, params);
    if (sql.startsWith('UPDATE aks_user_conversation')) return [{ affectedRows: 1 }];
    throw new Error(`Unexpected SQL: ${sql}`);
  };

  beforeEach(() => {
    process.env.CORE_WA_CALLBACK_URL = 'https://core.example.org/api/webhooks/grovit/whatsapp/';
    process.env.CORE_WA_CALLBACK_SECRET = 'core-shared-secret';
  });
  afterEach(() => {
    delete process.env.CORE_WA_CALLBACK_URL;
    delete process.env.CORE_WA_CALLBACK_SECRET;
  });

  test('a tenant linked to a Core Business is queued for Core, with its tenant id in the event', async () => {
    const delivery = jest.fn(async () => [{ affectedRows: 1 }]);
    db.query.mockImplementation(statusQueries(true, delivery));
    await api.recordStatus('12345', { id: 'wamid.test', status: 'read', timestamp: '1760000000' });
    expect(delivery).toHaveBeenCalledTimes(1);
    const [sql, params] = delivery.mock.calls[0];
    expect(sql).not.toContain('wa_api_callbacks');
    expect(params[0]).toBe(47);
    expect(params[3]).toBe('core');
    expect(JSON.parse(params[2])).toMatchObject({ type: 'message.status', tenantId: 47, message: { phoneNumberId: '12345', status: 'read' } });
  });

  test('a tenant not linked to Core is queued only for its own registered callback', async () => {
    const delivery = jest.fn(async () => [{ affectedRows: 0 }]);
    db.query.mockImplementation(statusQueries(false, delivery));
    await api.recordStatus('12345', { id: 'wamid.test', status: 'read', timestamp: '1760000000' });
    const [sql, params] = delivery.mock.calls[0];
    expect(sql).toContain('FROM wa_api_callbacks WHERE tenant_id = ?');
    expect(params).toEqual([47, expect.any(String), expect.any(String), 'tenant', 47]);
  });

  test('without Core webhook settings even a linked tenant uses its own callback, with no extra lookup', async () => {
    delete process.env.CORE_WA_CALLBACK_SECRET;
    const delivery = jest.fn(async () => [{ affectedRows: 0 }]);
    db.query.mockImplementation(statusQueries(true, delivery));
    await api.recordStatus('12345', { id: 'wamid.test', status: 'read', timestamp: '1760000000' });
    expect(db.query.mock.calls.some(([sql]) => sql.includes('core_business_provisioning'))).toBe(false);
    expect(delivery.mock.calls[0][1][3]).toBe('tenant');
  });
});

test('does not attribute a new inbound message to a specific sent message without Meta context', async () => {
  db.query.mockImplementation(async (sql) => {
    if (sql.includes('FROM aks_whatsapp_credentials')) return [[{ userid: 'MERCHANT-1' }]];
    if (sql.includes('FROM tenants')) return [[{ id: 2 }]];
    if (sql.includes('INSERT INTO wa_api_conversations')) return [{ insertId: 9 }];
    if (sql.includes('FROM wa_api_conversations')) return [[{ uuid: 'conversation-uuid' }]];
    if (sql.includes('INSERT IGNORE INTO wa_api_messages')) return [{ affectedRows: 1 }];
    if (sql.includes('FROM wa_api_messages')) return [[{ id: 5, tenant_id: 2, uuid: 'incoming-uuid', conversation_uuid: 'conversation-uuid', reply_to_meta_message_id: null }]];
    if (sql.includes('INSERT IGNORE INTO wa_api_deliveries')) return [{ affectedRows: 1 }];
    throw new Error(`Unexpected SQL: ${sql}`);
  });
  const result = await api.recordInbound('12345', { id: 'wamid.in', from: '155512345567', type: 'text', text: { body: 'Hello' } });
  expect(result.reply_to_meta_message_id).toBeNull();
});

test('records a template button tap with its text and payload as content', async () => {
  db.query.mockImplementation(async (sql, params) => {
    if (sql.includes('FROM aks_whatsapp_credentials')) return [[{ userid: 'MERCHANT-1' }]];
    if (sql.includes('FROM tenants')) return [[{ id: 2 }]];
    if (sql.includes('INSERT INTO wa_api_conversations')) return [{ insertId: 9 }];
    if (sql.includes('FROM wa_api_conversations')) return [[{ uuid: 'conversation-uuid' }]];
    if (sql.includes('INSERT IGNORE INTO wa_api_messages')) {
      expect(params).toContain('{"text":"Yes, I Consent","payload":"Yes, I Consent"}');
      return [{ affectedRows: 1 }];
    }
    if (sql.includes('FROM wa_api_messages')) return [[{ id: 5, tenant_id: 2, uuid: 'incoming-uuid', conversation_uuid: 'conversation-uuid', reply_to_meta_message_id: 'wamid.template' }]];
    if (sql.includes('INSERT IGNORE INTO wa_api_deliveries')) {
      expect(JSON.parse(params[2]).message.content).toEqual({ text: 'Yes, I Consent', payload: 'Yes, I Consent' });
      return [{ affectedRows: 1 }];
    }
    throw new Error(`Unexpected SQL: ${sql}`);
  });
  const result = await api.recordInbound('12345', {
    id: 'wamid.btn', from: '155512345567', type: 'button',
    button: { text: 'Yes, I Consent', payload: 'Yes, I Consent' },
    context: { id: 'wamid.template' }
  });
  expect(result.reply_to_meta_message_id).toBe('wamid.template');
});

test('returns direct replies separately from other new conversation messages', async () => {
  db.query.mockResolvedValueOnce([[{ messageId: 'local-id', metaMessageId: 'wamid.sent', conversationId: 'thread-id', direction: 'outbound' }]])
    .mockResolvedValueOnce([[
      { messageId: 'reply-id', replyToMetaMessageId: 'wamid.sent' },
      { messageId: 'other-id', replyToMetaMessageId: null }
    ]]);
  const result = await api.getReplies(2, 'local-id');
  expect(result.directReplies).toEqual([{ messageId: 'reply-id', replyToMetaMessageId: 'wamid.sent' }]);
  expect(result.conversationMessages).toHaveLength(2);
  expect(db.query.mock.calls[1][1]).toEqual(['thread-id', 2, 'local-id', 2, 'inbound', 51, 0]);
});

test('leaves a timed-out send pending instead of marking an unknown outcome failed', async () => {
  db.query.mockImplementation(async (sql) => {
    if (sql.includes('FROM tenants')) return [[{ prmoto_id: 'MERCHANT-1' }]];
    if (sql.includes('FROM aks_whatsapp_credentials')) return [[{ userid: 'MERCHANT-1', phone_no_id: '12345', token: 'private-token' }]];
    if (sql.includes('aks_user_contacts')) return [[]];
    if (sql.includes('INSERT INTO wa_api_conversations')) return [{ insertId: 9 }];
    if (sql.includes('FROM wa_api_conversations')) return [[{ uuid: 'thread-id' }]];
    if (sql.includes('INSERT INTO wa_api_messages')) return [{ affectedRows: 1 }];
    throw new Error(`Unexpected SQL: ${sql}`);
  });
  axios.post.mockRejectedValue(new Error('timeout'));
  await expect(api.sendMessage(2, { phoneNumberId: '12345', contact: '15551234567', message: 'Hi' })).rejects.toMatchObject({ statusCode: 502 });
  expect(db.query.mock.calls.some(([sql]) => sql.includes('UPDATE wa_api_messages'))).toBe(false);
});

test('rejects a send to an opted-out contact before calling Meta', async () => {
  db.query.mockImplementation(async (sql) => {
    if (sql.includes('FROM tenants')) return [[{ prmoto_id: 'MERCHANT-1' }]];
    if (sql.includes('FROM aks_whatsapp_credentials')) return [[{ phone_no_id: '12345', token: 'private-token' }]];
    if (sql.includes('aks_user_contacts')) return [[{ 1: 1 }]];
    return [[]];
  });
  await expect(api.sendMessage(2, { phoneNumberId: '12345', contact: '155512345567', message: 'Hi' }))
    .rejects.toMatchObject({ statusCode: 403, message: expect.stringContaining('opted out') });
  expect(axios.post).not.toHaveBeenCalled();
  expect(db.query.mock.calls.some(([sql]) => sql.includes('INSERT INTO wa_api_messages'))).toBe(false);
});

test('sends when the opt-in audit columns do not exist yet (migrations-011 not applied)', async () => {
  db.query.mockImplementation(async (sql) => {
    if (sql.includes('FROM tenants')) return [[{ prmoto_id: 'MERCHANT-1' }]];
    if (sql.includes('FROM aks_whatsapp_credentials')) return [[{ phone_no_id: '12345', token: 'private-token' }]];
    if (sql.includes('aks_user_contacts')) {
      const err = new Error("Unknown column 'c.opt_in'");
      err.code = 'ER_BAD_FIELD_ERROR';
      throw err;
    }
    if (sql.includes('INSERT INTO wa_api_conversations')) return [{ insertId: 9 }];
    if (sql.includes('FROM wa_api_conversations')) return [[{ uuid: 'conversation-uuid' }]];
    if (sql.includes('INSERT INTO wa_api_messages') || sql.includes('UPDATE wa_api_messages')) return [{ affectedRows: 1 }];
    throw new Error(`Unexpected SQL: ${sql}`);
  });
  axios.post.mockResolvedValue({ data: { messages: [{ id: 'wamid.nocols' }] } });
  const result = await api.sendMessage(2, { phoneNumberId: '12345', contact: '155512345567', message: 'Hi' });
  expect(result.metaMessageId).toBe('wamid.nocols');
});
