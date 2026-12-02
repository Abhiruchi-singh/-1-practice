import { getAuthItem } from '../../../../utils/authSessionStorage.js';
import { REPORT_TYPES } from '../constants.js';
import { getCampaignAnalyticsV2Url, getAnalyticsOverviewUrl, getCommonAnalyticsUrl, getMetaPhoneNumbersUrl } from '../../../../config/apiEndpoints.js';

const CAMPAIGN_ANALYTICS_V2_URL = getCampaignAnalyticsV2Url();
const ANALYTICS_OVERVIEW_URL = getAnalyticsOverviewUrl();
const COMMON_ANALYTICS_URL = getCommonAnalyticsUrl();
const META_PHONE_NUMBERS_URL = getMetaPhoneNumbersUrl();

function getMarketingConfig() {
  try {
    const userStr = getAuthItem('user');
    if (userStr) {
      const user = JSON.parse(userStr);
      return {
        token: user.prmoto_access_token || null,
        userid: user.prmoto_id || null,
      };
    }
  } catch {
    // fall through
  }
  return { token: null, userid: null };
}

/**
 * POST /Campaign/v2.0/getCampaignAnalytics
 * Isolated from legacy marketingService.getCampaignAnalytics (v1 interval API).
 */
export async function fetchCampaignAnalyticsV2({
  reportType,
  fromDate = null,
  toDate = null,
  templateId = null,
  channel = null,
  campaignId = null,
  audienceSegmentId = null,
  contactId = null,
  groupId = null,
}) {
  const { userid, token } = getMarketingConfig();
  if (!userid) {
    const err = new Error('Marketing user ID not available');
    err.code = 'AUTH';
    throw err;
  }

  const payload = {
    userid,
    fromDate,
    toDate,
    templateId: templateId || null,
    channel: channel || null,
    campaignId: campaignId || null,
    audienceSegmentId: audienceSegmentId || null,
    contactId: contactId || null,
    groupId: groupId || null,
    reportType,
  };

  const response = await fetch(CAMPAIGN_ANALYTICS_V2_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const err = new Error(`Campaign analytics request failed (${response.status})`);
    err.code = 'HTTP';
    throw err;
  }

  const data = await response.json();
  if (data.responseCode !== '00') {
    const err = new Error(data.responseMessage || 'Request failed');
    err.code = 'API';
    throw err;
  }

  return data;
}

export async function fetchCommonAnalytics({
  fromDate,
  toDate,
  channel = null,
  campaignId = null,
  templateId = null,
  audienceSegmentId = null,
  contactId = null,
  groupId = null,
  granularity = 'DAY',
  signal,
}) {
  const { userid, token } = getMarketingConfig();
  if (!userid) {
    const err = new Error('Marketing user ID not available');
    err.code = 'AUTH';
    throw err;
  }

  const payload = {
    userid,
    fromDate,
    toDate,
    channel: channel ? String(channel).toUpperCase() : null,
    campaignId: campaignId || null,
    templateId: templateId || null,
    audienceSegmentId: audienceSegmentId || null,
    contactId: contactId || null,
    groupId: groupId || null,
    granularity,
  };

  const response = await fetch(COMMON_ANALYTICS_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    const err = new Error(`Common analytics request failed (${response.status})`);
    err.code = 'HTTP';
    throw err;
  }

  const data = await response.json();
  if (data.responseCode !== '00') {
    const err = new Error(data.responseMessage || 'Request failed');
    err.code = 'API';
    throw err;
  }

  return data;
}

/**
 * POST /Meta/v1.0/phoneNumbers
 * Fetches WhatsApp phone number quality rating from Meta.
 */
export async function fetchPhoneNumbers() {
  const { userid, token } = getMarketingConfig();
  if (!userid) {
    const err = new Error('Marketing user ID not available');
    err.code = 'AUTH';
    throw err;
  }

  const response = await fetch(META_PHONE_NUMBERS_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ userid }),
  });

  if (!response.ok) {
    const err = new Error(`Phone numbers request failed (${response.status})`);
    err.code = 'HTTP';
    throw err;
  }

  const data = await response.json();
  if (data.responseCode !== '00') {
    const err = new Error(data.responseMessage || 'Request failed');
    err.code = 'API';
    throw err;
  }

  return data;
}

/**
 * POST /Campaign/v2.0/getAnalyticsOverview
 * Fetches per-channel (WhatsApp / SMS / Email) aggregate counts for a date range.
 * Unlike getCampaignAnalytics, this endpoint does NOT require a Bearer token —
 * only the userid in the body.
 */
export async function fetchAnalyticsOverview({ fromDate = null, toDate = null } = {}) {
  const { userid } = getMarketingConfig();
  if (!userid) {
    const err = new Error('Marketing user ID not available');
    err.code = 'AUTH';
    throw err;
  }

  const payload = { userid, fromDate, toDate };

  const response = await fetch(ANALYTICS_OVERVIEW_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const err = new Error(`Analytics overview request failed (${response.status})`);
    err.code = 'HTTP';
    throw err;
  }

  const data = await response.json();
  if (data.responseCode !== '00') {
    const err = new Error(data.responseMessage || 'Request failed');
    err.code = 'API';
    throw err;
  }

  return data;
}

export { REPORT_TYPES };
