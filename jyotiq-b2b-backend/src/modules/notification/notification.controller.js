const asyncHandler = require('../../common/utils/async-handler');
const { sendSuccess } = require('../../common/utils/api-response');
const notificationService = require('./notification.service');

const createNotification = asyncHandler(async (req, res) => {
  const result = await notificationService.createNotification(
    req.body,
    req.user
  );

  return sendSuccess(res, result, 'Notification created successfully.', 201);
});

const getMyNotifications = asyncHandler(async (req, res) => {
  const result = await notificationService.getNotificationsForUser(
    req.user.userId,
    req.query
  );

  return sendSuccess(res, result, 'Request successful.', 200);
});

const getUnreadCount = asyncHandler(async (req, res) => {
  const result = await notificationService.getUnreadCount(req.user.userId);

  return sendSuccess(res, result, 'Request successful.', 200);
});

const markSeen = asyncHandler(async (req, res) => {
  const result = await notificationService.markSeen(
    Number(req.params.notificationId),
    req.user
  );

  return sendSuccess(res, result, 'Notification marked as seen.', 200);
});

const markAllSeen = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllSeen(req.user);

  return sendSuccess(res, result, 'All notifications marked as seen.', 200);
});

module.exports = {
  createNotification,
  getMyNotifications,
  getUnreadCount,
  markSeen,
  markAllSeen
};