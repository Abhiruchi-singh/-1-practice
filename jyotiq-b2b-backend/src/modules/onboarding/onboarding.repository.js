const { callProcedure } = require('../../infrastructure/database/stored-procedure');

const upsertMetaOnboardingDetails = async (payload, connection) => {
  const result = await callProcedure(
    'sp_onboarding_meta_upsert',
    [
        payload.tenantId,
        payload.hasFacebookPage,
        payload.facebookPageName,
        payload.facebookPageUrl,
        payload.facebookPageId,
        payload.hasFacebookAccount,
        payload.facebookEmail,
        payload.facebookPasswordHint,
        payload.hasWebsite,
        payload.websiteUrl,
        payload.whatsappPhone,
        payload.whatsappBusinessName,
        payload.metaBusinessManagerId,
    ],
    connection
  );

  return result[0][0] || null;
};

const getMetaOnboardingDetails = async (tenantId, connection = null) => {
  const result = await callProcedure('sp_onboarding_meta_get_details', [tenantId], connection);
  return result[0][0] || null;
};

module.exports = {
  upsertMetaOnboardingDetails,
  getMetaOnboardingDetails
};