const { query } = require('../../../infrastructure/database/mysql-client');

const createFaq = async (payload) => {
  const sql = `
    INSERT INTO faqs (
      uuid, widget_id, question, answer, keywords, source, is_active, sort_order, hit_count
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  const params = [
    payload.uuid,
    payload.widgetId,
    payload.question,
    payload.answer,
    JSON.stringify(payload.keywords || []),
    payload.source || 'manual',
    payload.isActive !== undefined ? payload.isActive : true,
    payload.sortOrder || 0,
    payload.hitCount || 0
  ];

  const result = await query(sql, params);
  return getFaqById(result.insertId);
};

const getFaqById = async (id) => {
  const sql = 'SELECT * FROM faqs WHERE id = ?';
  const rows = await query(sql, [id]);
  return rows[0] || null;
};

const getFaqByUuid = async (uuid) => {
  const sql = 'SELECT * FROM faqs WHERE uuid = ?';
  const rows = await query(sql, [uuid]);
  return rows[0] || null;
};

const getFaqsByWidgetId = async (widgetId) => {
  const sql = 'SELECT * FROM faqs WHERE widget_id = ? ORDER BY sort_order ASC, id ASC';
  return query(sql, [widgetId]);
};

const updateFaq = async (id, payload) => {
  const sql = `
    UPDATE faqs SET
      question = COALESCE(?, question),
      answer = COALESCE(?, answer),
      keywords = COALESCE(?, keywords),
      is_active = COALESCE(?, is_active),
      sort_order = COALESCE(?, sort_order),
      hit_count = COALESCE(?, hit_count)
    WHERE id = ?
  `;
  const params = [
    payload.question !== undefined ? payload.question : null,
    payload.answer !== undefined ? payload.answer : null,
    payload.keywords !== undefined ? (payload.keywords ? JSON.stringify(payload.keywords) : null) : null,
    payload.isActive !== undefined ? payload.isActive : null,
    payload.sortOrder !== undefined ? payload.sortOrder : null,
    payload.hitCount !== undefined ? payload.hitCount : null,
    id
  ];

  await query(sql, params);
  return getFaqById(id);
};

const deleteFaq = async (id) => {
  const sql = 'DELETE FROM faqs WHERE id = ?';
  const result = await query(sql, [id]);
  return result.affectedRows > 0;
};

const incrementHitCount = async (id) => {
  const sql = 'UPDATE faqs SET hit_count = hit_count + 1 WHERE id = ?';
  await query(sql, [id]);
};

module.exports = {
  createFaq,
  getFaqById,
  getFaqByUuid,
  getFaqsByWidgetId,
  updateFaq,
  deleteFaq,
  incrementHitCount
};
