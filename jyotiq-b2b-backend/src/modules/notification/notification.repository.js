const { callProcedure } = require('../../infrastructure/database/stored-procedure');

const createNotification = async (payload, connection) => {
  const result = await callProcedure(
    'sp_notification_create',
    [
      payload.type,
      payload.title,
      payload.message,
      payload.icon || null,
      payload.actionUrl || null,
      payload.metadata ? JSON.stringify(payload.metadata) : null,
      payload.audience,
      payload.targetUserId || null,
      payload.createdBy || null
    ],
    connection
  );

  return result[0][0] || null;
};

const getNotificationsForUser = async (userId, limit = 20, offset = 0) => {
  const result = await callProcedure(
    'sp_notification_get_for_user',
    [userId, limit, offset]
  );

  return result[0] || [];
};

const getUnreadCount = async (userId) => {
  const result = await callProcedure(
    'sp_notification_unread_count',
    [userId]
  );

  return result[0][0] || { unread_count: 0 };
};

const markSeen = async (notificationId, userId, connection) => {
  const result = await callProcedure(
    'sp_notification_mark_seen',
    [notificationId, userId],
    connection
  );

  return result[0][0] || null;
};

const markAllSeen = async (userId, connection) => {
  const result = await callProcedure(
    'sp_notification_mark_all_seen',
    [userId],
    connection
  );

  return result[0][0] || null;
};

module.exports = {
  createNotification,
  getNotificationsForUser,
  getUnreadCount,
  markSeen,
  markAllSeen
};