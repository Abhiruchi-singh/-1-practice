import { getAuthItem } from '../utils/authSessionStorage.js';
import { getB2bApiBaseUrl } from '../utils/b2bApiBaseUrl.js';

const API_BASE_URL = getB2bApiBaseUrl();

/**
 * GET /users/getAllContries — full country list with phone codes (API spelling preserved).
 * @returns {Promise<Array<{ id: number, country_name: string, iso_code: string, phone_code: string }>>}
 */
export const getAllCountries = async () => {
  const token = getAuthItem('accessToken');
  const headers = token ? { Authorization: `Bearer ${token}` } : {};

  const response = await fetch(`${API_BASE_URL}/users/getAllContries`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch countries (${response.status})`);
  }

  const data = await response.json();
  if (data.responseCode !== '00' || !Array.isArray(data.data)) {
    throw new Error(data.responseMessage || 'Failed to fetch countries');
  }

  return data.data;
};
