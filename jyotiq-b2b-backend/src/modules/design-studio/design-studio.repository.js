const { callProcedure } = require('../../infrastructure/database/stored-procedure');
const pool = require('../../config/db');

const createThread = async (payload, connection) => {
  const result = await callProcedure(
    'sp_ds_create_thread',
    [
      payload.uuid,
      payload.tenantId,
      payload.businessProfileId,
      payload.scenarioType,
      payload.userInput ? JSON.stringify(payload.userInput) : null
    ],
    connection
  );
  return result?.[0]?.[0] || null;
};

const updateThreadStatus = async (threadUuid, status, errorMessage = null, connection) => {
  const result = await callProcedure(
    'sp_ds_update_thread_status',
    [threadUuid, status, errorMessage],
    connection
  );
  return result?.[0]?.[0] || null;
};

const saveClarification = async (threadUuid, questions, answers, connection) => {
  const result = await callProcedure(
    'sp_ds_save_clarification',
    [
      threadUuid,
      questions ? JSON.stringify(questions) : null,
      answers ? JSON.stringify(answers) : null
    ],
    connection
  );
  return result?.[0]?.[0] || null;
};

const saveGeneratedAsset = async (payload, connection) => {
  const result = await callProcedure(
    'sp_ds_save_generated_asset',
    [
      payload.threadUuid,
      payload.assetType,
      payload.textBody || null,
      payload.footerHints ? JSON.stringify(payload.footerHints) : null,
      payload.imageUrl || null,
      payload.imagePromptText || null,
      payload.optimizedTextPrompt || null,
      payload.optimizedImagePrompt || null,
      payload.version || 1
    ],
    connection
  );
  return result?.[0]?.[0] || null;
};

const saveCheckpoint = async (payload, connection) => {
  const result = await callProcedure(
    'sp_ds_save_checkpoint',
    [
      payload.threadUuid,
      payload.checkpointNs || '',
      payload.checkpointId,
      payload.parentCheckpointId || null,
      payload.stateJson
    ],
    connection
  );
  return result?.[0]?.[0] || null;
};

const getThreadByUuid = async (threadUuid, connection) => {
  const result = await callProcedure(
    'sp_ds_get_thread_by_uuid',
    [threadUuid],
    connection
  );
  return result?.[0]?.[0] || null;
};

const getBusinessProfileIdByTenant = async (tenantId, connection) => {
  const executor = connection || pool;
  const [rows] = await executor.query(
    'SELECT id FROM ds_business_profiles WHERE tenant_id = ? AND deleted_at IS NULL LIMIT 1',
    [tenantId]
  );
  return rows[0]?.id || null;
};

const getPillarsByBusiness = async (businessProfileId, connection) => {
  const result = await callProcedure(
    'sp_ds_get_pillars_by_business',
    [businessProfileId],
    connection
  );
  return result?.[0]?.[0] || null;
};

const upsertBusinessProfile = async (payload, connection) => {
  const result = await callProcedure(
    'sp_ds_upsert_business_profile',
    [
      payload.tenantId,
      payload.industry || null,
      payload.brandTone || null,
      payload.brandColors ? JSON.stringify(payload.brandColors) : null,
      payload.logoUrl || null,
      payload.defaultLanguage || 'en',
      
      payload.segmentName || null,
      payload.demographics ? JSON.stringify(payload.demographics) : null,
      payload.psychographics ? JSON.stringify(payload.psychographics) : null,
      payload.painPoints ? JSON.stringify(payload.painPoints) : null,
      payload.preferredChannels ? JSON.stringify(payload.preferredChannels) : null,
      
      payload.productCatalog ? JSON.stringify(payload.productCatalog) : null,
      payload.usps ? JSON.stringify(payload.usps) : null,
      payload.offers ? JSON.stringify(payload.offers) : null,
      payload.websiteUrl || null,
      payload.socialHandles ? JSON.stringify(payload.socialHandles) : null,
      
      payload.pastCampaigns ? JSON.stringify(payload.pastCampaigns) : null,
      payload.performanceMetrics ? JSON.stringify(payload.performanceMetrics) : null,
      payload.contentCalendar ? JSON.stringify(payload.contentCalendar) : null,
      
      payload.preferredTemplates ? JSON.stringify(payload.preferredTemplates) : null,
      payload.excludedTerms ? JSON.stringify(payload.excludedTerms) : null,
      payload.imageStyle || null,
      payload.brandGuidelinesUrl || null
    ],
    connection
  );
  return result?.[0]?.[0] || null;
};

const createPublishRecord = async (payload, connection) => {
  const result = await callProcedure(
    'sp_ds_create_publish_record',
    [
      payload.threadUuid,
      payload.channel,
      payload.requestPayload ? JSON.stringify(payload.requestPayload) : null
    ],
    connection
  );
  return result?.[0]?.[0] || null;
};

const updatePublishRecordStatus = async (payload, connection) => {
  const result = await callProcedure(
    'sp_ds_update_publish_record_status',
    [
      payload.publishRecordId,
      payload.status,
      payload.platformMessageId || null,
      payload.responsePayload ? JSON.stringify(payload.responsePayload) : null
    ],
    connection
  );
  return result?.[0]?.[0] || null;
};

const listThreadsByTenant = async (tenantId, limit = 10, offset = 0, connection) => {
  const result = await callProcedure(
    'sp_ds_list_threads_by_tenant',
    [tenantId, limit, offset],
    connection
  );
  return result?.[0] || [];
};

const incrementRetryCount = async (threadUuid, connection) => {
  const result = await callProcedure(
    'sp_ds_increment_retry_count',
    [threadUuid],
    connection
  );
  return result?.[0]?.[0]?.retry_count || 0;
};

// Additional helper operations updating specific JSON attributes in thread mapping
const updateComposedTemplate = async (threadUuid, composedTemplate, connection) => {
  const executor = connection || pool;
  const sql = 'UPDATE ds_threads SET composed_template = ?, updated_at = NOW() WHERE uuid = ?';
  const [result] = await executor.query(sql, [JSON.stringify(composedTemplate), threadUuid]);
  return result;
};

const updatePublishedChannels = async (threadUuid, publishedChannels, connection) => {
  const executor = connection || pool;
  const sql = 'UPDATE ds_threads SET published_channels = ?, updated_at = NOW() WHERE uuid = ?';
  const [result] = await executor.query(sql, [JSON.stringify(publishedChannels), threadUuid]);
  return result;
};

module.exports = {
  createThread,
  updateThreadStatus,
  saveClarification,
  saveGeneratedAsset,
  saveCheckpoint,
  getThreadByUuid,
  getPillarsByBusiness,
  getBusinessProfileIdByTenant,
  upsertBusinessProfile,
  createPublishRecord,
  updatePublishRecordStatus,
  listThreadsByTenant,
  incrementRetryCount,
  updateComposedTemplate,
  updatePublishedChannels
};
