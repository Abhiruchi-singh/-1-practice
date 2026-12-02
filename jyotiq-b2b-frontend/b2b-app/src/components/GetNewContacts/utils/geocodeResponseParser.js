/**
 * Normalizes getGeocodeDetails API rows into a stable UI shape.
 */

const pick = (obj, keys, fallback = '') => {
  if (!obj || typeof obj !== 'object') return fallback;
  for (const key of keys) {
    const value = obj[key];
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      return value;
    }
  }
  return fallback;
};

export const isGeocodeApiSuccess = (res) => res?.responseCode === '00';

export const extractGeocodeRows = (res) => {
  if (!res) return [];
  if (Array.isArray(res.data)) return res.data;
  if (Array.isArray(res.response?.data)) return res.response.data;
  return [];
};

export const normalizeGeocodeResult = (raw = {}, index = 0) => {
  const components = raw.addressComponents && typeof raw.addressComponents === 'object'
    ? raw.addressComponents
    : {};

  const countryCode = pick(components, ['countryCode', 'country_code']).toLowerCase();
  const city = pick(components, ['city', 'sublocality', 'subSublocality', 'neighborhood']);
  const state = pick(components, ['state', 'stateCode']);

  return {
    id: pick(raw, ['place_id', 'placeId', 'id']) || `geocode-${index}`,
    placeId: pick(raw, ['place_id', 'placeId']),
    formattedAddress: pick(raw, ['formatted_address', 'formattedAddress', 'address']),
    locationType: pick(raw, ['location_type', 'locationType']),
    location: raw.location && typeof raw.location === 'object' ? raw.location : null,
    types: Array.isArray(raw.types) ? raw.types : [],
    addressComponents: components,
    countryCode,
    city,
    state,
  };
};

export const normalizeGeocodeResponse = (res) =>
  extractGeocodeRows(res).map(normalizeGeocodeResult);
