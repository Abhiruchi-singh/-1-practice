jest.mock('../../config/db', () => ({ query: jest.fn() }));
jest.mock('axios', () => ({ post: jest.fn(), get: jest.fn() }));
jest.mock('../../utils/commonFunction', () => ({
  writeLog: jest.fn(),
  getMethodWithToken: jest.fn()
}));
jest.mock('../../utils/whatsappUtils', () => ({
  whatsappApiGet: jest.fn()
}));

const express = require('express');
const request = require('supertest');
const db = require('../../config/db');
const axios = require('axios');
const commonFunction = require('../../utils/commonFunction');
const whatsappUtils = require('../../utils/whatsappUtils');
const WhatsappServices = require('./whatsappServices');
const whatsappApi = require('./whatsappApi');
const controllerRouter = require('../../controllers/MarketingWhatsappController');

const app = express();
app.use(express.json());
app.use('/api/Whatsapp', controllerRouter);

beforeEach(() => {
  jest.clearAllMocks();
});

describe('WhatsappServices.fetchWabaMessagingLimit', () => {
  const wabaId = '104928172635412';
  const token = 'meta-test-bearer-token-12345';

  test('successfully retrieves and captures recognized messaging limit TIER_10K', async () => {
    axios.get.mockResolvedValueOnce({
      status: 200,
      data: {
        id: wabaId,
        name: 'Astroraag Portfolio',
        whatsapp_business_manager_messaging_limit: 'TIER_10K',
        timezone_id: '1'
      }
    });

    const result = await WhatsappServices.fetchWabaMessagingLimit(wabaId, token);

    expect(axios.get).toHaveBeenCalledWith(
      expect.stringContaining(`/${wabaId}`),
      expect.objectContaining({
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        params: { fields: 'id,name,whatsapp_business_manager_messaging_limit,timezone_id' }
      })
    );

    expect(result.status).toBe('SUCCESS');
    expect(result.rawLimit).toBe('TIER_10K');
    expect(result.dailyLimit).toBe(10000);
    expect(result.isUnlimited).toBe(false);
    expect(result.wabaId).toBe(wabaId);
    expect(result.wabaName).toBe('Astroraag Portfolio');
    expect(result.timezoneId).toBe('1');
    expect(result.retrievalTimestamp).toBeDefined();
    expect(new Date(result.retrievalTimestamp).getTime()).not.toBeNaN();

    // Verify token is never leaked in returned object
    expect(JSON.stringify(result)).not.toContain(token);

    // Verify safe logging occurred without token leak
    expect(commonFunction.writeLog).toHaveBeenCalledWith(
      expect.any(String),
      'WABA_MESSAGING_LIMIT',
      expect.stringContaining('[SUCCESS]')
    );
    const loggedMessage = commonFunction.writeLog.mock.calls[0][2];
    expect(loggedMessage).not.toContain(token);
  });

  test.each([
    ['TIER_50', 50, false],
    ['TIER_250', 250, false],
    ['TIER_1K', 1000, false],
    ['TIER_2K', 2000, false],
    ['TIER_10K', 10000, false],
    ['TIER_100K', 100000, false],
    ['TIER_UNLIMITED', null, true],
    ['UNTIERED', null, false]
  ])('recognizes standard Meta enum value %s as SUCCESS with correct numeric dailyLimit', async (tier, expectedDailyLimit, expectedIsUnlimited) => {
    axios.get.mockResolvedValueOnce({
      status: 200,
      data: {
        id: wabaId,
        whatsapp_business_manager_messaging_limit: tier
      }
    });

    const result = await WhatsappServices.fetchWabaMessagingLimit(wabaId, token);

    expect(result.status).toBe('SUCCESS');
    expect(result.rawLimit).toBe(tier);
    expect(result.dailyLimit).toBe(expectedDailyLimit);
    expect(result.isUnlimited).toBe(expectedIsUnlimited);
  });

  test('captures and preserves unknown/future Meta enum value as UNRECOGNIZED_VALUE without substituting defaults', async () => {
    axios.get.mockResolvedValueOnce({
      status: 200,
      data: {
        id: wabaId,
        whatsapp_business_manager_messaging_limit: 'TIER_500K_ENTERPRISE'
      }
    });

    const result = await WhatsappServices.fetchWabaMessagingLimit(wabaId, token);

    expect(result.status).toBe('UNRECOGNIZED_VALUE');
    expect(result.rawLimit).toBe('TIER_500K_ENTERPRISE'); // Preserved verbatim
    expect(result.dailyLimit).toBeNull(); // Unknown tiers do NOT invent a number
    expect(result.isUnlimited).toBe(false);
    expect(result.wabaId).toBe(wabaId);
  });

  test('handles missing or null messaging limit field as MISSING_FIELD without fabricating 250', async () => {
    axios.get.mockResolvedValueOnce({
      status: 200,
      data: {
        id: wabaId,
        name: 'WABA Without Field'
      }
    });

    const result = await WhatsappServices.fetchWabaMessagingLimit(wabaId, token);

    expect(result.status).toBe('MISSING_FIELD');
    expect(result.rawLimit).toBeNull(); // Must NOT be 250 or fabricated
    expect(result.dailyLimit).toBeNull();
    expect(result.isUnlimited).toBe(false);
    expect(result.wabaId).toBe(wabaId);
  });

  test('handles Meta API permission failure (OAuthException code 200)', async () => {
    axios.get.mockResolvedValueOnce({
      status: 403,
      data: {
        error: {
          message: '(#200) Requires whatsapp_business_management permission',
          type: 'OAuthException',
          code: 200
        }
      }
    });

    const result = await WhatsappServices.fetchWabaMessagingLimit(wabaId, token);

    expect(result.status).toBe('PERMISSION_ERROR');
    expect(result.rawLimit).toBeNull();
    expect(result.error.code).toBe(200);
    expect(result.error.message).toContain('whatsapp_business_management');
    expect(JSON.stringify(result)).not.toContain(token);
  });

  test('actively redacts access token when Meta error message echoes the token', async () => {
    const fakeSecretToken = 'EAAG_SECRET_TOKEN_XYZ_123456';
    axios.get.mockResolvedValueOnce({
      status: 400,
      data: {
        error: {
          message: `Invalid access token: ${fakeSecretToken} provided`,
          type: 'OAuthException',
          code: 190
        }
      }
    });

    const result = await WhatsappServices.fetchWabaMessagingLimit(wabaId, fakeSecretToken);

    // 1. Verify returned API payload does NOT leak the token
    expect(result.error.message).not.toContain(fakeSecretToken);
    expect(result.error.message).toContain('[REDACTED]');

    // 2. Verify disk log call does NOT leak the token
    const logCall = commonFunction.writeLog.mock.calls.find(c => c[1] === 'WABA_MESSAGING_LIMIT' && c[2].includes('[FAILURE]'));
    expect(logCall[2]).not.toContain(fakeSecretToken);
    expect(logCall[2]).toContain('[REDACTED]');
  });

  test('actively redacts access token when network error message echoes the token or Bearer header', async () => {
    const fakeSecretToken = 'EAAG_SECRET_TOKEN_NET_987654';
    const netErr = new Error(`Connection failed with Bearer ${fakeSecretToken}`);
    axios.get.mockRejectedValueOnce(netErr);

    const result = await WhatsappServices.fetchWabaMessagingLimit(wabaId, fakeSecretToken);

    // 1. Verify returned API payload does NOT leak the token
    expect(result.error.message).not.toContain(fakeSecretToken);
    expect(result.error.message).toContain('[REDACTED]');

    // 2. Verify disk log call does NOT leak the token
    const logCall = commonFunction.writeLog.mock.calls.find(c => c[1] === 'WABA_MESSAGING_LIMIT' && c[2].includes('[FAILURE]'));
    expect(logCall[2]).not.toContain(fakeSecretToken);
    expect(logCall[2]).toContain('[REDACTED]');
  });

  test('retrieves updated tier on subsequent call when Meta tier changes (no stale cache)', async () => {
    // 1st request: tier is TIER_2K
    axios.get.mockResolvedValueOnce({
      status: 200,
      data: {
        id: wabaId,
        whatsapp_business_manager_messaging_limit: 'TIER_2K'
      }
    });
    const firstResult = await WhatsappServices.fetchWabaMessagingLimit(wabaId, token);
    expect(firstResult.status).toBe('SUCCESS');
    expect(firstResult.rawLimit).toBe('TIER_2K');

    // 2nd request: Meta upgraded tier to TIER_10K
    axios.get.mockResolvedValueOnce({
      status: 200,
      data: {
        id: wabaId,
        whatsapp_business_manager_messaging_limit: 'TIER_10K'
      }
    });
    const secondResult = await WhatsappServices.fetchWabaMessagingLimit(wabaId, token);
    expect(secondResult.status).toBe('SUCCESS');
    expect(secondResult.rawLimit).toBe('TIER_10K');
  });

  test('handles Meta API rate limiting (code 17)', async () => {
    axios.get.mockResolvedValueOnce({
      status: 429,
      data: {
        error: {
          message: 'User request limit reached',
          type: 'OAuthException',
          code: 17
        }
      }
    });

    const result = await WhatsappServices.fetchWabaMessagingLimit(wabaId, token);

    expect(result.status).toBe('RATE_LIMITED');
    expect(result.rawLimit).toBeNull();
    expect(result.error.code).toBe(17);
  });

  test('handles network timeout without throwing unhandled exception', async () => {
    const timeoutError = new Error('timeout of 10000ms exceeded');
    timeoutError.code = 'ECONNABORTED';
    axios.get.mockRejectedValueOnce(timeoutError);

    const result = await WhatsappServices.fetchWabaMessagingLimit(wabaId, token);

    expect(result.status).toBe('TIMEOUT');
    expect(result.rawLimit).toBeNull();
    expect(result.error.message).toContain('timeout');
    expect(JSON.stringify(result)).not.toContain(token);
  });

  test('handles generic upstream failure (500)', async () => {
    axios.get.mockResolvedValueOnce({
      status: 500,
      data: {
        error: {
          message: 'Unknown Meta internal server error',
          code: 1
        }
      }
    });

    const result = await WhatsappServices.fetchWabaMessagingLimit(wabaId, token);

    expect(result.status).toBe('UPSTREAM_ERROR');
    expect(result.rawLimit).toBeNull();
    expect(result.error.code).toBe(1);
  });

  test('rejects invalid or missing WABA ID before calling Meta', async () => {
    const resultInvalid = await WhatsappServices.fetchWabaMessagingLimit('not-a-number', token);
    expect(resultInvalid.status).toBe('INVALID_WABA_ID');
    expect(resultInvalid.rawLimit).toBeNull();
    expect(axios.get).not.toHaveBeenCalled();

    const resultEmpty = await WhatsappServices.fetchWabaMessagingLimit('', token);
    expect(resultEmpty.status).toBe('INVALID_WABA_ID');
    expect(axios.get).not.toHaveBeenCalled();
  });

  test('rejects missing Meta token before calling Meta', async () => {
    const result = await WhatsappServices.fetchWabaMessagingLimit(wabaId, '');
    expect(result.status).toBe('MISSING_CREDENTIALS');
    expect(result.rawLimit).toBeNull();
    expect(axios.get).not.toHaveBeenCalled();
  });
});

describe('whatsappApi.getMessagingLimit (Tenant-scoped integration)', () => {
  const tenantId = 5;
  const phoneNumberId = '1226269220564163';
  const wabaId = '9876543210';
  const token = 'tenant-meta-token-xyz';

  test('resolves tenant credentials, queries rolling 24h usage, and returns remaining allowance', async () => {
    db.query.mockImplementation(async (sql, params) => {
      if (sql.includes('FROM tenants')) return [[{ prmoto_id: 'MERCHANT-5' }]];
      if (sql.includes('FROM aks_whatsapp_credentials')) {
        return [[{ phone_no_id: phoneNumberId, business_acc_id: wabaId, token }]];
      }
      if (sql.includes('COUNT(DISTINCT contact)')) {
        return [[{ usedRecipients: 150 }]];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });

    axios.get.mockResolvedValueOnce({
      status: 200,
      data: {
        id: wabaId,
        whatsapp_business_manager_messaging_limit: 'TIER_2K'
      }
    });

    const result = await whatsappApi.getMessagingLimit(tenantId, { phoneNumberId });

    expect(result.status).toBe('SUCCESS');
    expect(result.rawLimit).toBe('TIER_2K');
    expect(result.dailyLimit).toBe(2000);
    expect(result.isUnlimited).toBe(false);
    expect(result.usedRecipients).toBe(150);
    expect(result.remainingAllowance).toBe(1850); // 2000 - 150
    expect(result.phoneNumberId).toBe(phoneNumberId);
    expect(result.windowHours).toBe(24);
    expect(result.wabaId).toBe(wabaId);
    expect(JSON.stringify(result)).not.toContain(token);
  });

  test('clamps remaining allowance to 0 when used recipients exceeds daily limit', async () => {
    db.query.mockImplementation(async (sql, params) => {
      if (sql.includes('FROM tenants')) return [[{ prmoto_id: 'MERCHANT-5' }]];
      if (sql.includes('FROM aks_whatsapp_credentials')) {
        return [[{ phone_no_id: phoneNumberId, business_acc_id: wabaId, token }]];
      }
      if (sql.includes('COUNT(DISTINCT contact)')) {
        return [[{ usedRecipients: 300 }]];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });

    axios.get.mockResolvedValueOnce({
      status: 200,
      data: {
        id: wabaId,
        whatsapp_business_manager_messaging_limit: 'TIER_250'
      }
    });

    const result = await whatsappApi.getMessagingLimit(tenantId, { phoneNumberId });

    expect(result.status).toBe('SUCCESS');
    expect(result.dailyLimit).toBe(250);
    expect(result.usedRecipients).toBe(300);
    expect(result.remainingAllowance).toBe(0); // max(0, 250 - 300) = 0
  });

  test('leaves remaining allowance as null for TIER_UNLIMITED', async () => {
    db.query.mockImplementation(async (sql, params) => {
      if (sql.includes('FROM tenants')) return [[{ prmoto_id: 'MERCHANT-5' }]];
      if (sql.includes('FROM aks_whatsapp_credentials')) {
        return [[{ phone_no_id: phoneNumberId, business_acc_id: wabaId, token }]];
      }
      if (sql.includes('COUNT(DISTINCT contact)')) {
        return [[{ usedRecipients: 5000 }]];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });

    axios.get.mockResolvedValueOnce({
      status: 200,
      data: {
        id: wabaId,
        whatsapp_business_manager_messaging_limit: 'TIER_UNLIMITED'
      }
    });

    const result = await whatsappApi.getMessagingLimit(tenantId, { phoneNumberId });

    expect(result.status).toBe('SUCCESS');
    expect(result.dailyLimit).toBeNull();
    expect(result.isUnlimited).toBe(true);
    expect(result.usedRecipients).toBe(5000);
    expect(result.remainingAllowance).toBeNull();
  });

  test('dynamically reflects updated Meta tier and changing usage on subsequent requests', async () => {
    let callCount = 0;
    db.query.mockImplementation(async (sql, params) => {
      if (sql.includes('FROM tenants')) return [[{ prmoto_id: 'MERCHANT-5' }]];
      if (sql.includes('FROM aks_whatsapp_credentials')) {
        return [[{ phone_no_id: phoneNumberId, business_acc_id: wabaId, token }]];
      }
      if (sql.includes('FROM aks_whatsapp_logs')) {
        callCount++;
        return [[{ usedRecipients: callCount === 1 ? 200 : 250 }]];
      }
      if (sql.includes('FROM wa_api_messages')) {
        return [[{ usedRecipients: 0 }]];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });

    // Call 1: TIER_1K (1000), 200 used -> 800 remaining
    axios.get.mockResolvedValueOnce({
      status: 200,
      data: { id: wabaId, whatsapp_business_manager_messaging_limit: 'TIER_1K' }
    });
    const res1 = await whatsappApi.getMessagingLimit(tenantId, { phoneNumberId });
    expect(res1.rawLimit).toBe('TIER_1K');
    expect(res1.dailyLimit).toBe(1000);
    expect(res1.usedRecipients).toBe(200);
    expect(res1.remainingAllowance).toBe(800);

    // Call 2: Account upgraded by Meta to TIER_2K (2000), 250 used -> 1750 remaining
    axios.get.mockResolvedValueOnce({
      status: 200,
      data: { id: wabaId, whatsapp_business_manager_messaging_limit: 'TIER_2K' }
    });
    const res2 = await whatsappApi.getMessagingLimit(tenantId, { phoneNumberId });
    expect(res2.rawLimit).toBe('TIER_2K');
    expect(res2.dailyLimit).toBe(2000);
    expect(res2.usedRecipients).toBe(250);
    expect(res2.remainingAllowance).toBe(1750);
  });

  test('rejects with AppError (502) when Meta API returns an error so response is never wrapped in responseCode 00', async () => {
    db.query.mockImplementation(async (sql) => {
      if (sql.includes('FROM tenants')) return [[{ prmoto_id: 'MERCHANT-5' }]];
      if (sql.includes('FROM aks_whatsapp_credentials')) {
        return [[{ phone_no_id: phoneNumberId, business_acc_id: wabaId, token }]];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });

    axios.get.mockResolvedValueOnce({
      status: 403,
      data: {
        error: { message: '(#200) Permission denied', code: 200, type: 'OAuthException' }
      }
    });

    await expect(whatsappApi.getMessagingLimit(tenantId, { phoneNumberId })).rejects.toMatchObject({
      statusCode: 502,
      responseCode: '02'
    });
  });

  test('rejects with AppError (429) when Meta API is rate limited', async () => {
    db.query.mockImplementation(async (sql) => {
      if (sql.includes('FROM tenants')) return [[{ prmoto_id: 'MERCHANT-5' }]];
      if (sql.includes('FROM aks_whatsapp_credentials')) {
        return [[{ phone_no_id: phoneNumberId, business_acc_id: wabaId, token }]];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });

    axios.get.mockResolvedValueOnce({
      status: 400,
      data: {
        error: { message: 'Rate limit hit', code: 17 }
      }
    });

    await expect(whatsappApi.getMessagingLimit(tenantId, { phoneNumberId })).rejects.toMatchObject({
      statusCode: 429,
      responseCode: '02'
    });
  });

  test('rejects with AppError (504) when Meta API times out', async () => {
    db.query.mockImplementation(async (sql) => {
      if (sql.includes('FROM tenants')) return [[{ prmoto_id: 'MERCHANT-5' }]];
      if (sql.includes('FROM aks_whatsapp_credentials')) {
        return [[{ phone_no_id: phoneNumberId, business_acc_id: wabaId, token }]];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });

    const timeoutErr = new Error('timeout of 10000ms exceeded');
    timeoutErr.code = 'ECONNABORTED';
    axios.get.mockRejectedValueOnce(timeoutErr);

    await expect(whatsappApi.getMessagingLimit(tenantId, { phoneNumberId })).rejects.toMatchObject({
      statusCode: 504,
      responseCode: '02'
    });
  });

  test('rejects when WABA ID is missing on the tenant credential', async () => {
    db.query.mockImplementation(async (sql) => {
      if (sql.includes('FROM tenants')) return [[{ prmoto_id: 'MERCHANT-5' }]];
      if (sql.includes('FROM aks_whatsapp_credentials')) {
        return [[{ phone_no_id: phoneNumberId, business_acc_id: '', token }]];
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    });

    await expect(whatsappApi.getMessagingLimit(tenantId, { phoneNumberId })).rejects.toThrow(
      'WhatsApp Business Account is not configured for this phone number.'
    );
  });
});

describe('whatsappApi.countUsedRecipients24h', () => {
  const phoneId = '1226269220564163';

  test('queries aks_whatsapp_logs with rolling 24h filter and excludes failed messages', async () => {
    const capturedSqls = [];
    const capturedParams = [];
    db.query.mockImplementation(async (sql, params) => {
      capturedSqls.push(sql);
      capturedParams.push(params);
      if (sql.includes('aks_whatsapp_logs')) return [[{ usedRecipients: 42 }]];
      if (sql.includes('wa_api_messages')) return [[{ usedRecipients: 0 }]];
      return [[]];
    });

    const count = await whatsappApi.countUsedRecipients24h(phoneId);

    expect(count).toBe(42);
    const aksSql = capturedSqls.find(s => s.includes('aks_whatsapp_logs'));
    expect(aksSql).toContain('COUNT(DISTINCT contact)');
    expect(aksSql).toContain('phone_no_id IN (?)');
    expect(aksSql).toContain('indate >= (NOW() - INTERVAL ? HOUR)');
    expect(aksSql).toContain("status NOT IN ('failed')");
    expect(capturedParams[0][0]).toEqual([phoneId]);
    expect(capturedParams[0][1]).toBe(24);
  });

  test('excludes outbound messages sent during an open 24h customer service window', async () => {
    const capturedSqls = [];
    db.query.mockImplementation(async (sql) => {
      capturedSqls.push(sql);
      return [[{ usedRecipients: 0 }]];
    });

    const count = await whatsappApi.countUsedRecipients24h(phoneId);

    expect(count).toBe(0);
    const aksSql = capturedSqls.find(s => s.includes('aks_whatsapp_logs'));
    expect(aksSql).toContain("c.sender = '2'");
    expect(aksSql).toContain('c.indate <= l.indate');
    expect(aksSql).toContain('c.indate >= (l.indate - INTERVAL ? HOUR)');
  });

  test('ensures later customer reply (c.indate > l.indate) does not erase earlier qualifying send', async () => {
    const capturedSqls = [];
    db.query.mockImplementation(async (sql) => {
      capturedSqls.push(sql);
      return [[{ usedRecipients: 1 }]];
    });

    const count = await whatsappApi.countUsedRecipients24h(phoneId);

    expect(count).toBe(1);
    const aksSql = capturedSqls.find(s => s.includes('aks_whatsapp_logs'));
    expect(aksSql).toContain('c.indate <= l.indate');
  });

  test('deduplicates multiple business-initiated messages to the same recipient in the 24h window', async () => {
    const capturedSqls = [];
    db.query.mockImplementation(async (sql) => {
      capturedSqls.push(sql);
      return [[{ usedRecipients: 1 }]];
    });

    const count = await whatsappApi.countUsedRecipients24h(phoneId);

    expect(count).toBe(1);
    const aksSql = capturedSqls.find(s => s.includes('aks_whatsapp_logs'));
    expect(aksSql).toContain('COUNT(DISTINCT contact)');
  });

  test('excludes messages outside the rolling 24-hour window boundary', async () => {
    const capturedSqls = [];
    const capturedParams = [];
    db.query.mockImplementation(async (sql, params) => {
      capturedSqls.push(sql);
      capturedParams.push(params);
      return [[{ usedRecipients: 0 }]];
    });

    const count = await whatsappApi.countUsedRecipients24h(phoneId, { windowHours: 24 });

    expect(count).toBe(0);
    const aksSql = capturedSqls.find(s => s.includes('aks_whatsapp_logs'));
    expect(aksSql).toContain('l.indate >= (NOW() - INTERVAL ? HOUR)');
    expect(capturedParams[0][1]).toBe(24);
  });

  test('aggregates usage across all phone numbers sharing the same WABA when businessAccountId is provided', async () => {
    const capturedSqls = [];
    const capturedParams = [];
    const wabaId = '1920424661980236';
    const associatedPhones = ['1226269220564163', '1020569384461562'];

    db.query.mockImplementation(async (sql, params) => {
      if (sql.includes('FROM aks_whatsapp_credentials')) {
        return [associatedPhones.map(p => ({ phone_no_id: p }))];
      }
      capturedSqls.push(sql);
      capturedParams.push(params);
      return [[{ usedRecipients: 50 }]];
    });

    const count = await whatsappApi.countUsedRecipients24h(phoneId, { businessAccountId: wabaId });

    expect(count).toBe(50);
    const aksSql = capturedSqls.find(s => s.includes('aks_whatsapp_logs'));
    expect(aksSql).toContain('l.phone_no_id IN (?)');
    expect(capturedParams[0][0]).toEqual(expect.arrayContaining(associatedPhones));
  });

  test('excludes messages explicitly categorized as service or user_initiated', async () => {
    const capturedSqls = [];
    db.query.mockImplementation(async (sql) => {
      capturedSqls.push(sql);
      return [[{ usedRecipients: 0 }]];
    });

    const count = await whatsappApi.countUsedRecipients24h(phoneId);

    expect(count).toBe(0);
    const aksSql = capturedSqls.find(s => s.includes('aks_whatsapp_logs'));
    expect(aksSql).toContain("LOWER(l.message_category) NOT IN ('service', 'user_initiated')");
  });

  test('returns 0 when phoneNumberId is missing or invalid', async () => {
    expect(await whatsappApi.countUsedRecipients24h('')).toBe(0);
    expect(await whatsappApi.countUsedRecipients24h(null)).toBe(0);
    expect(await whatsappApi.countUsedRecipients24h([])).toBe(0);
  });
});

describe('MarketingWhatsappController - WABA Health & Messaging Limit Endpoints', () => {
  const userId = 'USER-99';
  const phoneNoId = '112233445566';
  const wabaId = '998877665544';
  const token = 'controller-test-token-789';

  beforeEach(() => {
    db.query.mockImplementation(async (sql) => {
      if (sql.includes('sp_anlook_get_whatsapp_credetials')) {
        return [[[{
          Id: 'Y',
          phone_no_id: phoneNoId,
          business_acc_id: wabaId,
          token: token,
          phone_no: '919876543210'
        }]]];
      }
      return [[]];
    });
  });

  test('GET /v1/wabaHealth successfully returns phone health and WABA messaging limit', async () => {
    whatsappUtils.whatsappApiGet.mockImplementation(async (url) => {
      if (url.includes(phoneNoId)) {
        return JSON.stringify({
          id: phoneNoId,
          display_phone_number: '+91 98765 43210',
          verified_name: 'Astroraag Official',
          quality_rating: 'GREEN',
          messaging_limit_tier: 'TIER_10K',
          name_status: 'APPROVED',
          status: 'CONNECTED',
          code_verification_status: 'VERIFIED'
        });
      }
      if (url.includes(wabaId)) {
        return JSON.stringify({
          id: wabaId,
          account_review_status: 'APPROVED'
        });
      }
      return '{}';
    });

    axios.get.mockResolvedValueOnce({
      status: 200,
      data: {
        id: wabaId,
        name: 'WABA Business Portfolio',
        whatsapp_business_manager_messaging_limit: 'TIER_10K',
        timezone_id: '1'
      }
    });

    const res = await request(app).get(`/api/Whatsapp/v1/wabaHealth?userid=${userId}`);

    expect(res.status).toBe(200);
    expect(res.body.responseCode).toBe('00');
    expect(res.body.responseMessage).toBe('SUCCESS');

    // Regression check: existing phone fields are preserved exactly
    expect(res.body.response.phoneNumber).toEqual({
      id: phoneNoId,
      displayPhoneNumber: '+91 98765 43210',
      verifiedName: 'Astroraag Official',
      qualityRating: 'GREEN',
      messagingLimitTier: 'TIER_10K',
      nameStatus: 'APPROVED',
      status: 'CONNECTED',
      codeVerificationStatus: 'VERIFIED'
    });

    // Existing account review fields preserved
    expect(res.body.response.account.wabaId).toBe(wabaId);
    expect(res.body.response.account.accountReviewStatus).toBe('APPROVED');

    // New messaging limit attached
    expect(res.body.response.messagingLimit).toEqual(expect.objectContaining({
      rawLimit: 'TIER_10K',
      wabaId: wabaId,
      status: 'SUCCESS'
    }));
    expect(res.body.response.account.messagingLimit).toEqual(expect.objectContaining({
      rawLimit: 'TIER_10K',
      wabaId: wabaId,
      status: 'SUCCESS'
    }));

    // Verify token is never exposed in response
    expect(JSON.stringify(res.body)).not.toContain(token);
  });

  test('GET /v1/wabaHealth remains successful if messaging limit API times out', async () => {
    whatsappUtils.whatsappApiGet.mockImplementation(async (url) => {
      if (url.includes(phoneNoId)) {
        return JSON.stringify({
          id: phoneNoId,
          display_phone_number: '+91 98765 43210',
          quality_rating: 'GREEN',
          status: 'CONNECTED'
        });
      }
      return JSON.stringify({ id: wabaId, account_review_status: 'APPROVED' });
    });

    const timeoutError = new Error('timeout of 10000ms exceeded');
    timeoutError.code = 'ECONNABORTED';
    axios.get.mockRejectedValueOnce(timeoutError);

    const res = await request(app).get(`/api/Whatsapp/v1/wabaHealth?userid=${userId}`);

    expect(res.status).toBe(200);
    expect(res.body.responseCode).toBe('00');
    expect(res.body.response.phoneNumber.status).toBe('CONNECTED');
    expect(res.body.response.messagingLimit.status).toBe('TIMEOUT');
    expect(res.body.response.messagingLimit.rawLimit).toBeNull();
  });

  test('GET /v1/wabaMessagingLimit directly returns WABA messaging limit with numeric values', async () => {
    axios.get.mockResolvedValueOnce({
      status: 200,
      data: {
        id: wabaId,
        whatsapp_business_manager_messaging_limit: 'TIER_100K'
      }
    });

    const res = await request(app).get(`/api/Whatsapp/v1/wabaMessagingLimit?userid=${userId}`);

    expect(res.status).toBe(200);
    expect(res.body.responseCode).toBe('00');
    expect(res.body.responseMessage).toBe('SUCCESS');
    expect(res.body.response.rawLimit).toBe('TIER_100K');
    expect(res.body.response.dailyLimit).toBe(100000);
    expect(res.body.response.isUnlimited).toBe(false);
    expect(res.body.response.status).toBe('SUCCESS');
    expect(res.body.response.wabaId).toBe(wabaId);
    expect(JSON.stringify(res.body)).not.toContain(token);
  });

  test('GET /v1/wabaMessagingLimit returns responseCode 02 when Meta API fails', async () => {
    axios.get.mockResolvedValueOnce({
      status: 403,
      data: {
        error: { message: '(#200) Permission denied', code: 200 }
      }
    });

    const res = await request(app).get(`/api/Whatsapp/v1/wabaMessagingLimit?userid=${userId}`);

    expect(res.status).toBe(200);
    expect(res.body.responseCode).toBe('02');
    expect(res.body.responseMessage).toContain('Permission denied');
  });

  test('GET /v1/wabaMessagingLimit rejects request without userid', async () => {
    const res = await request(app).get('/api/Whatsapp/v1/wabaMessagingLimit');

    expect(res.status).toBe(200);
    expect(res.body.responseCode).toBe('01');
    expect(res.body.responseMessage).toBe('Missing required parameter: userid');
  });
});
