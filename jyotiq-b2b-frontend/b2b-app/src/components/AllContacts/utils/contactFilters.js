import { normalizeContactRowForFiltering } from '../../Marketing/campaignAudienceUtils';
import { parseContactTags } from './contactFormatters';

export const DEFAULT_CONTACT_FILTERS = {
  groupId: '',
  campaignId: '',
  /** Selected tag labels for multi-select filter (OR match). */
  tags: [],
  gender: 'All',
  city: '',
  ageRange: 'all',
  dateAdded: 'anytime',
  dateAddedFrom: '',
  dateAddedTo: '',
  status: 'all',
};

/** Max tags that can be selected in the All Contacts filter at once. */
export const MAX_TAG_FILTER_SELECTIONS = 2;

/** Normalize tags filter to a unique list of non-empty strings (capped at max). */
export const normalizeSelectedTags = (filters = {}, max = MAX_TAG_FILTER_SELECTIONS) => {
  const fromArray = Array.isArray(filters?.tags)
    ? filters.tags
    : [];
  const fromLegacy = filters?.tag != null && filters.tag !== ''
    ? [filters.tag]
    : [];
  const source = fromArray.length > 0 ? fromArray : fromLegacy;
  const seen = new Set();
  const result = [];
  source.forEach((tag) => {
    if (result.length >= max) return;
    const text = String(tag ?? '').trim();
    if (!text) return;
    const key = text.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    result.push(text);
  });
  return result;
};

export const AGE_RANGE_OPTIONS = [
  { value: 'all', min: null, max: null },
  { value: 'under18', min: null, max: 17 },
  { value: '18-24', min: 18, max: 24 },
  { value: '25-34', min: 25, max: 34 },
  { value: '35-44', min: 35, max: 44 },
  { value: '45-54', min: 45, max: 54 },
  { value: '55plus', min: 55, max: null },
];

export const DATE_ADDED_PRESETS = [
  'anytime',
  'today',
  'last7',
  'last30',
  'last90',
  'custom',
];

const normalizeGender = (value) => String(value || '').trim().toLowerCase();

const parseContactDate = (value) => {
  if (value == null || value === '') return null;
  const text = String(value).trim();
  if (!text) return null;
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date;
};

const getContactCreatedDate = (contact) =>
  parseContactDate(
    contact?.indate
    ?? contact?.created_at
    ?? contact?.createdAt
    ?? contact?.date_added
    ?? contact?.dateAdded,
  );

const isContactActive = (contact) => {
  const raw = contact?.opt_in ?? contact?.optIn;
  if (raw === 1 || raw === '1' || raw === true) return true;
  if (raw === 0 || raw === '0' || raw === false) return false;
  return true;
};

const resolveDateAddedBounds = (filters) => {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  switch (filters.dateAdded) {
    case 'today':
      return { from: startOfToday, to: now };
    case 'last7': {
      const from = new Date(startOfToday);
      from.setDate(from.getDate() - 6);
      return { from, to: now };
    }
    case 'last30': {
      const from = new Date(startOfToday);
      from.setDate(from.getDate() - 29);
      return { from, to: now };
    }
    case 'last90': {
      const from = new Date(startOfToday);
      from.setDate(from.getDate() - 89);
      return { from, to: now };
    }
    case 'custom': {
      const from = filters.dateAddedFrom ? parseContactDate(`${filters.dateAddedFrom}T00:00:00`) : null;
      const to = filters.dateAddedTo ? parseContactDate(`${filters.dateAddedTo}T23:59:59`) : null;
      if (from && to && from > to) return { from: to, to: from };
      return { from, to };
    }
    default:
      return { from: null, to: null };
  }
};

const getAgeBounds = (ageRange) => {
  const option = AGE_RANGE_OPTIONS.find((item) => item.value === ageRange) ?? AGE_RANGE_OPTIONS[0];
  return { min: option.min, max: option.max };
};

export const hasActiveContactFilters = (filters = DEFAULT_CONTACT_FILTERS) => {
  const f = { ...DEFAULT_CONTACT_FILTERS, ...filters };
  return Boolean(
    f.groupId
    || f.campaignId
    || normalizeSelectedTags(f).length > 0
    || (f.gender && f.gender !== 'All')
    || f.city
    || (f.ageRange && f.ageRange !== 'all')
    || (f.dateAdded && f.dateAdded !== 'anytime')
    || (f.status && f.status !== 'all'),
  );
};

export const collectFilterOptions = (contacts = []) => {
  const tags = new Set();
  const cities = new Set();

  contacts.forEach((contact) => {
    parseContactTags(contact?.tags).forEach((tag) => tags.add(tag));
    const city = String(contact?.city ?? contact?.contact_city ?? '').trim();
    if (city) cities.add(city);
  });

  return {
    tags: Array.from(tags).sort((a, b) => a.localeCompare(b)),
    cities: Array.from(cities).sort((a, b) => a.localeCompare(b)),
  };
};

/** Merge tag lists (API + page-local) with case-insensitive de-dupe. */
export const mergeTagOptions = (...lists) => {
  const byLower = new Map();
  lists.forEach((list) => {
    (Array.isArray(list) ? list : []).forEach((tag) => {
      const normalized = String(tag ?? '').trim();
      if (!normalized) return;
      const key = normalized.toLowerCase();
      if (!byLower.has(key)) byLower.set(key, normalized);
    });
  });
  return Array.from(byLower.values()).sort((a, b) => a.localeCompare(b));
};

export const applyContactFilters = (
  list,
  filters = DEFAULT_CONTACT_FILTERS,
  { groupMemberIds = null } = {},
) => {
  const activeFilters = { ...DEFAULT_CONTACT_FILTERS, ...filters };
  let result = (Array.isArray(list) ? list : []).map(normalizeContactRowForFiltering);

  if (activeFilters.groupId && groupMemberIds instanceof Set) {
    result = result.filter((contact) => groupMemberIds.has(String(contact.id)));
  }

  const selectedTags = normalizeSelectedTags(activeFilters);
  if (selectedTags.length > 0) {
    const needles = new Set(selectedTags.map((tag) => tag.toLowerCase()));
    result = result.filter((contact) =>
      (contact.tags || []).some((tag) => needles.has(String(tag).toLowerCase())),
    );
  }

  if (activeFilters.gender && activeFilters.gender !== 'All') {
    const target = normalizeGender(activeFilters.gender);
    result = result.filter((contact) => normalizeGender(contact.gender) === target);
  }

  if (activeFilters.city) {
    const cityNeedle = activeFilters.city.toLowerCase();
    result = result.filter((contact) => contact.city.toLowerCase() === cityNeedle);
  }

  const { min: minAge, max: maxAge } = getAgeBounds(activeFilters.ageRange);
  if (minAge != null) {
    result = result.filter((contact) => contact.age != null && contact.age >= minAge);
  }
  if (maxAge != null) {
    result = result.filter((contact) => contact.age != null && contact.age <= maxAge);
  }

  const { from: createdFrom, to: createdTo } = resolveDateAddedBounds(activeFilters);
  if (createdFrom || createdTo) {
    result = result.filter((contact) => {
      const created = getContactCreatedDate(contact);
      if (!created) return false;
      if (createdFrom && created < createdFrom) return false;
      if (createdTo && created > createdTo) return false;
      return true;
    });
  }

  if (activeFilters.status === 'active') {
    result = result.filter((contact) => isContactActive(contact));
  } else if (activeFilters.status === 'inactive') {
    result = result.filter((contact) => !isContactActive(contact));
  }

  return result;
};

export const computeStatusCounts = (list, filters = DEFAULT_CONTACT_FILTERS, membership = {}) => {
  const withoutStatus = { ...DEFAULT_CONTACT_FILTERS, ...filters, status: 'all' };
  const base = applyContactFilters(list, withoutStatus, membership);
  const active = base.filter((contact) => isContactActive(contact)).length;
  const inactive = base.length - active;
  return { all: base.length, active, inactive };
};

export const extractContactIdsFromApiRows = (rows = []) => {
  const ids = new Set();
  rows.forEach((row) => {
    const id = row?.contact_id ?? row?.contactId ?? row?.id;
    if (id != null) ids.add(String(id));
  });
  return ids;
};
