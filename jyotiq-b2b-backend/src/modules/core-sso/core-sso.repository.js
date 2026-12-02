const pool = require('../../config/db');

const exec = (connection) => connection || pool;

const getLinkByMember = async (coreMemberId) => {
  const [rows] = await pool.query(
    'SELECT * FROM core_account_links WHERE core_member_id = ? LIMIT 1',
    [coreMemberId]
  );
  return rows[0] || null;
};

const getLinkByUser = async (userId) => {
  const [rows] = await pool.query(
    'SELECT * FROM core_account_links WHERE user_id = ? LIMIT 1',
    [userId]
  );
  return rows[0] || null;
};

const createLink = async (link, connection) => {
  await exec(connection).query(
    `INSERT INTO core_account_links
       (core_member_id, core_user_id, core_business_id, core_domain_id, user_id, last_login_at)
     VALUES (?, ?, ?, ?, ?, NOW())`,
    [link.coreMemberId, link.coreUserId, link.coreBusinessId, link.coreDomainId, link.userId]
  );
};

const touchLink = async (coreMemberId) => {
  await pool.query(
    'UPDATE core_account_links SET last_login_at = NOW() WHERE core_member_id = ?',
    [coreMemberId]
  );
};

/** Owner tenants of a Grovit user (same rule as sp_tenant_list_by_user, owners only). */
const listOwnedTenants = async (userId) => {
  const [rows] = await pool.query(
    `SELECT tenant_id FROM tenant_users
      WHERE user_id = ? AND membership_status = 'ACTIVE' AND is_owner = 1`,
    [userId]
  );
  return rows;
};

const countTenants = async (userId) => {
  const [rows] = await pool.query(
    'SELECT COUNT(*) AS n FROM tenant_users WHERE user_id = ?',
    [userId]
  );
  return Number(rows[0].n);
};

const createTicket = async (ticket) => {
  await pool.query(
    `INSERT INTO core_sso_tickets
       (ticket_hash, user_id, sid, core_member_id, id_token, redirect_to, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 2 MINUTE))`,
    [ticket.ticketHash, ticket.userId, ticket.sid, ticket.coreMemberId, ticket.idToken, ticket.redirectTo]
  );
};

/** Marks the ticket used and returns it, or null if unknown, expired or already used. */
const consumeTicket = async (ticketHash) => {
  const [result] = await pool.query(
    `UPDATE core_sso_tickets SET used_at = NOW()
      WHERE ticket_hash = ? AND used_at IS NULL AND expires_at > NOW()`,
    [ticketHash]
  );
  if (result.affectedRows !== 1) return null;
  const [rows] = await pool.query('SELECT * FROM core_sso_tickets WHERE ticket_hash = ?', [ticketHash]);
  return rows[0] || null;
};

const deleteOldTickets = async () => {
  await pool.query('DELETE FROM core_sso_tickets WHERE expires_at < DATE_SUB(NOW(), INTERVAL 1 DAY)');
};

/** True the first time a one-time mobile token is seen, false on any replay. */
const claimMobileSigninToken = async (jti, exp) => {
  const [result] = await pool.query(
    'INSERT IGNORE INTO core_mobile_signin_tokens (jti, expires_at) VALUES (?, FROM_UNIXTIME(?))',
    [jti, exp]
  );
  pool.query('DELETE FROM core_mobile_signin_tokens WHERE expires_at < DATE_SUB(NOW(), INTERVAL 1 DAY)').catch(() => {});
  return result.affectedRows === 1;
};

const createSsoSession = async (row) => {
  await pool.query(
    'INSERT INTO core_sso_sessions (session_uuid, sid, core_member_id, id_token) VALUES (?, ?, ?, ?)',
    [row.sessionUuid, row.sid, row.coreMemberId, row.idToken]
  );
};

const getSsoSession = async (sessionUuid) => {
  const [rows] = await pool.query(
    'SELECT * FROM core_sso_sessions WHERE session_uuid = ? LIMIT 1',
    [sessionUuid]
  );
  return rows[0] || null;
};

/** Ends every Grovit session that was started under this Core login session. */
const revokeSessionsBySid = async (sid) => {
  const [result] = await pool.query(
    `UPDATE user_sessions us
       JOIN core_sso_sessions cs ON cs.session_uuid = us.session_uuid
        SET us.is_revoked = 1, us.updated_at = NOW()
      WHERE cs.sid = ? AND us.is_revoked = 0`,
    [sid]
  );
  return result.affectedRows;
};

/** Same, for a Core user when the logout token carries only `sub`. */
const revokeSessionsByCoreUser = async (coreUserId) => {
  const [result] = await pool.query(
    `UPDATE user_sessions us
       JOIN core_sso_sessions cs ON cs.session_uuid = us.session_uuid
       JOIN core_account_links l ON l.core_member_id = cs.core_member_id
        SET us.is_revoked = 1, us.updated_at = NOW()
      WHERE l.core_user_id = ? AND us.is_revoked = 0`,
    [coreUserId]
  );
  return result.affectedRows;
};

// ── provisioning (Core pushes "Grovit switched on / off / plan changed") ─────

/** Locks and returns the Business's provisioning row, creating an empty one first if needed. */
const lockProvisioning = async (coreBusinessId, coreMemberId, connection) => {
  await connection.query(
    `INSERT IGNORE INTO core_business_provisioning (core_business_id, core_member_id) VALUES (?, ?)`,
    [coreBusinessId, coreMemberId]
  );
  const [rows] = await connection.query(
    'SELECT * FROM core_business_provisioning WHERE core_business_id = ? FOR UPDATE',
    [coreBusinessId]
  );
  return rows[0];
};

const getProvisioningByBusiness = async (coreBusinessId) => {
  const [rows] = await pool.query(
    'SELECT * FROM core_business_provisioning WHERE core_business_id = ? LIMIT 1',
    [coreBusinessId]
  );
  return rows[0] || null;
};

const PROVISIONING_FIELDS = new Set([
  'core_member_id', 'user_id', 'tenant_id', 'enabled', 'plan_code', 'subscription_id',
  'version', 'marketing_status', 'last_error'
]);

const updateProvisioning = async (coreBusinessId, fields, connection) => {
  const keys = Object.keys(fields).filter((key) => PROVISIONING_FIELDS.has(key));
  if (!keys.length) return;
  await exec(connection).query(
    `UPDATE core_business_provisioning SET ${keys.map((key) => `\`${key}\` = ?`).join(', ')}
      WHERE core_business_id = ?`,
    [...keys.map((key) => fields[key]), coreBusinessId]
  );
};

/** Enabled Core businesses that have a Grovit tenant (for the usage reporter). */
const listEnabledCoreTenants = async () => {
  const [rows] = await pool.query(
    `SELECT core_business_id, tenant_id FROM core_business_provisioning
      WHERE enabled = 1 AND tenant_id IS NOT NULL`
  );
  return rows;
};

/** Active members of a tenant, for Core's seat reconciliation (G4). */
const listActiveTenantMembers = async (tenantId) => {
  const [rows] = await pool.query(
    `SELECT u.email, u.full_name AS name, tu.is_owner, tu.joined_at
       FROM tenant_users tu
       JOIN users u ON u.id = tu.user_id
      WHERE tu.tenant_id = ? AND tu.membership_status = 'ACTIVE'
      ORDER BY tu.tenant_id, tu.id`,
    [tenantId]
  );
  return rows;
};

const recordProvisioningError = async (coreBusinessId, coreMemberId, message) => {
  await pool.query(
    `INSERT INTO core_business_provisioning (core_business_id, core_member_id, last_error) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE last_error = VALUES(last_error)`,
    [coreBusinessId, coreMemberId, String(message).slice(0, 255)]
  );
};

const fillUserMobile = async (userId, mobile, connection) => {
  await exec(connection).query(
    "UPDATE users SET mobile = ? WHERE id = ? AND (mobile IS NULL OR mobile = '')",
    [mobile, userId]
  );
};

const getTenantRow = async (tenantId, connection) => {
  const [rows] = await exec(connection).query(
    'SELECT id, tenant_name, email, mobile, status, prmoto_id FROM tenants WHERE id = ?',
    [tenantId]
  );
  return rows[0] || null;
};

const setTenantStatus = async (tenantId, status, connection) => {
  await exec(connection).query('UPDATE tenants SET status = ? WHERE id = ?', [status, tenantId]);
};

const getActivePlanByCode = async (planCode, connection) => {
  const [rows] = await exec(connection).query(
    `SELECT id, plan_code, plan_name, billing_cycle, base_price, currency_code
       FROM plans WHERE plan_code = ? AND status = 'ACTIVE' LIMIT 1`,
    [planCode]
  );
  return rows[0] || null;
};

const listActivePlans = async () => {
  const [rows] = await pool.query(
    `SELECT plan_code, plan_name, billing_cycle, base_price, currency_code, description
       FROM plans WHERE status = 'ACTIVE' ORDER BY base_price, plan_name`
  );
  return rows;
};

const getActiveSubscription = async (tenantId, connection) => {
  const [rows] = await exec(connection).query(
    `SELECT s.id, s.plan_id, s.subscription_code, p.plan_code
       FROM subscriptions s JOIN plans p ON p.id = s.plan_id
      WHERE s.tenant_id = ? AND s.status = 'ACTIVE'
      ORDER BY s.id DESC LIMIT 1`,
    [tenantId]
  );
  return rows[0] || null;
};

module.exports = {
  lockProvisioning,
  getProvisioningByBusiness,
  updateProvisioning,
  listEnabledCoreTenants,
  listActiveTenantMembers,
  recordProvisioningError,
  fillUserMobile,
  getTenantRow,
  setTenantStatus,
  getActivePlanByCode,
  listActivePlans,
  getActiveSubscription,
  getLinkByMember,
  getLinkByUser,
  createLink,
  touchLink,
  listOwnedTenants,
  countTenants,
  createTicket,
  consumeTicket,
  deleteOldTickets,
  createSsoSession,
  claimMobileSigninToken,
  getSsoSession,
  revokeSessionsBySid,
  revokeSessionsByCoreUser
};
