/**
 * Read-only analytics for Core (core-sso.analytics.js): the marketing account always comes from the
 * signed Business, never from the request, and another business's campaign is not readable.
 */
process.env.CORE_SSO_ISSUER = 'https://core.test/accounts';
process.env.CORE_SSO_CLIENT_SECRET = 'x';
process.env.CORE_SSO_REDIRECT_URI = 'https://grovit-api.test/api/auth/core/callback';

const mockCalls = [];
let mockClaims = { business_id: 'biz-1' };
let mockRows = [{ id: 1 }];
const mockQueries = [];
jest.mock('../src/config/db', () => ({
  query: async (sql, params) => { mockQueries.push({ sql, params }); return [mockRows]; }
}));

jest.mock('../src/modules/core-sso/core-sso.oidc', () => ({
  assertEnabled: () => {},
  verifyProvisionToken: async (token, purpose) => {
    if (token !== 'good' || purpose !== 'analytics') {
      const e = new Error('bad token'); e.statusCode = 401; throw e;
    }
    return mockClaims;
  }
}));
jest.mock('../src/modules/core-sso/core-sso.contacts', () => ({
  refuse: (statusCode, reason, message) => Object.assign(new Error(message), { statusCode, syncReason: reason }),
  marketingAccountRow: async (biz) => {
    if (biz !== 'biz-1') throw Object.assign(new Error('missing'), { statusCode: 409, syncReason: 'marketing_account_missing' });
    return { pkUserId: 7, usCode: 'MKT-7' };
  }
}));
jest.mock('../src/modules/marketing/services/Campaign/campaignServices', () => ({
  getChannelAnalyticsOverview: async (...args) => { mockCalls.push(['overview', ...args]); return { user: { userid: 'MKT-7' }, overall: { totalCampaigns: 1 } }; },
  getCampaignsV1: async (userid) => { mockCalls.push(['campaigns', userid]); return [{ id: 11, campaign_name: 'Diwali', channel: 'Whatsapp', status: 'SENT', indate: '2026-10-30' }]; },
  getCampaignFunnelAnalytics: async (id) => ({ campaign: { campaignId: id, userId: id === 11 ? 7 : 99, campaignName: 'x' }, counts: { sent: 5 } })
}));
jest.mock('../src/modules/marketing/services/Analytics/commonAnalyticsService', () => ({
  getCommonAnalytics: async (filters) => { mockCalls.push(['daily', filters]); return { userid: 'MKT-7', series: [] }; }
}));

const analytics = require('../src/modules/core-sso/core-sso.analytics');

beforeEach(() => { mockCalls.length = 0; mockQueries.length = 0; mockRows = [{ id: 1 }]; mockClaims = { business_id: 'biz-1' }; });

test('overview uses the signed Business\'s marketing account and hides its id', async () => {
  const data = await analytics.overview('good', { from: '2026-10-01', to: '2026-10-31', userid: 'SOMEONE-ELSE' });
  expect(mockCalls).toEqual([['overview', 'MKT-7', '2026-10-01', '2026-10-31']]);
  expect(data).toEqual({ overall: { totalCampaigns: 1 } });
});

test('daily validates the channel and passes only safe filters', async () => {
  await analytics.daily('good', { from: '2026-10-01', to: '2026-10-02', channel: 'sms', campaignId: 5 });
  expect(mockCalls[0][1]).toEqual({ userid: 'MKT-7', fromDate: '2026-10-01', toDate: '2026-10-02 23:59:59', granularity: 'DAY', channel: 'SMS' });
  await expect(analytics.daily('good', { from: '2026-10-01', to: '2026-10-02', channel: 'FAX' })).rejects.toMatchObject({ statusCode: 400 });
});

test('bad dates are refused', async () => {
  await expect(analytics.overview('good', { from: '2026-10-05', to: '2026-10-01' })).rejects.toMatchObject({ statusCode: 400 });
  await expect(analytics.overview('good', { from: 'yesterday', to: '2026-10-01' })).rejects.toMatchObject({ statusCode: 400 });
  await expect(analytics.overview('good', { from: '2024-01-01', to: '2026-10-01' })).rejects.toMatchObject({ statusCode: 400 });
});

test('campaign list is mapped to a small stable shape', async () => {
  expect(await analytics.campaigns('good')).toEqual([
    { id: 11, name: 'Diwali', channel: 'Whatsapp', status: 'SENT', created_at: '2026-10-30', scheduled_at: null }
  ]);
});

test('another business\'s campaign answers 404, own campaign hides the internal user id', async () => {
  await expect(analytics.campaign('good', '12')).rejects.toMatchObject({ statusCode: 404 });
  const own = await analytics.campaign('good', '11');
  expect(own.campaign).toEqual({ campaignId: 11, campaignName: 'x' });
});

test('wrong token or a Business without a marketing account is refused', async () => {
  await expect(analytics.campaigns('bad')).rejects.toMatchObject({ statusCode: 401 });
  mockClaims = { business_id: 'biz-2' };
  await expect(analytics.campaigns('good')).rejects.toMatchObject({ statusCode: 409, syncReason: 'marketing_account_missing' });
});

test('report forwards validated, account-owned filters and never a requested account id', async () => {
  await analytics.daily('good', { from: '2026-10-01', to: '2026-10-02', channel: 'SMS', campaign_id: '11', contact_id: '5', userid: 'other' });
  expect(mockQueries.map(q => q.params)).toEqual([[7, 11], [7, 5]]);
  expect(mockCalls[0][1]).toMatchObject({ userid: 'MKT-7', channel: 'SMS', campaignId: 11, contactId: 5 });
});

test('campaign/template IDs require a channel; invalid and foreign filters are rejected before reporting', async () => {
  const dates = { from: '2026-10-01', to: '2026-10-02' };
  for (const extra of [{ campaign_id: '11' }, { template_id: 'x' }, { contact_id: '-1' }, { channel: 'SMS', campaign_id: 1, template_id: 'x' }]) {
    await expect(analytics.daily('good', { ...dates, ...extra })).rejects.toMatchObject({ statusCode: 400 });
  }
  mockRows = [];
  await expect(analytics.daily('good', { ...dates, contact_id: '999' })).rejects.toMatchObject({ statusCode: 404 });
  expect(mockCalls).toEqual([]);
});

test('filter lookups are account-scoped, bounded, searched literally and paginated', async () => {
  mockRows = [{ id: '1', label: 'A', channel: 'SMS' }, { id: '2', label: 'B', channel: 'SMS' }];
  expect(await analytics.filterOptions('good', { kind: 'campaign', channel: 'SMS', search: '50%_', page: '2', limit: '1' }))
    .toEqual({ results: [mockRows[0]], page: 2, has_more: true });
  expect(mockQueries[0].params).toEqual([7, '%50=%=_%', 2, 1]);
  expect(mockQueries[0].sql).toContain('sms_campaign');
  expect(mockQueries[0].sql).not.toContain('email_campaigns');
  await expect(analytics.filterOptions('good', { kind: 'contact', limit: 500 })).rejects.toMatchObject({ statusCode: 400 });
  await expect(analytics.filterOptions('bad', { kind: 'contact' })).rejects.toMatchObject({ statusCode: 401 });
});

test('impossible calendar dates are rejected', async () => {
  expect(() => analytics.dateRange('2026-02-30', '2026-03-01')).toThrow('Invalid date range');
});
