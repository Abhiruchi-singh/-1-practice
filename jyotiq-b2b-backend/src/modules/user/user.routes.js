const express = require('express');
const authMiddleware = require('../../middlewares/auth.middleware');
const userController = require('./user.controller');
const userValidator = require('./user.validator');

const router = express.Router();

router.get(
  '/',
  authMiddleware,
  userController.listUsers
);


router.get(
  '/getAllContries',
  userController.getAllContries
);

router.get(
  '/:userId',
  authMiddleware,
  userController.getUserById
);

router.post(
  '/assign-clients',
  authMiddleware,
  userValidator.validateAssignClients,
  userController.assignClients
);

router.post(
  '/get-all-customers',
  // authMiddleware,
  // userValidator.validateAssignClients,
  userController.getAllCustomers
);

router.post(
  '/update-language',
  authMiddleware,
  userController.updateLanguage
);

router.get(
  '/:userId/assigned-clients',
  authMiddleware,
  userController.getAssignedClients
);

module.exports = router;