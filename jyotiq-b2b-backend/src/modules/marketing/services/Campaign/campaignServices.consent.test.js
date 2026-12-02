jest.mock('../../config/db', () => ({ query: jest.fn() }));

const db = require('../../config/db');
const CampaignServices = require('./campaignServices');

beforeEach(() => jest.clearAllMocks());

// ---------- whatsapp_campaign_consent helpers ----------

test('getConsentAsk returns the row for (campaign, mobile) or null', async () => {
  db.query.mockResolvedValueOnce([[{ id: 9, state: 'ASKED', asked_at: '2024-01-01 00:00:00', ask_attempts: 1 }]]);
  const ask = await CampaignServices.getConsentAsk(42, '917524807719');
  expect(db.query).toHaveBeenCalledWith(
    expect.stringContaining('FROM whatsapp_campaign_consent'),
    [42, '917524807719']
  );
  expect(ask).toMatchObject({ id: 9, state: 'ASKED' });

  db.query.mockResolvedValueOnce([[]]);
  expect(await CampaignServices.getConsentAsk(42, '917524807719')).toBeNull();
});

test('getConsentAsk returns TRACKING_UNAVAILABLE sentinel when the table is missing', async () => {
  // Fail-closed: without the unique-key dedup a null result would make the
  // cron resend the consent template every tick.
  const err = new Error("Table 'x.whatsapp_campaign_consent' doesn't exist");
  err.code = 'ER_NO_SUCH_TABLE';
  db.query.mockRejectedValueOnce(err);
  const res = await CampaignServices.getConsentAsk(42, '917524807719');
  expect(res).toEqual({ state: 'TRACKING_UNAVAILABLE', error: 'ER_NO_SUCH_TABLE' });
});

test('recordConsentAsk inserts ASKED with ON DUPLICATE — never double-asks', async () => {
  db.query.mockResolvedValueOnce([{ affectedRows: 1 }]);
  await CampaignServices.recordConsentAsk({
    campaignId: 42, recipientId: 7, mobile: '917524807719', userid: 'A1035', consentMessageId: 'wamid.X'
  });
  const [sql, params] = db.query.mock.calls[0];
  expect(sql).toContain('INSERT INTO whatsapp_campaign_consent');
  expect(sql).toContain("'ASKED'");
  expect(sql).toContain('ON DUPLICATE KEY UPDATE');
  expect(params).toEqual([42, 7, '917524807719', 'A1035', 'whatsapp_consent', 'wamid.X', null]);
});

test('recordConsentAsk carries the real send time for a shared cross-campaign ask', async () => {
  db.query.mockResolvedValueOnce([{ affectedRows: 1 }]);
  await CampaignServices.recordConsentAsk({
    campaignId: 43, recipientId: 8, mobile: '917524807719', userid: 'A1035',
    askedAt: '2024-01-01 10:00:00'
  });
  const [sql, params] = db.query.mock.calls[0];
  expect(sql).toContain('COALESCE(?, NOW())');
  expect(params[6]).toBe('2024-01-01 10:00:00');
});

test('getRecentConsentAskForMobile finds a fresh ASKED row in any campaign', async () => {
  db.query.mockResolvedValueOnce([[{ id: 5, campaign_id: 40, state: 'ASKED', asked_at: '2024-01-01 10:00:00' }]]);
  const ask = await CampaignServices.getRecentConsentAskForMobile('917524807719');
  const [sql, params] = db.query.mock.calls[0];
  expect(sql).toContain("state = 'ASKED'");
  expect(sql).toContain('INTERVAL ? HOUR');
  expect(params).toEqual(['7524807719', 24]);
  expect(ask).toMatchObject({ id: 5, campaign_id: 40 });
});

test('recordConsentAskAttempt marks ASK_FAILED — never sits in the wait window', async () => {
  db.query.mockResolvedValueOnce([{ affectedRows: 1 }]);
  await CampaignServices.recordConsentAskAttempt(42, '917524807719', 'meta error');
  const [sql, params] = db.query.mock.calls[0];
  expect(sql).toContain("'ASK_FAILED'");
  expect(sql).not.toContain("'ASKED', NOW(), 0");
  expect(params).toEqual([42, '917524807719', 'meta error']);
});

test('markConsentGrantedIfAsked flips only ASKED rows', async () => {
  db.query.mockResolvedValueOnce([{ affectedRows: 1 }]);
  await CampaignServices.markConsentGrantedIfAsked(42, '917524807719');
  const [sql, params] = db.query.mock.calls[0];
  expect(sql).toContain("state = 'GRANTED'");
  expect(sql).toContain("state = 'ASKED'");
  expect(params).toEqual([42, '917524807719']);
});

test('markConsentDeclinedIfAsked flips only ASKED rows', async () => {
  db.query.mockResolvedValueOnce([{ affectedRows: 1 }]);
  await CampaignServices.markConsentDeclinedIfAsked(42, '917524807719');
  const [sql, params] = db.query.mock.calls[0];
  expect(sql).toContain("state = 'DECLINED'");
  expect(params).toEqual([42, '917524807719']);
});

test('markConsentExpired flips by row id', async () => {
  db.query.mockResolvedValueOnce([{ affectedRows: 1 }]);
  await CampaignServices.markConsentExpired(9);
  const [sql, params] = db.query.mock.calls[0];
  expect(sql).toContain("state = 'EXPIRED'");
  expect(params).toEqual([9]);
});

test('getCampaignConsentSummary maps per-state counts', async () => {
  db.query.mockResolvedValueOnce([[
    { state: 'ASKED', count: 5 },
    { state: 'GRANTED', count: 3 },
    { state: 'DECLINED', count: 1 },
    { state: 'EXPIRED', count: 2 },
    { state: 'ASK_FAILED', count: 1 },
  ]]);
  const s = await CampaignServices.getCampaignConsentSummary(42);
  expect(s).toEqual({ asked: 5, granted: 3, declined: 1, expired: 2, ask_failed: 1, waiting: 5 });
});

test('optInContact flips waiting consent asks to GRANTED', async () => {
  db.query.mockImplementation(async (sql) => {
    if (sql.includes('FROM aks_user_login')) return [[{ pk_user_id: 7 }]];
    if (sql.startsWith('UPDATE aks_user_contacts')) return [{ affectedRows: 1 }];
    if (sql.includes('UPDATE whatsapp_campaign_consent')) return [{ affectedRows: 1 }];
    throw new Error(`Unexpected SQL: ${sql.slice(0, 80)}`);
  });
  const affected = await CampaignServices.optInContact('A1035', '91', '7524807719', 'whatsapp_button_opt_in');
  expect(affected).toBe(1);
  const flipCall = db.query.mock.calls.find(([sql]) => sql.includes('UPDATE whatsapp_campaign_consent'));
  expect(flipCall[0]).toContain("state = 'GRANTED'");
  expect(flipCall[1]).toEqual(['A1035', '7524807719']);
});

// ---------- includePendingConsent filter ----------

function mockContactsQuery() {
  const seen = [];
  db.query.mockImplementation(async (sql, params = []) => {
    seen.push(sql);
    if (sql.includes('FROM aks_user_login')) return [[{ pk_user_id: 7 }]];
    if (sql.includes('pk_campaign_id')) return [[{ pk_campaign_id: 1 }]];
    if (sql.includes('COUNT(')) return [[{ total: 0 }]];
    return [[]];
  });
  return seen;
}

test('campaign context filters to opt_in = 1 by default', async () => {
  const seen = mockContactsQuery();
  await CampaignServices.getCampaignContactsWithPagination('A1035', 1, 50, { context: 'campaign' });
  const whereSql = seen.find((s) => s.includes('FROM aks_user_contacts a'));
  expect(whereSql).toContain('a.opt_in = 1');
});

test('includePendingConsent lifts the opt_in = 1 quarantine', async () => {
  const seen = mockContactsQuery();
  await CampaignServices.getCampaignContactsWithPagination('A1035', 1, 50, {
    context: 'campaign', includePendingConsent: true
  });
  const whereSql = seen.find((s) => s.includes('FROM aks_user_contacts a'));
  expect(whereSql).not.toContain('a.opt_in = 1');
});

test('includePendingConsent does not affect non-campaign callers (no quarantine anyway)', async () => {
  const seen = mockContactsQuery();
  await CampaignServices.getCampaignContactsWithPagination('A1035', 1, 50, { includePendingConsent: true });
  const whereSql = seen.find((s) => s.includes('FROM aks_user_contacts a'));
  expect(whereSql).not.toContain('a.opt_in = 1');
});
