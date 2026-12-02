/** Regression: every contact-filtered section must use recipient counts, never full campaign counters. */
const mockQueries = [];
let mockChannel = 'sms';
jest.mock('../src/modules/marketing/config/db', () => ({
  query: async (sql, params) => {
    mockQueries.push({ sql, params });
    if (sql.includes('FROM aks_user_login')) return [[{ pk_user_id: 7, us_code: 'MKT-7' }]];
    if (sql.includes('information_schema.COLUMNS')) return [[{ cnt: 1 }]];
    if (sql.includes('SELECT id FROM sms_campaign')) return [[{ id: 11 }]];
    if (sql.includes('COUNT(*) AS uploaded') && sql.includes(mockChannel === 'sms' ? 'sms_campaign_recipient' : 'email_campaign_recipients')) {
      return [[{ campaign_id: 11, campaign_name: 'Reminder', template_id: 'reminder', campaign_start: '2026-10-01', dt: '2026-10-01', uploaded: 1, delivered: null, read: mockChannel === 'email' ? 1 : null, clicked: null, failed: 0 },
        { campaign_id: 12, campaign_name: 'News', template_id: 'reminder', campaign_start: '2026-10-02', dt: '2026-10-02', uploaded: 1, delivered: null, read: mockChannel === 'email' ? 0 : null, clicked: null, failed: 1 }]];
    }
    return [[]];
  }
}));
const common = require('../src/modules/marketing/services/Analytics/commonAnalyticsService');
test('empty authorized contact arrays keep every SQL section scoped to no recipients', async () => {
  mockQueries.length = 0;
  await common.getCommonAnalytics({ userid: 'MKT-7', fromDate: '2026-10-01', toDate: '2026-10-02', channel: 'SMS', contactIds: [] });
  const recipient = mockQueries.find(q => q.sql.includes('COUNT(*) AS uploaded'));
  expect(recipient.sql).toContain('AND 1=0');
  expect(recipient.sql).toContain('owned.pk_contact_id IN (NULL)');
});
beforeEach(() => { mockQueries.length = 0; });
test.each(['SMS', 'EMAIL'])('contact-filtered %s summary, trends and top templates agree', async channel => {
  mockChannel = channel.toLowerCase();
  const report = await common.getCommonAnalytics({ userid: 'MKT-7', fromDate: '2026-10-01', toDate: '2026-10-02 23:59:59', channel, contactId: 5 });
  expect(report.overall.counts.uploaded).toBe(2);
  expect(report.overall.counts.delivered).toBeNull();
  expect(report.topCampaigns.map(row => row.counts.uploaded)).toEqual([1, 1]);
  expect(report.topTemplates[0].counts.uploaded).toBe(2);
  expect(report.trend.reduce((sum, point) => sum + point[mockChannel].uploaded, 0)).toBe(2);
  expect(report.trend.map(point => point.date)).toEqual(['2026-10-01', '2026-10-02']);
  const recipient = mockQueries.find(query => query.sql.includes('COUNT(*) AS uploaded'));
  expect(recipient.sql).toContain('owned.fk_user_id = ?');
  expect(recipient.params.slice(-2)).toEqual([5, 7]);
  expect(mockQueries.some(query => query.sql.includes('SUM(c.total_recipients)'))).toBe(false);
});

test('an explicitly selected SMS campaign never resolves to a WhatsApp campaign with the same ID', async () => {
  mockChannel = 'sms';
  const report = await common.getCommonAnalytics({ userid: 'MKT-7', fromDate: '2026-10-01', toDate: '2026-10-02 23:59:59', channel: 'SMS', campaignId: 11, contactId: 5 });
  expect(Object.keys(report.channels)).toEqual(['sms']);
  expect(mockQueries.some(query => query.sql.includes('SELECT pk_campaign_id FROM aks_user_campaign'))).toBe(false);
});

test('SMS template details use the contact-filtered campaign count', async () => {
  mockChannel = 'sms';
  const report = await common.getCommonAnalytics({ userid: 'MKT-7', fromDate: '2026-10-01', toDate: '2026-10-02 23:59:59', channel: 'SMS', templateId: 'reminder', contactId: 5 });
  expect(report.templateDetail).toMatchObject({ templateId: 'reminder', channel: 'SMS', campaignsRun: 2 });
  expect(report.topTemplates).toBeNull();
});
