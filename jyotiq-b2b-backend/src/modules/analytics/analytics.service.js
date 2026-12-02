const AppError = require('../../common/errors/app-error');
const analyticsRepository = require('./analytics.repository');

const VALID_REPORT_TYPES = [
  'SUMMARY',
  'DAILY_REVENUE',
  'SERVICE_REVENUE',
  'VARIANT_REVENUE',
  'ORDER_STATUS',
  'PAYMENT_STATUS',
];

const getCatalogAnalytics = async (payload) => {
  const { tenantId, reportType } = payload;

  if (!tenantId) {
    throw new AppError('tenantId is required.', 400);
  }

  if (!reportType) {
    throw new AppError('reportType is required.', 400);
  }

  const analytics = await analyticsRepository.getCatalogAnalytics(payload);
  return analytics;
};

/**
 * Booking analytics — wraps get_catalog_analytics_v1 with:
 * - tenantId from body or x-tenant-id header
 * - reportType validation + helpful error message
 * - optional filters: catalogType, serviceId, currencyCode, fromDate, toDate
 */
const getBookingAnalytics = async (payload) => {
  const { tenantId, reportType } = payload;

  if (!tenantId) {
    throw new AppError('tenantId is required (body or x-tenant-id header).', 400, '01');
  }

  if (!reportType) {
    throw new AppError(
      `reportType is required. Valid values: ${VALID_REPORT_TYPES.join(' | ')}`,
      400,
      '01'
    );
  }

  if (!VALID_REPORT_TYPES.includes(reportType)) {
    throw new AppError(
      `Invalid reportType "${reportType}". Valid values: ${VALID_REPORT_TYPES.join(' | ')}`,
      400,
      '01'
    );
  }

  const analytics = await analyticsRepository.getCatalogAnalytics(payload);
  return analytics;
};

module.exports = {
  getCatalogAnalytics,
  getBookingAnalytics,
  VALID_REPORT_TYPES,
};