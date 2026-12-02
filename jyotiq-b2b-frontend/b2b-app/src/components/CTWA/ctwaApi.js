import { getAuthItem } from '../../utils/authSessionStorage.js';
import { dailyBudgetMajorToMinor } from './ctwaUtils';
import { getCtwaBaseUrl } from '../../config/apiEndpoints.js';

export const CTWA_BASE_URL = getCtwaBaseUrl();

const CTWA_SECRET = 'fjrdtunfgngf';

function getCtwaAuth() {
  try {
    const userStr = getAuthItem('user');
    if (userStr) {
      const user = JSON.parse(userStr);
      return {
        userid: user.prmoto_id || null,
        secret: CTWA_SECRET,
      };
    }
  } catch (e) {
    console.error('CTWA: failed to parse user from session', e);
  }
  return { userid: null, secret: CTWA_SECRET };
}

async function ctwaPost(path, extraBody = {}) {
  const { userid, secret } = getCtwaAuth();
  if (!userid) {
    throw new Error('PRMoto user ID not available. Please sign in again.');
  }

  const response = await fetch(`${CTWA_BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userid, secret, ...extraBody }),
  });

  if (!response.ok) {
    throw new Error(`CTWA request failed (${response.status})`);
  }

  const data = await response.json();
  if (data.responseCode !== '00') {
    throw new Error(data.responseMessage || 'Request failed');
  }

  return data;
}

export async function getAdAccountDetails() {
  const data = await ctwaPost('/getAdAccountDetails');
  const account = data.response;
  if (!account || !account.id) {
    const retry = await ctwaPost('/getAdAccountDetails');
    return retry.response || {};
  }
  return account;
}

export async function getAdCampaignsList() {
  const data = await ctwaPost('/getAdCampaignsList');
  return data.response?.data || [];
}

export async function getAdCampaignDetails(adCampaignId) {
  const data = await ctwaPost('/AdCampaignDetails', { adCampaignId });
  return data.response || {};
}

export async function getCampaignAdsets(adCampaignId) {
  const data = await ctwaPost('/getCampaignAdsets', { adCampaignId });
  return data.response?.data || [];
}

export async function createAdCampaign(payload) {
  const data = await ctwaPost('/createAdCampaign', {
    adCampaignName: payload.adCampaignName,
    objective: payload.objective || 'OUTCOME_TRAFFIC',
    status: payload.status || 'PAUSED',
    adCategories: payload.adCategories || [],
    adsetBudgetSharing: payload.adsetBudgetSharing ?? false,
  });
  return data.response ?? data;
}

export function extractCampaignId(result) {
  if (!result) return null;
  if (typeof result === 'string') return result;
  return result.id || result.adCampaignId || result.campaign_id || result.campaignId || null;
}

export async function createAdSet(payload) {
  const dailyBudgetMinor =
    payload.dailyBudgetMinor != null
      ? payload.dailyBudgetMinor
      : dailyBudgetMajorToMinor(payload.dailyBudget, payload.currency || 'INR');

  const data = await ctwaPost('/createAdSet', {
    adSetName: payload.adSetName,
    campaignId: payload.campaignId,
    dailyBudget: String(dailyBudgetMinor),
    startTime: payload.startTime,
    endTime: payload.endTime,
    countries: payload.countries || ['IN'],
    status: payload.status || 'PAUSED',
  });
  return data.response || data;
}

export function extractAdSetId(result) {
  if (!result) return null;
  if (typeof result === 'string') return result;
  return result.id || result.adSetId || result.adset_id || null;
}

/** Publish ad creative to an ad set (Meta single image / video / text). */
export async function createAd(payload) {
  const data = await ctwaPost('/createAd', {
    adName: payload.adName,
    adSetId: payload.adSetId,
    campaignId: payload.campaignId,
    status: payload.status || 'PAUSED',
    mediaFormat: payload.mediaFormat || 'IMAGE',
    primaryText: payload.primaryText,
    headline: payload.headline || '',
    description: payload.description || '',
    linkDescription: payload.linkDescription || '',
    callToAction: payload.callToAction || 'WHATSAPP_MESSAGE',
    whatsappGreeting: payload.whatsappGreeting || '',
    imageUrl: payload.imageUrl || '',
    videoUrl: payload.videoUrl || '',
  });
  return data.response || data;
}
