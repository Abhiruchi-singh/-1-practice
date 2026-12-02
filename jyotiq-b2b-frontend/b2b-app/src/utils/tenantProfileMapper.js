/**
 * Maps GET /tenants/:id/details and POST /tenants/:id/update payloads.
 */

export const EMPTY_TENANT_PROFILE_FORM = {
  tenantName: '',
  legalName: '',
  email: '',
  mobile: '',
  countryCode: '',
  currencyCode: '',
  timezone: '',
  languageCode: '',
  websiteUrl: '',
  logoUrl: '',
  businessType: '',
  businessDomain: '',
  taxNumber: '',
  billingEmail: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  postalCode: '',
  billingCountryCode: '',
};

function pickString(obj, ...keys) {
  if (!obj || typeof obj !== 'object') return '';
  for (const key of keys) {
    const v = obj[key];
    if (v != null && String(v).trim() !== '') return String(v).trim();
  }
  return '';
}

/**
 * @param {object|null|undefined} data
 * @returns {typeof EMPTY_TENANT_PROFILE_FORM}
 */
export function mapTenantDetailsToForm(data) {
  if (!data || typeof data !== 'object') {
    return { ...EMPTY_TENANT_PROFILE_FORM };
  }

  return {
    tenantName: pickString(data, 'tenantName', 'tenant_name'),
    legalName: pickString(data, 'legalName', 'legal_name'),
    email: pickString(data, 'email'),
    mobile: pickString(data, 'mobile'),
    countryCode: pickString(data, 'countryCode', 'country_code'),
    currencyCode: pickString(data, 'currencyCode', 'currency_code'),
    timezone: pickString(data, 'timezone'),
    languageCode: pickString(data, 'languageCode', 'language_code'),
    websiteUrl: pickString(data, 'websiteUrl', 'website_url'),
    logoUrl: pickString(data, 'logoUrl', 'logo_url'),
    businessType: pickString(data, 'businessType', 'business_type'),
    businessDomain: pickString(data, 'businessDomain', 'business_domain'),
    taxNumber: pickString(data, 'taxNumber', 'tax_number'),
    billingEmail: pickString(data, 'billingEmail', 'billing_email'),
    addressLine1: pickString(data, 'addressLine1', 'address_line1'),
    addressLine2: pickString(data, 'addressLine2', 'address_line2'),
    city: pickString(data, 'city'),
    state: pickString(data, 'state'),
    postalCode: pickString(data, 'postalCode', 'postal_code'),
    billingCountryCode: pickString(data, 'billingCountryCode', 'billing_country_code'),
  };
}

/**
 * @param {typeof EMPTY_TENANT_PROFILE_FORM} form
 * @returns {object}
 */
export function buildTenantUpdatePayload(form) {
  const trim = (v) => (v == null ? '' : String(v).trim());

  return {
    tenantName: trim(form.tenantName),
    legalName: trim(form.legalName),
    email: trim(form.email),
    mobile: trim(form.mobile),
    countryCode: trim(form.countryCode),
    currencyCode: trim(form.currencyCode),
    timezone: trim(form.timezone),
    languageCode: trim(form.languageCode),
    websiteUrl: trim(form.websiteUrl),
    logoUrl: trim(form.logoUrl),
    businessType: trim(form.businessType),
    businessDomain: trim(form.businessDomain),
    taxNumber: trim(form.taxNumber),
    billingEmail: trim(form.billingEmail),
    addressLine1: trim(form.addressLine1),
    addressLine2: trim(form.addressLine2),
    city: trim(form.city),
    state: trim(form.state),
    postalCode: trim(form.postalCode),
    billingCountryCode: trim(form.billingCountryCode),
  };
}

/**
 * Keep session `business` in sync after a successful profile update.
 * @param {object|null} existing
 * @param {object} form
 * @param {object|null} [details]
 */
const LANGUAGE_LABELS = { en: 'English', hi: 'Hindi', es: 'Spanish', pt: 'Portuguese' };

const BUSINESS_TYPE_LABELS = {
  COMPANY: 'Company',
  INDIVIDUAL: 'Individual',
  PARTNERSHIP: 'Partnership',
};

const BUSINESS_DOMAIN_LABELS = {
  ASTROLOGY: 'Astrology',
  WELLNESS: 'Wellness',
  CONSULTING: 'Consulting',
  OTHER: 'Other',
};

/** User-facing label for enum-like API values */
export function formatProfileLabel(kind, value) {
  if (!value) return '';
  const v = String(value).trim();
  if (kind === 'language') return LANGUAGE_LABELS[v] || v.toUpperCase();
  if (kind === 'businessType') return BUSINESS_TYPE_LABELS[v] || v.replace(/_/g, ' ');
  if (kind === 'businessDomain') return BUSINESS_DOMAIN_LABELS[v] || v.replace(/_/g, ' ');
  if (kind === 'timezone') return v.replace(/_/g, ' ');
  return v;
}

/** Read-only tenant code from API (display only, not editable) */
export function pickTenantCode(data) {
  return pickString(data, 'tenantCode', 'tenant_code');
}

export function mergeStoredBusiness(existing, form, details = null) {
  const base = existing && typeof existing === 'object' ? { ...existing } : {};
  const id = base.id ?? details?.id;
  const tenantCode = pickString(details ?? base, 'tenantCode', 'tenant_code') || base.tenant_code;

  return {
    ...base,
    ...(id != null ? { id } : {}),
    ...(tenantCode ? { tenant_code: tenantCode, tenantCode } : {}),
    tenant_name: form.tenantName,
    tenantName: form.tenantName,
    legal_name: form.legalName,
    legalName: form.legalName,
    email: form.email,
    mobile: form.mobile,
  };
}
