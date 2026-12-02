/**
 * Maps GET/POST /tenants/:tenantId/configuration payloads.
 */

export const EMPTY_TENANT_CONFIGURATION_FORM = {
  defaultCurrencyCode: '',
  defaultCurrencySymbol: '',
  defaultCountryCode: '',
  defaultTimezone: '',
  defaultLanguageCode: '',
  defaultLocale: '',
  dateFormat: '',
  timeFormat: '',
  weekStartDay: '1',
  defaultMobileCountryIso2: '',
  defaultWhatsappCountryCode: '',
  defaultTaxCountryCode: '',
  defaultTaxName: '',
  defaultTaxPercentage: '',
  defaultDecimalPlaces: '2',
  defaultThousandSeparator: '',
  defaultDecimalSeparator: '',
  bookingSlotIntervalMinutes: '15',
  bookingBufferBeforeMinutes: '0',
  bookingBufferAfterMinutes: '0',
  allowGuestBooking: '1',
  allowOnlinePayment: '1',
  defaultPaymentMode: 'FULL_PAYMENT',
  staticPaymentQrUrl: '',
};

function pickRaw(obj, ...keys) {
  if (!obj || typeof obj !== 'object') return undefined;
  for (const key of keys) {
    if (obj[key] != null && String(obj[key]).trim() !== '') return obj[key];
  }
  return undefined;
}

function asString(value, fallback = '') {
  if (value == null) return fallback;
  return String(value);
}

/**
 * @param {object|null|undefined} data
 * @returns {typeof EMPTY_TENANT_CONFIGURATION_FORM}
 */
export function mapTenantConfigurationToForm(data) {
  if (!data || typeof data !== 'object') {
    return { ...EMPTY_TENANT_CONFIGURATION_FORM };
  }

  return {
    defaultCurrencyCode: asString(pickRaw(data, 'defaultCurrencyCode', 'default_currency_code'), ''),
    defaultCurrencySymbol: asString(pickRaw(data, 'defaultCurrencySymbol', 'default_currency_symbol'), ''),
    defaultCountryCode: asString(pickRaw(data, 'defaultCountryCode', 'default_country_code'), ''),
    defaultTimezone: asString(pickRaw(data, 'defaultTimezone', 'default_timezone'), ''),
    defaultLanguageCode: asString(pickRaw(data, 'defaultLanguageCode', 'default_language_code'), ''),
    defaultLocale: asString(pickRaw(data, 'defaultLocale', 'default_locale'), ''),
    dateFormat: asString(pickRaw(data, 'dateFormat', 'date_format'), ''),
    timeFormat: asString(pickRaw(data, 'timeFormat', 'time_format'), ''),
    weekStartDay: asString(pickRaw(data, 'weekStartDay', 'week_start_day'), '1'),
    defaultMobileCountryIso2: asString(
      pickRaw(data, 'defaultMobileCountryIso2', 'default_mobile_country_iso2'),
      '',
    ),
    defaultWhatsappCountryCode: asString(
      pickRaw(data, 'defaultWhatsappCountryCode', 'default_whatsapp_country_code'),
      '',
    ),
    defaultTaxCountryCode: asString(pickRaw(data, 'defaultTaxCountryCode', 'default_tax_country_code'), ''),
    defaultTaxName: asString(pickRaw(data, 'defaultTaxName', 'default_tax_name'), ''),
    defaultTaxPercentage: asString(pickRaw(data, 'defaultTaxPercentage', 'default_tax_percentage'), ''),
    defaultDecimalPlaces: asString(pickRaw(data, 'defaultDecimalPlaces', 'default_decimal_places'), '2'),
    defaultThousandSeparator: asString(
      pickRaw(data, 'defaultThousandSeparator', 'default_thousand_separator'),
      '',
    ),
    defaultDecimalSeparator: asString(
      pickRaw(data, 'defaultDecimalSeparator', 'default_decimal_separator'),
      '',
    ),
    bookingSlotIntervalMinutes: asString(
      pickRaw(data, 'bookingSlotIntervalMinutes', 'booking_slot_interval_minutes'),
      '15',
    ),
    bookingBufferBeforeMinutes: asString(
      pickRaw(data, 'bookingBufferBeforeMinutes', 'booking_buffer_before_minutes'),
      '0',
    ),
    bookingBufferAfterMinutes: asString(
      pickRaw(data, 'bookingBufferAfterMinutes', 'booking_buffer_after_minutes'),
      '0',
    ),
    allowGuestBooking: asString(pickRaw(data, 'allowGuestBooking', 'allow_guest_booking'), '1'),
    allowOnlinePayment: asString(pickRaw(data, 'allowOnlinePayment', 'allow_online_payment'), '1'),
    defaultPaymentMode: asString(pickRaw(data, 'defaultPaymentMode', 'default_payment_mode'), 'FULL_PAYMENT'),
    staticPaymentQrUrl: asString(pickRaw(data, 'staticPaymentQrUrl', 'static_payment_qr_url'), ''),
  };
}

function toInt(value, fallback) {
  const n = Number.parseInt(String(value ?? '').trim(), 10);
  return Number.isFinite(n) ? n : fallback;
}

function toFloat(value, fallback) {
  const n = Number.parseFloat(String(value ?? '').trim());
  return Number.isFinite(n) ? n : fallback;
}

function toFlag(value) {
  const s = String(value ?? '').trim().toLowerCase();
  if (s === '1' || s === 'true' || s === 'yes') return 1;
  if (s === '0' || s === 'false' || s === 'no') return 0;
  const n = Number(s);
  return n === 1 ? 1 : 0;
}

/**
 * @param {typeof EMPTY_TENANT_CONFIGURATION_FORM} form
 * @returns {Record<string, string|number>}
 */
export function buildTenantConfigurationPayload(form) {
  const trim = (v) => (v == null ? '' : String(v).trim());

  return {
    defaultCurrencyCode: trim(form.defaultCurrencyCode).toUpperCase(),
    defaultCurrencySymbol: trim(form.defaultCurrencySymbol),
    defaultCountryCode: trim(form.defaultCountryCode).replace(/^\+/, ''),
    defaultTimezone: trim(form.defaultTimezone),
    defaultLanguageCode: trim(form.defaultLanguageCode),
    defaultLocale: trim(form.defaultLocale),
    dateFormat: trim(form.dateFormat),
    timeFormat: trim(form.timeFormat),
    weekStartDay: toInt(form.weekStartDay, 1),
    defaultMobileCountryIso2: trim(form.defaultMobileCountryIso2).toUpperCase(),
    defaultWhatsappCountryCode: trim(form.defaultWhatsappCountryCode).replace(/^\+/, ''),
    defaultTaxCountryCode: trim(form.defaultTaxCountryCode).toUpperCase(),
    defaultTaxName: trim(form.defaultTaxName),
    defaultTaxPercentage: toFloat(form.defaultTaxPercentage, 0),
    defaultDecimalPlaces: toInt(form.defaultDecimalPlaces, 2),
    defaultThousandSeparator: trim(form.defaultThousandSeparator),
    defaultDecimalSeparator: trim(form.defaultDecimalSeparator),
    bookingSlotIntervalMinutes: toInt(form.bookingSlotIntervalMinutes, 15),
    bookingBufferBeforeMinutes: toInt(form.bookingBufferBeforeMinutes, 0),
    bookingBufferAfterMinutes: toInt(form.bookingBufferAfterMinutes, 0),
    allowGuestBooking: toFlag(form.allowGuestBooking),
    allowOnlinePayment: toFlag(form.allowOnlinePayment),
    defaultPaymentMode: trim(form.defaultPaymentMode) || 'FULL_PAYMENT',
    staticPaymentQrUrl: trim(form.staticPaymentQrUrl),
  };
}

/** Human-readable flag for read-only rows */
export function formatConfigFlag(value) {
  return toFlag(value) === 1 ? 'Yes' : 'No';
}

export function formatWeekStartDay(value) {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const n = toInt(value, -1);
  return n >= 0 && n <= 6 ? days[n] : asString(value);
}

export function formatTimeFormat(value) {
  const v = asString(value).toUpperCase();
  if (v === '24_HOUR' || v === '24H') return '24-hour';
  if (v === '12_HOUR' || v === '12H') return '12-hour';
  return asString(value);
}
