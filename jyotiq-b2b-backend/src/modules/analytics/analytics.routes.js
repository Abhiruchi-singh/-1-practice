const express = require('express');
const analyticsController = require('./analytics.controller');
const authMiddleware = require('../../middlewares/auth.middleware');

const router = express.Router();

router.post(
  '/catalog-analytics',
  authMiddleware,
  analyticsController.getCatalogAnalytics
);

/**
 * POST /api/analytics/booking-analytics
 *
 * Body: { tenantId?, reportType, fromDate?, toDate?, catalogType?, serviceId?, currencyCode? }
 * tenantId can also be sent via the x-tenant-id header.
 *
 * reportType values:
 *   SUMMARY         — aggregate KPIs, revenue totals, completion/cancellation rates
 *   DAILY_REVENUE   — day-by-day revenue trend
 *   SERVICE_REVENUE — per-service breakdown
 *   VARIANT_REVENUE — per-variant breakdown
 *   ORDER_STATUS    — distribution by PENDING | CONFIRMED | IN_PROGRESS | COMPLETED | CANCELLED | NO_SHOW
 *   PAYMENT_STATUS  — distribution by payment status, stage and method
 */
router.post(
  '/booking-analytics',
  authMiddleware,
  analyticsController.getBookingAnalytics
);

module.exports = router;