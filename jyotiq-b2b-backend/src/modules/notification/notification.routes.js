const express = require('express');
const authMiddleware = require('../../middlewares/auth.middleware');
const notificationController = require('./notification.controller');
const notificationValidator = require('./notification.validator');

const router = express.Router();

// Create notification (admin/system use)
router.post(
  '/',
  authMiddleware,
  notificationValidator.validateCreateNotification,
  notificationController.createNotification
);

// Get my notifications (with seen status + unread count)
router.get(
  '/me',
  authMiddleware,
  notificationController.getMyNotifications
);

// Get unread count only (for notification bell badge)
router.get(
  '/me/unread-count',
  authMiddleware,
  notificationController.getUnreadCount
);

// Mark single notification as seen
router.patch(
  '/:notificationId/seen',
  authMiddleware,
  notificationController.markSeen
);

// Mark all as seen
router.patch(
  '/me/mark-all-seen',
  authMiddleware,
  notificationController.markAllSeen
);

module.exports = router;