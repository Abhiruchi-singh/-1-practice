const express = require('express');
const request = require('supertest');
let mockEnabled = true;
jest.mock('../src/modules/core-sso/core-sso.oidc', () => ({ assertEnabled: () => {}, verifyProvisionToken: async token => JSON.parse(token) }));
jest.mock('../src/modules/core-sso/core-sso.contacts', () => ({
  marketingAccountRow: async () => ({ pkUserId: 7, usCode: 'MKT-7', tenantId: 12 }),
  refuse: (statusCode, reason, message) => Object.assign(new Error(message), { statusCode, syncReason: reason }),
}));
jest.mock('../src/modules/entitlement/entitlement.service', () => ({
  getEffectiveEntitlements: async () => ({ entitlements: [{ accessType: 'MODULE', accessCode: 'M', isEnabled: mockEnabled }] }),
}));
const { buildRouter } = require('../src/modules/core-gateway/gateway.routes');

const actor = { member_id: 'm1', role: 'rm' };
const token = claims => `Bearer ${JSON.stringify({ business_id: 'b1', actor, ...claims })}`;
const seen = {};
const registry = {
  demo: {
    module: 'M',
    routes: [
      ['GET', '/things/:id', async (ctx, req) => { seen.ctx = ctx; seen.params = req.params; return { id: req.params.id }; }],
      ['GET', '/boom', async () => { throw Object.assign(new Error('bad'), { status: 400 }); }],
      ['GET', '/', async () => ({ root: true })],
      ['DELETE', '/things/:id', async () => undefined],
    ],
  },
};
function app() {
  const a = express();
  a.use(express.json({ verify: (req, res, buf) => { req.rawBody = Buffer.from(buf); } }));
  a.use('/gw', buildRouter(registry));
  return a;
}
beforeEach(() => { mockEnabled = true; });

test('serves a route with params, ctx and no-store', async () => {
  const res = await request(app()).get('/gw/demo/things/7').set('Authorization', token({ feature: 'demo', method: 'GET', path: '/things/7' }));
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ data: { id: '7' } });
  expect(res.headers['cache-control']).toBe('no-store');
  expect(seen.params.id).toBe('7');
  expect(seen.ctx.tenantId).toBe(12);
});

test('token bound to the pattern rather than the concrete path is refused', async () => {
  const res = await request(app()).get('/gw/demo/things/7').set('Authorization', token({ feature: 'demo', method: 'GET', path: '/things/:id' }));
  expect(res.status).toBe(401);
  expect(res.body.error).toBe('invalid_token');
});

test('trailing slash is stripped and empty path is /', async () => {
  const a = app();
  expect((await request(a).get('/gw/demo/things/7/').set('Authorization', token({ feature: 'demo', method: 'GET', path: '/things/7' }))).status).toBe(200);
  expect((await request(a).get('/gw/demo').set('Authorization', token({ feature: 'demo', method: 'GET', path: '/' }))).body).toEqual({ data: { root: true } });
});

test('unknown feature or path is 404 without authenticating', async () => {
  const a = app();
  const r1 = await request(a).get('/gw/demo/nope');
  expect(r1.status).toBe(404);
  expect(r1.body.error).toBe('not_found');
  expect((await request(a).get('/gw/other/x')).status).toBe(404);
  expect((await request(a).post('/gw/demo/things/7')).status).toBe(404);
});

test('missing token is 401; module off is 403 not_in_plan', async () => {
  const a = app();
  expect((await request(a).get('/gw/demo/things/7')).status).toBe(401);
  mockEnabled = false;
  const res = await request(a).get('/gw/demo/things/7').set('Authorization', token({ feature: 'demo', method: 'GET', path: '/things/7' }));
  expect(res.status).toBe(403);
  expect(res.body.error).toBe('not_in_plan');
});

test('handler errors are normalized', async () => {
  const res = await request(app()).get('/gw/demo/boom').set('Authorization', token({ feature: 'demo', method: 'GET', path: '/boom' }));
  expect(res.status).toBe(400);
  expect(res.body).toEqual({ error: 'invalid_request', message: 'bad' });
});

test('manifest lists features with tenant enablement and needs no module', async () => {
  const auth = token({ feature: '_manifest', method: 'GET', path: '/' });
  const a = app();
  const expected = routes => ({ data: { features: [{ feature: 'demo', module: 'M', enabled: routes, routes: [
    { method: 'GET', path: '/things/:id' }, { method: 'GET', path: '/boom' }, { method: 'GET', path: '/' },
    { method: 'DELETE', path: '/things/:id' }] }] } });
  let res = await request(a).get('/gw/_manifest').set('Authorization', auth);
  expect(res.status).toBe(200);
  expect(res.body).toEqual(expected(true));
  mockEnabled = false;
  res = await request(a).get('/gw/_manifest').set('Authorization', auth);
  expect(res.body).toEqual(expected(false));
  expect((await request(a).get('/gw/_manifest')).status).toBe(401);
});

test('a handler returning undefined answers {"data": null}', async () => {
  const res = await request(app()).delete('/gw/demo/things/7').set('Authorization', token({ feature: 'demo', method: 'DELETE', path: '/things/7' }));
  expect(res.status).toBe(200);
  expect(res.text).toBe('{"data":null}');
});
