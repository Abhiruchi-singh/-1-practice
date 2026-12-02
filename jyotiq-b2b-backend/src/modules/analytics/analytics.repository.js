const { callProcedure } = require('../../infrastructure/database/stored-procedure');

const getCatalogAnalytics = async (
  {
    tenantId,
    fromDate = null,
    toDate = null,
    catalogType = null,
    serviceId = null,
    currencyCode = null,
    reportType
  },
  connection = null
) => {
  const result = await callProcedure(
    'get_catalog_analytics_v1',
    [
      tenantId,
      fromDate,
      toDate,
      catalogType,
      serviceId,
      currencyCode,
      reportType
    ],
    connection
  );

  return result?.[0] || [];
};

module.exports = {
  getCatalogAnalytics
};