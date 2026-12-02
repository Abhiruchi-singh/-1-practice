/**
 * Influencer Auth Service
 * Isolated from the main B2B auth service.
 * Calls POST /auth/login with loginRole: "influencer".
 */

import { getB2bApiBaseUrl } from '../../utils/b2bApiBaseUrl.js';
import {
  clearInfluencerSession,
  getInfluencerToken,
  INFLUENCER_ID_KEY,
  INFLUENCER_TOKEN_KEY,
  INFLUENCER_USER_KEY,
  setInfluencerItem,
} from '../utils/influencerSessionStorage.js';

const API_BASE_URL = getB2bApiBaseUrl();

/**
 * Login as influencer.
 * Sends loginRole: "influencer" so the backend scopes the session correctly.
 * @param {{ email: string, password: string }} credentials
 * @returns {Promise<Object>} Full API response data
 */
export const influencerLogin = async ({ email, password }) => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, loginRole: 'influencer' }),
    });

    const data = await response.json();

    if (data.responseCode === '00') {
      setInfluencerItem(INFLUENCER_TOKEN_KEY, data.data.accessToken);
      setInfluencerItem(INFLUENCER_USER_KEY, JSON.stringify(data.data.user));
      // data.data.user.id is the influencer's ID — store it for API calls
      setInfluencerItem(INFLUENCER_ID_KEY, String(data.data.user.id));
      return data;
    }

    throw new Error(data.responseMessage || 'Login failed. Please check your credentials.');
  } catch (error) {
    throw error;
  }
};

/**
 * Logout the influencer — clears their isolated session keys and redirects.
 */
export const influencerLogout = () => {
  const token = getInfluencerToken();
  if (token) {
    fetch(`${API_BASE_URL}/auth/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({}),
    }).catch(() => {});
  }
  clearInfluencerSession();
  window.location.href = '/influencer/login';
};

export default { influencerLogin, influencerLogout };
