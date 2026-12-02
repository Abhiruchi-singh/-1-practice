const express = require('express');
const qrController = require('./qr-codes.controller');
const authMiddleware = require('../../middlewares/auth.middleware');

const router = express.Router();

// Create QR code
router.post(
  '/',
  authMiddleware,
  qrController.createQrCode
);

// Get QR codes for tenant
router.get(
  '/tenant/:tenantId/qr-codes',
  authMiddleware,
  qrController.getTenantQrCodes
);

// Extend QR validity
router.patch(
  '/:qrId/extend-validity',
  authMiddleware,
  qrController.extendQrValidity
);

// Public scan/validate endpoint
router.get(
  '/scan/:qrToken',
  qrController.validateQrScan
);

// Send QR 
router.post(
  '/tenant/:tenantId/send-qr',
  authMiddleware,
  qrController.sendQR
);

module.exports = router;