const mockDb = { query: jest.fn() };
const mockApi = { listTemplates: jest.fn(), sendTemplate: jest.fn(), getMessagingLimit: jest.fn(), getNumberStatus: jest.fn() };
const mockWa = { getLibraryTemplatesV1: jest.fn(), getAllWhatsappLogsV1: jest.fn(), getAllWhatsappLogs: jest.fn(), getWhatsappCredentialsV2: jest.fn() };
const mockUtils = { createWhatsappTemplate: jest.fn() };
const mockCampaign = {
  getCampaignsV1: jest.fn(), verifyCampaignOwnership: jest.fn(), getCampaignFunnelAnalytics: jest.fn(),
  getCampaignContactsByCampaignId: jest.fn(), changeCampaignStatus: jest.fn(),
  createCampaignV2: jest.fn(), getOptedOutMobiles: jest.fn(), insertWhatsappCampaignContacts: jest.fn(),
};
const mockAddon = { incrementUsage: jest.fn(), checkServiceAccess: jest.fn(), autoRecordOverage: jest.fn() };
const mockGovernance = { getSkippedCountsByCampaign: jest.fn() };
jest.mock('../src/modules/marketing/config/db', () => mockDb);
jest.mock('../src/modules/marketing/services/Whatsapp/whatsappApi', () => mockApi);
jest.mock('../src/modules/marketing/services/Whatsapp/whatsappServices', () => mockWa);
jest.mock('../src/modules/marketing/services/Campaign/campaignServices', () => mockCampaign);
jest.mock('../src/modules/marketing/services/Campaign/messagingGovernance.service', () => mockGovernance);
jest.mock('../src/modules/marketing/services/Pricing/subscriptionAddonService', () => mockAddon);
jest.mock('../src/modules/marketing/utils/whatsappUtils', () => mockUtils);
const feature = require('../src/modules/core-gateway/features/whatsapp');

const ctx = { businessId: 'b-1', tenantId: 12, actor: { member_id: 'm-9', role: 'owner' }, marketingUserId: 7, marketingCode: 'MKT-7' };
const run = (method, path, req = {}) => {
  const route = feature.routes.find(([m, p]) => m === method && p === path);
  if (!route) throw new Error(`no route ${method} ${path}`);
  return route[2](ctx, { params: {}, query: {}, body: {}, ...req });
};
const all = [mockDb, mockApi, mockWa, mockCampaign, mockGovernance, mockAddon, mockUtils];

beforeEach(() => {
  all.forEach(m => Object.values(m).forEach(f => f.mockReset()));
  mockCampaign.verifyCampaignOwnership.mockResolvedValue({ exists: true, authorized: true });
  mockDb.query.mockResolvedValue([[{ phone_no_id: '1226269220564163', phone_no: '919800000001', status: 'CONNECTED' }]]);
  mockGovernance.getSkippedCountsByCampaign.mockResolvedValue(new Map());
  mockAddon.incrementUsage.mockResolvedValue();
  mockAddon.checkServiceAccess.mockResolvedValue({ status: 'OK' });
});

test('module and routes', () => {
  expect(feature.module).toBe('WHATSAPP_MARKETING');
  expect(feature.routes.map(([m, p]) => `${m} ${p}`)).toEqual([
    'GET /senders', 'GET /templates', 'POST /templates', 'GET /library', 'GET /campaigns', 'POST /campaigns', 'POST /campaigns/test',
    'GET /campaigns/:campaignId',
    'GET /campaigns/:campaignId/messages', 'GET /campaigns/:campaignId/recipients', 'POST /campaigns/:campaignId/status',
    'GET /messages', 'GET /messaging-limit', 'GET /number-status',
  ]);
});

test('senders reads only the tenant marketing account and hides tokens', async () => {
  const rows = await run('GET', '/senders');
  expect(mockDb.query.mock.calls[0][1]).toEqual([7]);
  expect(mockDb.query.mock.calls[0][0]).not.toMatch(/token/);
  expect(rows).toEqual([{ phone_number_id: '1226269220564163', phone_number: '919800000001', status: 'CONNECTED' }]);
});

test('templates default to the first sender and use ctx tenant', async () => {
  mockApi.listTemplates.mockResolvedValue({ templates: [{ name: 'a' }], nextCursor: 'c2' });
  const res = await run('GET', '/templates', { query: { tenant_id: '99' } });
  expect(mockApi.listTemplates).toHaveBeenCalledWith(12, { phoneNumberId: '1226269220564163', after: undefined });
  expect(res).toEqual({ results: [{ name: 'a' }], next_cursor: 'c2' });
});

test('templates pass an explicit sender and cursor; reject a bad sender', async () => {
  mockApi.listTemplates.mockResolvedValue({ templates: [], nextCursor: null });
  await run('GET', '/templates', { query: { phone_number_id: '55555', after: 'xyz' } });
  expect(mockApi.listTemplates).toHaveBeenCalledWith(12, { phoneNumberId: '55555', after: 'xyz' });
  await expect(run('GET', '/templates', { query: { phone_number_id: 'abc' } })).rejects.toMatchObject({ status: 400 });
});

test('templates without any connected number is 400 with the reason', async () => {
  mockDb.query.mockResolvedValue([[]]);
  await expect(run('GET', '/templates')).rejects.toMatchObject({ status: 400, message: 'No WhatsApp number is connected for this business.' });
});

test('WhatsApp 403/409/429 refusals become 400 with their own message', async () => {
  mockApi.listTemplates.mockRejectedValue(Object.assign(new Error('WhatsApp phone number is not available for this tenant.'), { statusCode: 403 }));
  await expect(run('GET', '/templates')).rejects.toMatchObject({ status: 400, message: 'WhatsApp phone number is not available for this tenant.' });
  mockApi.listTemplates.mockRejectedValue(Object.assign(new Error('Meta down'), { statusCode: 502 }));
  await expect(run('GET', '/templates')).rejects.toMatchObject({ statusCode: 502 });
});

test('library maps rows to the stable shape', async () => {
  mockWa.getLibraryTemplatesV1.mockResolvedValue([{ id: 3, template_body: 'Hi {{1}}', template_type: 'TEXT', category: 'MARKETING', userid: 'MKT-7' }]);
  const rows = await run('GET', '/library');
  expect(mockWa.getLibraryTemplatesV1).toHaveBeenCalledWith('MKT-7');
  expect(rows[0]).toEqual({ id: 3, name: null, body: 'Hi {{1}}', image_url: null, type: 'TEXT', language: null, category: 'MARKETING' });
});

test('campaigns map rows and attach skipped counts', async () => {
  mockCampaign.getCampaignsV1.mockResolvedValue([{ id: 4, campaign_name: 'Diwali', status: 'Running', campaign_start: 's', campaign_end: 'e', template_id: 't1', fk_user_id: 7 }]);
  mockGovernance.getSkippedCountsByCampaign.mockResolvedValue(new Map([['4', 2]]));
  const rows = await run('GET', '/campaigns');
  expect(mockCampaign.getCampaignsV1).toHaveBeenCalledWith('MKT-7');
  expect(rows[0]).toMatchObject({ id: 4, name: 'Diwali', status: 'Running', start_at: 's', end_at: 'e', template_id: 't1', skipped: 2 });
  expect(rows[0]).not.toHaveProperty('fk_user_id');
});

test('campaigns still list when skipped counts fail', async () => {
  mockCampaign.getCampaignsV1.mockResolvedValue([{ id: 4 }]);
  mockGovernance.getSkippedCountsByCampaign.mockRejectedValue(new Error('x'));
  await expect(run('GET', '/campaigns')).resolves.toHaveLength(1);
});

test('campaign detail checks ownership and drops the owner id', async () => {
  mockCampaign.getCampaignFunnelAnalytics.mockResolvedValue({ campaign: { campaignId: 4, userId: 7, campaignName: 'D' }, counts: { sent: 3 } });
  const d = await run('GET', '/campaigns/:campaignId', { params: { campaignId: '4' } });
  expect(mockCampaign.verifyCampaignOwnership).toHaveBeenCalledWith(4, 'MKT-7');
  expect(mockCampaign.getCampaignFunnelAnalytics).toHaveBeenCalledWith(4, 'MKT-7');
  expect(d).toEqual({ campaign: { campaignId: 4, campaignName: 'D' }, counts: { sent: 3 } });
});

test.each([
  ['GET', '/campaigns/:campaignId'],
  ['GET', '/campaigns/:campaignId/messages'],
  ['GET', '/campaigns/:campaignId/recipients'],
  ['POST', '/campaigns/:campaignId/status'],
])('%s %s: another tenant\'s campaign is 404 and nothing is read or written', async (method, path) => {
  mockCampaign.verifyCampaignOwnership.mockResolvedValue({ exists: true, authorized: false });
  await expect(run(method, path, { params: { campaignId: '4' }, body: { status: 'paused' } })).rejects.toMatchObject({ status: 404 });
  expect(mockCampaign.getCampaignFunnelAnalytics).not.toHaveBeenCalled();
  expect(mockWa.getAllWhatsappLogsV1).not.toHaveBeenCalled();
  expect(mockCampaign.getCampaignContactsByCampaignId).not.toHaveBeenCalled();
  expect(mockCampaign.changeCampaignStatus).not.toHaveBeenCalled();
});

test('a bad campaign id is 400', async () => {
  await expect(run('GET', '/campaigns/:campaignId', { params: { campaignId: 'x' } })).rejects.toMatchObject({ status: 400 });
});

test('campaign messages map log rows', async () => {
  mockWa.getAllWhatsappLogsV1.mockResolvedValue([{ id: 1, contact: '9198', contact_name: 'Asha', template_name: 't', status: 'read', indate: 'd' }]);
  const rows = await run('GET', '/campaigns/:campaignId/messages', { params: { campaignId: '4' }, query: { status: 'read' } });
  expect(mockWa.getAllWhatsappLogsV1).toHaveBeenCalledWith('MKT-7', 4, 'read');
  expect(rows[0]).toMatchObject({ phone: '9198', contact_name: 'Asha', template_name: 't', status: 'read', sent_at: 'd' });
});

test('campaign recipients page within bounds', async () => {
  mockCampaign.getCampaignContactsByCampaignId.mockResolvedValue({ data: [{ id: 2, contact_name: 'R', contact_number: '98' }], metadata: { pagination: { total: 1 } } });
  const res = await run('GET', '/campaigns/:campaignId/recipients', { params: { campaignId: '4' }, query: { page: '2', limit: '20' } });
  expect(mockCampaign.getCampaignContactsByCampaignId).toHaveBeenCalledWith('MKT-7', 4, 2, 20);
  expect(res).toEqual({ results: [expect.objectContaining({ id: 2, name: 'R', phone: '98' })], pagination: { total: 1 } });
  await expect(run('GET', '/campaigns/:campaignId/recipients', { params: { campaignId: '4' }, query: { limit: '500' } })).rejects.toMatchObject({ status: 400 });
});

test('status maps running/paused to the legacy flag', async () => {
  mockCampaign.changeCampaignStatus.mockResolvedValue([{ Id: 'Y', Message: 'ok' }]);
  await expect(run('POST', '/campaigns/:campaignId/status', { params: { campaignId: '4' }, body: { status: 'paused' } }))
    .resolves.toEqual({ id: 4, status: 'paused' });
  expect(mockCampaign.changeCampaignStatus).toHaveBeenCalledWith({ userid: 'MKT-7', secret: 'string', campaignId: 4, status: 'N' });
});

test('status rejects unknown values and reports a refused change', async () => {
  await expect(run('POST', '/campaigns/:campaignId/status', { params: { campaignId: '4' }, body: { status: 'Y' } })).rejects.toMatchObject({ status: 400 });
  mockCampaign.changeCampaignStatus.mockResolvedValue([{ Id: 'N', Message: 'Campaign already completed' }]);
  await expect(run('POST', '/campaigns/:campaignId/status', { params: { campaignId: '4' }, body: { status: 'running' } }))
    .rejects.toMatchObject({ status: 400, message: 'Campaign already completed' });
});

test('messages need a valid date range', async () => {
  mockWa.getAllWhatsappLogs.mockResolvedValue([{ id: 1 }, { id: 2 }]);
  const res = await run('GET', '/messages', { query: { date_from: '2026-11-01', date_to: '2026-11-24', limit: '2' } });
  expect(mockWa.getAllWhatsappLogs).toHaveBeenCalledWith('MKT-7', '2026-11-01', '2026-11-24', 1, 2);
  expect(res).toMatchObject({ page: 1, has_more: true });
  expect(res.results).toHaveLength(2);
  await expect(run('GET', '/messages')).rejects.toMatchObject({ status: 400 });
  await expect(run('GET', '/messages', { query: { date_from: '2026-11-24', date_to: '2026-11-01' } })).rejects.toMatchObject({ status: 400 });
  await expect(run('GET', '/messages', { query: { date_from: '2026-01-01', date_to: '2026-11-01' } })).rejects.toMatchObject({ status: 400 });
});

test('messaging limit and number status use ctx tenant and map fields', async () => {
  mockApi.getMessagingLimit.mockResolvedValue({ phoneNumberId: '1226269220564163', dailyLimit: 1000, effectiveDailyLimit: 250, usedRecipients: 10, remainingAllowance: 240, windowHours: 24, rawLimit: 'TIER_1K', isUnlimited: false });
  const limit = await run('GET', '/messaging-limit');
  expect(mockApi.getMessagingLimit).toHaveBeenCalledWith(12, { phoneNumberId: '1226269220564163' });
  expect(limit).toMatchObject({ daily_limit: 1000, effective_daily_limit: 250, remaining_allowance: 240, tier: 'TIER_1K', is_unlimited: false });

  mockApi.getNumberStatus.mockResolvedValue(null);
  await expect(run('GET', '/number-status')).resolves.toMatchObject({ phone_number_id: '1226269220564163', quality_rating: null });
  mockApi.getNumberStatus.mockResolvedValue({ phoneNumberId: '1', quality_rating: 'GREEN', last_event_at: 't', bsh_screenshot_url: 'secret' });
  const status = await run('GET', '/number-status');
  expect(status).toMatchObject({ quality_rating: 'GREEN', checked_at: 't' });
  expect(status).not.toHaveProperty('bsh_screenshot_url');
});

// ── create flows ─────────────────────────────────────────────────────────
const APPROVED = {
  id: '991', name: 'sip_reminder', language: 'en', status: 'APPROVED', category: 'MARKETING',
  components: [{ type: 'HEADER', format: 'TEXT', text: 'Hi {{1}}' }, { type: 'BODY', text: 'Your SIP of {{1}} is due on {{2}}.' }],
};
const campaignBody = (over = {}) => ({
  name: 'Diwali push', template_name: 'sip_reminder', language: 'en', header_params: ['Asha'], body_params: ['5000', '5 Dec'],
  schedule: { mode: 'now' }, members: [{ mobile: '+91 98000 00001', name: 'Asha' }, { mobile: '919800000002', name: 'Ravi' }, { mobile: '919800000001', name: 'dup' }],
  ...over,
});

describe('POST /campaigns', () => {
  beforeEach(() => {
    mockApi.listTemplates.mockResolvedValue({ templates: [APPROVED], nextCursor: null });
    mockCampaign.createCampaignV2.mockResolvedValue([{ Id: 'Y', Message: 'ok', Extra: '77' }]);
    mockCampaign.getOptedOutMobiles.mockResolvedValue(new Set(['919800000002']));
    mockCampaign.insertWhatsappCampaignContacts.mockResolvedValue([]);
  });

  test('creates for the ctx account, dedups members and skips opted-out contacts', async () => {
    const res = await run('POST', '/campaigns', { body: campaignBody() });
    expect(mockApi.listTemplates).toHaveBeenCalledWith(12, { phoneNumberId: '1226269220564163', name: 'sip_reminder' });
    const args = mockCampaign.createCampaignV2.mock.calls[0];
    expect(args[0]).toBe('MKT-7');
    expect(args[1]).toBe('Diwali_push');
    expect(args[4]).toBe(1440);
    expect(args[5]).toBe('Whatsapp');
    expect(args[6]).toEqual([{ mobile: '919800000001', name: 'Asha' }, { mobile: '919800000002', name: 'Ravi' }]);
    expect(args.slice(7, 15)).toEqual(['sip_reminder', '["Asha"]', '["5000","5 Dec"]', 'en', '991', '2', 'Y', 'MARKETING']);
    expect(mockCampaign.insertWhatsappCampaignContacts).toHaveBeenCalledTimes(1);
    expect(mockCampaign.insertWhatsappCampaignContacts).toHaveBeenCalledWith('MKT-7', 77, '919800000001', 'Asha', '{}');
    expect(res).toEqual({ id: 77, name: 'Diwali_push', recipients: 2, queued: 1, opted_out: 1, instant: true });
    expect(mockAddon.incrementUsage).toHaveBeenCalledWith('MKT-7', 'campaigns', 1);
  });

  test('repeat schedule maps to Grovit start, end and interval', async () => {
    await run('POST', '/campaigns', { body: campaignBody({ schedule: { mode: 'repeat', start_at: '2026-12-01 09:00', end_at: '2026-12-31 09:00', every_days: 7 } }) });
    const args = mockCampaign.createCampaignV2.mock.calls[0];
    expect(args.slice(2, 5)).toEqual(['2026-12-01 09:00:00', '2026-12-31 09:00:00', 7 * 1440]);
    expect(args[13]).toBe('N');
  });

  test.each([
    ['wrong value count', { body_params: ['5000'] }, /2 body value/],
    ['missing schedule', { schedule: undefined }, /schedule.mode/],
    ['end before start', { schedule: { mode: 'repeat', start_at: '2026-12-31 09:00', end_at: '2026-12-01 09:00', every_days: 1 } }, /after/],
    ['no members', { members: [] }, /at least one/],
    ['bad mobile', { members: [{ mobile: '123' }] }, /country code/],
    ['no name', { name: ' ' }, /name is required/],
  ])('refuses %s with 400 and creates nothing', async (_label, over, message) => {
    await expect(run('POST', '/campaigns', { body: campaignBody(over) })).rejects.toMatchObject({ status: 400, message: expect.stringMatching(message) });
    expect(mockCampaign.createCampaignV2).not.toHaveBeenCalled();
  });

  test('a template that is not approved, has a media header or is missing is refused', async () => {
    mockApi.listTemplates.mockResolvedValue({ templates: [{ ...APPROVED, status: 'PENDING' }] });
    await expect(run('POST', '/campaigns', { body: campaignBody() })).rejects.toMatchObject({ status: 400, message: /not approved/ });
    mockApi.listTemplates.mockResolvedValue({ templates: [{ ...APPROVED, components: [{ type: 'HEADER', format: 'IMAGE' }, { type: 'BODY', text: 'x' }] }] });
    await expect(run('POST', '/campaigns', { body: campaignBody() })).rejects.toMatchObject({ status: 400, message: /image/ });
    mockApi.listTemplates.mockResolvedValue({ templates: [{ ...APPROVED, language: 'hi' }] });
    await expect(run('POST', '/campaigns', { body: campaignBody() })).rejects.toMatchObject({ status: 404 });
    expect(mockCampaign.createCampaignV2).not.toHaveBeenCalled();
  });

  test('a refused create passes the procedure message on', async () => {
    mockCampaign.createCampaignV2.mockResolvedValue([{ Id: 'N', Message: 'Campaign name already exists' }]);
    await expect(run('POST', '/campaigns', { body: campaignBody() })).rejects.toMatchObject({ status: 400, message: 'Campaign name already exists' });
    expect(mockCampaign.insertWhatsappCampaignContacts).not.toHaveBeenCalled();
  });
});

describe('POST /campaigns/test', () => {
  beforeEach(() => mockApi.listTemplates.mockResolvedValue({ templates: [APPROVED], nextCursor: null }));

  test('sends the template to the given contact through the tenant API', async () => {
    mockApi.sendTemplate.mockResolvedValue({ messageId: 'u-1', status: 'accepted' });
    const res = await run('POST', '/campaigns/test', { body: { contact: '+91 98000 00009', template_name: 'sip_reminder', language: 'en', header_params: ['Asha'], body_params: ['1', '2'] } });
    expect(mockApi.sendTemplate).toHaveBeenCalledWith(12, { phoneNumberId: '1226269220564163', contact: '919800000009', templateName: 'sip_reminder', languageCode: 'en', bodyParams: ['1', '2'], headerParams: ['Asha'] });
    expect(res).toEqual({ status: 'accepted', message_id: 'u-1' });
  });

  test('an opted-out contact is a 400 with the reason, not a plan refusal', async () => {
    mockApi.sendTemplate.mockRejectedValue(Object.assign(new Error('Contact has opted out of WhatsApp messages.'), { statusCode: 403 }));
    await expect(run('POST', '/campaigns/test', { body: { contact: '919800000009', template_name: 'sip_reminder', language: 'en', header_params: ['A'], body_params: ['1', '2'] } }))
      .rejects.toMatchObject({ status: 400, message: /opted out/ });
  });
});

describe('POST /templates', () => {
  const tpl = (over = {}) => ({
    name: 'sip_reminder', category: 'MARKETING', language: 'en', header_text: 'Hello {{1}}', header_example: 'Asha',
    body: 'Your SIP of {{1}} is due on {{2}}.', body_examples: ['5000', '5 Dec'], footer: 'Reply STOP to opt out',
    buttons: [{ type: 'QUICK_REPLY', text: 'Call me' }, { type: 'URL', text: 'Pay', url: 'https://pay.example.com' }],
    ...over,
  });

  const CRED = [{ Id: 'Y', business_acc_id: '9876543210', token: 'private-token' }];

  test("builds Meta components and submits them like Grovit's own create-template", async () => {
    mockWa.getWhatsappCredentialsV2.mockResolvedValue(CRED);
    mockUtils.createWhatsappTemplate.mockResolvedValue(JSON.stringify({ id: '555', status: 'PENDING', category: 'MARKETING' }));
    const res = await run('POST', '/templates', { body: tpl() });
    expect(mockWa.getWhatsappCredentialsV2).toHaveBeenCalledWith('MKT-7', '1226269220564163');
    const [url, token, payload] = mockUtils.createWhatsappTemplate.mock.calls[0];
    expect(url).toMatch(/\/9876543210\/message_templates$/);
    expect(token).toBe('private-token');
    expect(JSON.parse(payload)).toEqual({
      name: 'sip_reminder', category: 'MARKETING', language: 'en',
      components: [
        { type: 'HEADER', format: 'TEXT', text: 'Hello {{1}}', example: { header_text: ['Asha'] } },
        { type: 'BODY', text: 'Your SIP of {{1}} is due on {{2}}.', example: { body_text: [['5000', '5 Dec']] } },
        { type: 'FOOTER', text: 'Reply STOP to opt out' },
        { type: 'BUTTONS', buttons: [{ type: 'QUICK_REPLY', text: 'Call me' }, { type: 'URL', text: 'Pay', url: 'https://pay.example.com' }] },
      ],
    });
    expect(res).toEqual({ id: '555', name: 'sip_reminder', language: 'en', status: 'PENDING', category: 'MARKETING' });
    expect(JSON.stringify(res)).not.toContain('private-token');
    expect(mockAddon.incrementUsage).toHaveBeenCalledWith('MKT-7', 'templates', 1);
  });

  test("Meta's refusal is a 400 with its message; no reply is a 502; no credentials is a 400", async () => {
    mockWa.getWhatsappCredentialsV2.mockResolvedValue(CRED);
    mockUtils.createWhatsappTemplate.mockResolvedValue(JSON.stringify({ error: { message: 'x', error_user_msg: 'Template name already exists.' } }));
    await expect(run('POST', '/templates', { body: tpl() })).rejects.toMatchObject({ status: 400, message: 'Template name already exists.' });
    mockUtils.createWhatsappTemplate.mockResolvedValue(JSON.stringify({ error: { message: 'No response received from server', type: 'NETWORK_ERROR' } }));
    await expect(run('POST', '/templates', { body: tpl() })).rejects.toMatchObject({ status: 502 });
    mockWa.getWhatsappCredentialsV2.mockResolvedValue([{ Id: 'N' }]);
    await expect(run('POST', '/templates', { body: tpl() })).rejects.toMatchObject({ status: 400 });
    expect(mockAddon.incrementUsage).not.toHaveBeenCalled();
  });

  test.each([
    ['bad name', { name: 'SIP Reminder' }, /lowercase/],
    ['bad category', { category: 'AUTHENTICATION' }, /category/],
    ['missing examples', { body_examples: ['5000'] }, /body_examples/],
    ['gapped numbering', { body: 'Hi {{2}}', body_examples: ['x'] }, /without gaps/],
    ['too many buttons', { buttons: [1, 2, 3, 4].map(() => ({ type: 'QUICK_REPLY', text: 'x' })) }, /at most 3/],
    ['link button with a value', { buttons: [{ type: 'URL', text: 'Pay', url: 'https://x.com/{{1}}' }] }, /fixed/],
  ])('refuses %s and submits nothing', async (_label, over, message) => {
    await expect(run('POST', '/templates', { body: tpl(over) })).rejects.toMatchObject({ status: 400, message: expect.stringMatching(message) });
    expect(mockUtils.createWhatsappTemplate).not.toHaveBeenCalled();
  });
});
