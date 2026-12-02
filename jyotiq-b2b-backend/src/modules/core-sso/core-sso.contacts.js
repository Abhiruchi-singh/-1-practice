/**
 * Contact sync from Core: a Finance / Pandit Sathi Business's Clients appear as contacts in the
 * owner's Grovit marketing account, and contacts that opt out in Grovit are reported back.
 *
 *   POST /api/auth/core/contacts             Core sends a batch of Clients (Bearer JWT, purpose
 *                                            "contacts", with body_sha256 of the exact body)
 *   GET  /api/auth/core/contacts/opt-outs    Core reads linked contacts that opted out in Grovit
 *
 * Rules (agreed with the product owner):
 *   - Contacts created in Grovit itself are never touched; only contacts linked to a Core Client.
 *   - Finance wins: name, email, phone, birth date, gender, city and state are overwritten on every
 *     sync. Grovit's own tags are kept; the sync only replaces the tags it added (Domain, RM).
 *   - Consent: Core `granted` -> opt_in 1, `declined` -> 0, anything else -> pending (NULL) for a new
 *     contact and no change for an existing one. An answer given in Grovit (a STOP reply, an
 *     advisor's edit) that is newer than Core's answer is kept, and reported back as an opt-out.
 *   - A Client made inactive in Core is opted out here (source core_inactive) until it is active again.
 *   - A Client deleted in Core is unlinked and its consent goes back to pending (NULL), never to opted
 *     out: being deleted is not the person saying stop, and the same person must be addable again (as a
 *     Client or a CRM contact) and askable for consent. An opt-out the person gave themselves (a STOP
 *     reply, a No tap) stays. The contact row is kept, so its campaign history stays.
 *
 * Contacts live under the business's marketing account (tenants.prmoto_id = aks_user_login.us_code).
 * Until that account exists the whole batch is refused with marketing_account_missing and Core
 * sends it again on its next run.
 */
const crypto = require('crypto');
const { parsePhoneNumberFromString } = require('libphonenumber-js');
const AppError = require('../../common/errors/app-error');
const pool = require('../../config/db');
const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const oidc = require('./core-sso.oidc');

const MAX_BATCH = 500;
const MAX_OPT_OUTS = 500;
const SOURCE_FINANCE = 'finance';
const CONSENT_SOURCE = 'core';

const refuse = (statusCode, reason, message) => {
  const error = new AppError(message, statusCode, '01');
  error.syncReason = reason;
  return error;
};

const str = (value, max) => (typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null);

/** Core sends E.164 (+919876543210); Grovit stores country code and national number apart. */
const splitPhone = (e164) => {
  const parsed = typeof e164 === 'string' ? parsePhoneNumberFromString(e164) : null;
  if (!parsed || !parsed.isPossible()) return null;
  return { countryCode: String(parsed.countryCallingCode), number: String(parsed.nationalNumber).slice(0, 13) };
};

const parseTags = (value) => {
  if (Array.isArray(value)) return value.filter((t) => typeof t === 'string');
  if (typeof value !== 'string' || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((t) => typeof t === 'string') : [];
  } catch {
    return [];
  }
};

/** Grovit's own tags, minus the ones the sync added last time, plus the ones it adds now. */
const mergeTags = (current, previousCore, nextCore) => {
  const drop = new Set(previousCore);
  const kept = parseTags(current).filter((tag) => !drop.has(tag));
  return [...new Set([...kept, ...nextCore])];
};

const CONSENT_TO_OPT_IN = { granted: 1, declined: 0 };

/**
 * The opt_in change to make for one contact, or null for none. Pure, so it can be tested alone.
 * contact: null (new) or { opt_in, opt_in_ts, opt_in_source, opt_out_ts, opt_out_source }
 * item:    { status, consent, consent_at }
 * Returns { value: 1|0|null, source, at } where `at` is an epoch (seconds) or null for "now".
 */
const optInChange = (contact, item) => {
  if (item.status === 'deleted') {
    if (!contact) return null;
    const ownOptOut = contact.opt_in === 0 && !String(contact.opt_out_source || '').startsWith(CONSENT_SOURCE);
    if (ownOptOut || contact.opt_in === null || contact.opt_in === undefined) return null;
    return { value: null, source: null, at: null };
  }
  if (item.status !== 'active') {
    if (contact && contact.opt_in === 0) return null;
    return { value: 0, source: 'core_inactive', at: null };
  }
  const decided = Object.prototype.hasOwnProperty.call(CONSENT_TO_OPT_IN, item.consent)
    ? CONSENT_TO_OPT_IN[item.consent]
    : null;
  const consentAt = Number.isFinite(item.consent_at) ? item.consent_at : null;

  if (!contact) {
    return { value: decided, source: decided === null ? null : CONSENT_SOURCE, at: consentAt };
  }
  const inactiveHold = contact.opt_out_source === 'core_inactive' || contact.opt_out_source === 'core_deleted';
  if (decided === null) {
    // Pending in Core: keep whatever Grovit has, except an opt-out the sync made for an inactive Client.
    return inactiveHold && contact.opt_in === 0 ? { value: null, source: null, at: null } : null;
  }
  if (contact.opt_in === decided) return null;
  if (!inactiveHold) {
    // The latest answer wins: an answer given in Grovit after Core's answer stays.
    const own = [
      contact.opt_in_source && !String(contact.opt_in_source).startsWith(CONSENT_SOURCE) ? contact.opt_in_ts : null,
      contact.opt_out_source && !String(contact.opt_out_source).startsWith(CONSENT_SOURCE) ? contact.opt_out_ts : null
    ].filter((ts) => ts !== null && ts !== undefined).map(Number);
    const grovitLast = own.length ? Math.max(...own) : null;
    if (grovitLast !== null && (consentAt === null || grovitLast > consentAt)) return null;
  }
  return { value: decided, source: CONSENT_SOURCE, at: consentAt };
};

const parseItem = (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  const version = Number(raw.version);
  const clientId = str(raw.client_id, 64);
  const status = ['active', 'inactive', 'deleted'].includes(raw.status) ? raw.status : null;
  if (!clientId || !status || !Number.isSafeInteger(version) || version <= 0) return null;
  return {
    clientId,
    status,
    version,
    name: str(raw.name, 200),
    email: str(raw.email, 200),
    phone: raw.phone,
    birthDate: typeof raw.birth_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.birth_date) ? raw.birth_date : null,
    gender: str(raw.gender, 20),
    city: str(raw.city, 100),
    state: str(raw.state, 100),
    tags: Array.isArray(raw.tags) ? raw.tags.filter((t) => typeof t === 'string').map((t) => t.slice(0, 100)).slice(0, 20) : [],
    consent: typeof raw.consent === 'string' ? raw.consent : null,
    consent_at: raw.consent_at === null || raw.consent_at === undefined ? null : Number(raw.consent_at)
  };
};

/** The Business's marketing account (pk_user_id + us_code), or a refusal Core retries later. */
const marketingAccountRow = async (coreBusinessId) => {
  const [rows] = await pool.query(
    `SELECT p.enabled, p.tenant_id, u.pk_user_id, u.us_code
       FROM core_business_provisioning p
       LEFT JOIN tenants t ON t.id = p.tenant_id
       LEFT JOIN aks_user_login u ON u.us_code = t.prmoto_id AND t.prmoto_id IS NOT NULL AND t.prmoto_id <> ''
      WHERE p.core_business_id = ?
      LIMIT 1`,
    [coreBusinessId]
  );
  const row = rows[0];
  if (!row || !row.enabled || !row.tenant_id) {
    throw refuse(409, 'not_provisioned', 'Grovit is not switched on for this Business.');
  }
  if (!row.pk_user_id) {
    throw refuse(409, 'marketing_account_missing', 'The Grovit business has no marketing account yet.');
  }
  return { pkUserId: row.pk_user_id, usCode: row.us_code, tenantId: row.tenant_id };
};

const marketingAccount = async (coreBusinessId) => (await marketingAccountRow(coreBusinessId)).pkUserId;

const CONTACT_COLUMNS = `pk_contact_id, fk_user_id, country_code, contact_number, tags, opt_in,
  opt_in_source, opt_out_source, UNIX_TIMESTAMP(opt_in_at) AS opt_in_ts, UNIX_TIMESTAMP(opt_out_at) AS opt_out_ts`;

const stampSql = (change) => {
  if (!change) return { sql: '', params: [] };
  const at = change.at === null || change.at === undefined ? 'NOW()' : 'FROM_UNIXTIME(?)';
  const atParams = change.at === null || change.at === undefined ? [] : [change.at];
  if (change.value === 1) {
    return { sql: `, opt_in = 1, opt_in_source = ?, opt_in_at = ${at}`, params: [change.source, ...atParams] };
  }
  if (change.value === 0) {
    return { sql: `, opt_in = 0, opt_out_source = ?, opt_out_at = ${at}`, params: [change.source, ...atParams] };
  }
  return { sql: ', opt_in = NULL', params: [] };
};

/** Applies one Client. Returns 'applied' | 'skipped', or throws refuse(...) with a per-contact reason. */
const applyOne = async (connection, coreBusinessId, pkUserId, item) => {
  const [links] = await connection.query(
    'SELECT * FROM core_contact_links WHERE core_client_id = ? FOR UPDATE',
    [item.clientId]
  );
  const link = links[0] || null;
  if (link && link.core_business_id !== coreBusinessId) throw refuse(409, 'other_business', 'Client belongs to another Business.');
  if (link && Number(link.core_version) >= item.version) return 'skipped';

  let contact = null;
  if (link && link.contact_id) {
    const [rows] = await connection.query(
      `SELECT ${CONTACT_COLUMNS} FROM aks_user_contacts WHERE pk_contact_id = ? AND fk_user_id = ? FOR UPDATE`,
      [link.contact_id, pkUserId]
    );
    contact = rows[0] || null;
  }
  const previousTags = link ? parseTags(link.core_tags) : [];

  if (item.status === 'deleted') {
    if (contact) {
      const change = optInChange(contact, item);
      const stamp = stampSql(change);
      await connection.query(
        `UPDATE aks_user_contacts SET tags = ?${stamp.sql} WHERE pk_contact_id = ?`,
        [JSON.stringify(mergeTags(contact.tags, previousTags, [])), ...stamp.params, contact.pk_contact_id]
      );
    }
    if (link) {
      await connection.query(
        "UPDATE core_contact_links SET status = 'DELETED', core_version = ?, core_tags = '[]' WHERE id = ?",
        [item.version, link.id]
      );
    }
    return contact || link ? 'applied' : 'skipped';
  }

  const phone = splitPhone(item.phone);
  if (!phone) throw refuse(422, 'invalid_phone', 'Phone number is not valid.');
  if (!item.name) throw refuse(422, 'invalid_name', 'Name is required.');

  if (!contact) {
    // Same number already in the account (added in Grovit, or by another Client with that number).
    const [rows] = await connection.query(
      `SELECT ${CONTACT_COLUMNS} FROM aks_user_contacts WHERE fk_user_id = ? AND contact_number = ? LIMIT 1 FOR UPDATE`,
      [pkUserId, phone.number]
    );
    contact = rows[0] || null;
    if (contact) {
      const [owners] = await connection.query(
        "SELECT core_client_id FROM core_contact_links WHERE contact_id = ? AND core_client_id <> ? AND status <> 'DELETED' LIMIT 1",
        [contact.pk_contact_id, item.clientId]
      );
      if (owners.length) throw refuse(409, 'phone_shared', 'Another Client already has this phone number.');
    }
  } else if (contact.contact_number !== phone.number) {
    const [rows] = await connection.query(
      'SELECT pk_contact_id FROM aks_user_contacts WHERE fk_user_id = ? AND contact_number = ? AND pk_contact_id <> ? LIMIT 1',
      [pkUserId, phone.number, contact.pk_contact_id]
    );
    if (rows.length) throw refuse(409, 'phone_taken', 'Another contact already has the new phone number.');
  }

  const tags = JSON.stringify(mergeTags(contact ? contact.tags : null, previousTags, item.tags));
  const change = optInChange(contact, item);
  const stamp = stampSql(change);
  const fields = [item.name, item.email, item.gender, item.birthDate, item.city, item.state, phone.countryCode, phone.number, tags];
  let contactId;
  if (contact) {
    await connection.query(
      `UPDATE aks_user_contacts
          SET contact_name = ?, contact_email = ?, gender = ?, date_of_birth = ?, city = ?, state = ?,
              country_code = ?, contact_number = ?, tags = ?${stamp.sql}
        WHERE pk_contact_id = ?`,
      [...fields, ...stamp.params, contact.pk_contact_id]
    );
    contactId = contact.pk_contact_id;
  } else {
    const [result] = await connection.query(
      `INSERT INTO aks_user_contacts
         (fk_user_id, status, contact_name, contact_email, gender, date_of_birth, city, state,
          country_code, contact_number, tags, source, lifecycle_stage, lead_score, opt_in)
       VALUES (?, 'Y', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'customer', 0, NULL)`,
      [pkUserId, ...fields, SOURCE_FINANCE]
    );
    contactId = result.insertId;
    if (stamp.sql) {
      await connection.query(`UPDATE aks_user_contacts SET status = 'Y'${stamp.sql} WHERE pk_contact_id = ?`, [...stamp.params, contactId]);
    }
  }

  const linkStatus = item.status === 'active' ? 'ACTIVE' : 'INACTIVE';
  await connection.query(
    `INSERT INTO core_contact_links
       (core_client_id, core_business_id, fk_user_id, contact_id, core_version, core_tags, status)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE fk_user_id = VALUES(fk_user_id), contact_id = VALUES(contact_id),
       core_version = VALUES(core_version), core_tags = VALUES(core_tags), status = VALUES(status)`,
    [item.clientId, coreBusinessId, pkUserId, contactId, item.version, JSON.stringify(item.tags), linkStatus]
  );
  return 'applied';
};

const verifyBody = (claims, rawBody, body) => {
  if (!Buffer.isBuffer(rawBody)) throw refuse(400, 'invalid_request', 'Missing body.');
  const digest = crypto.createHash('sha256').update(rawBody).digest('hex');
  if (typeof claims.body_sha256 !== 'string' || claims.body_sha256 !== digest) {
    throw refuse(401, 'invalid_token', 'Body does not match the token.');
  }
  if (!body || body.business_id !== claims.business_id || !Array.isArray(body.contacts)) {
    throw refuse(400, 'invalid_request', 'Body does not name the token\'s Business.');
  }
  if (body.contacts.length > MAX_BATCH) throw refuse(413, 'batch_too_large', `At most ${MAX_BATCH} contacts per request.`);
};

/** POST /contacts. Returns { applied, skipped, errors: [{ client_id, reason }] }. */
const applyContacts = async (token, rawBody, body) => {
  oidc.assertEnabled();
  const claims = await oidc.verifyProvisionToken(token, 'contacts');
  verifyBody(claims, rawBody, body);
  const coreBusinessId = String(claims.business_id);
  const pkUserId = await marketingAccount(coreBusinessId);

  const outcome = { applied: 0, skipped: 0, errors: [] };
  for (const raw of body.contacts) {
    const item = parseItem(raw);
    if (!item) {
      outcome.errors.push({ client_id: raw && raw.client_id ? String(raw.client_id).slice(0, 64) : null, reason: 'invalid_contact' });
      continue;
    }
    try {
      const result = await withTransaction((connection) => applyOne(connection, coreBusinessId, pkUserId, item));
      outcome[result] += 1;
    } catch (error) {
      if (!error.syncReason) {
        console.error('core-sso contacts: apply failed', item.clientId, error.code || '', error.message);
      }
      outcome.errors.push({ client_id: item.clientId, reason: error.syncReason || 'failed' });
    }
  }
  return outcome;
};

/**
 * GET /contacts/opt-outs?since=<epoch>. Linked contacts that opted out in Grovit at or after
 * `since` (whole seconds, so the last second is sent again; Core ignores repeats).
 * Opt-outs the sync made itself (source core...) are not reported.
 */
const listOptOuts = async (token, since) => {
  oidc.assertEnabled();
  const claims = await oidc.verifyProvisionToken(token, 'contact_opt_outs');
  const coreBusinessId = String(claims.business_id || '');
  if (!coreBusinessId) throw refuse(400, 'invalid_request', 'Token names no Business.');
  const from = Number(since);
  if (!Number.isFinite(from) || from < 0) throw refuse(400, 'invalid_request', 'since must be an epoch in seconds.');

  // Some Grovit paths set opt_in = 0 without a time (e.g. an edit with no consent proof). Give
  // those a time now, so they are reported once, in order, like every other opt-out.
  await pool.query(
    `UPDATE aks_user_contacts c
       JOIN core_contact_links l ON l.contact_id = c.pk_contact_id
        SET c.opt_out_at = NOW(), c.opt_out_source = COALESCE(c.opt_out_source, 'grovit')
      WHERE l.core_business_id = ? AND l.status = 'ACTIVE' AND c.opt_in = 0 AND c.opt_out_at IS NULL`,
    [coreBusinessId]
  );
  const [rows] = await pool.query(
    `SELECT l.core_client_id, UNIX_TIMESTAMP(c.opt_out_at) AS opted_out_at, c.opt_out_source
       FROM core_contact_links l
       JOIN aks_user_contacts c ON c.pk_contact_id = l.contact_id
      WHERE l.core_business_id = ? AND l.status = 'ACTIVE' AND c.opt_in = 0
        AND c.opt_out_at IS NOT NULL AND UNIX_TIMESTAMP(c.opt_out_at) >= ?
        AND (c.opt_out_source IS NULL OR c.opt_out_source NOT LIKE 'core%')
      ORDER BY c.opt_out_at, l.id
      LIMIT ?`,
    [coreBusinessId, from, MAX_OPT_OUTS]
  );
  return rows.map((row) => ({
    client_id: row.core_client_id,
    opted_out_at: Number(row.opted_out_at),
    source: row.opt_out_source || null
  }));
};

module.exports = {
  applyContacts,
  listOptOuts,
  marketingAccountRow,
  refuse,
  // exported for tests
  optInChange,
  mergeTags,
  splitPhone,
  parseItem
};
