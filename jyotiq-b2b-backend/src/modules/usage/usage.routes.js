const express = require('express');
const authMiddleware = require('../../middlewares/auth.middleware');
const usageController = require('./usage.controller');
const { validateRecordUsage } = require('./usage.validator');

const router = express.Router();

router.post('/', authMiddleware, validateRecordUsage, usageController.recordUsage);
router.get('/tenants/:tenantId/summary', authMiddleware, usageController.getUsageSummary);
router.get('/tenants/:tenantId/events', authMiddleware, usageController.getUsageEventsByReference);

module.exports = router;