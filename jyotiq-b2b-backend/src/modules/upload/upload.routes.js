const express = require('express');
const authMiddleware = require('../../middlewares/auth.middleware');
const uploadController = require('./upload.controller');

const router = express.Router();

router.get(
  '/tenant/:tenantId/media',
  authMiddleware,
  uploadController.getAllMedia
);

router.post(
  '/',
  authMiddleware,
  uploadController.uploadFile
);

module.exports = router;