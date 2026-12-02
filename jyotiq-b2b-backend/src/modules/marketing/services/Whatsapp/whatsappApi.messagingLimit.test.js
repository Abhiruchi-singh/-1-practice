jest.mock('../../config/db', () => ({ query: jest.fn() }));
jest.mock('axios', () => ({ post: jest.fn(), get: jest.fn() }));
jest.mock('./whatsappServices', () => ({ fetchWabaMessagingLimit: jest.fn() }));
jest.mock('./whatsappWarmup', () => ({
  getNumberAgeInDays: jest.fn(),
  calculateEffectiveLimit: jest.fn()
}));
jest.mock('../Campaign/messagingTierLimit.service', () => ({}));

const db = require('../../config/db');
const WhatsappServices = require('./whatsappServices');
const whatsappWarmup = require('./whatsappWarmup');
const api = require('./whatsappApi');

const PHONE_ID = '1226269220564163';
const WABA_ID = '9876543210';

function mockDb(usedRecipients = 100) {
  db.query.mockImplementation(async (sql) => {
    if (sql.includes('FROM tenants')) return [[{ prmoto_id: 'MERCHANT-1' }]];
    if (sql.includes('JOIN aks_user_login')) {
      return [[{ phone_no_id: PHONE_ID, business_acc_id: WABA_ID, token: 'private-token', fk_user_id: 9 }]];
    }
    if (sql.includes('DISTINCT phone_no_id')) return [[{ phone_no_id: PHONE_ID }]];
    if (sql.includes('wa_api_messages')) throw new Error('table missing');
    if (sql.includes('aks_whatsapp_logs')) return [[{ usedRecipients }]];
    throw new Error(`Unexpected SQL: ${sql.slice(0, 80)}`);
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockDb(100);
  WhatsappServices.fetchWabaMessagingLimit.mockResolvedValue({
    rawLimit: 'TIER_1K', dailyLimit: 1000, isUnlimited: false,
    wabaId: WABA_ID, status: 'SUCCESS'
  });
  whatsappWarmup.getNumberAgeInDays.mockResolvedValue(30);
  whatsappWarmup.calculateEffectiveLimit.mockReturnValue({ effectiveDailyLimit: 1000, stage: 'ramped' });
});

describe('getMessagingLimit — Task #10 quota math', () => {
  test('tier limit minus used recipients when warm-up allows full tier', async () => {
    const res = await api.getMessagingLimit(2, { phoneNumberId: PHONE_ID });
    expect(res.dailyLimit).toBe(1000);
    expect(res.usedRecipients).toBe(100);
    expect(res.effectiveDailyLimit).toBe(1000);
    expect(res.remainingAllowance).toBe(900);
  });

  test('warm-up effective cap overrides the raw tier limit', async () => {
    whatsappWarmup.calculateEffectiveLimit.mockReturnValue({ effectiveDailyLimit: 400, stage: 'warmup' });
    const res = await api.getMessagingLimit(2, { phoneNumberId: PHONE_ID });
    expect(res.effectiveDailyLimit).toBe(400);
    expect(res.remainingAllowance).toBe(300); // 400 - 100, not 1000 - 100
  });

  test('warm-up lookup failure falls back to the plain tier limit', async () => {
    whatsappWarmup.getNumberAgeInDays.mockRejectedValue(new Error('warmup query failed'));
    const res = await api.getMessagingLimit(2, { phoneNumberId: PHONE_ID });
    expect(res.effectiveDailyLimit).toBe(null);
    expect(res.remainingAllowance).toBe(900); // 1000 - 100
  });

  test('unlimited tier returns null remaining — never a fake 0', async () => {
    WhatsappServices.fetchWabaMessagingLimit.mockResolvedValue({
      rawLimit: 'TIER_UNLIMITED', dailyLimit: null, isUnlimited: true,
      wabaId: WABA_ID, status: 'SUCCESS'
    });
    whatsappWarmup.calculateEffectiveLimit.mockReturnValue({ effectiveDailyLimit: null });
    const res = await api.getMessagingLimit(2, { phoneNumberId: PHONE_ID });
    expect(res.dailyLimit).toBe(null);
    expect(res.remainingAllowance).toBe(null); // must stay null — frontend warning depends on it
    expect(res.usedRecipients).toBe(100);
  });

  test('exhausted quota clamps remaining at 0, never negative', async () => {
    mockDb(1500); // used > limit
    const res = await api.getMessagingLimit(2, { phoneNumberId: PHONE_ID });
    expect(res.remainingAllowance).toBe(0);
  });
});
