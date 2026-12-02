const { query } = require('../../../infrastructure/database/mysql-client');

const createVisitor = async (payload) => {
  const sql = `
    INSERT INTO visitors (
      uuid, widget_id, fingerprint, name, email, ip_address, country, city, user_agent, page_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  const params = [
    payload.uuid,
    payload.widgetId,
    payload.fingerprint || null,
    payload.name || null,
    payload.email || null,
    payload.ipAddress || null,
    payload.country || null,
    payload.city || null,
    payload.userAgent || null,
    payload.pageUrl || null
  ];

  const result = await query(sql, params);
  return getVisitorById(result.insertId);
};

const getVisitorById = async (id) => {
  const sql = 'SELECT * FROM visitors WHERE id = ?';
  const rows = await query(sql, [id]);
  return rows[0] || null;
};

const getVisitorByUuid = async (uuid) => {
  const sql = 'SELECT * FROM visitors WHERE uuid = ?';
  const rows = await query(sql, [uuid]);
  return rows[0] || null;
};

const getVisitorByFingerprint = async (widgetId, fingerprint) => {
  const sql = 'SELECT * FROM visitors WHERE widget_id = ? AND fingerprint = ?';
  const rows = await query(sql, [widgetId, fingerprint]);
  return rows[0] || null;
};

const updateVisitor = async (id, payload) => {
  const sql = `
    UPDATE visitors SET
      name = COALESCE(?, name),
      email = COALESCE(?, email),
      page_url = COALESCE(?, page_url),
      user_agent = COALESCE(?, user_agent),
      last_seen = NOW()
    WHERE id = ?
  `;
  const params = [
    payload.name !== undefined ? payload.name : null,
    payload.email !== undefined ? payload.email : null,
    payload.pageUrl !== undefined ? payload.pageUrl : null,
    payload.userAgent !== undefined ? payload.userAgent : null,
    id
  ];

  await query(sql, params);
  return getVisitorById(id);
};

const deleteVisitor = async (id) => {
  const sql = 'DELETE FROM visitors WHERE id = ?';
  const result = await query(sql, [id]);
  return result.affectedRows > 0;
};

module.exports = {
  createVisitor,
  getVisitorById,
  getVisitorByUuid,
  getVisitorByFingerprint,
  updateVisitor,
  deleteVisitor
};
