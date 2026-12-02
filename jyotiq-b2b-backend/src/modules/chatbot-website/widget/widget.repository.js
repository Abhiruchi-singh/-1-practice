const { query } = require('../../../infrastructure/database/mysql-client');

const createWidget = async (payload) => {
  const sql = `
    INSERT INTO widgets (
      uuid, tenant_id, name, brand_color, greeting_msg, fallback_msg,
      contact_phone, allowed_domains, auto_open_delay, bot_timeout_secs, is_active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  const params = [
    payload.uuid,
    payload.tenantId,
    payload.name,
    payload.brandColor || '#6366f1',
    payload.greetingMsg || 'Hello! How can we help you today?',
    payload.fallbackMsg || 'Thank you for reaching out. An agent is offline. You can contact us at:',
    payload.contactPhone || '',
    JSON.stringify(payload.allowedDomains || []),
    payload.autoOpenDelay || 0,
    payload.botTimeoutSecs || 30,
    payload.isActive !== undefined ? payload.isActive : true
  ];

  const result = await query(sql, params);
  return getWidgetById(result.insertId);
};

const getWidgetById = async (id) => {
  const sql = 'SELECT * FROM widgets WHERE id = ?';
  const rows = await query(sql, [id]);
  return rows[0] || null;
};

const getWidgetByUuid = async (uuid) => {
  const sql = 'SELECT * FROM widgets WHERE uuid = ?';
  const rows = await query(sql, [uuid]);
  return rows[0] || null;
};

const getWidgetsByTenantId = async (tenantId) => {
  const sql = 'SELECT * FROM widgets WHERE tenant_id = ?';
  return query(sql, [tenantId]);
};

const updateWidget = async (id, payload) => {
  const sql = `
    UPDATE widgets SET
      name = COALESCE(?, name),
      brand_color = COALESCE(?, brand_color),
      greeting_msg = COALESCE(?, greeting_msg),
      fallback_msg = COALESCE(?, fallback_msg),
      contact_phone = COALESCE(?, contact_phone),
      allowed_domains = COALESCE(?, allowed_domains),
      auto_open_delay = COALESCE(?, auto_open_delay),
      bot_timeout_secs = COALESCE(?, bot_timeout_secs),
      is_active = COALESCE(?, is_active)
    WHERE id = ?
  `;
  const params = [
    payload.name !== undefined ? payload.name : null,
    payload.brandColor !== undefined ? payload.brandColor : null,
    payload.greetingMsg !== undefined ? payload.greetingMsg : null,
    payload.fallbackMsg !== undefined ? payload.fallbackMsg : null,
    payload.contactPhone !== undefined ? payload.contactPhone : null,
    payload.allowedDomains !== undefined ? (payload.allowedDomains ? JSON.stringify(payload.allowedDomains) : null) : null,
    payload.autoOpenDelay !== undefined ? payload.autoOpenDelay : null,
    payload.botTimeoutSecs !== undefined ? payload.botTimeoutSecs : null,
    payload.isActive !== undefined ? payload.isActive : null,
    id
  ];

  await query(sql, params);
  return getWidgetById(id);
};

const deleteWidget = async (id) => {
  const sql = 'DELETE FROM widgets WHERE id = ?';
  const result = await query(sql, [id]);
  return result.affectedRows > 0;
};

module.exports = {
  createWidget,
  getWidgetById,
  getWidgetByUuid,
  getWidgetsByTenantId,
  updateWidget,
  deleteWidget
};
