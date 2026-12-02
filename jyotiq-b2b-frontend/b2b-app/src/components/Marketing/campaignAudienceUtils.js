/** Audience selection modes — mirrors WhatsApp privacy / share-with patterns. */
export const AUDIENCE_MODE = {
  ALL: 'all',
  EXCEPT: 'except',
  ONLY_THESE: 'onlyThese',
  /** @deprecated Use CUSTOM_FILTER + AUDIENCE_SEGMENT_SOURCE.PREVIOUS_CAMPAIGN */
  PREVIOUS_CAMPAIGN: 'previousCampaign',
  CUSTOM_FILTER: 'customFilter',
};

/** Apply previous-campaign contacts to Except / Only Include membership lists. */
export const MEMBERSHIP_CAMPAIGN_ACTION = {
  INCLUDE: 'include',
  EXCLUDE: 'exclude',
};

/** Sub-source inside Filtered Audience mode. */
export const AUDIENCE_SEGMENT_SOURCE = {
  FILTERS: 'filters',
  PREVIOUS_CAMPAIGN: 'previousCampaign',
};

export const AUDIENCE_MODE_OPTIONS = [
  {
    id: AUDIENCE_MODE.CUSTOM_FILTER,
    labelKey: 'audienceModeCustomFilterLabel',
    descriptionKey: 'audienceModeCustomFilterDescription',
  },
  {
    id: AUDIENCE_MODE.ALL,
    labelKey: 'audienceModeAllLabel',
    descriptionKey: 'audienceModeAllDescription',
  },
  {
    id: AUDIENCE_MODE.EXCEPT,
    labelKey: 'audienceModeExceptLabel',
    descriptionKey: 'audienceModeExceptDescription',
  },
  {
    id: AUDIENCE_MODE.ONLY_THESE,
    labelKey: 'audienceModeOnlyTheseLabel',
    descriptionKey: 'audienceModeOnlyTheseDescription',
  },
];

export const TAG_MATCH_MODE = {
  ALL: 'all',
  ANY: 'any',
};

export const DEFAULT_AUDIENCE_FILTERS = {
  gender: 'All',
  /** Selected tags for server-side filter (union / match any of these tags) */
  tags: [],
  city: '',
  state: '',
  countryCode: '',
  hasEmail: 'any',
  minAge: '',
  maxAge: '',
  dobFrom: '',
  dobTo: '',
  birthMonth: '',
  language: '',
  incomeRange: '',
  channel: '',
  domain: '',
  device: '',
  product: '',
  optIn: 'any',
  source: '',
  minLeadScore: '',
  maxLeadScore: '',
  lifecycleStage: '',
  label: '',
  assignedUser: '',
};

const normalizeGenderValue = (value) => String(value || '').trim().toLowerCase();

const normalizeSelectValue = (value) => String(value || '').trim().toLowerCase();

/** Digits-only dialing code so "+91" and "91" match the same contacts. */
const normalizeCountryCodeDigits = (value) => String(value ?? '').replace(/\D/g, '');

const parseOptionalNumber = (raw) => {
  const text = String(raw ?? '').trim();
  if (!text || Number.isNaN(Number(text))) return null;
  return Number(text);
};

/** Marks rows already prepared for filtering so large lists are not re-normalized. */
const FILTER_NORMALIZED = Symbol.for('jyotiq.audienceFilterNormalized');

const parseContactDateOnly = (value) => {
  if (value == null || value === '') return null;
  const text = String(value).trim();
  if (!text) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(text)) {
    const date = new Date(`${text.slice(0, 10)}T00:00:00`);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date;
};

const computeAgeFromDate = (date) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - date.getFullYear();
  const hasNotHadBirthdayYet =
    today.getMonth() < date.getMonth()
    || (today.getMonth() === date.getMonth() && today.getDate() < date.getDate());
  if (hasNotHadBirthdayYet) age -= 1;
  return age >= 0 ? age : null;
};

const parseContactChannels = (rawChannel) => {
  const text = String(rawChannel ?? '').trim();
  if (!text) return [];
  return text.split(',').map((part) => part.trim().toLowerCase()).filter(Boolean);
};

export const parseContactOptIn = (raw) => {
  if (raw === 1 || raw === '1' || raw === true) return true;
  if (raw === 0 || raw === '0' || raw === false) return false;
  return null;
};

/**
 * Returns:
 * - 'opted_in' (1 / true)
 * - 'opted_out' (0 / false)
 * - 'pending' (null / undefined)
 */
export const getContactOptInState = (contact) => {
  const opt = parseContactOptIn(contact?.opt_in ?? contact?.optIn);
  if (opt === true) return 'opted_in';
  if (opt === false) return 'opted_out';
  return 'pending';
};

/**
 * Checks if a contact is eligible for a given campaign consent mode:
 * - 'normal': only explicitly opted in ('opted_in')
 * - 'consent': only pending consent ('pending')
 * Note: 'opted_out' is strictly barred from all campaigns.
 */
export const isContactEligibleForConsentMode = (contact, consentMode = 'normal') => {
  const state = getContactOptInState(contact);
  if (state === 'opted_out') return false;
  if (consentMode === 'consent') return state === 'pending';
  return state === 'opted_in';
};

const normalizeTagList = (rawTags) => {
  if (Array.isArray(rawTags)) {
    return [...new Set(rawTags.map((t) => String(t).trim()).filter(Boolean))];
  }
  const legacy = String(rawTags ?? '').trim();
  if (!legacy) return [];
  return [...new Set(legacy.split(/[\s,]+/).map((t) => t.trim()).filter(Boolean))];
};

/** Coerce stored filters (incl. legacy `tag` string) into the current shape. */
export const normalizeAudienceFiltersInput = (filters = DEFAULT_AUDIENCE_FILTERS) => {
  const tagsFromArray = normalizeTagList(filters?.tags);
  const tagsFromLegacy = normalizeTagList(filters?.tag);
  const tags = tagsFromArray.length > 0 ? tagsFromArray : tagsFromLegacy;
  const {
    tag: _legacyTag,
    tags: _legacyTags,
    tagMatchMode: _legacyTagMatchMode,
    ...rest
  } = filters || {};

  return {
    ...DEFAULT_AUDIENCE_FILTERS,
    ...rest,
    tags,
  };
};

/**
 * Map UI audience filters → POST /Campaign/v2.0/getContacts `filters` payload.
 * Only includes keys the API accepts; returns null when nothing is active.
 *
 * @param {object} rawFilters
 * @param {{ contactNumber?: string, includeCampaignIds?: number[], excludeCampaignIds?: number[] }} [options]
 * @returns {object|null}
 */
export const buildAudienceContactsV2Filters = (rawFilters = DEFAULT_AUDIENCE_FILTERS, options = {}) => {
  const filters = normalizeAudienceFiltersInput(rawFilters);
  const apiFilters = {};

  if (filters.gender && filters.gender !== 'All') {
    apiFilters.gender = String(filters.gender).trim().toUpperCase();
  }

  if (filters.tags.length > 0) {
    apiFilters.tags = [...filters.tags];
  }

  if (filters.hasEmail === 'yes') {
    apiFilters.hasEmail = true;
  } else if (filters.hasEmail === 'no') {
    apiFilters.hasEmail = false;
  }

  const countryCode = normalizeCountryCodeDigits(filters.countryCode);
  if (countryCode) {
    apiFilters.countryCode = countryCode;
  }

  const ageMin = parseOptionalNumber(filters.minAge);
  const ageMax = parseOptionalNumber(filters.maxAge);
  if (ageMin != null && ageMax != null && ageMin > ageMax) {
    apiFilters.ageMin = ageMax;
    apiFilters.ageMax = ageMin;
  } else {
    if (ageMin != null) apiFilters.ageMin = ageMin;
    if (ageMax != null) apiFilters.ageMax = ageMax;
  }

  const contactNumber = String(options.contactNumber ?? '').replace(/\D/g, '');
  if (contactNumber) {
    apiFilters.contactNumber = contactNumber;
  }

  const includeCampaignIds = normalizeCampaignIdList(
    options.includeCampaignIds ?? filters.includeCampaignIds,
  );
  if (includeCampaignIds.length > 0) {
    apiFilters.includeCampaignIds = includeCampaignIds;
  }

  const excludeCampaignIds = normalizeCampaignIdList(
    options.excludeCampaignIds ?? filters.excludeCampaignIds,
  );
  if (excludeCampaignIds.length > 0) {
    apiFilters.excludeCampaignIds = excludeCampaignIds;
  }

  return Object.keys(apiFilters).length > 0 ? apiFilters : null;
};

const normalizeCampaignIdList = (raw) => {
  if (!Array.isArray(raw)) return [];
  return [...new Set(
    raw
      .map((id) => Number(id))
      .filter((id) => Number.isFinite(id)),
  )];
};

/** Parse POST /Campaign/v1.0/getTags response into a unique string list. */
export const parseAudienceTagsApiResponse = (res) => {
  const raw = res?.response ?? res?.data ?? res?.tags ?? [];
  if (!Array.isArray(raw)) return [];
  return [...new Set(
    raw
      .map((item) => {
        if (typeof item === 'string') return item.trim();
        if (item && typeof item === 'object') {
          return String(item.tag ?? item.name ?? item.label ?? item.value ?? '').trim();
        }
        return String(item ?? '').trim();
      })
      .filter(Boolean),
  )].sort((a, b) => a.localeCompare(b));
};

const contactMatchesTagQuery = (contactTags, query) => {
  const needle = String(query || '').trim().toLowerCase();
  if (!needle) return true;
  return contactTags.some((tag) => String(tag).toLowerCase().includes(needle));
};

/** Tags filter is a union: contact matches if it has any of the selected tags. */
const contactMatchesTagFilters = (contactTags, tagQueries) => {
  if (!tagQueries.length) return true;
  return tagQueries.some((query) => contactMatchesTagQuery(contactTags, query));
};

export const normalizeAudienceSegmentSource = (
  audienceMode,
  segmentSource = AUDIENCE_SEGMENT_SOURCE.FILTERS,
) => {
  if (
    audienceMode === AUDIENCE_MODE.PREVIOUS_CAMPAIGN
    || segmentSource === AUDIENCE_SEGMENT_SOURCE.PREVIOUS_CAMPAIGN
  ) {
    return AUDIENCE_SEGMENT_SOURCE.PREVIOUS_CAMPAIGN;
  }
  return AUDIENCE_SEGMENT_SOURCE.FILTERS;
};

export const isFilteredAudiencePreviousCampaign = (audienceMode, previousCampaignId = '') =>
  audienceMode === AUDIENCE_MODE.CUSTOM_FILTER && Boolean(String(previousCampaignId ?? '').trim());

export const parseContactTagsForFilter = (rawTags) => {
  if (Array.isArray(rawTags)) return rawTags.map((t) => String(t).trim()).filter(Boolean);
  if (typeof rawTags !== 'string' || !rawTags.trim()) return [];
  const trimmed = rawTags.trim();
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      return Array.isArray(parsed) ? parsed.map((t) => String(t).trim()).filter(Boolean) : [];
    } catch {
      return trimmed.split(',').map((t) => t.trim()).filter(Boolean);
    }
  }
  return trimmed.split(',').map((t) => t.trim()).filter(Boolean);
};

export const normalizeContactRowForFiltering = (contact) => {
  if (contact?.[FILTER_NORMALIZED]) return contact;

  const dobRaw = contact?.date_of_birth ?? contact?.dateOfBirth ?? '';
  const dob = parseContactDateOnly(dobRaw);
  const ageFromField = contact?.age != null && contact?.age !== '' && !Number.isNaN(Number(contact.age))
    ? Number(contact.age)
    : null;
  const age = ageFromField ?? computeAgeFromDate(dob);

  return {
    ...contact,
    tags: parseContactTagsForFilter(contact?.tags),
    gender: String(contact?.gender || '').trim(),
    city: String(contact?.city ?? contact?.contact_city ?? '').trim(),
    state: String(contact?.state ?? contact?.contact_state ?? '').trim(),
    contact_email: String(
      contact?.contact_email || contact?.contactEmail || contact?.email || '',
    ).trim(),
    country_code: normalizeCountryCodeDigits(contact?.country_code || contact?.countryCode || ''),
    age,
    date_of_birth: dob,
    birth_month: dob ? dob.getMonth() + 1 : null,
    language: String(contact?.language ?? '').trim(),
    income_range: normalizeSelectValue(contact?.income_range ?? contact?.incomeRange),
    channels: parseContactChannels(contact?.channel),
    domain: normalizeSelectValue(contact?.domain),
    device: normalizeSelectValue(contact?.device),
    product: String(contact?.product ?? '').trim(),
    opt_in: parseContactOptIn(contact?.opt_in ?? contact?.optIn),
    source: normalizeSelectValue(contact?.source),
    lead_score: parseOptionalNumber(contact?.lead_score ?? contact?.leadScore),
    lifecycle_stage: normalizeSelectValue(contact?.lifecycle_stage ?? contact?.lifecycleStage),
    label: String(contact?.label ?? '').trim(),
    assigned_user: String(contact?.assigned_user ?? contact?.assignedUser ?? '').trim(),
    assigned_user_name: String(
      contact?.assigned_user_name ?? contact?.assignedUserName ?? '',
    ).trim(),
    [FILTER_NORMALIZED]: true,
  };
};

/** Pre-normalize a contact pool once (e.g. after loading all pages for Filtered Audience). */
export const normalizeContactsForFiltering = (list) =>
  (Array.isArray(list) ? list : []).map(normalizeContactRowForFiltering);

const isNonEmptyFilterValue = (value) => String(value ?? '').trim().length > 0;

/**
 * Count filters that actually affect POST /Campaign/v2.0/getContacts.
 * (Tags live in the primary bar and are counted via hasActiveAudienceFilters.)
 */
export const countAdvancedAudienceFilters = (rawFilters = DEFAULT_AUDIENCE_FILTERS) => {
  const filters = normalizeAudienceFiltersInput(rawFilters);
  let count = 0;
  if (filters.gender && filters.gender !== 'All') count += 1;
  if (filters.hasEmail && filters.hasEmail !== 'any') count += 1;
  if (isNonEmptyFilterValue(filters.minAge) || isNonEmptyFilterValue(filters.maxAge)) count += 1;
  if (isNonEmptyFilterValue(filters.countryCode)) count += 1;
  return count;
};

export const hasActiveAudienceFilters = (rawFilters = DEFAULT_AUDIENCE_FILTERS) =>
  countAdvancedAudienceFilters(rawFilters) > 0
  || normalizeAudienceFiltersInput(rawFilters).tags.length > 0;

const resolveNumericRange = (minRaw, maxRaw) => {
  const min = minRaw != null && !Number.isNaN(Number(minRaw)) ? Number(minRaw) : null;
  const max = maxRaw != null && !Number.isNaN(Number(maxRaw)) ? Number(maxRaw) : null;
  if (min != null && max != null && min > max) {
    return { min: max, max: min };
  }
  return { min, max };
};

const resolveDateRange = (fromRaw, toRaw) => {
  const from = parseContactDateOnly(fromRaw);
  const to = parseContactDateOnly(toRaw);
  if (from && to && from > to) {
    return { from: to, to: from };
  }
  return { from, to };
};

export const applyAudienceCriteriaFilters = (list, rawFilters = DEFAULT_AUDIENCE_FILTERS) => {
  const filters = normalizeAudienceFiltersInput(rawFilters);
  const source = Array.isArray(list) ? list : [];
  if (source.length === 0) return [];
  if (!hasActiveAudienceFilters(filters)) {
    return source.map(normalizeContactRowForFiltering);
  }

  const targetGender = filters.gender && filters.gender !== 'All'
    ? normalizeGenderValue(filters.gender)
    : '';
  const tagQueries = filters.tags.map((tag) => String(tag).trim()).filter(Boolean);
  const cityQuery = String(filters.city || '').trim().toLowerCase();
  const stateQuery = String(filters.state || '').trim().toLowerCase();
  const countryCode = normalizeCountryCodeDigits(filters.countryCode);
  const hasEmail = filters.hasEmail === 'yes' || filters.hasEmail === 'no' ? filters.hasEmail : 'any';
  const { min: minAge, max: maxAge } = resolveNumericRange(
    String(filters.minAge ?? '').trim() || null,
    String(filters.maxAge ?? '').trim() || null,
  );
  const { from: dobFrom, to: dobTo } = resolveDateRange(filters.dobFrom, filters.dobTo);
  const birthMonth = parseOptionalNumber(filters.birthMonth);
  const language = String(filters.language || '').trim().toLowerCase();
  const incomeRange = normalizeSelectValue(filters.incomeRange);
  const channel = normalizeSelectValue(filters.channel);
  const domain = normalizeSelectValue(filters.domain);
  const device = normalizeSelectValue(filters.device);
  const productQuery = String(filters.product || '').trim().toLowerCase();
  const optIn = filters.optIn === 'yes' || filters.optIn === 'no' || filters.optIn === 'pending' ? filters.optIn : 'any';
  const sourceFilter = normalizeSelectValue(filters.source);
  const { min: minLeadScore, max: maxLeadScore } = resolveNumericRange(
    parseOptionalNumber(filters.minLeadScore),
    parseOptionalNumber(filters.maxLeadScore),
  );
  const lifecycleStage = normalizeSelectValue(filters.lifecycleStage);
  const labelQuery = String(filters.label || '').trim().toLowerCase();
  const assignedUserQuery = String(filters.assignedUser || '').trim().toLowerCase();

  return source.reduce((matched, rawContact) => {
    const contact = normalizeContactRowForFiltering(rawContact);

    if (targetGender && normalizeGenderValue(contact.gender) !== targetGender) return matched;
    if (tagQueries.length > 0
      && !contactMatchesTagFilters(contact.tags, tagQueries)) {
      return matched;
    }
    if (cityQuery && !contact.city.toLowerCase().includes(cityQuery)) return matched;
    if (stateQuery && !contact.state.toLowerCase().includes(stateQuery)) return matched;
    if (countryCode && contact.country_code !== countryCode) return matched;
    if (hasEmail === 'yes' && contact.contact_email.length === 0) return matched;
    if (hasEmail === 'no' && contact.contact_email.length > 0) return matched;
    if (minAge != null && (contact.age == null || contact.age < minAge)) return matched;
    if (maxAge != null && (contact.age == null || contact.age > maxAge)) return matched;
    if (dobFrom && (!contact.date_of_birth || contact.date_of_birth < dobFrom)) return matched;
    if (dobTo && (!contact.date_of_birth || contact.date_of_birth > dobTo)) return matched;
    if (
      birthMonth != null
      && birthMonth >= 1
      && birthMonth <= 12
      && contact.birth_month !== birthMonth
    ) {
      return matched;
    }
    if (language && contact.language.toLowerCase() !== language) return matched;
    if (incomeRange && contact.income_range !== incomeRange) return matched;
    if (channel && !contact.channels.includes(channel)) return matched;
    if (domain && contact.domain !== domain) return matched;
    if (device && contact.device !== device) return matched;
    if (productQuery && !contact.product.toLowerCase().includes(productQuery)) return matched;
    if (optIn === 'yes' && contact.opt_in !== true) return matched;
    if (optIn === 'no' && contact.opt_in !== false) return matched;
    if (optIn === 'pending' && contact.opt_in !== null) return matched;
    if (sourceFilter && contact.source !== sourceFilter) return matched;
    if (minLeadScore != null && (contact.lead_score == null || contact.lead_score < minLeadScore)) {
      return matched;
    }
    if (maxLeadScore != null && (contact.lead_score == null || contact.lead_score > maxLeadScore)) {
      return matched;
    }
    if (lifecycleStage && contact.lifecycle_stage !== lifecycleStage) return matched;
    if (labelQuery && !contact.label.toLowerCase().includes(labelQuery)) return matched;
    if (
      assignedUserQuery
      && !contact.assigned_user.toLowerCase().includes(assignedUserQuery)
      && !contact.assigned_user_name.toLowerCase().includes(assignedUserQuery)
    ) {
      return matched;
    }

    matched.push(contact);
    return matched;
  }, []);
};

/** Full contact pool for Filtered Audience — all contacts when no criteria, otherwise AND-filtered. */
export const getCustomFilterContactPool = (list, rawFilters = DEFAULT_AUDIENCE_FILTERS) => {
  const source = Array.isArray(list) ? list : [];
  if (!hasActiveAudienceFilters(rawFilters)) return source;
  return applyAudienceCriteriaFilters(source, rawFilters);
};

export const describeActiveAudienceFilters = (
  rawFilters = DEFAULT_AUDIENCE_FILTERS,
  translate,
) => {
  const filters = normalizeAudienceFiltersInput(rawFilters);
  const parts = [];
  const t = (key, fallback, vars) => (translate ? translate(key, vars) : fallback);
  const tp = (one, many, fallbackOne, fallbackMany, vars) =>
    translate
      ? translate(vars.count === 1 ? one : many, vars)
      : (vars.count === 1 ? fallbackOne : fallbackMany);
  // Only describe filters the v2 contacts API actually applies.
  if (filters.gender && filters.gender !== 'All') parts.push(filters.gender);
  if (filters.tags.length > 0) {
    const count = filters.tags.length;
    parts.push(tp('filterDescTags', 'filterDescTagsPlural', `${count} tag`, `${count} tags`, { count }));
  }
  if (String(filters.countryCode || '').trim()) {
    parts.push(t('filterDescCountryCode', `+${filters.countryCode}`, { value: filters.countryCode }));
  }
  if (filters.hasEmail === 'yes') parts.push(t('filterDescHasEmail', 'has email'));
  if (filters.hasEmail === 'no') parts.push(t('filterDescNoEmail', 'no email'));
  if (String(filters.minAge ?? '').trim() || String(filters.maxAge ?? '').trim()) {
    parts.push(t('filterDescAge', `age ${filters.minAge || '0'}-${filters.maxAge || '∞'}`, {
      min: filters.minAge || '0',
      max: filters.maxAge || '∞',
    }));
  }
  return parts.join(' · ');
};

/**
 * Scope free-text searchContact hits to the current Filtered Audience criteria.
 * Used when search bypasses v2 pagination but filters / never-in-past are active.
 */
export const scopeSearchResultsToAudienceFilters = (
  rows,
  rawFilters = DEFAULT_AUDIENCE_FILTERS,
  { neverInPastCampaign = false } = {},
) => {
  const source = Array.isArray(rows) ? rows : [];
  if (source.length === 0) return [];

  let next = hasActiveAudienceFilters(rawFilters)
    ? applyAudienceCriteriaFilters(source, rawFilters)
    : source;

  if (neverInPastCampaign) {
    next = next.filter((contact) => {
      const flag = String(
        contact?.included_in_previous_campaign
        ?? contact?.includedInPreviousCampaign
        ?? '',
      ).trim().toUpperCase();
      // Keep rows without the flag (unknown) so we do not over-exclude incomplete search payloads.
      return flag !== 'YES';
    });
  }

  return next;
};

export const getCampaignDisplayName = (campaign, translate) => {
  if (!campaign) return '';
  return String(
    campaign.campaign_name
    || campaign.campaignName
    || campaign.campaign_alias
    || campaign.campaignAlias
    || (translate
      ? translate('campaignFallbackName', { id: campaign.id ?? '' })
      : `Campaign ${campaign.id ?? ''}`),
  ).trim();
};

export const getCampaignIdValue = (campaign) =>
  String(campaign?.id ?? campaign?.campaign_id ?? '').trim();

/** Numeric campaign ids for v2 includeCampaignIds / excludeCampaignIds. */
export const collectCampaignNumericIds = (campaigns = []) =>
  [...new Set(
    (Array.isArray(campaigns) ? campaigns : [])
      .map((campaign) => Number(getCampaignIdValue(campaign)))
      .filter((id) => Number.isFinite(id) && id > 0),
  )];

export const getCampaignDateValue = (campaign) =>
  campaign?.campaign_start
  || campaign?.campaignStart
  || campaign?.indate
  || campaign?.created_at
  || campaign?.createdAt
  || '';

/** BCP 47 locales for campaign date formatting (aligned with CampaignDetail / analytics). */
export const AUDIENCE_DATE_LOCALE_BY_LANG = {
  en: 'en-US',
  hi: 'hi-IN',
  pt: 'pt-BR',
  es: 'es-ES',
};

export const getAudienceDateLocale = (language) =>
  AUDIENCE_DATE_LOCALE_BY_LANG[language] || AUDIENCE_DATE_LOCALE_BY_LANG.en;

export const formatCampaignDate = (campaign, locale = 'en-US', translate) => {
  const raw = getCampaignDateValue(campaign);
  if (!raw) return translate ? translate('dateNotAvailable') : 'Date not available';
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return translate ? translate('dateNotAvailable') : 'Date not available';
  return date.toLocaleString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const sortCampaignsByDateDesc = (campaigns) => {
  if (!Array.isArray(campaigns)) return [];
  return [...campaigns]
    .filter((campaign) => getCampaignIdValue(campaign))
    .sort((a, b) => {
      const dateA = new Date(getCampaignDateValue(a) || 0).getTime();
      const dateB = new Date(getCampaignDateValue(b) || 0).getTime();
      return dateB - dateA;
    });
};

export const parseCampaignsApiList = (campaignRes) => {
  const raw = campaignRes?.data || campaignRes?.response?.data || campaignRes?.response || [];
  return Array.isArray(raw) ? raw : [];
};

export const applyClientContactFilters = (list, { searchQuery = '', tagSearch = '' } = {}) => {
  let result = Array.isArray(list) ? [...list] : [];
  const search = String(searchQuery || '').trim().toLowerCase();
  const tag = String(tagSearch || '').trim().toLowerCase();

  if (search) {
    result = result.filter((c) => {
      const rowQuery = (
        c.contact_name
        || c.contactName
        || c.fullName
        || c.full_name
        || c.name
        || ''
      ).toLowerCase();
      const phoneQuery = String(c.contact_number || c.phone || c.mobile || '');
      const rawTags = c.tags;
      const safeTags = Array.isArray(rawTags)
        ? rawTags
        : (typeof rawTags === 'string' ? rawTags.split(',').map((t) => t.trim()).filter(Boolean) : []);
      return rowQuery.includes(search)
        || phoneQuery.includes(search)
        || safeTags.some((t) => t.toLowerCase().includes(search));
    });
  }

  if (tag) {
    result = result.filter((c) => {
      const rawTags = c.tags;
      const safeTags = Array.isArray(rawTags)
        ? rawTags
        : (typeof rawTags === 'string' ? rawTags.split(',').map((t) => t.trim()).filter(Boolean) : []);
      return safeTags.some((t) => t.toLowerCase().includes(tag));
    });
  }

  return result;
};

export const buildContactIdentityKeySet = (contacts, getIdentityKeys) => {
  const keys = new Set();
  (contacts || []).forEach((contact) => {
    getIdentityKeys(contact).forEach((key) => keys.add(key));
  });
  return keys;
};

export const filterContactsExcludingKeys = (contacts, excludedKeys, getIdentityKeys) => {
  if (!excludedKeys || excludedKeys.size === 0) return Array.isArray(contacts) ? [...contacts] : [];
  return (contacts || []).filter(
    (contact) => !getIdentityKeys(contact).some((key) => excludedKeys.has(key)),
  );
};

export const splitContactsByMembership = (contacts, memberKeys, getIdentityKeys) => {
  const members = [];
  const nonMembers = [];
  (contacts || []).forEach((contact) => {
    const isMember = getIdentityKeys(contact).some((key) => memberKeys.has(key));
    if (isMember) members.push(contact);
    else nonMembers.push(contact);
  });
  return { members, nonMembers };
};

/** Stable id/phone keys for matching list rows to stored campaign members. */
export const getContactSelectionKeys = (contact) => {
  const id = String(contact?.contact_id ?? contact?.id ?? contact?.member_id ?? '').trim();
  const phone = String(contact?.contact_number ?? contact?.phone ?? contact?.mobile ?? '').trim();
  const keys = [];
  if (id) keys.push(`id:${id}`);
  if (phone) keys.push(`phone:${phone}`);
  return keys;
};

export const buildSelectedContactKeySet = (selectedContacts = []) => {
  const keys = new Set();
  (selectedContacts || []).forEach((selected) => {
    getContactSelectionKeys({
      contact_id: selected?.member_id,
      id: selected?.member_id,
      member_id: selected?.member_id,
      contact_number: selected?.contact_number,
      mobile: selected?.mobile,
    }).forEach((key) => keys.add(key));
  });
  return keys;
};

export const isContactInAudienceSelection = (
  contact,
  selectedContacts,
  {
    implicitAllSelected = false,
    recipientKeySet = null,
    excludedKeySet = null,
    selectionMode = 'include',
  } = {},
) => {
  const contactKeys = getContactSelectionKeys(contact);

  if (selectionMode === 'all_except_excluded') {
    if (!excludedKeySet || excludedKeySet.size === 0) return true;
    return !contactKeys.some((key) => excludedKeySet.has(key));
  }

  if (recipientKeySet instanceof Set) {
    if (recipientKeySet.size === 0) return false;
    return contactKeys.some((key) => recipientKeySet.has(key));
  }

  if (implicitAllSelected) return true;
  if (!Array.isArray(selectedContacts) || selectedContacts.length === 0) return false;
  const selectedKeys = buildSelectedContactKeySet(selectedContacts);
  return contactKeys.some((key) => selectedKeys.has(key));
};

export const getAudienceModeSummary = ({
  audienceMode,
  totalContacts = 0,
  excludedTotal = 0,
  includedTotal = 0,
  selectedCount = 0,
  previousCampaignName = '',
  previousCampaignContactTotal = 0,
  treatEmptyAsAllSelected = false,
  filteredTotal = 0,
  audienceFilters = DEFAULT_AUDIENCE_FILTERS,
  filtersActive = false,
  previousCampaignId = '',
  translate,
}) => {
  const t = (key, fallback, vars) => (translate ? translate(key, vars) : fallback);
  const tp = (one, many, fallbackOne, fallbackMany, vars) =>
    translate
      ? translate(vars.count === 1 ? one : many, vars)
      : (vars.count === 1 ? fallbackOne : fallbackMany);
  if (audienceMode === AUDIENCE_MODE.CUSTOM_FILTER) {
    const usingPreviousCampaign = isFilteredAudiencePreviousCampaign(audienceMode, previousCampaignId);

    if (usingPreviousCampaign) {
      // Previous-campaign picks always materialize into selectedContacts.
      // Do not fall back to campaign total after Clear (selectedCount === 0).
      const count = selectedCount;
      return {
        recipientCount: count,
        headline: previousCampaignName
          ? selectedCount > 0
            ? tp('contactsFromCampaign', 'contactsFromCampaignPlural', `${count} contact from "${previousCampaignName}"`, `${count} contacts from "${previousCampaignName}"`, { count, name: previousCampaignName })
            : t('noContactsSelectedFromCampaign', `No contacts selected from "${previousCampaignName}"`, { name: previousCampaignName })
          : t('selectPreviousCampaign', 'Select a previous campaign'),
        hint: previousCampaignName
          ? selectedCount > 0
            ? t('theseWillReceive', 'These contacts will receive this campaign')
            : t('selectContactsFromCampaignHint', 'Select contacts from this campaign, or use Select all')
          : t('chooseCampaignRightPanel', 'Choose a campaign from the panel on the right'),
      };
    }

    const activeFilters = filtersActive || hasActiveAudienceFilters(audienceFilters);
    const poolCount = filteredTotal;
    const allInPoolSelected = treatEmptyAsAllSelected && selectedCount === 0 && poolCount > 0;
    // Recipient count is selection only. Match pool size belongs in the filter badge, not here.
    const count = selectedCount > 0
      ? selectedCount
      : allInPoolSelected
        ? poolCount
        : 0;
    const filterSummary = describeActiveAudienceFilters(audienceFilters, translate);

    return {
      recipientCount: count,
      headline: selectedCount > 0
        ? tp('contactsSelected', 'contactsSelectedPlural', `${selectedCount} contact selected`, `${selectedCount} contacts selected`, { count: selectedCount })
        : allInPoolSelected
          ? activeFilters
            ? t('allMatchingContactsSelected', `All ${poolCount} matching contacts selected`, { count: poolCount })
            : t('allContactsSelected', `All ${poolCount} contacts selected`, { count: poolCount })
          : poolCount > 0
            ? activeFilters
              ? tp('contactsMatchFilters', 'contactsMatchFiltersPlural', `${poolCount} contact matches your filters`, `${poolCount} contacts match your filters`, { count: poolCount })
              : tp('contactsInList', 'contactsInListPlural', `${poolCount} contact in your list`, `${poolCount} contacts in your list`, { count: poolCount })
            : activeFilters
              ? t('noContactsMatchFilters', 'No contacts match your filters')
              : t('noContactsAvailable', 'No contacts available'),
      hint: allInPoolSelected
        ? activeFilters
          ? filterSummary || t('allMatchingContactsHint', 'All matching contacts are selected — tap to exclude individuals')
          : t('everyoneSelectedHint', 'Everyone is selected — add filters to narrow or tap to exclude')
        : selectedCount > 0
          ? filterSummary || t('selectedFromFilteredHint', 'Selected contacts from your filtered list will receive this campaign')
          : poolCount > 0
            ? activeFilters
              ? filterSummary || t('useFiltersOrPickHint', 'Use filters to narrow, or pick contacts individually')
              : t('addFiltersHint', 'Add filters to narrow your audience, or pick a previous campaign on the right')
            : activeFilters
              ? t('adjustFilterCriteria', 'Try adjusting your filter criteria')
              : t('loadContactsOrCampaign', 'Load contacts or pick a previous campaign on the right'),
    };
  }

  if (audienceMode === AUDIENCE_MODE.PREVIOUS_CAMPAIGN) {
    const count = selectedCount;
    return {
      recipientCount: count,
      headline: previousCampaignName
        ? selectedCount > 0
          ? tp('contactsFromCampaign', 'contactsFromCampaignPlural', `${count} contact from "${previousCampaignName}"`, `${count} contacts from "${previousCampaignName}"`, { count, name: previousCampaignName })
          : t('noContactsSelectedFromCampaign', `No contacts selected from "${previousCampaignName}"`, { name: previousCampaignName })
        : t('selectPreviousCampaign', 'Select a previous campaign'),
      hint: previousCampaignName
        ? selectedCount > 0
          ? t('theseWillReceive', 'These contacts will receive this campaign')
          : t('selectContactsFromCampaignHint', 'Select contacts from this campaign, or use Select all')
        : t('selectPreviousCampaignDropdown', 'Please select a campaign from the dropdown above'),
    };
  }
  if (audienceMode === AUDIENCE_MODE.ONLY_THESE) {
    const count = includedTotal;
    return {
      recipientCount: count,
      headline: count > 0
        ? tp('willReceiveThis', 'willReceiveThisPlural', `${count} contact will receive this`, `${count} contacts will receive this`, { count })
        : t('chooseWhoReceives', 'Choose who will receive this'),
      hint: t('includeContactsHint', 'Tap contacts below to add or remove them from your include list'),
    };
  }
  if (audienceMode === AUDIENCE_MODE.EXCEPT) {
    const count = Math.max(0, totalContacts - excludedTotal);
    return {
      recipientCount: count,
      headline: excludedTotal > 0
        ? tp('everyoneExceptContacts', 'everyoneExceptContactsPlural', `Everyone except ${excludedTotal} contact`, `Everyone except ${excludedTotal} contacts`, { count: excludedTotal })
        : t('everyoneInList', 'Everyone in your contact list'),
      hint: t('excludedContactsHint', 'Excluded contacts appear at the top. Tap to add or remove exclusions.'),
    };
  }
  const count = selectedCount > 0 ? selectedCount : (treatEmptyAsAllSelected ? totalContacts : 0);
  const allSelected = treatEmptyAsAllSelected && selectedCount === 0 && totalContacts > 0;
  return {
    recipientCount: count,
    headline: selectedCount > 0
      ? tp('contactsSelected', 'contactsSelectedPlural', `${selectedCount} contact selected`, `${selectedCount} contacts selected`, { count: selectedCount })
      : allSelected
        ? t('allContactsSelected', `All ${totalContacts} contacts selected`, { count: totalContacts })
        : t('chooseAudience', 'Choose your audience'),
    hint: selectedCount > 0
      ? t('selectedWillReceiveHint', 'Selected contacts will receive this campaign')
      : allSelected
        ? t('everyoneSelectedTapExclude', 'Everyone in your list is selected — tap a contact to exclude them')
        : t('openFullScreenAudience', 'Open full screen view to choose your audience'),
  };
};
