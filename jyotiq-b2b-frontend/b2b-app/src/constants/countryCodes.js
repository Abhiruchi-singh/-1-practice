/** Dialing codes for contact phone numbers (digits only, no + prefix). */
export const DEFAULT_COUNTRY_CODE = '91';

export const COUNTRY_CODES = [
  { code: '91', name: 'India' },
  { code: '1', name: 'US / Canada' },
  { code: '44', name: 'United Kingdom' },
  { code: '971', name: 'UAE' },
  { code: '966', name: 'Saudi Arabia' },
  { code: '974', name: 'Qatar' },
  { code: '965', name: 'Kuwait' },
  { code: '968', name: 'Oman' },
  { code: '973', name: 'Bahrain' },
  { code: '61', name: 'Australia' },
  { code: '64', name: 'New Zealand' },
  { code: '65', name: 'Singapore' },
  { code: '60', name: 'Malaysia' },
  { code: '62', name: 'Indonesia' },
  { code: '63', name: 'Philippines' },
  { code: '66', name: 'Thailand' },
  { code: '84', name: 'Vietnam' },
  { code: '81', name: 'Japan' },
  { code: '82', name: 'South Korea' },
  { code: '86', name: 'China' },
  { code: '852', name: 'Hong Kong' },
  { code: '49', name: 'Germany' },
  { code: '33', name: 'France' },
  { code: '39', name: 'Italy' },
  { code: '34', name: 'Spain' },
  { code: '31', name: 'Netherlands' },
  { code: '32', name: 'Belgium' },
  { code: '41', name: 'Switzerland' },
  { code: '46', name: 'Sweden' },
  { code: '47', name: 'Norway' },
  { code: '45', name: 'Denmark' },
  { code: '48', name: 'Poland' },
  { code: '351', name: 'Portugal' },
  { code: '353', name: 'Ireland' },
  { code: '27', name: 'South Africa' },
  { code: '234', name: 'Nigeria' },
  { code: '254', name: 'Kenya' },
  { code: '20', name: 'Egypt' },
  { code: '55', name: 'Brazil' },
  { code: '52', name: 'Mexico' },
  { code: '54', name: 'Argentina' },
  { code: '57', name: 'Colombia' },
  { code: '92', name: 'Pakistan' },
  { code: '880', name: 'Bangladesh' },
  { code: '94', name: 'Sri Lanka' },
  { code: '977', name: 'Nepal' },
];

export const sanitizeDigits = (value) => String(value ?? '').replace(/\D/g, '');

/** Map /users/getAllContries row to phone dropdown option. */
export const mapApiCountryToPhoneCode = (country) => ({
  id: country?.id,
  code: sanitizeDigits(country?.phone_code),
  name: String(country?.country_name ?? '').trim(),
  isoCode: country?.iso_code,
});

export const parseBulkCountryCode = (item) =>
  sanitizeDigits(item['Country Code'] ?? item['country_code'] ?? item['countryCode'] ?? '');

/** Resolve dialing code from a contact object (API snake_case or camelCase). */
export const resolveContactCountryCode = (contact, fallbackCountryCode = DEFAULT_COUNTRY_CODE) => {
  const code = sanitizeDigits(
    contact?.countryCode ?? contact?.country_code ?? contact?.['Country Code'] ?? '',
  );
  return code || sanitizeDigits(fallbackCountryCode) || DEFAULT_COUNTRY_CODE;
};

/**
 * Canonical E.164 phone normalizer (digits only, no + prefix).
 * Correctly distinguishes 10-digit Indian numbers starting with '91' (e.g. 9123456789 -> 919123456789)
 * from 12-digit numbers that already include country code (919123456789 -> 919123456789).
 */
export const normalizePhoneE164 = (rawPhone, fallbackCountryCode = DEFAULT_COUNTRY_CODE) => {
  const digits = sanitizeDigits(rawPhone);
  const defaultCc = sanitizeDigits(fallbackCountryCode) || DEFAULT_COUNTRY_CODE;
  if (!digits) {
    return { countryCode: defaultCc, localNumber: '', fullMobile: '' };
  }

  // Handle India (91)
  if (defaultCc === '91') {
    // 10 digits: ALWAYS a national 10-digit Indian mobile number (even if starting with 91!)
    if (digits.length === 10) {
      return { countryCode: '91', localNumber: digits, fullMobile: `91${digits}` };
    }
    // 11 digits starting with 0: local number with trunk prefix 0 (e.g. 09123456789)
    if (digits.length === 11 && digits.startsWith('0')) {
      const local = digits.slice(1);
      return { countryCode: '91', localNumber: local, fullMobile: `91${local}` };
    }
    // 14 digits starting with 9191: accidental double-country-code recovery
    if (digits.length === 14 && digits.startsWith('9191')) {
      const local = digits.slice(4);
      return { countryCode: '91', localNumber: local, fullMobile: `91${local}` };
    }
    // 12 digits starting with 91: already has country code (91 + 10-digit local number)
    if (digits.length === 12 && digits.startsWith('91')) {
      return { countryCode: '91', localNumber: digits.slice(2), fullMobile: digits };
    }
    // Any other length > 10 starting with 91
    if (digits.length > 10 && digits.startsWith('91')) {
      return { countryCode: '91', localNumber: digits.slice(2), fullMobile: digits };
    }
    // Fallback for India
    return { countryCode: '91', localNumber: digits, fullMobile: `91${digits}` };
  }

  // Handle US / Canada (1)
  if (defaultCc === '1') {
    if (digits.length === 10) {
      return { countryCode: '1', localNumber: digits, fullMobile: `1${digits}` };
    }
    if (digits.length === 11 && digits.startsWith('1')) {
      return { countryCode: '1', localNumber: digits.slice(1), fullMobile: digits };
    }
    return { countryCode: '1', localNumber: digits, fullMobile: `1${digits}` };
  }

  // General handling for other countries
  if (digits.startsWith(defaultCc) && digits.length > defaultCc.length + 8) {
    return { countryCode: defaultCc, localNumber: digits.slice(defaultCc.length), fullMobile: digits };
  }

  return { countryCode: defaultCc, localNumber: digits, fullMobile: `${defaultCc}${digits}` };
};

/** Local number only (no country prefix, 10 digits for India). */
export const resolveLocalContactNumber = (source) => {
  const countryCode = resolveContactCountryCode(source);
  const rawNumber =
    source?.contact_number ??
    source?.contactNumber ??
    source?.mobile ??
    source?.mobile_no ??
    source?.phone ??
    '';
  if (!rawNumber) return '';
  const { localNumber } = normalizePhoneE164(rawNumber, countryCode);
  return localNumber;
};

/** Campaign API expects mobile as country_code + contact_number (digits only, no +). */
export const formatCampaignMemberMobile = (source) => {
  const countryCode = resolveContactCountryCode(source);
  const rawNumber =
    source?.contact_number ??
    source?.contactNumber ??
    source?.mobile ??
    source?.mobile_no ??
    source?.phone ??
    '';
  if (!rawNumber) return '';
  const { fullMobile } = normalizePhoneE164(rawNumber, countryCode);
  return fullMobile;
};

/** Split a stored phone value into country code + local number for API payloads. */
export const splitPhoneDigits = (value, defaultCountryCode = DEFAULT_COUNTRY_CODE) => {
  return normalizePhoneE164(value, defaultCountryCode);
};

/** Resolve display name from common contact API field variants. */
export const resolveContactDisplayName = (contact) => {
  const value =
    contact?.contact_name
    ?? contact?.contactName
    ?? contact?.fullName
    ?? contact?.full_name
    ?? contact?.name
    ?? '';
  const trimmed = String(value || '').trim();
  return trimmed || 'Unknown';
};

/** Resolve stable contact/member id from common API field variants. */
export const resolveContactMemberId = (contact) =>
  contact?.id
  ?? contact?.contact_id
  ?? contact?.contactId
  ?? contact?.member_id
  ?? contact?.memberId
  ?? null;

/** Store member with separate country_code + local number for reliable payload formatting. */
export const buildCampaignMember = (contact) => {
  const memberId = resolveContactMemberId(contact);
  const localNumber = resolveLocalContactNumber(contact);
  const countryCode = resolveContactCountryCode(contact);
  return {
    member_id: memberId,
    name: resolveContactDisplayName(contact),
    country_code: countryCode,
    contact_number: localNumber,
    mobile: localNumber,
  };
};

/** UI display: +{countryCode} {localNumber} */
export const formatContactPhoneDisplay = (contact) => {
  const countryCode = resolveContactCountryCode(contact);
  const localNumber = resolveLocalContactNumber(contact);
  if (!localNumber) return '';
  return `+${countryCode} ${localNumber}`;
};

/** B2B available-slots API expects +91 / +1 style dialing codes. */
export const toSlotApiCountryCode = (code, defaultCode = DEFAULT_COUNTRY_CODE) => {
  const digits = sanitizeDigits(code) || defaultCode;
  return `+${digits}`;
};
