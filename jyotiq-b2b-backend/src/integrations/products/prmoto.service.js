/**
 * Marketing account and WhatsApp sends for the rest of Grovit.
 *
 * These used to be HTTP calls to the old prmoto servers. The same code now lives in
 * src/modules/marketing, so each function runs it in-process and returns the same
 * { responseCode, responseMessage, ... } shape the prmoto API answered with.
 */
const UserServices = require('../../modules/marketing/services/User/userServices');
const whatsapp = require('../../modules/marketing/controllers/MarketingWhatsappController');
const campaign = require('../../modules/marketing/controllers/MarketingCampaignController');

const executeTemplate = async ({
  userid,
  secret,
  templateName,
  templateID,
  languageCode = 'en',
  messaging_product = 'whatsapp',
  contacts = [],
  headerParams = [],
  bodyParams = [],
  type = 'template',
  execute_type = 455
}) => whatsapp.executeTemplate({
  userid,
  secret,
  templateName,
  templateID,
  languageCode,
  messaging_product,
  contacts,
  headerParams,
  bodyParams,
  type,
  execute_type
});

// The first argument (a prmoto bearer token) is no longer needed; kept so callers stay unchanged.
const sendMessage = async (token, userid, secret, contact, message) =>
  whatsapp.sendInstantMessage({ userid, secret, contact, message });

/**
 * Creates the business's marketing account (aks_user_login). On success `response.userid` is
 * the account's us_code, which callers store in tenants.prmoto_id.
 */
const register = async (tenantId, mobile, email, userName, countryCode = '91') => {
  const rows = await UserServices.register({
    parentId: tenantId,
    parentAccountId: tenantId,
    mobile,
    email,
    userName,
    countryCode
  });
  const row = rows[0];
  if (row && row.Message === 'SUCCESS') {
    return { responseCode: '00', responseMessage: row.Id, response: row };
  }
  return { responseCode: '01', responseMessage: (row && row.Id) || 'Registration failed', response: null };
};

const getCustomers = async (userid = 'A1001', pageIndex, recordPerPage) =>
  campaign.getContactsV1({ userid, pageIndex, recordPerPage });

module.exports = {
  executeTemplate,
  sendMessage,
  register,
  getCustomers
};
