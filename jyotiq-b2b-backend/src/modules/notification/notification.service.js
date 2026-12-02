const { withTransaction } = require('../../infrastructure/database/transaction-manager');
const AppError = require('../../common/errors/app-error');
const notificationRepository = require('./notification.repository');

const createNotification = async (payload, currentUser) => {
  if (payload.audience === 'USER' && !payload.targetUserId) {
    throw new AppError('targetUserId is required for USER audience.', 400, '01');
  }

  return withTransaction(async (connection) => {
    return notificationRepository.createNotification(
      {
        type: payload.type,
        title: payload.title,
        message: payload.message,
        icon: payload.icon || null,
        actionUrl: payload.actionUrl || null,
        metadata: payload.metadata || null,
        audience: payload.audience,
        targetUserId: payload.audience === 'USER' ? payload.targetUserId : null,
        createdBy: currentUser ? currentUser.userId : null
      },
      connection
    );
  });
};

const getNotificationsForUser = async (userId, query) => {
  const limit = Math.min(Number(query.limit) || 20, 100);
  const offset = Number(query.offset) || 0;

  const [notifications, unreadData] = await Promise.all([
    notificationRepository.getNotificationsForUser(userId, limit, offset),
    notificationRepository.getUnreadCount(userId)
  ]);

  return {
    unreadCount: Number(unreadData.unread_count),
    limit,
    offset,
    notifications: notifications.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      message: n.message,
      icon: n.icon,
      actionUrl: n.action_url,
      metadata: n.metadata,
      audience: n.audience,
      isSeen: Boolean(n.is_seen),
      seenAt: n.seen_at || null,
      createdAt: n.created_at
    }))
  };
};

const getUnreadCount = async (userId) => {
  const data = await notificationRepository.getUnreadCount(userId);

  return { unreadCount: Number(data.unread_count) };
};

const markSeen = async (notificationId, currentUser) => {
  return withTransaction(async (connection) => {
    const result = await notificationRepository.markSeen(
      notificationId,
      currentUser.userId,
      connection
    );

    if (!result || Number(result.affected_rows) === 0) {
      return { notificationId, alreadySeen: true };
    }

    return { notificationId, alreadySeen: false };
  });
};

const markAllSeen = async (currentUser) => {
  return withTransaction(async (connection) => {
    const result = await notificationRepository.markAllSeen(
      currentUser.userId,
      connection
    );

    return { markedCount: result ? Number(result.marked_count) : 0 };
  });
};

module.exports = {
  createNotification,
  getNotificationsForUser,
  getUnreadCount,
  markSeen,
  markAllSeen
};