/** Default search radius in kilometres (sent as API `radius`). */
export const DEFAULT_RADIUS_KM = 10;

export const DEFAULT_SEARCH_LIMIT = 10;

export const SEARCH_LIMIT_OPTIONS = [5, 10, 15, 20, 25];

export const DEFAULT_COUNTRY_ISO = 'in';

export const RADIUS_OPTIONS = [
  { value: 3, labelKey: 'radius3km' },
  { value: 5, labelKey: 'radius5km' },
  { value: 10, labelKey: 'radius10km' },
  { value: 15, labelKey: 'radius15km' },
  { value: 20, labelKey: 'radius20km' },
  { value: 25, labelKey: 'radius25km' },
];

export const INITIAL_SEARCH_FORM = {
  entity: '',
  address: '',
  country: DEFAULT_COUNTRY_ISO,
  limit: DEFAULT_SEARCH_LIMIT,
  radius: DEFAULT_RADIUS_KM,
};
