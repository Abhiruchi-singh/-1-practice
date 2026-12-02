const crypto = require('crypto');
let mockEnabled = true;
jest.mock('../src/modules/core-sso/core-sso.oidc', () => ({ assertEnabled: () => {}, verifyProvisionToken: async token => JSON.parse(token) }));
jest.mock('../src/modules/core-sso/core-sso.contacts', () => ({
  marketingAccountRow: async () => ({ pkUserId: 7, usCode: 'MKT-7', tenantId: 12 }),
  refuse: (statusCode, reason, message) => Object.assign(new Error(message), { statusCode, syncReason: reason }),
}));
jest.mock('../src/modules/entitlement/entitlement.service', () => ({
  getEffectiveEntitlements: async () => ({ entitlements: [{ accessType: 'MODULE', accessCode: 'BOOKINGS_MANAGEMENT', isEnabled: mockEnabled }] }),
}));
const gateway = require('../src/modules/core-gateway/gateway');
const AppError = require('../src/common/errors/app-error');

const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const actor = { member_id: 'm1', role: 'rm' };
function request(claims, { method = 'GET', raw } = {}) {
  return {
    method,
    headers: { authorization: `Bearer ${JSON.stringify(claims)}` },
    rawBody: raw === undefined ? undefined : Buffer.from(raw),
  };
}
const base = { business_id: 'b1', feature: 'bookings', method: 'GET', path: '/calendar', actor };
beforeEach(() => { mockEnabled = true; });

test('binds feature, method and path', async () => {
  const req = request({ ...base, path: '/orders' });
  await expect(gateway.authenticate(req, 'bookings', '/calendar')).rejects.toMatchObject({ statusCode: 401, syncReason: 'invalid_token' });
  await expect(gateway.authenticate(request(base), 'other', '/calendar')).rejects.toMatchObject({ statusCode: 401 });
  await expect(gateway.authenticate(request(base, { method: 'POST' }), 'bookings', '/calendar')).rejects.toMatchObject({ statusCode: 401 });
});

test('binds body', async () => {
  const claims = { ...base, method: 'POST', body_sha256: sha('{"a":1}') };
  await expect(gateway.authenticate(request(claims, { method: 'POST', raw: '{"a":2}' }), 'bookings', '/calendar'))
    .rejects.toMatchObject({ statusCode: 401, syncReason: 'invalid_token' });
  await expect(gateway.authenticate(request(claims, { method: 'POST', raw: '{"a":1}' }), 'bookings', '/calendar'))
    .resolves.toEqual({ businessId: 'b1', tenantId: 12, actor, marketingUserId: 7, marketingCode: 'MKT-7' });
});

test('a body without body_sha256 is refused; empty body hashes empty bytes', async () => {
  await expect(gateway.authenticate(request({ ...base, method: 'POST' }, { method: 'POST', raw: '{}' }), 'bookings', '/calendar'))
    .rejects.toMatchObject({ statusCode: 401 });
  await expect(gateway.authenticate(request({ ...base, body_sha256: sha('') }), 'bookings', '/calendar')).resolves.toMatchObject({ businessId: 'b1' });
  await expect(gateway.authenticate(request({ ...base, body_sha256: sha('x') }), 'bookings', '/calendar')).rejects.toMatchObject({ statusCode: 401 });
});

test('refuses missing bearer token and a token without business_id', async () => {
  await expect(gateway.authenticate({ method: 'GET', headers: {} }, 'bookings', '/calendar')).rejects.toMatchObject({ statusCode: 401 });
  const { business_id, ...rest } = base;
  await expect(gateway.authenticate(request(rest), 'bookings', '/calendar')).rejects.toMatchObject({ statusCode: 400 });
});

test('refuses a parsed body whose raw bytes were not captured', async () => {
  const claims = { ...base, method: 'POST' };
  const req = { ...request(claims, { method: 'POST' }), body: { a: 1 } };
  await expect(gateway.authenticate(req, 'bookings', '/calendar')).rejects.toMatchObject({ statusCode: 401, syncReason: 'invalid_token' });
  await expect(gateway.authenticate({ ...req, body: 'x' }, 'bookings', '/calendar')).rejects.toMatchObject({ statusCode: 401 });
  await expect(gateway.authenticate({ ...request(base), body: {} }, 'bookings', '/calendar')).resolves.toMatchObject({ businessId: 'b1' });
});

test('refuses an actor without member_id and a non-Bearer header', async () => {
  await expect(gateway.authenticate(request({ ...base, actor: { role: 'rm' } }), 'bookings', '/calendar')).rejects.toMatchObject({ statusCode: 400 });
  const req = { method: 'GET', headers: { authorization: `Basic ${JSON.stringify(base)}` } };
  await expect(gateway.authenticate(req, 'bookings', '/calendar')).rejects.toMatchObject({ statusCode: 401, syncReason: 'invalid_token' });
});

test('module gate', async () => {
  const ctx = await gateway.authenticate(request(base), 'bookings', '/calendar');
  await expect(gateway.requireModule(ctx, 'BOOKINGS_MANAGEMENT')).resolves.toBeUndefined();
  mockEnabled = false;
  await expect(gateway.requireModule(ctx, 'BOOKINGS_MANAGEMENT')).rejects.toMatchObject({ statusCode: 403, syncReason: 'not_in_plan' });
});

describe('normalize', () => {
  let spy;
  beforeEach(() => { spy = jest.spyOn(console, 'error').mockImplementation(() => {}); });
  afterEach(() => spy.mockRestore());
  test('maps error shapes', () => {
    expect(gateway.normalize({ message: 'x', status: 404 })).toEqual({ status: 404, error: 'not_found', message: 'x' });
    expect(gateway.normalize(new AppError('bad', 400))).toEqual({ status: 400, error: 'invalid_request', message: 'bad' });
    expect(gateway.normalize(Object.assign(new Error('t'), { statusCode: 401 }))).toMatchObject({ status: 401, error: 'invalid_token' });
    expect(gateway.normalize(Object.assign(new Error('p'), { statusCode: 403, syncReason: 'not_in_plan' }))).toMatchObject({ status: 403, error: 'not_in_plan' });
    expect(gateway.normalize(Object.assign(new Error('p'), { statusCode: 409, syncReason: 'weird' }))).toMatchObject({ status: 409, error: 'invalid_request' });
    expect(spy).not.toHaveBeenCalled();
  });
  test('unknown errors become 500 failed and are logged', () => {
    expect(gateway.normalize(new Error('boom'))).toEqual({ status: 500, error: 'failed', message: 'Request failed.' });
    expect(spy).toHaveBeenCalled();
  });
});
