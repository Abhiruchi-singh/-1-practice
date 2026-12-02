const crypto = require('crypto');
const express = require('express');
const request = require('supertest');

jest.mock('../auth/auth.service', () => ({ verifyAccessToken: jest.fn() }));
jest.mock('../rbac/rbac.repository', () => ({ getTenantUserByUserId: jest.fn() }));
jest.mock('./services/chatbot/whatsappWebhook', () => ({ handleWebhook: (req, res) => res.status(200).json({ verified: req.metaVerified }) }));
jest.mock('./services/Whatsapp/whatsappApi', () => ({ recordStatus: jest.fn(), recordInbound: jest.fn(), sendTemplate: jest.fn(), listTemplates: jest.fn(), getMessagingLimit: jest.fn() }));

const api = require('./services/Whatsapp/whatsappApi');
const authService = require('../auth/auth.service');
const rbacRepository = require('../rbac/rbac.repository');
const { errorMiddleware } = require('../../middlewares/error.middleware');
const router = require('./whatsapp-api.routes');

const app = express();
app.use(express.json({ verify: (req, res, body) => { req.rawBody = Buffer.from(body); } }));
app.use('/api/whatsapp', router);
app.use(errorMiddleware);

beforeEach(() => {
  jest.clearAllMocks();
  process.env.META_APP_SECRET = 'test-app-secret';
  authService.verifyAccessToken.mockResolvedValue({ userId: 7 });
  rbacRepository.getTenantUserByUserId.mockResolvedValue({ membership_status: 'ACTIVE' });
});
afterAll(() => { delete process.env.META_APP_SECRET; });

test('rejects a send without a Bearer token before calling the send service', async () => {
  await request(app).post('/api/whatsapp/2/templates').send({ templateName: 'whatsapp_consent' }).expect(401);
  expect(api.sendTemplate).not.toHaveBeenCalled();
});

test('rejects a send for a tenant where the authenticated user is not active', async () => {
  rbacRepository.getTenantUserByUserId.mockResolvedValue(null);
  await request(app).post('/api/whatsapp/2/templates').set('Authorization', 'Bearer test-jwt').send({ templateName: 'whatsapp_consent' }).expect(403);
  expect(rbacRepository.getTenantUserByUserId).toHaveBeenCalledWith(2, 7);
  expect(api.sendTemplate).not.toHaveBeenCalled();
});

test('exposes tenant-scoped Meta template listing', async () => {
  api.listTemplates.mockResolvedValue({ templates: [{ name: 'whatsapp_consent', language: 'hi', status: 'APPROVED' }], nextCursor: null });
  const response = await request(app).get('/api/whatsapp/2/templates?phoneNumberId=1226269220564163&name=whatsapp_consent').set('Authorization', 'Bearer test-jwt').expect(200);
  expect(api.listTemplates).toHaveBeenCalledWith(2, { phoneNumberId: '1226269220564163', name: 'whatsapp_consent' });
  expect(response.body.data.templates[0].name).toBe('whatsapp_consent');
});

test('rejects messaging limit request without Bearer token', async () => {
  await request(app).get('/api/whatsapp/2/messaging-limit?phoneNumberId=1226269220564163').expect(401);
  expect(api.getMessagingLimit).not.toHaveBeenCalled();
});

test('rejects messaging limit request when user is not active member of tenant', async () => {
  rbacRepository.getTenantUserByUserId.mockResolvedValueOnce(null);
  await request(app).get('/api/whatsapp/2/messaging-limit?phoneNumberId=1226269220564163').set('Authorization', 'Bearer test-jwt').expect(403);
  expect(api.getMessagingLimit).not.toHaveBeenCalled();
});

test('exposes tenant-scoped messaging limit retrieval', async () => {
  api.getMessagingLimit.mockResolvedValue({
    status: 'SUCCESS',
    tier: 'TIER_1K',
    rawLimit: 'TIER_1K',
    dailyLimit: 1000,
    isUnlimited: false,
    usedRecipients: 100,
    remainingAllowance: 900,
    phoneNumberId: '1226269220564163',
    windowHours: 24,
    wabaId: '1234567890'
  });

  const response = await request(app)
    .get('/api/whatsapp/2/messaging-limit?phoneNumberId=1226269220564163')
    .set('Authorization', 'Bearer test-jwt')
    .expect(200);

  expect(api.getMessagingLimit).toHaveBeenCalledWith(2, { phoneNumberId: '1226269220564163' });
  expect(response.body.responseCode).toBe('00');
  expect(response.body.data.rawLimit).toBe('TIER_1K');
  expect(response.body.data.dailyLimit).toBe(1000);
  expect(response.body.data.isUnlimited).toBe(false);
  expect(response.body.data.usedRecipients).toBe(100);
  expect(response.body.data.remainingAllowance).toBe(900);
});

test('returns unambiguous error response (not responseCode 00) when Meta fails', async () => {
  const AppError = require('../../common/errors/app-error');
  api.getMessagingLimit.mockRejectedValueOnce(new AppError('Meta WhatsApp service returned an error.', 502, '02'));

  const response = await request(app)
    .get('/api/whatsapp/2/messaging-limit?phoneNumberId=1226269220564163')
    .set('Authorization', 'Bearer test-jwt')
    .expect(502);

  expect(response.body.responseCode).toBe('02');
  expect(response.body.data).toBeNull();
});

test('exposes the tenant-scoped template send route without passing caller-supplied credentials', async () => {
  const body = { senderPhoneNumber: '+91 92112 25865', contact: '917524807719', templateName: 'whatsapp_consent', languageCode: 'en', bodyParams: ['Customer'] };
  api.sendTemplate.mockResolvedValue({ messageId: 'local-id', metaMessageId: 'wamid.template', status: 'accepted' });
  const response = await request(app).post('/api/whatsapp/2/templates').set('Authorization', 'Bearer test-jwt').send(body).expect(201);
  expect(api.sendTemplate).toHaveBeenCalledWith(2, body);
  expect(response.body.data.metaMessageId).toBe('wamid.template');
});

test('rejects unsigned and incorrectly signed webhook requests', async () => {
  await request(app).post('/api/whatsapp/webhook').send({ object: 'whatsapp_business_account' }).expect(403);
  await request(app).post('/api/whatsapp/webhook').set('x-hub-signature-256', `sha256=${'0'.repeat(64)}`).send({ object: 'whatsapp_business_account' }).expect(403);
});

test('accepts a webhook with a valid Meta signature over the raw request body', async () => {
  const body = JSON.stringify({ object: 'whatsapp_business_account' });
  const signature = crypto.createHmac('sha256', process.env.META_APP_SECRET).update(body).digest('hex');
  const response = await request(app).post('/api/whatsapp/webhook').set('Content-Type', 'application/json').set('x-hub-signature-256', `sha256=${signature}`).send(body).expect(200);
  expect(response.body.verified).toBe(true);
});

test('records status and incoming messages before acknowledging a signed webhook', async () => {
  const status = { id: 'wamid.sent', status: 'delivered' };
  const incoming = { id: 'wamid.in', from: '15551234567', type: 'text', text: { body: 'Hello' } };
  const body = JSON.stringify({ object: 'whatsapp_business_account', entry: [{ changes: [{ field: 'messages', value: { metadata: { phone_number_id: '12345' }, statuses: [status], messages: [incoming] } }] }] });
  const signature = crypto.createHmac('sha256', process.env.META_APP_SECRET).update(body).digest('hex');
  await request(app).post('/api/whatsapp/webhook').set('Content-Type', 'application/json').set('x-hub-signature-256', `sha256=${signature}`).send(body).expect(200);
  expect(api.recordStatus).toHaveBeenCalledWith('12345', status);
  expect(api.recordInbound).toHaveBeenCalledWith('12345', incoming);
});
