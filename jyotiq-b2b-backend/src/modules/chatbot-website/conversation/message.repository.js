const { query } = require('../../../infrastructure/database/mysql-client');

const createMessage = async (payload) => {
  const sql = `
    INSERT INTO messages (
      uuid, conversation_id, sender_type, sender_id, content, content_type, attachment_url, match_type, faq_id, is_read
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  const params = [
    payload.uuid,
    payload.conversationId,
    payload.senderType,
    payload.senderId || null,
    payload.content,
    payload.contentType || 'text',
    payload.attachmentUrl || null,
    payload.matchType || null,
    payload.faqId || null,
    payload.isRead !== undefined ? payload.isRead : false
  ];

  const result = await query(sql, params);
  return getMessageById(result.insertId);
};

const getMessageById = async (id) => {
  const sql = 'SELECT * FROM messages WHERE id = ?';
  const rows = await query(sql, [id]);
  return rows[0] || null;
};

const getMessageByUuid = async (uuid) => {
  const sql = 'SELECT * FROM messages WHERE uuid = ?';
  const rows = await query(sql, [uuid]);
  return rows[0] || null;
};

const getMessagesByConversationId = async (conversationId) => {
  const sql = 'SELECT * FROM messages WHERE conversation_id = ? ORDER BY sent_at ASC, id ASC';
  return query(sql, [conversationId]);
};

const markMessagesAsRead = async (conversationId, senderType) => {
  const sql = 'UPDATE messages SET is_read = TRUE WHERE conversation_id = ? AND sender_type = ? AND is_read = FALSE';
  const result = await query(sql, [conversationId, senderType]);
  return result.affectedRows;
};

module.exports = {
  createMessage,
  getMessageById,
  getMessageByUuid,
  getMessagesByConversationId,
  markMessagesAsRead
};
