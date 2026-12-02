/**
 * Google Places–aligned business categories for getPlacesWithContacts.
 * `label` is sent as the API `entity` field when a preset is selected.
 * `placeType` maps to Google Places type identifiers used by the backend.
 */
export const CUSTOM_BUSINESS_TYPE_ID = 'custom';
export const ALL_BUSINESS_TYPE_ID = 'all';

export const ALL_BUSINESS_TYPE = {
  id: ALL_BUSINESS_TYPE_ID,
  label: 'All business types',
  query: '',
  placeType: 'all',
};

export const GOOGLE_PLACES_BUSINESS_TYPES = [
  { id: 'pharmacy', label: 'Pharmacy / Medical Store', query: 'pharmacy medical store', placeType: 'pharmacy' },
  { id: 'hospital', label: 'Hospital', query: 'hospital', placeType: 'hospital' },
  { id: 'doctor', label: 'Doctor / Clinic', query: 'doctor clinic', placeType: 'doctor' },
  { id: 'dentist', label: 'Dentist', query: 'dentist dental clinic', placeType: 'dentist' },
  { id: 'restaurant', label: 'Restaurant', query: 'restaurant', placeType: 'restaurant' },
  { id: 'cafe', label: 'Café / Coffee Shop', query: 'cafe coffee shop', placeType: 'cafe' },
  { id: 'bakery', label: 'Bakery', query: 'bakery', placeType: 'bakery' },
  { id: 'supermarket', label: 'Supermarket / Grocery', query: 'supermarket grocery store', placeType: 'supermarket' },
  { id: 'convenience_store', label: 'Convenience Store', query: 'convenience store', placeType: 'convenience_store' },
  { id: 'clothing_store', label: 'Clothing Store', query: 'clothing store apparel shop', placeType: 'clothing_store' },
  { id: 'electronics_store', label: 'Electronics Store', query: 'electronics store mobile shop', placeType: 'electronics_store' },
  { id: 'beauty_salon', label: 'Beauty Salon', query: 'beauty salon spa', placeType: 'beauty_salon' },
  { id: 'hair_care', label: 'Hair Salon / Barber', query: 'hair salon barber shop', placeType: 'hair_care' },
  { id: 'gym', label: 'Gym / Fitness Center', query: 'gym fitness center', placeType: 'gym' },
  { id: 'bank', label: 'Bank', query: 'bank', placeType: 'bank' },
  { id: 'gas_station', label: 'Gas Station / Petrol Pump', query: 'gas station petrol pump', placeType: 'gas_station' },
  { id: 'car_repair', label: 'Car Repair / Garage', query: 'car repair garage', placeType: 'car_repair' },
  { id: 'real_estate_agency', label: 'Real Estate Agency', query: 'real estate agency property dealer', placeType: 'real_estate_agency' },
  { id: 'school', label: 'School / Education', query: 'school coaching institute', placeType: 'school' },
  { id: 'lodging', label: 'Hotel / Lodging', query: 'hotel lodging guest house', placeType: 'lodging' },
];

export const isAllBusinessTypesEntity = (entity = '') => {
  const trimmed = String(entity).trim();
  return !trimmed || trimmed === 'all';
};

export const findBusinessTypeByEntity = (entity = '') => {
  const trimmed = String(entity).trim();
  if (!trimmed || trimmed === 'all') return null;

  return GOOGLE_PLACES_BUSINESS_TYPES.find(
    (item) => item.label === trimmed || item.query === trimmed,
  ) || null;
};

/** @deprecated Use findBusinessTypeByEntity */
export const findBusinessTypeByQuery = findBusinessTypeByEntity;

export const resolveBusinessTypeSelection = (entityValue = '') => {
  const trimmed = String(entityValue).trim();

  if (!trimmed || trimmed === 'all') {
    return { mode: 'preset', presetId: ALL_BUSINESS_TYPE_ID, customValue: '' };
  }

  const preset = findBusinessTypeByEntity(trimmed);
  if (preset) {
    return { mode: 'preset', presetId: preset.id, customValue: '' };
  }

  return { mode: 'custom', presetId: CUSTOM_BUSINESS_TYPE_ID, customValue: trimmed };
};

export const getPlacesSearchEntity = (entity = '') => {
  const trimmed = String(entity).trim();
  if (isAllBusinessTypesEntity(trimmed)) return '';
  return trimmed;
};

export const filterBusinessTypes = (types, query = '') => {
  const q = String(query).trim().toLowerCase();
  if (!q) return types;

  return types.filter((item) => {
    const label = item.label.toLowerCase();
    const placeType = item.placeType.toLowerCase();
    const searchQuery = item.query.toLowerCase();
    return label.includes(q) || placeType.includes(q) || searchQuery.includes(q);
  });
};
