const analyticsService = require('./analytics.service');

const getCatalogAnalytics = async (req, res, next) => {
  try {
    const result = await analyticsService.getCatalogAnalytics({
      tenantId: req.body.tenantId,
      fromDate: req.body.fromDate || null,
      toDate: req.body.toDate || null,
      catalogType: req.body.catalogType || null,
      serviceId: req.body.serviceId || null,
      currencyCode: req.body.currencyCode || null,
      reportType: req.body.reportType
    });

    return res.status(200).json({
      responseCode: '00',
      responseMessage: 'Catalog analytics fetched successfully.',
      data: result
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/analytics/booking-analytics
 *
 * Returns booking/order analytics for a tenant over a date range.
 * tenantId can be supplied in the request body or via the x-tenant-id header.
 *
 * Body:
 *   tenantId      {number}  — required (or pass via x-tenant-id header)
 *   reportType    {string}  — required: SUMMARY | DAILY_REVENUE | SERVICE_REVENUE
 *                                      | VARIANT_REVENUE | ORDER_STATUS | PAYMENT_STATUS
 *   fromDate      {string}  — optional, e.g. "2026-01-01"
 *   toDate        {string}  — optional, e.g. "2026-08-17"
 *   catalogType   {string}  — optional: BOOKING | ORDER | PURCHASE | VISIT_SCHEDULE
 *   serviceId     {number}  — optional, filter by specific service
 *   currencyCode  {string}  — optional, e.g. "INR"
 *
 * reportType reference:
 *   SUMMARY         — aggregate KPIs: counts by status, revenue totals, rates
 *   DAILY_REVENUE   — day-by-day revenue and order counts
 *   SERVICE_REVENUE — per-service breakdown with revenue share %
 *   VARIANT_REVENUE — per-variant breakdown with collection rate %
 *   ORDER_STATUS    — distribution by order_status (PENDING/CONFIRMED/…)
 *   PAYMENT_STATUS  — distribution by payment_status + payment_method + stage
 */
const getBookingAnalytics = async (req, res, next) => {
  try {
    // Accept tenantId from body or x-tenant-id header
    const tenantId =
      req.body.tenantId ||
      req.headers['x-tenant-id'] ||
      req.tenantId ||
      null;

    const result = await analyticsService.getBookingAnalytics({
      tenantId: tenantId ? Number(tenantId) : null,
      reportType: req.body.reportType,
      fromDate: req.body.fromDate || null,
      toDate: req.body.toDate || null,
      catalogType: req.body.catalogType || null,
      serviceId: req.body.serviceId ? Number(req.body.serviceId) : null,
      currencyCode: req.body.currencyCode || null,
    });

    return res.status(200).json({
      responseCode: '00',
      responseMessage: 'Booking analytics fetched successfully.',
      reportType: req.body.reportType,
      data: result
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCatalogAnalytics,
  getBookingAnalytics,
};