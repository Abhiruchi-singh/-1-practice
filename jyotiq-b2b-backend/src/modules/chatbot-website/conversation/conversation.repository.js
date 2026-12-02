const { query } = require('../../../infrastructure/database/mysql-client');

const createConversation = async (payload) => {
  const sql = `
    INSERT INTO conversations (
      uuid, widget_id, visitor_id, status, handled_by, page_url, referrer, last_message_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
  `;
  const params = [
    payload.uuid,
    payload.widgetId,
    payload.visitorId,
    payload.status || 'open',
    payload.handledBy || 'bot',
    payload.pageUrl || null,
    payload.referrer || null
  ];

  const result = await query(sql, params);
  return getConversationById(result.insertId);
};

const getConversationById = async (id) => {
  const sql = `
    SELECT c.*, 
           v.name AS visitor_name, 
           v.email AS visitor_email,
           w.name AS widget_name,
           u.full_name AS agent_name
    FROM conversations c
    JOIN visitors v ON c.visitor_id = v.id
    JOIN widgets w ON c.widget_id = w.id
    LEFT JOIN users u ON c.assigned_agent = u.id
    WHERE c.id = ?
  `;
  const rows = await query(sql, [id]);
  return rows[0] || null;
};

const getConversationByUuid = async (uuid) => {
  const sql = `
    SELECT c.*, 
           v.name AS visitor_name, 
           v.email AS visitor_email,
           w.name AS widget_name,
           u.full_name AS agent_name
    FROM conversations c
    JOIN visitors v ON c.visitor_id = v.id
    JOIN widgets w ON c.widget_id = w.id
    LEFT JOIN users u ON c.assigned_agent = u.id
    WHERE c.uuid = ?
  `;
  const rows = await query(sql, [uuid]);
  return rows[0] || null;
};

const getActiveConversationByVisitorId = async (visitorId) => {
  const sql = `
    SELECT * FROM conversations 
    WHERE visitor_id = ? AND status IN ('open', 'snoozed')
    ORDER BY id DESC LIMIT 1
  `;
  const rows = await query(sql, [visitorId]);
  return rows[0] || null;
};

const buildFilterClause = (tenantId, filters) => {
  let sqlClause = 'WHERE w.tenant_id = ?';
  const params = [tenantId];

  if (filters.status) {
    sqlClause += ' AND c.status = ?';
    params.push(filters.status);
  }
  if (filters.handledBy) {
    sqlClause += ' AND c.handled_by = ?';
    params.push(filters.handledBy);
  }
  if (filters.assignedAgent !== undefined) {
    if (filters.assignedAgent === 'unassigned' || filters.assignedAgent === null || filters.assignedAgent === 'null') {
      sqlClause += ' AND c.assigned_agent IS NULL';
    } else {
      sqlClause += ' AND c.assigned_agent = ?';
      params.push(Number(filters.assignedAgent));
    }
  }
  if (filters.search) {
    sqlClause += ' AND (v.name LIKE ? OR v.email LIKE ? OR c.uuid LIKE ?)';
    const searchVal = `%${filters.search}%`;
    params.push(searchVal, searchVal, searchVal);
  }
  if (filters.fromDate) {
    sqlClause += ' AND c.started_at >= ?';
    params.push(filters.fromDate);
  }
  if (filters.toDate) {
    sqlClause += ' AND c.started_at <= ?';
    params.push(filters.toDate);
  }

  return { sqlClause, params };
};

const getConversationsByTenantId = async (tenantId, filters = {}, limit = 20, offset = 0) => {
  const { sqlClause, params } = buildFilterClause(tenantId, filters);

  const sql = `
    SELECT c.*, 
           v.name AS visitor_name, 
           v.email AS visitor_email,
           w.name AS widget_name,
           u.full_name AS agent_name
    FROM conversations c
    JOIN widgets w ON c.widget_id = w.id
    JOIN visitors v ON c.visitor_id = v.id
    LEFT JOIN users u ON c.assigned_agent = u.id
    ${sqlClause}
    ORDER BY c.last_message_at DESC, c.id DESC
    LIMIT ? OFFSET ?
  `;
  params.push(Number(limit), Number(offset));

  return query(sql, params);
};

const getConversationsCountByTenantId = async (tenantId, filters = {}) => {
  const { sqlClause, params } = buildFilterClause(tenantId, filters);

  const sql = `
    SELECT COUNT(*) AS total
    FROM conversations c
    JOIN widgets w ON c.widget_id = w.id
    JOIN visitors v ON c.visitor_id = v.id
    ${sqlClause}
  `;

  const rows = await query(sql, params);
  return rows[0] ? rows[0].total : 0;
};

const updateConversation = async (id, fields) => {
  const updates = [];
  const params = [];

  for (const [key, value] of Object.entries(fields)) {
    if (key === 'assignedAgent') {
      updates.push('assigned_agent = ?');
      params.push(value);
    } else if (key === 'status') {
      updates.push('status = ?');
      params.push(value);
    } else if (key === 'handledBy') {
      updates.push('handled_by = ?');
      params.push(value);
    } else if (key === 'resolvedAt') {
      updates.push('resolved_at = ?');
      params.push(value);
    } else if (key === 'lastMessageAt') {
      updates.push('last_message_at = ?');
      params.push(value);
    }
  }

  if (updates.length === 0) return getConversationById(id);

  const sql = `UPDATE conversations SET ${updates.join(', ')} WHERE id = ?`;
  params.push(id);

  await query(sql, params);
  return getConversationById(id);
};

module.exports = {
  createConversation,
  getConversationById,
  getConversationByUuid,
  getActiveConversationByVisitorId,
  getConversationsByTenantId,
  getConversationsCountByTenantId,
  updateConversation
};
