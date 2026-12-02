const { callProcedure } = require('../../infrastructure/database/stored-procedure');

const recordEvent = async (payload, connection) => {
  const result = await callProcedure(
    'sp_usage_record_event',
    [
      payload.eventId,
      payload.tenantId,
      payload.subscriptionId,
      payload.productId,
      payload.productEntityId,
      payload.referenceType,
      payload.referenceId,
      payload.usageQty,
      payload.eventType,
      payload.usageAt,
      JSON.stringify(payload.metadataJson || {}),
      payload.createdBy
    ],
    connection
  );

  return result[0][0] || null;
};

const getCounter = async (payload) => {
  const result = await callProcedure(
    'sp_usage_get_counter',
    [
      payload.tenantId,
      payload.subscriptionId,
      payload.productEntityId,
      payload.periodStart,
      payload.periodEnd
    ]
  );

  return result[0][0] || null;
};

const getTenantSummary = async (payload) => {
  const result = await callProcedure(
    'sp_usage_get_tenant_summary',
    [
      payload.tenantId,
      payload.periodStart,
      payload.periodEnd
    ]
  );

  return result[0] || [];
};

const getEventsByReference = async (payload) => {
  const result = await callProcedure(
    'sp_usage_get_events_by_reference',
    [
      payload.tenantId,
      payload.referenceType,
      payload.referenceId
    ]
  );

  return result[0] || [];
};

module.exports = {
  recordEvent,
  getCounter,
  getTenantSummary,
  getEventsByReference
};