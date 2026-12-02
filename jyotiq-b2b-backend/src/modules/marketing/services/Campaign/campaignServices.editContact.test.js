jest.mock('../../config/db', () => ({ query: jest.fn() }));

const db = require('../../config/db');
const CampaignServices = require('./campaignServices');

// opt_in tri-state: NULL = consent pending (yellow), 1 = opted in, 0 = opted out.
// The mock below simulates aks_user_contacts plus the real behavior of
// sp_contact_edit_contacts_campaign_v1, whose UPDATE does COALESCE(_opt_in, 1)
// — a NULL opt_in param is stored as 1. optIn is bind param index 17 of 22.
function mockContactsTable(initialOptIn) {
  const store = { opt_in: initialOptIn };
  db.query.mockImplementation(async (sql, params = []) => {
    if (sql.startsWith('SELECT opt_in FROM aks_user_contacts')) {
      return [[{ opt_in: store.opt_in }]];
    }
    if (sql.startsWith('CALL sp_contact_edit_contacts_campaign_v1')) {
      expect(params).toHaveLength(22);
      store.opt_in = params[17] == null ? 1 : params[17];
      return [[[{ Id: 'Y', Message: 'ok' }]]];
    }
    if (sql.startsWith('UPDATE aks_user_contacts SET opt_in =')) {
      store.opt_in = params[0];
      return [{ affectedRows: 1 }];
    }
    if (sql.startsWith('UPDATE aks_user_contacts SET opt_in_source')) {
      store.opt_in_source = params[0];
      store.opt_in_at = params[1];
      return [{ affectedRows: 1 }];
    }
    if (sql.startsWith('UPDATE aks_user_contacts SET opt_out_source')) {
      store.opt_out_source = params[0];
      store.opt_out_at = params[1];
      return [{ affectedRows: 1 }];
    }
    throw new Error(`Unexpected SQL: ${sql}`);
  });
  return store;
}

// Simulates the add path: getContactOptIn (login pk lookup + contact SELECT),
// sp_contact_add_contacts_campaign_v1 whose INSERT does COALESCE(_opt_in, 1),
// then the service's compensating UPDATEs. optIn is bind param index 16 of 21.
function mockAddFlow(storedOptIn, hasExisting = true) {
  const store = { opt_in: storedOptIn };
  db.query.mockImplementation(async (sql, params = []) => {
    if (sql.startsWith('SELECT pk_user_id FROM aks_user_login')) {
      return [[{ pk_user_id: 7 }]];
    }
    if (sql.startsWith('SELECT opt_in FROM aks_user_contacts')) {
      return hasExisting ? [[{ opt_in: store.opt_in }]] : [[]];
    }
    if (sql.startsWith('CALL sp_contact_add_contacts_campaign_v1')) {
      expect(params).toHaveLength(21);
      store.opt_in = params[16] == null ? 1 : params[16];
      return [[[{ Id: 'Y', Message: 'ok' }]]];
    }
    if (sql.includes('SET opt_in =')) {
      store.opt_in = params[0];
      return [{ affectedRows: 1 }];
    }
    if (sql.includes('SET opt_in_source')) {
      store.opt_in_source = params[0];
      store.opt_in_at = params[1];
      return [{ affectedRows: 1 }];
    }
    if (sql.includes('SET opt_out_source')) {
      store.opt_out_source = params[0];
      store.opt_out_at = params[1];
      return [{ affectedRows: 1 }];
    }
    throw new Error(`Unexpected SQL: ${sql}`);
  });
  return store;
}

const baseReq = { contactId: 42, contactNumber: '919999999999', contactName: 'Test' };

beforeEach(() => jest.clearAllMocks());

test.each([
  // [stored opt_in, req.optIn sent, expected final opt_in]
  [1, null, null],        // green -> pending
  [0, null, null],        // red -> pending
  [null, 1, 1],           // pending -> green
  [null, 0, 0],           // pending -> red
  [1, 0, 0],              // green -> red
  [0, 1, 1],              // red -> green
  [1, 1, 1],              // green echoed unchanged
  [0, 0, 0],              // red echoed unchanged
  [null, null, null],     // pending echoed unchanged
  [1, undefined, 1],      // key absent on green -> preserved
  [0, undefined, 0],      // key absent on red -> opt-out never cleared
  [null, undefined, null],// key absent on pending -> preserved
  [0, 'pending', null],   // sentinel aliases
  [1, 'unknown', null],
  [0, 2, null],
  [1, '0', 0],            // string / boolean coercion
  [0, '1', 1],
  [null, true, 1],
  [1, false, 0],
])('stored=%s req.optIn=%s -> final opt_in=%s', async (stored, sent, expected) => {
  const store = mockContactsTable(stored);
  const res = await CampaignServices.editContactInAudienceList({ ...baseReq, optIn: sent }, 'U1');
  expect(store.opt_in).toBe(expected);
  expect(res[0].Id).toBe('Y');
});

test('unrecognized optIn values preserve the stored consent', async () => {
  for (const junk of ['yes', 'maybe', 'opted', 7, {}]) {
    const store = mockContactsTable(0);
    await CampaignServices.editContactInAudienceList({ ...baseReq, optIn: junk }, 'U1');
    expect(store.opt_in).toBe(0);
    jest.clearAllMocks();
  }
});

test('no write-back UPDATE is issued when the SP already stores 0/1 correctly', async () => {
  mockContactsTable(0);
  await CampaignServices.editContactInAudienceList({ ...baseReq, optIn: 1 }, 'U1');
  const writes = db.query.mock.calls.filter(([sql]) => sql.startsWith('UPDATE aks_user_contacts'));
  expect(writes).toHaveLength(0);
});

test('explicit null triggers exactly one write-back UPDATE to NULL', async () => {
  mockContactsTable(1);
  await CampaignServices.editContactInAudienceList({ ...baseReq, optIn: null }, 'U1');
  const writes = db.query.mock.calls.filter(([sql]) => sql.startsWith('UPDATE aks_user_contacts'));
  expect(writes).toHaveLength(1);
  expect(writes[0][1][0]).toBeNull();
});

// ---- Consent proof stamping (optInSource / optInAt) -----------------------

test('edit: explicit opt-in stamps opt_in_source and opt_in_at', async () => {
  const store = mockContactsTable(0);
  const when = '2026-10-20 10:30:00';
  await CampaignServices.editContactInAudienceList(
    { ...baseReq, optIn: 1, optInSource: 'form', optInAt: when }, 'U1');
  expect(store.opt_in).toBe(1);
  expect(store.opt_in_source).toBe('form');
  expect(store.opt_in_at).toEqual(new Date(when));
});

test('edit: explicit opt-out stamps opt_out_source and opt_out_at', async () => {
  const store = mockContactsTable(1);
  await CampaignServices.editContactInAudienceList(
    { ...baseReq, optIn: 0, optInSource: 'excel_import' }, 'U1');
  expect(store.opt_in).toBe(0);
  expect(store.opt_out_source).toBe('excel_import');
  expect(store.opt_out_at).toBeInstanceOf(Date); // NOW() fallback
});

test('edit: unparseable optInAt falls back to NOW()', async () => {
  const store = mockContactsTable(null);
  await CampaignServices.editContactInAudienceList(
    { ...baseReq, optIn: 1, optInSource: 'form', optInAt: 'not-a-date' }, 'U1');
  expect(store.opt_in_at).toBeInstanceOf(Date);
});

test('edit: explicit 1/0 without stamp fields issues no stamp UPDATE', async () => {
  const store = mockContactsTable(0);
  await CampaignServices.editContactInAudienceList({ ...baseReq, optIn: 1 }, 'U1');
  expect(store.opt_in_source).toBeUndefined();
  expect(store.opt_in_at).toBeUndefined();
});

test('edit: stamp fields are ignored when optIn is absent or pending', async () => {
  const store = mockContactsTable(1);
  await CampaignServices.editContactInAudienceList(
    { ...baseReq, optInSource: 'form', optInAt: '2026-10-20' }, 'U1');
  expect(store.opt_in).toBe(1);
  expect(store.opt_in_source).toBeUndefined();
  jest.clearAllMocks();
  const store2 = mockContactsTable(1);
  await CampaignServices.editContactInAudienceList(
    { ...baseReq, optIn: null, optInSource: 'form', optInAt: '2026-10-20' }, 'U1');
  expect(store2.opt_in).toBeNull();
  expect(store2.opt_in_source).toBeUndefined();
});

test('edit: missing audit columns (ER_BAD_FIELD_ERROR) skips the stamp but keeps the update', async () => {
  const store = mockContactsTable(0);
  const realImpl = db.query.getMockImplementation();
  db.query.mockImplementation(async (sql, params = []) => {
    if (sql.includes('SET opt_in_source') || sql.includes('SET opt_out_source')) {
      const err = new Error("Unknown column 'opt_in_source'");
      err.code = 'ER_BAD_FIELD_ERROR';
      throw err;
    }
    return realImpl(sql, params);
  });
  const res = await CampaignServices.editContactInAudienceList(
    { ...baseReq, optIn: 1, optInSource: 'form' }, 'U1');
  expect(store.opt_in).toBe(1);
  expect(res[0].Id).toBe('Y');
});

test('edit: stamp fields with an unrecognized optIn do not stamp the preserved state', async () => {
  const store = mockContactsTable(1);
  await CampaignServices.editContactInAudienceList(
    { ...baseReq, optIn: 'yes', optInSource: 'form', optInAt: '2026-10-20' }, 'U1');
  expect(store.opt_in).toBe(1);               // preserved
  expect(store.opt_in_source).toBeUndefined(); // not stamped
});

// ---- addContactInAudienceList ----------------------------------------------

test.each([
  [1, 'opt_in_source'],
  [0, 'opt_out_source'],
])('add: explicit optIn=%s stamps %s', async (sent, stampCol) => {
  const store = mockAddFlow(null, false);
  await CampaignServices.addContactInAudienceList(
    { contactNumber: '919999999999', countryCode: '91', optIn: sent,
      optInSource: 'form', optInAt: '2026-10-20 10:30:00' }, 'U1');
  expect(store.opt_in).toBe(sent);
  expect(store[stampCol]).toBe('form');
});

test('add: silent caller preserves stored opt-out', async () => {
  const store = mockAddFlow(0);
  await CampaignServices.addContactInAudienceList(
    { contactNumber: '919999999999', countryCode: '91' }, 'U1');
  expect(store.opt_in).toBe(0);
});

test('add: silent caller on new contact stays NULL (pending), not 1', async () => {
  const store = mockAddFlow(null, false);
  await CampaignServices.addContactInAudienceList(
    { contactNumber: '919999999999', countryCode: '91' }, 'U1');
  expect(store.opt_in).toBeNull();
});

test('add: garbage optIn value preserves stored consent instead of casting to 0', async () => {
  const store = mockAddFlow(1);
  await CampaignServices.addContactInAudienceList(
    { contactNumber: '919999999999', countryCode: '91', optIn: 'yes' }, 'U1');
  expect(store.opt_in).toBe(1);
});

test('add: explicit opt-out with source stamps opt_out columns', async () => {
  const store = mockAddFlow(null, false);
  await CampaignServices.addContactInAudienceList(
    { contactNumber: '919999999999', countryCode: '91', optIn: 0, optInSource: 'excel_import' }, 'U1');
  expect(store.opt_in).toBe(0);
  expect(store.opt_out_source).toBe('excel_import');
  expect(store.opt_out_at).toBeInstanceOf(Date);
});
