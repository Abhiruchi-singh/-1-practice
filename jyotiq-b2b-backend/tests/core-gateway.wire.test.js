/** Wire level: the real app (raw-body capture, mount order, router) in front of the bookings feature. */
const crypto = require('crypto');
const request = require('supertest');

// Loading the whole app pulls in modules jest cannot parse (puppeteer is ESM); nothing here uses them.
jest.mock('puppeteer', () => ({}));
// These use `package` as a variable name, which babel-jest rejects as a reserved word.
jest.mock('../src/modules/subscription/subscription.service', () => ({}));
jest.mock('../src/modules/addon/addon.service', () => ({}));
jest.mock('../src/modules/payment/payment.service', () => ({}));

jest.mock('../src/modules/core-sso/core-sso.oidc', () => ({ assertEnabled: () => {}, verifyProvisionToken: async token => JSON.parse(token) }));
jest.mock('../src/modules/core-sso/core-sso.contacts', () => ({
  marketingAccountRow: async () => ({ pkUserId: 7, usCode: 'MKT-7', tenantId: 12 }),
  refuse: (statusCode, reason, message) => Object.assign(new Error(message), { statusCode, syncReason: reason }),
}));
jest.mock('../src/modules/entitlement/entitlement.service', () => ({
  getEffectiveEntitlements: async () => ({ entitlements: [{ accessType: 'MODULE', accessCode: 'BOOKINGS_MANAGEMENT', isEnabled: true }] }),
}));
const mockCatalog = { getOrderDetails: jest.fn(), updateOrderStatus: jest.fn() };
jest.mock('../src/modules/product-catalog/catalog.service', () => mockCatalog);
const mockSlot = { deleteResource: jest.fn() };
jest.mock('../src/modules/slot-management/slot.service', () => mockSlot);
const mockSlotRepo = { findResourceById: jest.fn() };
jest.mock('../src/modules/slot-management/slot.repository', () => mockSlotRepo);

const createApp = require('../src/app');

const BASE = '/api/auth/core/gateway/bookings';
const sha = text => crypto.createHash('sha256').update(text).digest('hex');
const token = claims => `Bearer ${JSON.stringify({ business_id: 'b1', actor: { member_id: 'm1', role: 'admin' }, feature: 'bookings', ...claims })}`;
let app;

beforeAll(() => { app = createApp(); });
beforeEach(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  mockCatalog.getOrderDetails.mockReset().mockResolvedValue({ id: 5, tenant_id: 12 });
  mockCatalog.updateOrderStatus.mockReset().mockResolvedValue({ id: 5, amount_paid: '50.00' });
  mockSlot.deleteResource.mockReset().mockResolvedValue(undefined);
  mockSlotRepo.findResourceById.mockReset().mockResolvedValue([[{ id: 7, tenant_id: 12 }]]);
});
afterEach(() => jest.restoreAllMocks());

test('signed JSON POST reaches the handler with the exact body bytes hashed', async () => {
  const text = '{"amountPaid": "50.00", "id": 999, "orderStatus": "COMPLETED"}';
  const res = await request(app).post(`${BASE}/orders/5/payment`).set('Content-Type', 'application/json')
    .set('Authorization', token({ method: 'POST', path: '/orders/5/payment', body_sha256: sha(text) })).send(text);
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ data: { id: 5, amount_paid: '50.00' } });
  expect(mockCatalog.getOrderDetails).toHaveBeenCalledWith(5, 12);
  expect(mockCatalog.updateOrderStatus).toHaveBeenCalledWith(5, { amountPaid: '50.00' }, expect.anything(), { source: 'core-gateway' });
});

test('a body that does not match the signed hash is 401 and never reaches the service', async () => {
  const res = await request(app).post(`${BASE}/orders/5/payment`).set('Content-Type', 'application/json')
    .set('Authorization', token({ method: 'POST', path: '/orders/5/payment', body_sha256: sha('{"amountPaid":"1"}') }))
    .send('{"amountPaid": "50.00"}');
  expect(res.status).toBe(401);
  expect(res.body.error).toBe('invalid_token');
  expect(mockCatalog.updateOrderStatus).not.toHaveBeenCalled();
});

test('a DELETE whose service returns nothing answers {"data": null}', async () => {
  const res = await request(app).delete(`${BASE}/resources/7`).set('Authorization', token({ method: 'DELETE', path: '/resources/7' }));
  expect(res.status).toBe(200);
  expect(res.text).toBe('{"data":null}');
  expect(mockSlot.deleteResource).toHaveBeenCalledWith({ resourceId: 7, tenantId: 12 });
});
