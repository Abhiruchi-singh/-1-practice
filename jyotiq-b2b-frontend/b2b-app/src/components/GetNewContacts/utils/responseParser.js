/**
 * Normalizes getPlacesWithContacts API rows into a stable UI shape.
 */

import { sanitizeDigits } from '../../../constants/countryCodes';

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

export const isPlacesApiSuccess = (res) => res?.responseCode === '00';

export const extractPlacesRows = (res) => {
  if (!res) return [];
  if (Array.isArray(res.data)) return res.data;
  if (Array.isArray(res.response?.data)) return res.response.data;
  return [];
};

export const normalizePlace = (raw = {}, index = 0) => {
  const contactNumber = sanitizeDigits(
    pick(raw, ['contact_number', 'contactNumber']),
  );
  const countryCode = sanitizeDigits(
    pick(raw, ['country_code', 'countryCode']),
  ) || '91';

  return {
    id: pick(raw, ['place_id', 'placeId', 'id']) || `place-${index}`,
    name: pick(raw, ['name']),
    address: pick(raw, ['formatted_address', 'address', 'formattedAddress']),
    rating: pick(raw, ['rating']),
    ratingCount: pick(raw, ['user_ratings_total', 'userRatingsTotal']),
    website: pick(raw, ['website']),
    phone: pick(raw, ['formatted_phone_number', 'international_phone_number', 'phone']),
    internationalPhone: pick(raw, ['international_phone_number']),
    contactNumber,
    countryCode,
    canAddToContacts: Boolean(contactNumber),
  };
};

export const normalizePlacesResponse = (res) =>
  extractPlacesRows(res).map(normalizePlace);

export const parsePlacesPagination = (res, pageIndex, pageSize) => {
  const rows = extractPlacesRows(res);
  const meta = res?.metadata?.pagination || res?.metadata || res?.pagination || {};

  const currentPage = Number(meta.currentPage ?? meta.pageIndex ?? pageIndex) || pageIndex;
  const totalItems = Number(meta.totalItems ?? meta.total ?? meta.totalCount ?? 0) || 0;
  let totalPages = Number(meta.totalPages ?? meta.pageCount ?? 0) || 0;

  if (!totalPages && totalItems > 0 && pageSize > 0) {
    totalPages = Math.ceil(totalItems / pageSize);
  }

  let hasMore;
  if (totalPages > 0) {
    hasMore = currentPage < totalPages;
  } else if (totalItems > 0) {
    hasMore = currentPage * pageSize < totalItems;
  } else {
    hasMore = rows.length >= pageSize;
  }

  return { currentPage, totalItems, totalPages, hasMore, rowCount: rows.length };
};

export const mergePlacesResults = (existing, incoming) => {
  if (!incoming.length) return existing;

  const seen = new Set(existing.map((place) => place.id));
  const merged = [...existing];

  incoming.forEach((place) => {
    if (seen.has(place.id)) return;
    seen.add(place.id);
    merged.push(place);
  });

  return merged;
};
