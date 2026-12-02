const crypto = require('crypto');
let mockLinks = [], mockEnabled = true;
const mockCalls = [];
jest.mock('../src/config/db', () => ({ query: async (_sql, params) => { mockCalls.push(['links', params]); return [mockLinks]; } }));
jest.mock('../src/modules/core-sso/core-sso.oidc', () => ({ assertEnabled: () => {}, verifyProvisionToken: async token => JSON.parse(token) }));
jest.mock('../src/modules/core-sso/core-sso.contacts', () => ({
  marketingAccountRow: async () => ({ pkUserId: 7, usCode: 'MKT-7', tenantId: 12 }),
  refuse: (statusCode, reason, message) => Object.assign(new Error(message), { statusCode, syncReason: reason }),
}));
jest.mock('../src/modules/core-sso/core-sso.analytics', () => ({ dateRange: (fromDate, toDate) => ({ fromDate, toDate }) }));
jest.mock('../src/modules/entitlement/entitlement.service', () => ({ getEffectiveEntitlements: async () => ({ entitlements: ['ADVANCE_ANALYTICS', 'WHATSAPP_MARKETING', 'EMAIL_MARKETING', 'SMS_MARKETING'].map(accessCode => ({ accessType: 'MODULE', accessCode, isEnabled: mockEnabled })) }) }));
jest.mock('../src/modules/marketing/services/Analytics/commonAnalyticsService', () => ({ getCommonAnalytics: async args => { mockCalls.push(['report', args]); return { overall: { totalCampaigns: 0 } }; } }));
const api = require('../src/modules/core-sso/core-sso.scoped-analytics');
const id = '6e1e90ec-d8ec-4eaa-a6ad-743e53c29cb9';
function signed(body) {
  const bytes = Buffer.from(JSON.stringify(body));
  return [JSON.stringify({ business_id: 'business-1', body_sha256: crypto.createHash('sha256').update(bytes).digest('hex') }), bytes, body];
}
const body = () => ({ business_id: 'business-1', date_from: '2026-10-01', date_to: '2026-10-31', scopes: [{ id: 'overall', client_ids: [id] }] });
beforeEach(() => { mockCalls.length = 0; mockLinks = []; mockEnabled = true; });
test('signature and Business bind the exact scope', async () => {
  const args = signed(body()); args[2] = { ...args[2], business_id: 'other-business' };
  await expect(api.scopedReport(...args)).rejects.toMatchObject({ statusCode: 401 });
  expect(mockCalls).toEqual([]);
});
test('unmapped or empty scopes never fall back to whole-account counters', async () => {
  const result = await api.scopedReport(...signed(body()));
  expect(result.results[0].unlinked_clients).toEqual([id]);
  expect(mockCalls.filter(call => call[0] === 'report').every(call => Array.isArray(call[1].contactIds) && call[1].contactIds.length === 0)).toBe(true);
});
test('Core UUIDs resolve only through the signed Business and owned links', async () => {
  mockLinks = [{ core_client_id: id, contact_id: 5 }];
  const result = await api.scopedReport(...signed(body()));
  expect(mockCalls[0]).toEqual(['links', [7, 'business-1', id]]);
  expect(mockCalls.filter(call => call[0] === 'report').every(call => call[1].contactIds[0] === 5 && call[1].userid === 'MKT-7')).toBe(true);
  expect(result.results[0].linked_clients).toBe(1);
});
test('existing Grovit module entitlement denies a report before querying contacts', async () => {
  mockEnabled = false;
  await expect(api.scopedReport(...signed(body()))).rejects.toMatchObject({ statusCode: 403, syncReason: 'not_in_plan' });
  expect(mockCalls).toEqual([]);
});
test('provider identifiers and unbounded scopes are not accepted', async () => {
  const data = body(); data.scopes[0].client_ids = ['123'];
  await expect(api.scopedReport(...signed(data))).rejects.toMatchObject({ statusCode: 400 });
});
