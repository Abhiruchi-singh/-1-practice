const mockEmail = {
  saveSmtpConfig: jest.fn(), getSmtpConfig: jest.fn(),
  createTemplate: jest.fn(), updateTemplate: jest.fn(), listTemplates: jest.fn(),
  getTemplate: jest.fn(), deleteTemplate: jest.fn(), executeTemplate: jest.fn(),
  getSendLogs: jest.fn(), getEmailsByRecipient: jest.fn(),
};
const mockCampaigns = {
  createCampaign: jest.fn(), addRecipientsBulk: jest.fn(), getCampaign: jest.fn(),
  listCampaigns: jest.fn(), getCampaignRecipients: jest.fn(), getCampaignAnalytics: jest.fn(),
  cancelCampaign: jest.fn(), deleteCampaign: jest.fn(), updateStatus: jest.fn(), executeCampaign: jest.fn(),
};
jest.mock('../src/modules/marketing/services/Email/emailServices', () => mockEmail);
jest.mock('../src/modules/marketing/services/Email/emailCampaignServices', () => mockCampaigns);
// Sibling features pull in their own service stacks; the registry only needs the record.
jest.mock('../src/modules/core-gateway/features/bookings', () => ({ module: 'BOOKINGS_MANAGEMENT', routes: [] }));
jest.mock('../src/modules/core-gateway/features/whatsapp', () => ({ module: 'WHATSAPP_MARKETING', routes: [] }));
const feature = require('../src/modules/core-gateway/features/email');
const registry = require('../src/modules/core-gateway/features');

const ctx = { businessId: 'b-1', tenantId: 12, actor: { member_id: 'm-9', role: 'owner' }, marketingUserId: 7, marketingCode: 'MKT-7' };
const run = (method, path, req = {}) => {
  const route = feature.routes.find(([m, p]) => m === method && p === path);
  if (!route) throw new Error(`no route ${method} ${path}`);
  return route[2](ctx, { params: {}, query: {}, body: {}, ...req });
};
const all = [mockEmail, mockCampaigns];

const CONFIG = {
  smtp_host: 'smtp.gmail.com', smtp_port: 465, smtp_user: 'adv@firm.in', smtp_password: 'app-secret',
  smtp_from_name: 'Firm', smtp_from_email: 'adv@firm.in', use_ssl: 1, is_active: 1,
};
const TEMPLATE = {
  id: 9, template_name: 'Welcome', subject: 'Hi {{first_name}}', body_html: '<p>Hello {{name}}, code {{promo}}</p>',
  variables: '["first_name","name","promo"]', created_at: 'c', updated_at: 'u', userid: 'MKT-7',
};
const CAMPAIGN = {
  id: 5, campaign_name: 'Diwali', status: 'queued', template_id: 9, template_name: 'Welcome',
  schedule_type: 'scheduled', scheduled_at: '2026-12-01T09:00:00', created_at: 'c', userid: 'MKT-7',
};

beforeEach(() => {
  all.forEach(m => Object.values(m).forEach(f => f.mockReset()));
  mockEmail.getSmtpConfig.mockResolvedValue(CONFIG);
  mockEmail.getTemplate.mockResolvedValue(TEMPLATE);
  mockCampaigns.getCampaign.mockResolvedValue(CAMPAIGN);
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

test('module, registration and routes', () => {
  expect(feature.module).toBe('EMAIL_MARKETING');
  expect(registry['email-marketing']).toBe(feature);
  expect(feature.routes.map(([m, p]) => `${m} ${p}`)).toEqual([
    'GET /sender', 'PUT /sender',
    'GET /templates', 'POST /templates', 'GET /templates/:templateId', 'PUT /templates/:templateId', 'DELETE /templates/:templateId',
    'POST /test',
    'GET /campaigns', 'POST /campaigns',
    'GET /campaigns/:campaignId/recipients', 'POST /campaigns/:campaignId/cancel', 'GET /campaigns/:campaignId', 'DELETE /campaigns/:campaignId',
    'GET /logs', 'GET /history',
  ]);
});

// ── sender ───────────────────────────────────────────────────────────────
test('GET /sender maps the config and never returns the password', async () => {
  const res = await run('GET', '/sender');
  expect(mockEmail.getSmtpConfig).toHaveBeenCalledWith('MKT-7');
  expect(res).toEqual({
    configured: true, host: 'smtp.gmail.com', port: 465, username: 'adv@firm.in',
    from_name: 'Firm', from_email: 'adv@firm.in', use_ssl: true, active: true,
  });
  expect(JSON.stringify(res)).not.toMatch(/app-secret|password/i);
});

test('GET /sender without a config reports unconfigured nulls', async () => {
  mockEmail.getSmtpConfig.mockResolvedValue(null);
  await expect(run('GET', '/sender')).resolves.toEqual({
    configured: false, host: null, port: null, username: null, from_name: null, from_email: null, use_ssl: null, active: null,
  });
});

test('PUT /sender saves through the service and answers the GET shape', async () => {
  mockEmail.getSmtpConfig.mockResolvedValueOnce(null).mockResolvedValueOnce(CONFIG);
  const res = await run('PUT', '/sender', {
    body: { host: 'smtp.gmail.com', port: 465, username: 'adv@firm.in', password: 'app-secret', from_name: 'Firm', from_email: 'adv@firm.in', use_ssl: true, userid: 'other' },
  });
  expect(mockEmail.saveSmtpConfig).toHaveBeenCalledWith('MKT-7', 'smtp.gmail.com', 465, 'adv@firm.in', 'app-secret', 'Firm', 'adv@firm.in', true);
  expect(res.configured).toBe(true);
  expect(JSON.stringify(res)).not.toMatch(/app-secret/);
});

test('PUT /sender: first save without a password is 400; a blank password reuses the stored one', async () => {
  mockEmail.getSmtpConfig.mockResolvedValue(null);
  const body = { host: 'h', port: 587, username: 'u', from_email: 'a@b.in', use_ssl: false };
  await expect(run('PUT', '/sender', { body })).rejects.toMatchObject({ status: 400, message: /password is required/ });
  expect(mockEmail.saveSmtpConfig).not.toHaveBeenCalled();

  mockEmail.getSmtpConfig.mockResolvedValue(CONFIG);
  await run('PUT', '/sender', { body: { ...body, password: '' } });
  expect(mockEmail.saveSmtpConfig).toHaveBeenCalledWith('MKT-7', 'h', 587, 'u', 'app-secret', null, 'a@b.in', false);
});

test.each([
  [{ host: '' }, /host is required/],
  [{ port: 'abc' }, /port must be a positive integer/],
  [{ port: 70000 }, /65535/],
  [{ username: '' }, /username is required/],
  [{ from_email: 'nope' }, /valid email/],
  [{ from_name: 'x'.repeat(101) }, /100/],
  [{ use_ssl: undefined }, /use_ssl is required/],
])('PUT /sender refuses bad input %j with 400 and saves nothing', async (over, message) => {
  const body = { host: 'h', port: 587, username: 'u', from_email: 'a@b.in', use_ssl: true, password: 'p', ...over };
  await expect(run('PUT', '/sender', { body })).rejects.toMatchObject({ status: 400, message: expect.stringMatching(message) });
  expect(mockEmail.saveSmtpConfig).not.toHaveBeenCalled();
});

// ── templates ────────────────────────────────────────────────────────────
test('GET /templates maps rows and parses the variables list', async () => {
  mockEmail.listTemplates.mockResolvedValue([TEMPLATE]);
  const rows = await run('GET', '/templates');
  expect(mockEmail.listTemplates).toHaveBeenCalledWith('MKT-7');
  expect(rows[0]).toEqual({ id: 9, name: 'Welcome', subject: 'Hi {{first_name}}', body_html: TEMPLATE.body_html, variables: ['first_name', 'name', 'promo'], created_at: 'c', updated_at: 'u' });
});

test('POST /templates extracts variables from subject and body, then re-reads the row', async () => {
  mockEmail.createTemplate.mockResolvedValue({ status: 'SUCCESS', template_id: 9 });
  const res = await run('POST', '/templates', { body: { name: 'Welcome', subject: 'Hi {{first_name}}', body_html: '<p>{{name}} {{ promo }} {{name}}</p>' } });
  expect(mockEmail.createTemplate).toHaveBeenCalledWith('MKT-7', 'Welcome', 'Hi {{first_name}}', '<p>{{name}} {{ promo }} {{name}}</p>', ['first_name', 'name', 'promo']);
  expect(mockEmail.getTemplate).toHaveBeenCalledWith(9, 'MKT-7');
  expect(res).toMatchObject({ id: 9, name: 'Welcome' });
});

test.each([
  ['GET', '/templates/:templateId'],
  ['PUT', '/templates/:templateId'],
  ['DELETE', '/templates/:templateId'],
])('%s %s: a foreign or missing template is 404 and nothing is written', async (method, path) => {
  mockEmail.getTemplate.mockResolvedValue(null);
  await expect(run(method, path, { params: { templateId: '9' }, body: { name: 'n', subject: 's', body_html: 'b' } })).rejects.toMatchObject({ status: 404 });
  expect(mockEmail.updateTemplate).not.toHaveBeenCalled();
  expect(mockEmail.deleteTemplate).not.toHaveBeenCalled();
});

test('PUT /templates validates input and updates only the tenant template', async () => {
  mockEmail.updateTemplate.mockResolvedValue({ status: 'SUCCESS' });
  const res = await run('PUT', '/templates/:templateId', { params: { templateId: '9' }, body: { name: 'N', subject: 'S {{x}}', body_html: 'B' } });
  expect(mockEmail.updateTemplate).toHaveBeenCalledWith(9, 'MKT-7', 'N', 'S {{x}}', 'B', ['x']);
  expect(res).toMatchObject({ id: 9 });
  await expect(run('PUT', '/templates/:templateId', { params: { templateId: '9' }, body: { name: 'N' } })).rejects.toMatchObject({ status: 400 });
});

test('DELETE /templates removes the owned template', async () => {
  mockEmail.deleteTemplate.mockResolvedValue({ status: 'SUCCESS' });
  await expect(run('DELETE', '/templates/:templateId', { params: { templateId: '9' } })).resolves.toEqual({ id: 9, deleted: true });
  expect(mockEmail.deleteTemplate).toHaveBeenCalledWith(9, 'MKT-7');
});

test('a bad template id is 400', async () => {
  await expect(run('GET', '/templates/:templateId', { params: { templateId: 'x' } })).rejects.toMatchObject({ status: 400 });
});

// ── campaigns ────────────────────────────────────────────────────────────
test('GET /campaigns pages through the tenant list', async () => {
  mockCampaigns.listCampaigns.mockResolvedValue([CAMPAIGN, { ...CAMPAIGN, id: 6 }]);
  const res = await run('GET', '/campaigns', { query: { page: '2', limit: '2' } });
  expect(mockCampaigns.listCampaigns).toHaveBeenCalledWith('MKT-7', 2, 2);
  expect(res.page).toBe(2);
  expect(res.has_more).toBe(true);
  expect(res.results[0]).toMatchObject({ id: 5, name: 'Diwali', status: 'queued', template_name: 'Welcome', scheduled_at: '2026-12-01T09:00:00' });
  expect(res.results[0]).not.toHaveProperty('userid');
  await expect(run('GET', '/campaigns', { query: { limit: '500' } })).rejects.toMatchObject({ status: 400 });
});

const campaignBody = (over = {}) => ({
  name: 'Diwali push', template_id: 9, schedule: { mode: 'now' }, variables: { promo: 'SAVE20' },
  recipients: [{ email: 'a@x.in', name: 'Asha', variables: { promo: 'A1' } }, { email: ' A@x.in ', name: 'dup' }, { email: 'b@x.in' }],
  userid: 'other', tenant_id: 99,
  ...over,
});

describe('POST /campaigns', () => {
  beforeEach(() => {
    mockCampaigns.createCampaign.mockResolvedValue({ status: 'SUCCESS', campaign_id: 5 });
    mockCampaigns.addRecipientsBulk.mockResolvedValue([{ status: 'SUCCESS' }, { status: 'SUCCESS' }]);
    mockCampaigns.executeCampaign.mockResolvedValue({ success: true });
    mockCampaigns.updateStatus.mockResolvedValue({ status: 'SUCCESS' });
  });

  test('creates, adds deduped recipients and executes an instant campaign', async () => {
    const res = await run('POST', '/campaigns', { body: campaignBody() });
    expect(mockEmail.getTemplate).toHaveBeenCalledWith(9, 'MKT-7');
    expect(mockCampaigns.createCampaign).toHaveBeenCalledWith('MKT-7', 'Diwali push', 9, 'instant', null, { promo: 'SAVE20' });
    expect(mockCampaigns.addRecipientsBulk).toHaveBeenCalledWith(5, 'MKT-7', [
      { email: 'a@x.in', name: 'Asha', variables: { promo: 'A1' } },
      { email: 'b@x.in', name: null, variables: {} },
    ]);
    expect(mockCampaigns.executeCampaign).toHaveBeenCalledWith(5, 'MKT-7');
    expect(mockCampaigns.updateStatus).not.toHaveBeenCalled();
    expect(res).toEqual({ id: 5, name: 'Diwali push', status: 'running', recipients: 2, scheduled_at: null });
  });

  test('a scheduled campaign passes YYYY-MM-DDTHH:mm:00 and is queued', async () => {
    const sendAt = new Date(Date.now() + 3600e3);
    const ist = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
      .format(sendAt).replace(',', '');
    const res = await run('POST', '/campaigns', { body: campaignBody({ schedule: { mode: 'scheduled', send_at: ist } }) });
    const [date, clock] = ist.split(' ');
    expect(mockCampaigns.createCampaign).toHaveBeenCalledWith('MKT-7', 'Diwali push', 9, 'scheduled', `${date}T${clock}:00`, { promo: 'SAVE20' });
    expect(mockCampaigns.updateStatus).toHaveBeenCalledWith(5, 'MKT-7', 'queued');
    expect(mockCampaigns.executeCampaign).not.toHaveBeenCalled();
    expect(res).toEqual({ id: 5, name: 'Diwali push', status: 'queued', recipients: 2, scheduled_at: `${date}T${clock}:00` });
  });

  test('a schedule in the past is 400 and nothing is created', async () => {
    await expect(run('POST', '/campaigns', { body: campaignBody({ schedule: { mode: 'scheduled', send_at: '2020-01-01 09:00' } }) }))
      .rejects.toMatchObject({ status: 400, message: /past/ });
    expect(mockCampaigns.createCampaign).not.toHaveBeenCalled();
  });

  test.each([
    ['no recipients', { recipients: [] }, /at least one/],
    ['too many recipients', { recipients: Array(5001).fill({ email: 'a@x.in' }) }, /5000/],
    ['a bad recipient email', { recipients: [{ email: 'nope' }] }, /valid email/],
    ['a bad schedule mode', { schedule: { mode: 'later' } }, /schedule.mode/],
    ['a bad send_at', { schedule: { mode: 'scheduled', send_at: 'soon' } }, /YYYY-MM-DD HH:mm/],
    ['no name', { name: ' ' }, /name is required/],
    ['variables not an object', { variables: ['x'] }, /object of string values/],
  ])('refuses %s with 400 and creates nothing', async (_label, over, message) => {
    await expect(run('POST', '/campaigns', { body: campaignBody(over) })).rejects.toMatchObject({ status: 400, message: expect.stringMatching(message) });
    expect(mockCampaigns.createCampaign).not.toHaveBeenCalled();
  });

  test('a template that is not the tenant\'s is 404 and nothing is created', async () => {
    mockEmail.getTemplate.mockResolvedValue(null);
    await expect(run('POST', '/campaigns', { body: campaignBody() })).rejects.toMatchObject({ status: 404 });
    expect(mockCampaigns.createCampaign).not.toHaveBeenCalled();
  });

  test('a refused create passes the procedure message on', async () => {
    mockCampaigns.createCampaign.mockResolvedValue({ status: 'FAIL', message: 'Campaign name already exists' });
    await expect(run('POST', '/campaigns', { body: campaignBody() })).rejects.toMatchObject({ status: 400, message: 'Campaign name already exists' });
    expect(mockCampaigns.addRecipientsBulk).not.toHaveBeenCalled();
  });
});

test('GET /campaigns/:campaignId returns the campaign row and funnel counts', async () => {
  mockCampaigns.getCampaignAnalytics.mockResolvedValue({ counts: { submitted: 10, pending: 2, sent: 7, failed: 1, read: 4, clicked: 3 } });
  const res = await run('GET', '/campaigns/:campaignId', { params: { campaignId: '5' } });
  expect(mockCampaigns.getCampaign).toHaveBeenCalledWith(5, 'MKT-7');
  expect(res).toEqual({
    campaign: expect.objectContaining({ id: 5, name: 'Diwali', status: 'queued' }),
    counts: { submitted: 10, pending: 2, sent: 7, failed: 1, opened: 4, clicked: 3 },
  });
});

test('GET /campaigns/:campaignId/recipients pages recipient rows', async () => {
  mockCampaigns.getCampaignRecipients.mockResolvedValue([{ id: 1, email: 'a@x.in', name: 'Asha', status: 'sent', sent_at: 's', open_count: 2, clicked_at: 'c', click_count: 1 }]);
  const res = await run('GET', '/campaigns/:campaignId/recipients', { params: { campaignId: '5' }, query: { page: '2', limit: '25' } });
  expect(mockCampaigns.getCampaignRecipients).toHaveBeenCalledWith(5, 'MKT-7', 25, 25);
  expect(res).toEqual({
    results: [{ id: 1, email: 'a@x.in', name: 'Asha', status: 'sent', error: null, sent_at: 's', opened_at: null, open_count: 2, clicked_at: 'c', click_count: 1 }],
    page: 2, has_more: false,
  });
  await expect(run('GET', '/campaigns/:campaignId/recipients', { params: { campaignId: '5' }, query: { limit: '0' } })).rejects.toMatchObject({ status: 400 });
});

test.each([
  ['GET', '/campaigns/:campaignId'],
  ['GET', '/campaigns/:campaignId/recipients'],
  ['POST', '/campaigns/:campaignId/cancel'],
  ['DELETE', '/campaigns/:campaignId'],
])('%s %s: a foreign campaign is 404 and nothing is read or written', async (method, path) => {
  mockCampaigns.getCampaign.mockResolvedValue(null);
  await expect(run(method, path, { params: { campaignId: '5' } })).rejects.toMatchObject({ status: 404 });
  expect(mockCampaigns.getCampaignAnalytics).not.toHaveBeenCalled();
  expect(mockCampaigns.getCampaignRecipients).not.toHaveBeenCalled();
  expect(mockCampaigns.cancelCampaign).not.toHaveBeenCalled();
  expect(mockCampaigns.deleteCampaign).not.toHaveBeenCalled();
});

test('a bad campaign id is 400', async () => {
  await expect(run('GET', '/campaigns/:campaignId', { params: { campaignId: 'x' } })).rejects.toMatchObject({ status: 400 });
});

test('cancel and delete run the SP and pass a refusal on as 400, never 409', async () => {
  mockCampaigns.cancelCampaign.mockResolvedValue({ status: 'SUCCESS', message: 'ok' });
  await expect(run('POST', '/campaigns/:campaignId/cancel', { params: { campaignId: '5' } })).resolves.toEqual({ id: 5, status: 'cancelled' });
  expect(mockCampaigns.cancelCampaign).toHaveBeenCalledWith(5, 'MKT-7');

  mockCampaigns.deleteCampaign.mockResolvedValue({ status: 'FAIL', message: 'Only draft or queued campaigns can be deleted' });
  await expect(run('DELETE', '/campaigns/:campaignId', { params: { campaignId: '5' } }))
    .rejects.toMatchObject({ status: 400, message: 'Only draft or queued campaigns can be deleted' });

  mockCampaigns.cancelCampaign.mockResolvedValue({ status: 'FAIL', message: 'Campaign already completed' });
  await expect(run('POST', '/campaigns/:campaignId/cancel', { params: { campaignId: '5' } }))
    .rejects.toMatchObject({ status: 400, message: 'Campaign already completed' });
});

// ── test send, logs, history ─────────────────────────────────────────────
test('POST /test sends through executeTemplate for the tenant template', async () => {
  mockEmail.executeTemplate.mockResolvedValue({ success: true, messageId: 'msg-1' });
  const res = await run('POST', '/test', { body: { template_id: 9, variables: { promo: 'X' }, to: { email: 'me@firm.in', name: 'Me' } } });
  expect(mockEmail.getTemplate).toHaveBeenCalledWith(9, 'MKT-7');
  expect(mockEmail.executeTemplate).toHaveBeenCalledWith('MKT-7', 9, 'me@firm.in', 'Me', { promo: 'X' });
  expect(res).toEqual({ status: 'sent', message_id: 'msg-1' });
});

test('POST /test: foreign template 404, send failure is 400 with the error text', async () => {
  mockEmail.getTemplate.mockResolvedValue(null);
  await expect(run('POST', '/test', { body: { template_id: 9, to: { email: 'a@b.in' } } })).rejects.toMatchObject({ status: 404 });
  expect(mockEmail.executeTemplate).not.toHaveBeenCalled();

  mockEmail.getTemplate.mockResolvedValue(TEMPLATE);
  mockEmail.executeTemplate.mockResolvedValue({ success: false, error: 'SMTP auth failed' });
  await expect(run('POST', '/test', { body: { template_id: 9, to: { email: 'a@b.in' } } }))
    .rejects.toMatchObject({ status: 400, message: 'SMTP auth failed' });
});

test('GET /logs pages the send log', async () => {
  mockEmail.getSendLogs.mockResolvedValue([{ id: 1, template_id: 9, template_name: 'Welcome', recipient_email: 'a@x.in', recipient_name: 'A', subject: 'Hi', status: 'sent', sent_at: 's' }]);
  const res = await run('GET', '/logs', { query: { limit: '50' } });
  expect(mockEmail.getSendLogs).toHaveBeenCalledWith('MKT-7', 50, 0);
  expect(res.results[0]).toEqual({ id: 1, template_id: 9, template_name: 'Welcome', email: 'a@x.in', name: 'A', subject: 'Hi', status: 'sent', error: null, sent_at: 's' });
  expect(res.has_more).toBe(false);
});

test('GET /history merges transactional and campaign rows newest first', async () => {
  mockEmail.getEmailsByRecipient.mockResolvedValue({
    userFound: true, email: 'a@x.in',
    transactional: [{ id: 1, template_name: 'Welcome', recipient_email: 'a@x.in', subject: 'Hi', status: 'sent', sent_at: '2026-01-02 10:00:00', source: 'transactional' }],
    campaigns: [{ id: 2, campaign_id: 5, campaign_name: 'Diwali', template_name: 'Welcome', status: 'sent', sent_at: '2026-01-03 10:00:00', opened_at: 'o', source: 'campaign' }],
    totals: { transactional: 1, campaigns: 1, all: 2 },
  });
  const res = await run('GET', '/history', { query: { email: 'a@x.in' } });
  expect(mockEmail.getEmailsByRecipient).toHaveBeenCalledWith('MKT-7', 'a@x.in', { limit: 50, offset: 0 });
  expect(res.totals).toEqual({ transactional: 1, campaigns: 1, all: 2 });
  expect(res.results.map(r => r.source)).toEqual(['campaign', 'test']);
  expect(res.results[0]).toMatchObject({ id: 2, campaign_id: 5, campaign_name: 'Diwali', opened_at: 'o' });
  expect(res.results[1]).toMatchObject({ id: 1, source: 'test', subject: 'Hi' });
});

test('GET /history requires a valid email', async () => {
  await expect(run('GET', '/history')).rejects.toMatchObject({ status: 400 });
  await expect(run('GET', '/history', { query: { email: 'nope' } })).rejects.toMatchObject({ status: 400 });
  expect(mockEmail.getEmailsByRecipient).not.toHaveBeenCalled();
});

test('PUT /sender surfaces an SP refusal as 400 and does not re-read', async () => {
  mockEmail.saveSmtpConfig.mockResolvedValue({ status: 'FAIL', message: 'SMTP details rejected' });
  const body = { host: 'h', port: 465, username: 'u', password: 'p', from_email: 'a@b.in', use_ssl: true };
  await expect(run('PUT', '/sender', { body })).rejects.toMatchObject({ status: 400, message: 'SMTP details rejected' });
  expect(mockEmail.saveSmtpConfig).toHaveBeenCalledTimes(1);
  // One read to check for an existing config; the post-save re-read must not happen after a refusal.
  expect(mockEmail.getSmtpConfig).toHaveBeenCalledTimes(1);
});

test('GET /history page 2 continues exactly where page 1 ended across both sources', async () => {
  const t = (id, at) => ({ id, template_name: 'Welcome', recipient_email: 'a@x.in', subject: 'T', status: 'sent', sent_at: at, source: 'transactional' });
  const c = (id, at) => ({ id, campaign_id: 5, campaign_name: 'Diwali', template_name: 'Welcome', status: 'sent', sent_at: at, source: 'campaign' });
  // Interleaved newest-first: c1, t1, t2, c2, t3. Page size 2 → page 1 = [c1, t1], page 2 = [t2, c2].
  mockEmail.getEmailsByRecipient.mockResolvedValue({
    userFound: true, email: 'a@x.in',
    transactional: [t(11, '2026-01-04 10:00:00'), t(12, '2026-01-03 10:00:00'), t(13, '2026-01-01 10:00:00')],
    campaigns: [c(21, '2026-01-05 10:00:00'), c(22, '2026-01-02 10:00:00')],
    totals: { transactional: 3, campaigns: 2, all: 5 },
  });

  const p1 = await run('GET', '/history', { query: { email: 'a@x.in', limit: '2', page: '1' } });
  expect(mockEmail.getEmailsByRecipient).toHaveBeenLastCalledWith('MKT-7', 'a@x.in', { limit: 2, offset: 0 });
  expect(p1.results.map(r => `${r.source}:${r.id}`)).toEqual(['campaign:21', 'test:11']);
  expect(p1.has_more).toBe(true);

  const p2 = await run('GET', '/history', { query: { email: 'a@x.in', limit: '2', page: '2' } });
  expect(mockEmail.getEmailsByRecipient).toHaveBeenLastCalledWith('MKT-7', 'a@x.in', { limit: 4, offset: 0 });
  expect(p2.results.map(r => `${r.source}:${r.id}`)).toEqual(['test:12', 'campaign:22']);
  expect(p2.has_more).toBe(true); // 2 + 2 < 5

  const p3 = await run('GET', '/history', { query: { email: 'a@x.in', limit: '2', page: '3' } });
  expect(p3.results.map(r => `${r.source}:${r.id}`)).toEqual(['test:13']);
  expect(p3.has_more).toBe(false); // 4 + 2 > 5
});
