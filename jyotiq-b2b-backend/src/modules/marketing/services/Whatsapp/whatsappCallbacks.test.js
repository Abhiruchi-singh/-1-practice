jest.mock('../../config/db', () => ({ query: jest.fn() }));
jest.mock('axios', () => ({ post: jest.fn() }));
jest.mock('dns', () => ({ promises: { lookup: jest.fn() } }));

const crypto = require('crypto');
const db = require('../../config/db');
const axios = require('axios');
const dns = require('dns').promises;
const callbacks = require('./whatsappCallbacks');

beforeEach(() => {
  jest.clearAllMocks();
  process.env.WA_CALLBACK_ALLOWED_HOSTS = 'callback.example.org';
});
afterAll(() => { delete process.env.WA_CALLBACK_ALLOWED_HOSTS; });

test('rejects a callback host resolving to a private address', async () => {
  dns.lookup.mockResolvedValue([{ address: '127.0.0.1', family: 4 }]);
  await expect(callbacks.registerCallback(2, 'https://callback.example.org/events')).rejects.toMatchObject({ statusCode: 400 });
  expect(db.query).not.toHaveBeenCalled();
});

test('signs queued callback deliveries and marks successful delivery', async () => {
  dns.lookup.mockResolvedValue([{ address: '93.184.216.34', family: 4 }]);
  db.query.mockResolvedValueOnce([[{ id: 8, tenant_id: 2, event_id: 'event-id', target: 'tenant', payload: { type: 'message.received', message: { messageId: 'abc' } } }]])
    .mockResolvedValueOnce([{ affectedRows: 1 }])
    .mockResolvedValueOnce([[{ callback_url: 'https://callback.example.org/events', signing_secret: 'test-secret' }]])
    .mockResolvedValueOnce([{ affectedRows: 1 }]);
  axios.post.mockResolvedValue({ status: 200 });
  await callbacks.dispatchPending();
  expect(db.query.mock.calls).toHaveLength(4);
  const [url, body, options] = axios.post.mock.calls[0];
  expect(url).toBe('https://callback.example.org/events');
  expect(JSON.parse(body)).toEqual({ eventId: 'event-id', type: 'message.received', message: { messageId: 'abc' } });
  const expected = crypto.createHmac('sha256', 'test-secret').update(`${options.headers['X-Grovit-Timestamp']}.${body}`).digest('hex');
  expect(options.headers['X-Grovit-Signature']).toBe(`sha256=${expected}`);
  expect(options.maxRedirects).toBe(0);
  expect(db.query.mock.calls[3][0]).toContain('delivered_at = NOW()');
});

test('pins the connection to the checked address for both lookup forms Node uses', async () => {
  dns.lookup.mockResolvedValue([{ address: '93.184.216.34', family: 4 }]);
  db.query.mockResolvedValueOnce([[{ id: 9, tenant_id: 2, event_id: 'event-id', target: 'tenant', payload: { type: 'message.status', message: {} } }]])
    .mockResolvedValueOnce([{ affectedRows: 1 }])
    .mockResolvedValueOnce([[{ callback_url: 'https://callback.example.org/events', signing_secret: 'test-secret' }]])
    .mockResolvedValueOnce([{ affectedRows: 1 }]);
  axios.post.mockResolvedValue({ status: 200 });
  await callbacks.dispatchPending();
  const { lookup } = axios.post.mock.calls[0][2].httpsAgent.options;
  // Node 20+ (autoSelectFamily) asks for every address and needs an array.
  const all = jest.fn();
  lookup('callback.example.org', { all: true }, all);
  expect(all).toHaveBeenCalledWith(null, [{ address: '93.184.216.34', family: 4 }]);
  const single = jest.fn();
  lookup('callback.example.org', {}, single);
  expect(single).toHaveBeenCalledWith(null, '93.184.216.34', 4);
});

describe('Core webhook destination', () => {
  beforeEach(() => {
    process.env.WA_CALLBACK_ALLOWED_HOSTS = 'core.example.org';
    process.env.CORE_WA_CALLBACK_URL = 'https://core.example.org/api/webhooks/grovit/whatsapp/';
    process.env.CORE_WA_CALLBACK_SECRET = 'core-shared-secret';
  });
  afterEach(() => {
    delete process.env.CORE_WA_CALLBACK_URL;
    delete process.env.CORE_WA_CALLBACK_SECRET;
  });

  test('only rows queued for a destination are picked up, so chatbot dedup claims are never sent', async () => {
    db.query.mockResolvedValueOnce([[]]);
    await callbacks.dispatchPending();
    expect(db.query.mock.calls[0][0]).toContain('target IS NOT NULL');
  });

  test('sends a Core-bound event to Core\'s URL signed with the shared secret, without a tenant callback lookup', async () => {
    dns.lookup.mockResolvedValue([{ address: '93.184.216.34', family: 4 }]);
    db.query.mockResolvedValueOnce([[{ id: 10, tenant_id: 47, event_id: 'event-id', target: 'core', payload: { type: 'message.received', tenantId: 47, message: { messageId: 'abc' } } }]])
      .mockResolvedValueOnce([{ affectedRows: 1 }])
      .mockResolvedValueOnce([{ affectedRows: 1 }]);
    axios.post.mockResolvedValue({ status: 200 });
    await callbacks.dispatchPending();
    expect(db.query.mock.calls.some(([sql]) => sql.includes('wa_api_callbacks'))).toBe(false);
    const [url, body, options] = axios.post.mock.calls[0];
    expect(url).toBe('https://core.example.org/api/webhooks/grovit/whatsapp/');
    expect(JSON.parse(body)).toEqual({ eventId: 'event-id', type: 'message.received', tenantId: 47, message: { messageId: 'abc' } });
    const expected = crypto.createHmac('sha256', 'core-shared-secret').update(`${options.headers['X-Grovit-Timestamp']}.${body}`).digest('hex');
    expect(options.headers['X-Grovit-Signature']).toBe(`sha256=${expected}`);
    expect(db.query.mock.calls[2][0]).toContain('delivered_at = NOW()');
  });

  test('a Core-bound event is retried later when Core\'s webhook is not configured', async () => {
    delete process.env.CORE_WA_CALLBACK_SECRET;
    db.query.mockResolvedValueOnce([[{ id: 11, tenant_id: 47, event_id: 'event-id', target: 'core', payload: { type: 'message.status', message: {} } }]])
      .mockResolvedValueOnce([{ affectedRows: 1 }])
      .mockResolvedValueOnce([{ affectedRows: 1 }]);
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    await callbacks.dispatchPending();
    expect(axios.post).not.toHaveBeenCalled();
    expect(db.query.mock.calls[2][0]).toContain('next_attempt_at');
    expect(error.mock.calls[0][1]).toMatchObject({ error: 'Core callback not configured' });
    error.mockRestore();
  });

  test('a tenant counts as linked only when Core\'s webhook is configured and its provisioning is enabled', async () => {
    db.query.mockResolvedValueOnce([[{ 1: 1 }]]);
    await expect(callbacks.isLinkedToCore(47)).resolves.toBe(true);
    expect(db.query.mock.calls[0]).toEqual(['SELECT 1 FROM core_business_provisioning WHERE tenant_id = ? AND enabled = 1 LIMIT 1', [47]]);
    db.query.mockResolvedValueOnce([[]]);
    await expect(callbacks.isLinkedToCore(48)).resolves.toBe(false);
    delete process.env.CORE_WA_CALLBACK_URL;
    db.query.mockClear();
    await expect(callbacks.isLinkedToCore(47)).resolves.toBe(false);
    expect(db.query).not.toHaveBeenCalled();
  });
});
