import { getAuthItem } from '../utils/authSessionStorage.js';
import {
  getImageUploadUrl,
  getMarketingBaseUrl,
  getTemplateAttributesBaseUrl,
} from '../config/apiEndpoints.js';

/**
 * Marketing API Service
 * Handles marketing related API calls using a hardcoded token
 * 
 */

export const MARKETING_BASE_URL = getMarketingBaseUrl();

/**
 * WhatsApp template v1 APIs (named variables: attributes + createTemplate) — beta per backend contract.
 */
export const TEMPLATE_ATTRIBUTES_BASE_URL = getTemplateAttributesBaseUrl();

const postWhatsappTemplateV1 = async (path, templateData) => {
    const { userid } = getMarketingConfig();
    if (!userid) {
        throw new Error('Marketing user ID not available');
    }
    const url = `${TEMPLATE_ATTRIBUTES_BASE_URL}${path}`;
    const response = await fetch(url, {
        method: 'POST',
        headers: getMarketingHeaders(),
        body: JSON.stringify({
            ...templateData,
            userid,
            secret: MARKETING_SECRET,
        }),
    });
    if (!response.ok) {
        throw new Error(`Template request failed (${response.status})`);
    }
    return response.json();
};

// Marketing secretion key (usually fixed for the environment)
const MARKETING_SECRET = 'fjrdtunfgngf';

/**
 * Helper to get dynamic marketing credentials from session storage (user payload)
 * Uses prmoto_access_token and prmoto_id from the login response
 */
const getMarketingConfig = () => {
    try {
        const userStr = getAuthItem("user");
        if (userStr) {
            const user = JSON.parse(userStr);
            return {
                token: user.prmoto_access_token || null,
                userid: user.prmoto_id || null
            };
        }
    } catch (e) {
        console.error("❌ Marketing Service: Failed to parse user from session storage", e);
    }
    return { token: null, userid: null };
};

/**
 * Helper to safely extract user ID from the dynamic configuration
 */
export const getUserIdFromToken = () => getMarketingConfig().userid;

/**
 * Returns modern Bearer headers
 */
const getMarketingHeaders = () => {
    const { token } = getMarketingConfig();
    if (!token) {
        console.warn("⚠️ Marketing Service: No prmoto_access_token found. Authorization header may be missing.");
    }
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
};

/**
 * Returns Legacy Basic Auth headers
 * Required for createCampaign and specific setup tasks
 */
const getLegacyHeaders = () => {
    return {
        'Content-Type': 'application/json',
        'Authorization': 'Basic YW5sb29rQGdtYWlsLmNvbTpBbmxvb2tAMTIzNDU='
    };
};

/**
 * Fetch all WhatsApp numbers
 */
export const getWhatsappNumbers = async () => {
    try {
        const { userid } = getMarketingConfig();
        console.log('🚀 Request: POST /v1.0/getWhatsappNumbers', { userid });
        const response = await fetch(`${MARKETING_BASE_URL}/v1.0/getWhatsappNumbers`, {
            method: 'POST',
            headers: getLegacyHeaders(),
            body: JSON.stringify({ userid, secret: MARKETING_SECRET })
        });
        
        const data = await response.json();
        console.log('📥 Response: /v1.0/getWhatsappNumbers', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Get WhatsApp Numbers Error:', error);
        throw error;
    }
};

/**
 * Fetch all languages
 */
export const getLanguages = async () => {
    try {
        console.log('🚀 Request: POST /v1.0/getLanguages');
        const response = await fetch(`${MARKETING_BASE_URL}/v1.0/getLanguages`, {
            method: 'POST',
            headers: getLegacyHeaders(),
            body: JSON.stringify({ userid: getMarketingConfig().userid, secret: 'N' })
        });
        
        const data = await response.json();
        console.log('📥 Response: /v1.0/getLanguages', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Get Languages Error:', error);
        throw error;
    }
};

/**
 * Fetch template attribute catalog (named variables for templates).
 * @param {{ signal?: AbortSignal }} [options]
 */
export const getTemplateAttributes = async ({ signal } = {}) => {
    try {
        const url = `${TEMPLATE_ATTRIBUTES_BASE_URL}/v1.0/templateAttributes`;
        console.log('🚀 Request: GET', url);
        const response = await fetch(url, {
            method: 'GET',
            headers: getMarketingHeaders(),
            signal,
        });

        if (!response.ok) {
            throw new Error(`Template attributes request failed (${response.status})`);
        }

        const data = await response.json();
        console.log('📥 Response: /v1.0/templateAttributes', data);
        return data;
    } catch (error) {
        if (error?.name === 'AbortError') throw error;
        console.error('❌ Marketing: Get Template Attributes Error:', error);
        throw error;
    }
};

/**
 * Fetch all templates (legacy UAT endpoint — used by campaigns/logs).
 */
export const getTemplates = async () => {
    try {
        console.log('🚀 Request: POST /getTemplates');
        const response = await fetch(`${MARKETING_BASE_URL}/getTemplates`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify({ userid: getMarketingConfig().userid, secret: MARKETING_SECRET })
        });
        
        const data = await response.json();
        console.log('📥 Response: /getTemplates', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Get Templates Error:', error);
        throw error;
    }
};

/**
 * Fetch WhatsApp message templates for the template list page (beta API).
 * POST {base}/api/marketing/Whatsapp/v2.0/getTemplates
 * @param {{ onlyConsentTemplates?: boolean, includeSystemTemplates?: boolean }} [options]
 *   - onlyConsentTemplates: server returns only consent templates (consent page).
 *   - includeSystemTemplates: server also returns system templates.
 * @returns {Promise<{ responseCode?: string, responseMessage?: string, response?: { data?: unknown[], paging?: unknown } }>}
 */
/** Task #56: block/unblock a WhatsApp contact. */
export const blockWhatsappUser = async ({ mobile, name = '' }) => {
    const { userid } = getMarketingConfig();
    const res = await fetch(`${MARKETING_BASE_URL.replace('/Whatsapp', '/user')}/blockWhatsappUser`, {
        method: 'POST', headers: getMarketingHeaders(),
        body: JSON.stringify({ userid, mobile, name }),
    });
    return res.json();
};

export const unblockWhatsappUser = async ({ mobile }) => {
    const { userid } = getMarketingConfig();
    const res = await fetch(`${MARKETING_BASE_URL.replace('/Whatsapp', '/user')}/unblockWhatsappUser`, {
        method: 'POST', headers: getMarketingHeaders(),
        body: JSON.stringify({ userid, mobile }),
    });
    return res.json();
};

export const fetchTemplatesList = async ({ onlyConsentTemplates = false, includeSystemTemplates = false } = {}) => {
    const { userid } = getMarketingConfig();
    if (!userid) {
        throw new Error('Marketing user ID not available');
    }

    const url = `${TEMPLATE_ATTRIBUTES_BASE_URL}/v2.0/getTemplates`;
    const payload = { userid, secret: MARKETING_SECRET };
    if (onlyConsentTemplates) payload.onlyConsentTemplates = true;
    if (includeSystemTemplates) payload.includeSystemTemplates = true;

    try {
        console.log('🚀 Request: POST /getTemplates (beta)', { userid });
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            throw new Error(`getTemplates failed (${response.status})`);
        }

        const data = await response.json();
        console.log('📥 Response: /getTemplates (beta)', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: fetchTemplatesList Error:', error);
        throw error;
    }
};

/**
 * Fetch campaign analytics (advanced dashboard)
 * @param {{ interval?: string, campaignId?: string }} options
 */
export const getCampaignAnalytics = async ({ interval = '17', campaignId = '' } = {}) => {
    try {
        const CAMPAIGN_BASE = MARKETING_BASE_URL.replace('/Whatsapp', '/Campaign');
        const { userid } = getMarketingConfig();
        if (!userid) {
            throw new Error('Marketing user ID not available');
        }
        const payload = {
            userid,
            interval: String(interval),
            campaignId: campaignId ? String(campaignId) : '',
        };
        console.log('🚀 Request: POST /getCampaignAnalytics', payload);
        const response = await fetch(`${CAMPAIGN_BASE}/getCampaignAnalytics`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            throw new Error(`Campaign analytics request failed (${response.status})`);
        }

        const data = await response.json();
        console.log('📥 Response: /getCampaignAnalytics', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Get Campaign Analytics Error:', error);
        throw error;
    }
};

/**
 * Fetch campaign funnel analytics (counts + calculated + percentages)
 * POST /Campaign/v1.0/getCampaignFunnelAnalytics
 * @param {string|number} campaignId
 */
export const getCampaignFunnelAnalytics = async (campaignId) => {
    try {
        const CAMPAIGN_BASE = MARKETING_BASE_URL.replace('/Whatsapp', '/Campaign');
        const { userid } = getMarketingConfig();
        const payload = { userid, campaignId: String(campaignId) };
        console.log('🚀 Request: POST /v1.0/getCampaignFunnelAnalytics', payload);
        const response = await fetch(`${CAMPAIGN_BASE}/v1.0/getCampaignFunnelAnalytics`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            throw new Error(`Campaign funnel analytics request failed (${response.status})`);
        }

        const data = await response.json();
        console.log('📥 Response: /v1.0/getCampaignFunnelAnalytics', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Get Campaign Funnel Analytics Error:', error);
        throw error;
    }
};

/**
 * Fetch all campaigns
 */
export const getCampaigns = async () => {
    try {
        const CAMPAIGN_BASE = MARKETING_BASE_URL.replace('/Whatsapp', '/Campaign');
        console.log('🚀 Request: POST /v1.0/getCampaigns');
        const response = await fetch(`${CAMPAIGN_BASE}/v1.0/getCampaigns`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify({ userid: getMarketingConfig().userid, secret: MARKETING_SECRET })
        });
        
        const data = await response.json();
        console.log('📥 Response: /v1.0/getCampaigns', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Get Campaigns Error:', error);
        throw error;
    }
};

/**
 * Fetch WhatsApp Logs (Drill-down for a specific campaign)
 */
export const getWhatsappLogs = async (campaignId, status = "") => {
    try {
        const { userid } = getMarketingConfig();
        console.log('🚀 Request: POST /v1.0/getWhatsappLogs', { userid, campaignId, status });
        const response = await fetch(`${MARKETING_BASE_URL}/v1.0/getWhatsappLogs`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify({ userid, campaignId, status, secret: MARKETING_SECRET })
        });
        
        const data = await response.json();
        console.log('📥 Response: /v1.0/getWhatsappLogs', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Get WhatsApp Logs Error:', error);
        throw error;
    }
};

/**
 * Fetch All WhatsApp Logs (Individual tracking)
 */
export const getAllWhatsappLogs = async (fromDate, toDate, page = 1, offset = 20) => {
    try {
        const { userid } = getMarketingConfig();
        console.log('🚀 Request: POST /getAllWhatsappLogs', { userid, fromDate, toDate, page, offset });
        const response = await fetch(`${MARKETING_BASE_URL}/getAllWhatsappLogs`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify({ userid, fromDate, toDate, page, offset, secret: MARKETING_SECRET })
        });
        
        const data = await response.json();
        console.log('📥 Response: /getAllWhatsappLogs', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Get All WhatsApp Logs Error:', error);
        throw error;
    }
};

const getCampaignApiBase = () => MARKETING_BASE_URL.replace('/Whatsapp', '/Campaign');

/**
 * Fetch contacts — POST /Campaign/v1.0/getContacts (same contract as chatService.fetchContacts)
 */
export const getContacts = async (pageIndex = 1, recordPerPage = 50) => {
    try {
        const { userid } = getMarketingConfig();
        console.log('🚀 Request: POST /Campaign/v1.0/getContacts', { userid, pageIndex, recordPerPage });
        const response = await fetch(`${getCampaignApiBase()}/v1.0/getContacts`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify({ userid, pageIndex, recordPerPage }),
        });

        const data = await response.json();
        console.log('📥 Response: /v1.0/getContacts', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Get Contacts Error:', error);
        throw error;
    }
};

/**
 * Filtered contacts — POST /Campaign/v2.0/getContacts
 * @param {number} pageIndex
 * @param {number} recordPerPage
 * @param {object|null} filters Optional server-side filters (omit/empty = all contacts)
 */
export const getContactsV2 = async (pageIndex = 1, recordPerPage = 50, filters = null) => {
    try {
        const { userid } = getMarketingConfig();
        const payload = { userid, pageIndex, recordPerPage };
        if (filters && typeof filters === 'object' && Object.keys(filters).length > 0) {
            payload.filters = filters;
        }
        console.log('🚀 Request: POST /Campaign/v2.0/getContacts', payload);
        const response = await fetch(`${getCampaignApiBase()}/v2.0/getContacts`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify(payload),
        });

        const data = await response.json();
        console.log('📥 Response: /v2.0/getContacts', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Get Contacts V2 Error:', error);
        throw error;
    }
};

/**
 * Contact tags for audience filters — POST /Campaign/v1.0/getTags
 */
export const getTags = async () => {
    try {
        const { userid } = getMarketingConfig();
        const payload = { userid };
        console.log('🚀 Request: POST /Campaign/v1.0/getTags', payload);
        const response = await fetch(`${getCampaignApiBase()}/v1.0/getTags`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify(payload),
        });

        const data = await response.json();
        console.log('📥 Response: /v1.0/getTags', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Get Tags Error:', error);
        throw error;
    }
};

/**
 * Campaign-scoped contacts — POST /Campaign/v1.0/getCampaignContacts
 */
export const getCampaignContacts = async (campaignId, pageIndex = 1, recordPerPage = 50) => {
    try {
        const { userid } = getMarketingConfig();
        const payload = {
            userid,
            campaignId: String(campaignId),
            pageIndex: String(pageIndex),
            recordPerPage: String(recordPerPage),
        };
        console.log('🚀 Request: POST /Campaign/v1.0/getCampaignContacts', payload);
        const response = await fetch(`${getCampaignApiBase()}/v1.0/getCampaignContacts`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify(payload),
        });

        const data = await response.json();
        console.log('📥 Response: /v1.0/getCampaignContacts', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Get Campaign Contacts Error:', error);
        throw error;
    }
};

/**
 * Excluded contacts — POST /Campaign/v1.0/getContactsToExcludeList
 */
export const getContactsToExcludeList = async (pageIndex = 1, recordPerPage = 50) => {
    try {
        const { userid } = getMarketingConfig();
        const payload = {
            userid,
            pageIndex: String(pageIndex),
            recordPerPage: String(recordPerPage),
        };
        console.log('🚀 Request: POST /Campaign/v1.0/getContactsToExcludeList', payload);
        const response = await fetch(`${getCampaignApiBase()}/v1.0/getContactsToExcludeList`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify(payload),
        });

        const data = await response.json();
        console.log('📥 Response: /v1.0/getContactsToExcludeList', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Get Contacts To Exclude List Error:', error);
        throw error;
    }
};

/**
 * Remove contact from exclude list (include back) — POST /Campaign/v1.0/deleteContactFromExcludeList
 * @param {string} contactExcludeId
 */
export const deleteContactFromExcludeList = async (contactExcludeId) => {
    try {
        const { userid } = getMarketingConfig();
        const payload = { userid, contactExcludeId: String(contactExcludeId) };
        console.log('🚀 Request: POST /Campaign/v1.0/deleteContactFromExcludeList', payload);
        const response = await fetch(`${getCampaignApiBase()}/v1.0/deleteContactFromExcludeList`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify(payload),
        });

        const data = await response.json();
        console.log('📥 Response: /v1.0/deleteContactFromExcludeList', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Delete Contact From Exclude List Error:', error);
        throw error;
    }
};

/**
 * Add contacts to exclude list — POST /Campaign/v1.0/addContactsToExcludeList
 * @param {Array<{ contactId: string, contactNumber: string, countryCode: string, contactName: string }>} contacts
 */
export const addContactsToExcludeList = async (contacts) => {
    try {
        const { userid } = getMarketingConfig();
        const payload = { userid, contacts };
        console.log('🚀 Request: POST /Campaign/v1.0/addContactsToExcludeList', payload);
        const response = await fetch(`${getCampaignApiBase()}/v1.0/addContactsToExcludeList`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify(payload),
        });

        const data = await response.json();
        console.log('📥 Response: /v1.0/addContactsToExcludeList', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Add Contacts To Exclude List Error:', error);
        throw error;
    }
};

/**
 * Only-send-to contacts — POST /Campaign/v1.0/getContactsToIncludeList
 */
export const getContactsToIncludeList = async (pageIndex = 1, recordPerPage = 50) => {
    try {
        const { userid } = getMarketingConfig();
        const payload = {
            userid,
            pageIndex: String(pageIndex),
            recordPerPage: String(recordPerPage),
        };
        console.log('🚀 Request: POST /Campaign/v1.0/getContactsToIncludeList', payload);
        const response = await fetch(`${getCampaignApiBase()}/v1.0/getContactsToIncludeList`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify(payload),
        });

        const data = await response.json();
        console.log('📥 Response: /v1.0/getContactsToIncludeList', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Get Contacts To Include List Error:', error);
        throw error;
    }
};

/**
 * Remove contact from only-send-to list — POST /Campaign/v1.0/deleteContactFromIncludeList
 * @param {string} contactExcludeId — include-list record id (API field name)
 */
export const deleteContactFromIncludeList = async (contactExcludeId) => {
    try {
        const { userid } = getMarketingConfig();
        const payload = { userid, contactExcludeId: String(contactExcludeId) };
        console.log('🚀 Request: POST /Campaign/v1.0/deleteContactFromIncludeList', payload);
        const response = await fetch(`${getCampaignApiBase()}/v1.0/deleteContactFromIncludeList`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify(payload),
        });

        const data = await response.json();
        console.log('📥 Response: /v1.0/deleteContactFromIncludeList', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Delete Contact From Include List Error:', error);
        throw error;
    }
};

/**
 * Add contacts to only-send-to list — POST /Campaign/v1.0/addContactsToIncludeList
 * @param {Array<{ contactId: string, contactNumber: string, countryCode: string, contactName: string }>} contacts
 */
export const addContactsToIncludeList = async (contacts) => {
    try {
        const { userid } = getMarketingConfig();
        const payload = { userid, contacts };
        console.log('🚀 Request: POST /Campaign/v1.0/addContactsToIncludeList', payload);
        const response = await fetch(`${getCampaignApiBase()}/v1.0/addContactsToIncludeList`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify(payload),
        });

        const data = await response.json();
        console.log('📥 Response: /v1.0/addContactsToIncludeList', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Add Contacts To Include List Error:', error);
        throw error;
    }
};

/**
 * Search contacts — POST /Campaign/v1.0/searchContact
 */
export const searchContacts = async (searchText) => {
    try {
        const CAMPAIGN_BASE = MARKETING_BASE_URL.replace('/Whatsapp', '/Campaign');
        const { userid } = getMarketingConfig();
        console.log('🚀 Request: POST /Campaign/v1.0/searchContact', { userid, searchText });
        const response = await fetch(`${CAMPAIGN_BASE}/v1.0/searchContact`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify({ userid, searchText }),
        });

        const data = await response.json();
        console.log('📥 Response: /v1.0/searchContact', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Search Contacts Error:', error);
        throw error;
    }
};

/**
 * Fetch all contacts (modern/full list)
 */
export const getAllContacts = async () => {
    try {
        const CAMPAIGN_BASE = MARKETING_BASE_URL.replace('/Whatsapp', '/Campaign');
        console.log(`🚀 Request: GET /v1.0/getAllContacts?userid=${getMarketingConfig().userid}`);
        const response = await fetch(`${CAMPAIGN_BASE}/v1.0/getAllContacts?userid=${getMarketingConfig().userid}`, {
            method: 'GET',
            headers: getMarketingHeaders()
        });
        
        const data = await response.json();
        console.log('📥 Response: /v1.0/getAllContacts', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Get All Contacts Error:', error);
        throw error;
    }
};

/**
 * Add a single contact — POST /Campaign/v1.0/addContact
 */
export const addContact = async (contactData) => {
    try {
        const payload = { ...contactData, userid: getMarketingConfig().userid };
        console.log('🚀 Request: POST /Campaign/v1.0/addContact', payload);
        const response = await fetch(`${getCampaignApiBase()}/v1.0/addContact`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify(payload)
        });

        const data = await response.json();
        console.log('📥 Response: /v1.0/addContact', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Add Contact Error:', error);
        throw error;
    }
};

/**
 * Edit an existing contact — POST /Campaign/v1.0/editContact
 */
export const editContact = async (contactData) => {
    try {
        const payload = { ...contactData, userid: getMarketingConfig().userid };
        console.log('🚀 Request: POST /Campaign/v1.0/editContact', payload);
        const response = await fetch(`${getCampaignApiBase()}/v1.0/editContact`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify(payload)
        });

        const data = await response.json();
        console.log('📥 Response: /v1.0/editContact', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Edit Contact Error:', error);
        throw error;
    }
};

/**
 * Bulk upload contacts — POST /Campaign/v1.0/uploadBulkContact
 */
export const uploadBulkContact = async (contacts) => {
    try {
        console.log('🚀 Request: POST /Campaign/v1.0/uploadBulkContact', { contactsCount: contacts?.length });
        const response = await fetch(`${getCampaignApiBase()}/v1.0/uploadBulkContact`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify({ contacts, userid: getMarketingConfig().userid })
        });
        
        const data = await response.json();
        console.log('📥 Response: /v1.0/uploadBulkContact', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Bulk Upload Error:', error);
        throw error;
    }
};

/**
 * Test Campaign (Send single message)
 */
export const testCampaign = async (testData) => {
    try {
        console.log('🚀 Request: POST /executeTemplate', testData);
        const response = await fetch(`${MARKETING_BASE_URL}/executeTemplate`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify({ ...testData, userid: getMarketingConfig().userid, secret: MARKETING_SECRET })
        });
        
        const data = await response.json();
        console.log('📥 Response: /executeTemplate', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Test Campaign Error:', error);
        throw error;
    }
};

/**
 * Create a new audience group
 */
export const createAudienceGroup = async (groupData) => {
    try {
        const LEAD_BASE = MARKETING_BASE_URL.replace('/Whatsapp', '/lead-management');
        console.log('🚀 Request: POST /createAudienceGroup', groupData);
        const response = await fetch(`${LEAD_BASE}/createAudienceGroup`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify({ ...groupData, userid: getMarketingConfig().userid, secret: MARKETING_SECRET })
        });
        
        const data = await response.json();
        console.log('📥 Response: /createAudienceGroup', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Create Group Error:', error);
        throw error;
    }
};

/**
 * Fetch all audience groups
 */
export const getAudienceGroups = async () => {
    try {
        const LEAD_BASE = MARKETING_BASE_URL.replace('/Whatsapp', '/lead-management');
        console.log('🚀 Request: POST /getAudienceGroup');
        const response = await fetch(`${LEAD_BASE}/getAudienceGroup`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify({ userid: getMarketingConfig().userid })
        });
        
        const data = await response.json();
        console.log('📥 Response: /getAudienceGroup', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Get Audience Groups Error:', error);
        throw error;
    }
};

/**
 * Remove a contact from an audience group
 * Body: { groupId, contactId }
 */
export const removeContactFromAudienceGroup = async ({ groupId, contactId }) => {
    try {
        const LEAD_BASE = MARKETING_BASE_URL.replace('/Whatsapp', '/lead-management');
        const { userid } = getMarketingConfig();
        console.log('🚀 Request: POST /removeContactFromAudienceGroup', { userid, groupId, contactId });
        const response = await fetch(`${LEAD_BASE}/removeContactFromAudienceGroup`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify({ userid, groupId, contactId }),
        });

        const data = await response.json();
        console.log('📥 Response: /removeContactFromAudienceGroup', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Remove Contact From Group Error:', error);
        throw error;
    }
};

/**
 * Update an existing audience group
 */
export const updateAudienceGroup = async (groupData) => {
    try {
        const CAMPAIGN_BASE = MARKETING_BASE_URL.replace('/Whatsapp', '/Campaign');
        console.log('🚀 Request: POST /updateAudienceGroup', groupData);
        const response = await fetch(`${CAMPAIGN_BASE}/updateAudienceGroup`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify({ ...groupData, userid: getMarketingConfig().userid })
        });
        
        const data = await response.json();
        console.log('📥 Response: /updateAudienceGroup', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Update Audience Group Error:', error);
        throw error;
    }
};

/**
 * Create a new campaign
 */
export const createCampaign = async (campaignData) => {
    try {
        const CAMPAIGN_BASE = MARKETING_BASE_URL.replace('/Whatsapp', '/Campaign');
        console.log('🚀 Request: POST /v1.0/createCampaign', campaignData);
        const response = await fetch(`${CAMPAIGN_BASE}/v1.0/createCampaign`, {
            method: 'POST',
            headers: getLegacyHeaders(),
            body: JSON.stringify({ ...campaignData, userid: getMarketingConfig().userid, secret: MARKETING_SECRET }),
        });
        
        const data = await response.json();
        console.log('📥 Response: /v1.0/createCampaign', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Create Campaign Error:', error);
        throw error;
    }
};

/**
 * Text template creation (named variables in BODY text, e.g. {{customer_name}}).
 * Prmoto expects example.body_text / example.header_text (ordered sample arrays).
 */
export const createTemplate = async (templateData) => {
    try {
        console.log('🚀 Request: POST /v1.0/createTemplate (beta)', templateData);
        const data = await postWhatsappTemplateV1('/v1.0/createTemplate', templateData);
        console.log('📥 Response: /v1.0/createTemplate', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Create Template Error:', error);
        throw error;
    }
};

/**
 * Task #43: edit an existing template (e.g. fix + resubmit a REJECTED one).
 * Hits the backend /editTemplate passthrough -> Meta POST /{templateId}.
 */
export const editTemplate = async (templateData) => {
    try {
        console.log('🚀 Request: POST /v1.0/editTemplate', templateData);
        const data = await postWhatsappTemplateV1('/v1.0/editTemplate', templateData);
        console.log('📥 Response: /v1.0/editTemplate', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Edit Template Error:', error);
        throw error;
    }
};

/**
 * Image template creation (named variables).
 */
export const createImageTemplate = async (templateData) => {
    try {
        console.log('🚀 Request: POST /v1.0/createImageTemplate (beta)', templateData);
        const data = await postWhatsappTemplateV1('/v1.0/createImageTemplate', templateData);
        console.log('📥 Response: /v1.0/createImageTemplate', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Create Image Template Error:', error);
        throw error;
    }
};

/**
 * Video template creation (named variables).
 */
export const createVideoTemplate = async (templateData) => {
    try {
        console.log('🚀 Request: POST /v1.0/createVideoTemplate (beta)', templateData);
        const data = await postWhatsappTemplateV1('/v1.0/createVideoTemplate', templateData);
        console.log('📥 Response: /v1.0/createVideoTemplate', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Create Video Template Error:', error);
        throw error;
    }
};

/**
 * Document template creation (named variables).
 */
export const createDocumentTemplate = async (templateData) => {
    try {
        console.log('🚀 Request: POST /v1.0/createDocumentTemplate (beta)', templateData);
        const data = await postWhatsappTemplateV1('/v1.0/createDocumentTemplate', templateData);
        console.log('📥 Response: /v1.0/createDocumentTemplate', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Create Document Template Error:', error);
        throw error;
    }
};

/**
 * Standardized Media Upload
 * Auto-routes to Bumppy for images and PRMoto for other media
 */
export const uploadMedia = async (base64Data, type, itemName = "template_media") => {
    try {
        const { userid } = getMarketingConfig();
        let uploadUrl = `${MARKETING_BASE_URL}/uploadMedia`;
        let payload = {
            mediaData: base64Data,
            mediaType: type.toLowerCase()
        };

        // Images use specialized Bumppy Node
        if (type.toLowerCase() === 'image') {
            uploadUrl = getImageUploadUrl();
            payload = {
                image_data: base64Data,
                userid: userid || '11',
                item_name: itemName,
                type: 'image'
            };
        }

        console.log(`🚀 Request: POST ${uploadUrl} (${type})`);
        const response = await fetch(uploadUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const data = await response.json();
        console.log(`📥 Response: ${uploadUrl}`, data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Media Upload Error:', error);
        throw error;
    }
};

/**
 * Media Upload (Legacy/Bumppy fallback)
 */
export const uploadItemImage = async (file) => {
    try {
        const formData = new FormData();
        formData.append("userid", getMarketingConfig().userid);
        formData.append("item_name", file.name?.replace(/\.[^/.]+$/, "") || "template_image");
        formData.append("type", "IMG");
        formData.append("file", file);

        console.log(`🚀 Request: POST /uploadItemImage.php (${file.name})`);
        const response = await fetch(getImageUploadUrl(), {
            method: 'POST',
            body: formData,
        });

        const data = await response.json();
        console.log('📥 Response: /uploadItemImage.php', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Media Upload Error:', error);
        throw error;
    }
};

/**
 * Contact v1.0 audience group APIs — used by All Contacts (AllContacts module).
 * Legacy LeadManagement/Campaign audience endpoints remain for other screens.
 */
const getContactApiBase = () => MARKETING_BASE_URL.replace('/Whatsapp', '/Contact');

export const getContactAudienceGroups = async ({
    pageIndex = 1,
    recordPerPage = 50,
    status = 'Y',
} = {}) => {
    try {
        const { userid } = getMarketingConfig();
        const payload = { userid, pageIndex, recordPerPage, status };
        console.log('🚀 Request: POST /Contact/v1.0/getAudienceGroups', payload);
        const response = await fetch(`${getContactApiBase()}/v1.0/getAudienceGroups`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify(payload),
        });
        const data = await response.json();
        console.log('📥 Response: /Contact/v1.0/getAudienceGroups', data);
        return data;
    } catch (error) {
        console.error('❌ Contact: Get Audience Groups Error:', error);
        throw error;
    }
};

export const getContactAudienceGroupContacts = async ({
    groupId,
    pageIndex = 1,
    recordPerPage = 50,
}) => {
    try {
        const { userid } = getMarketingConfig();
        const payload = { userid, groupId, pageIndex, recordPerPage };
        console.log('🚀 Request: POST /Contact/v1.0/getAudienceGroupContacts', payload);
        const response = await fetch(`${getContactApiBase()}/v1.0/getAudienceGroupContacts`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify(payload),
        });
        const data = await response.json();
        console.log('📥 Response: /Contact/v1.0/getAudienceGroupContacts', data);
        return data;
    } catch (error) {
        console.error('❌ Contact: Get Audience Group Contacts Error:', error);
        throw error;
    }
};

export const createContactAudienceGroup = async ({
    groupName,
    description = '',
    members = [],
}) => {
    try {
        const { userid } = getMarketingConfig();
        const payload = {
            userid,
            groupName,
            description,
            members: members.map((member) => ({
                contactId: member.contactId ?? member.id ?? member.contact_id,
            })).filter((member) => member.contactId != null),
        };
        console.log('🚀 Request: POST /Contact/v1.0/createAudienceGroup', payload);
        const response = await fetch(`${getContactApiBase()}/v1.0/createAudienceGroup`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify(payload),
        });
        const data = await response.json();
        console.log('📥 Response: /Contact/v1.0/createAudienceGroup', data);
        return data;
    } catch (error) {
        console.error('❌ Contact: Create Audience Group Error:', error);
        throw error;
    }
};

export const addContactToAudienceGroup = async ({ groupId, contactId }) => {
    try {
        const { userid } = getMarketingConfig();
        const payload = { userid, groupId, contactId };
        console.log('🚀 Request: POST /Contact/v1.0/addContactToAudienceGroup', payload);
        const response = await fetch(`${getContactApiBase()}/v1.0/addContactToAudienceGroup`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify(payload),
        });
        const data = await response.json();
        console.log('📥 Response: /Contact/v1.0/addContactToAudienceGroup', data);
        return data;
    } catch (error) {
        console.error('❌ Contact: Add Contact To Audience Group Error:', error);
        throw error;
    }
};

export const removeContactFromAudienceGroupContact = async ({ groupId, contactId }) => {
    try {
        const { userid } = getMarketingConfig();
        const payload = { userid, groupId, contactId };
        console.log('🚀 Request: POST /Contact/v1.0/removeContactFromAudienceGroup', payload);
        const response = await fetch(`${getContactApiBase()}/v1.0/removeContactFromAudienceGroup`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify(payload),
        });
        const data = await response.json();
        console.log('📥 Response: /Contact/v1.0/removeContactFromAudienceGroup', data);
        return data;
    } catch (error) {
        console.error('❌ Contact: Remove Contact From Audience Group Error:', error);
        throw error;
    }
};

export const updateContactAudienceGroup = async (groupData) => {
    try {
        const { userid } = getMarketingConfig();
        const payload = { userid, ...groupData };
        console.log('🚀 Request: POST /Contact/v1.0/updateAudienceGroup', payload);
        const response = await fetch(`${getContactApiBase()}/v1.0/updateAudienceGroup`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify(payload),
        });
        const data = await response.json();
        console.log('📥 Response: /Contact/v1.0/updateAudienceGroup', data);
        return data;
    } catch (error) {
        console.error('❌ Contact: Update Audience Group Error:', error);
        throw error;
    }
};

/**
 * Geocode address suggestions — POST /Contact/v1.0/getGeocodeDetails
 */
export const getGeocodeDetails = async (address, { signal } = {}) => {
    try {
        const { userid } = getMarketingConfig();
        const payload = { userid, address: String(address || '').trim() };
        console.log('🚀 Request: POST /Contact/v1.0/getGeocodeDetails', payload);
        const response = await fetch(`${getContactApiBase()}/v1.0/getGeocodeDetails`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify(payload),
            signal,
        });
        const data = await response.json();
        console.log('📥 Response: /Contact/v1.0/getGeocodeDetails', data);
        return data;
    } catch (error) {
        if (error?.name !== 'AbortError') {
            console.error('❌ Contact: Get Geocode Details Error:', error);
        }
        throw error;
    }
};

/**
 * Tenant messaging settings (per-contact marketing frequency cap + quiet hours) —
 * POST /Campaign/v1.0/getMessagingSettings
 */
export const getMessagingSettings = async () => {
    try {
        const { userid } = getMarketingConfig();
        const payload = { userid };
        console.log('🚀 Request: POST /Campaign/v1.0/getMessagingSettings', payload);
        const response = await fetch(`${getCampaignApiBase()}/v1.0/getMessagingSettings`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify(payload),
        });

        const data = await response.json();
        console.log('📥 Response: /v1.0/getMessagingSettings', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Get Messaging Settings Error:', error);
        throw error;
    }
};

/**
 * Save tenant messaging settings — POST /Campaign/v1.0/saveMessagingSettings
 * @param {{ frequencyCapEnabled: boolean, weeklyLimit: number, quietHoursEnabled: boolean, quietHoursStart: string, quietHoursEnd: string }} settings
 */
export const saveMessagingSettings = async (settings = {}) => {
    try {
        const { userid } = getMarketingConfig();
        const payload = {
            userid,
            frequencyCapEnabled: Boolean(settings.frequencyCapEnabled),
            weeklyLimit: Number(settings.weeklyLimit) || 0,
            quietHoursEnabled: Boolean(settings.quietHoursEnabled),
            quietHoursStart: String(settings.quietHoursStart || ''),
            quietHoursEnd: String(settings.quietHoursEnd || ''),
        };
        console.log('🚀 Request: POST /Campaign/v1.0/saveMessagingSettings', payload);
        const response = await fetch(`${getCampaignApiBase()}/v1.0/saveMessagingSettings`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify(payload),
        });

        const data = await response.json();
        console.log('📥 Response: /v1.0/saveMessagingSettings', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Save Messaging Settings Error:', error);
        throw error;
    }
};

/**
 * Frequency-cap preview — how many of the resolved recipients already reached the
 * per-contact marketing limit. POST /Campaign/v1.0/getFrequencyCapExclusions
 * @param {Array<{ member_id?: string, mobile?: string }>} members
 * @param {string} templateCategory e.g. 'MARKETING' — cap only applies to marketing sends
 */
export const getFrequencyCapExclusions = async (members = [], templateCategory = 'MARKETING') => {
    try {
        const { userid } = getMarketingConfig();
        const payload = {
            userid,
            templateCategory: String(templateCategory || 'MARKETING'),
            members: (Array.isArray(members) ? members : []).map((m) => ({
                member_id: m?.member_id ?? m?.id ?? m?.contact_id,
                mobile: m?.mobile ?? m?.contact_number ?? m?.phone,
            })),
        };
        console.log('🚀 Request: POST /Campaign/v1.0/getFrequencyCapExclusions', { ...payload, members: `[${payload.members.length} members]` });
        const response = await fetch(`${getCampaignApiBase()}/v1.0/getFrequencyCapExclusions`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify(payload),
        });

        const data = await response.json();
        console.log('📥 Response: /v1.0/getFrequencyCapExclusions', data);
        return data;
    } catch (error) {
        console.error('❌ Marketing: Get Frequency Cap Exclusions Error:', error);
        throw error;
    }
};

/**
 * Discover nearby businesses and their contacts — POST /Contact/v2.0/getPlacesWithContacts
 */
export const getPlacesWithContacts = async ({
    entity,
    address,
    country,
    limit = 10,
    radius,
    pageIndex = 1,
}) => {
    try {
        const { userid } = getMarketingConfig();
        const payload = {
            userid,
            entity: String(entity ?? '').trim(),
            address: String(address ?? '').trim(),
            country,
            limit: Number(limit),
            radius: Number(radius),
            pageIndex: Number(pageIndex) || 1,
        };
        console.log('🚀 Request: POST /Contact/v2.0/getPlacesWithContacts', payload);
        const response = await fetch(`${getContactApiBase()}/v2.0/getPlacesWithContacts`, {
            method: 'POST',
            headers: getMarketingHeaders(),
            body: JSON.stringify(payload),
        });
        const data = await response.json();
        console.log('📥 Response: /Contact/v2.0/getPlacesWithContacts', data);
        return data;
    } catch (error) {
        console.error('❌ Contact: Get Places With Contacts Error:', error);
        throw error;
    }
};

export default {
    getWhatsappNumbers,
    getLanguages,
    getUserIdFromToken,
    getTemplateAttributes,
    getTemplates,
    fetchTemplatesList,
    editTemplate,
    blockWhatsappUser,
    unblockWhatsappUser,
    getCampaigns,
    getCampaignAnalytics,
    getCampaignFunnelAnalytics,
    getContacts,
    getContactsV2,
    getTags,
    getCampaignContacts,
    getContactsToExcludeList,
    addContactsToExcludeList,
    deleteContactFromExcludeList,
    getContactsToIncludeList,
    addContactsToIncludeList,
    deleteContactFromIncludeList,
    searchContacts,
    createCampaign,
    createTemplate,
    createImageTemplate,
    createVideoTemplate,
    createDocumentTemplate,
    uploadItemImage,
    uploadMedia,
    testCampaign,
    getAudienceGroups,
    createAudienceGroup,
    removeContactFromAudienceGroup,
    updateAudienceGroup,
    getContactAudienceGroups,
    getContactAudienceGroupContacts,
    createContactAudienceGroup,
    addContactToAudienceGroup,
    removeContactFromAudienceGroupContact,
    updateContactAudienceGroup,
    getGeocodeDetails,
    getPlacesWithContacts,
    getAllContacts,
    addContact,
    editContact,
    uploadBulkContact,
    getWhatsappLogs,
    getAllWhatsappLogs,
    getMessagingSettings,
    saveMessagingSettings,
    getFrequencyCapExclusions,
    MARKETING_BASE_URL
};
