/**
 * Contact sync rules (core-sso.contacts.js) that do not need a database.
 * The SQL path is exercised against a real MySQL in the local run.
 */
process.env.CORE_SSO_ISSUER = 'https://core.test/accounts';
process.env.CORE_SSO_CLIENT_SECRET = 'x';
process.env.CORE_SSO_REDIRECT_URI = 'https://grovit-api.test/api/auth/core/callback';

const { optInChange, mergeTags, splitPhone, parseItem } = require('../src/modules/core-sso/core-sso.contacts');

const active = (consent, consentAt = null) => ({ status: 'active', consent, consent_at: consentAt });

describe('optInChange', () => {
  test('new contact: granted -> 1, declined -> 0, anything else pending', () => {
    expect(optInChange(null, active('granted', 100))).toEqual({ value: 1, source: 'core', at: 100 });
    expect(optInChange(null, active('declined', 100))).toEqual({ value: 0, source: 'core', at: 100 });
    expect(optInChange(null, active('requested'))).toEqual({ value: null, source: null, at: null });
    expect(optInChange(null, active('not_requested'))).toEqual({ value: null, source: null, at: null });
  });

  test('pending in Core never changes an existing contact', () => {
    expect(optInChange({ opt_in: 1, opt_in_source: 'import' }, active('requested'))).toBeNull();
    expect(optInChange({ opt_in: 0, opt_out_source: 'whatsapp_inbound' }, active('not_requested'))).toBeNull();
  });

  test('a Grovit opt-out newer than Core\'s grant stays', () => {
    const contact = { opt_in: 0, opt_out_source: 'whatsapp_inbound', opt_out_ts: 200 };
    expect(optInChange(contact, active('granted', 100))).toBeNull();
  });

  test('a Core grant newer than the Grovit opt-out wins', () => {
    const contact = { opt_in: 0, opt_out_source: 'whatsapp_inbound', opt_out_ts: 100 };
    expect(optInChange(contact, active('granted', 200))).toEqual({ value: 1, source: 'core', at: 200 });
  });

  test('changes the sync made itself do not count as Grovit answers', () => {
    const contact = { opt_in: 0, opt_out_source: 'core', opt_out_ts: 300 };
    expect(optInChange(contact, active('granted', 200))).toEqual({ value: 1, source: 'core', at: 200 });
  });

  test('no change when the value already matches', () => {
    expect(optInChange({ opt_in: 1, opt_in_source: 'core' }, active('granted', 5))).toBeNull();
  });

  test('deleted Client goes back to pending, never opted out; the person\'s own opt-out stays', () => {
    expect(optInChange({ opt_in: 1, opt_in_source: 'whatsapp_button_opt_in' }, { status: 'deleted' }))
      .toEqual({ value: null, source: null, at: null });
    expect(optInChange({ opt_in: 0, opt_out_source: 'core' }, { status: 'deleted' }))
      .toEqual({ value: null, source: null, at: null });
    expect(optInChange({ opt_in: 0, opt_out_source: 'core_inactive' }, { status: 'deleted' }))
      .toEqual({ value: null, source: null, at: null });
    expect(optInChange({ opt_in: 0, opt_out_source: 'whatsapp_inbound' }, { status: 'deleted' })).toBeNull();
    expect(optInChange({ opt_in: null }, { status: 'deleted' })).toBeNull();
    expect(optInChange(null, { status: 'deleted' })).toBeNull();
  });

  test('re-adding a deleted person: a stale core_deleted opt-out does not hold them', () => {
    const stale = { opt_in: 0, opt_out_source: 'core_deleted', opt_out_ts: 999 };
    expect(optInChange(stale, active('requested'))).toEqual({ value: null, source: null, at: null });
    expect(optInChange(stale, active('granted', 1))).toEqual({ value: 1, source: 'core', at: 1 });
  });

  test('inactive Client is opted out; reactivated one goes back to pending', () => {
    expect(optInChange({ opt_in: 1 }, { status: 'inactive' })).toEqual({ value: 0, source: 'core_inactive', at: null });
    expect(optInChange({ opt_in: 0 }, { status: 'inactive' })).toBeNull();
    const held = { opt_in: 0, opt_out_source: 'core_inactive', opt_out_ts: 999 };
    expect(optInChange(held, active('requested'))).toEqual({ value: null, source: null, at: null });
    expect(optInChange(held, active('granted', 1))).toEqual({ value: 1, source: 'core', at: 1 });
  });
});

describe('mergeTags', () => {
  test('keeps Grovit\'s own tags and replaces only the sync\'s', () => {
    const current = JSON.stringify(['VIP', 'Finance', 'RM: Old RM']);
    expect(mergeTags(current, ['Finance', 'RM: Old RM'], ['Finance', 'RM: New RM']))
      .toEqual(['VIP', 'Finance', 'RM: New RM']);
  });

  test('tolerates empty or broken tag values', () => {
    expect(mergeTags(null, [], ['Finance'])).toEqual(['Finance']);
    expect(mergeTags('not json', [], ['Finance'])).toEqual(['Finance']);
  });
});

describe('splitPhone / parseItem', () => {
  test('E.164 is split into country code and national number', () => {
    expect(splitPhone('+919811111111')).toEqual({ countryCode: '91', number: '9811111111' });
    expect(splitPhone('+14155550123')).toEqual({ countryCode: '1', number: '4155550123' });
    expect(splitPhone('9811111111')).toBeNull();
    expect(splitPhone(null)).toBeNull();
  });

  test('items without id, status or version are rejected', () => {
    expect(parseItem({ client_id: 'a', status: 'active', version: 1 })).toMatchObject({ clientId: 'a' });
    expect(parseItem({ status: 'active', version: 1 })).toBeNull();
    expect(parseItem({ client_id: 'a', status: 'gone', version: 1 })).toBeNull();
    expect(parseItem({ client_id: 'a', status: 'active', version: 0 })).toBeNull();
  });
});
