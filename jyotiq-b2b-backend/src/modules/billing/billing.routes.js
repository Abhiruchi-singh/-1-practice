const express = require('express');
const authMiddleware = require('../../middlewares/auth.middleware');
const billingController = require('./billing.controller');
const {
  validateCreateInvoice,
  validateRecordPayment
} = require('./billing.validator');

const router = express.Router();

router.post('/invoices', authMiddleware, validateCreateInvoice, billingController.createInvoice);
router.post('/invoices/:invoiceId/finalize', authMiddleware, billingController.finalizeInvoice);
router.post('/payments', authMiddleware, validateRecordPayment, billingController.recordPayment);
router.get('/tenants/:tenantId/invoices', authMiddleware, billingController.getInvoicesByTenant);
router.get('/invoices/:invoiceId', authMiddleware, billingController.getInvoiceDetail);

module.exports = router;