import * as XLSX from 'xlsx';
import { parseBulkCountryCode, sanitizeDigits, splitPhoneDigits } from '../../../constants/countryCodes';
import { toISODateLocal } from '../../Catalogue3/OfferDatePicker.jsx';
import {
  BULK_BASIC_TEMPLATE_HEADERS,
  BULK_FULL_TEMPLATE_HEADERS,
} from '../constants/bulkUpload';

const pickBulkRowValue = (item, ...keys) => {
  for (const key of keys) {
    const value = item[key];
    if (value !== undefined && value !== null && value !== '') {
      return value;
    }
  }
  return undefined;
};

const parseBulkTags = (raw) => {
  if (raw === undefined || raw === null || raw === '') return [];
  if (Array.isArray(raw)) return raw.map(String).map((tag) => tag.trim()).filter(Boolean);
  return String(raw).split(',').map((tag) => tag.trim()).filter(Boolean);
};

const parseBulkOptIn = (raw) => {
  if (raw === undefined || raw === null || raw === '') return null;
  const s = String(raw).trim().toLowerCase();
  if (
    raw === 1 || raw === '1' || raw === true ||
    s === 'yes' || s === 'y' || s === 'true' ||
    s === 'opted in' || s === 'opted_in' || s === 'opt-in' || s === 'optin'
  ) return 1;
  if (
    raw === 0 || raw === '0' || raw === false ||
    s === 'no' || s === 'n' || s === 'false' ||
    s === 'opted out' || s === 'opted_out' || s === 'opt-out' || s === 'optout'
  ) return 0;
  return null;
};

const parseBulkDateOfBirth = (raw) => {
  if (raw === undefined || raw === null || raw === '') return undefined;

  if (typeof raw === 'number') {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed) {
      return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
    }
  }

  const value = String(raw).trim();
  if (!value) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;

  const date = new Date(value);
  if (!Number.isNaN(date.getTime())) return toISODateLocal(date);

  return value;
};

const buildBulkContactFromRow = (item) => {
  let countryCode = parseBulkCountryCode(item);
  const rawPhone = sanitizeDigits(
    pickBulkRowValue(
      item,
      'Phone',
      'Mobile',
      'Mobile Number',
      'contact_number',
      'contactNumber',
      'phone',
      'mobile',
    ) ?? '',
  );
  let contactNumber = rawPhone;

  if (!countryCode && rawPhone) {
    const split = splitPhoneDigits(rawPhone);
    countryCode = split.countryCode;
    contactNumber = split.localNumber;
  }

  if (!contactNumber || !countryCode) return null;

  const contact = {
    contactName:
      String(pickBulkRowValue(item, 'Full Name', 'Name', 'contact_name', 'contactName') ?? 'Unnamed').trim()
      || 'Unnamed',
    contactNumber,
    countryCode,
    contactEmail: String(pickBulkRowValue(item, 'Email', 'contact_email', 'contactEmail') ?? '').trim(),
    gender: String(pickBulkRowValue(item, 'Gender', 'gender') ?? 'Other').trim() || 'Other',
    tags: parseBulkTags(pickBulkRowValue(item, 'Tags', 'tags')),
  };

  const ageRaw = pickBulkRowValue(item, 'Age', 'age');
  if (ageRaw !== undefined) {
    const age = Number.parseInt(ageRaw, 10);
    if (!Number.isNaN(age) && age > 0) contact.age = age;
  }

  const city = pickBulkRowValue(item, 'City', 'city');
  if (city !== undefined) {
    const trimmed = String(city).trim();
    if (trimmed) contact.city = trimmed;
  }

  const state = pickBulkRowValue(item, 'State', 'state');
  if (state !== undefined) {
    const trimmed = String(state).trim();
    if (trimmed) contact.state = trimmed;
  }

  const language = pickBulkRowValue(item, 'Language', 'language');
  if (language !== undefined) {
    const trimmed = String(language).trim();
    if (trimmed) contact.language = trimmed;
  }

  const incomeRange = pickBulkRowValue(item, 'Income Range', 'incomeRange', 'income_range');
  if (incomeRange !== undefined) {
    const trimmed = String(incomeRange).trim();
    if (trimmed) contact.incomeRange = trimmed;
  }

  const channel = pickBulkRowValue(item, 'Channel', 'channel');
  if (channel !== undefined) {
    const trimmed = String(channel).trim();
    if (trimmed) contact.channel = trimmed;
  }

  const domain = pickBulkRowValue(item, 'Domain', 'domain');
  if (domain !== undefined) {
    const trimmed = String(domain).trim();
    if (trimmed) contact.domain = trimmed;
  }

  const device = pickBulkRowValue(item, 'Device', 'device');
  if (device !== undefined) {
    const trimmed = String(device).trim();
    if (trimmed) contact.device = trimmed;
  }

  const product = pickBulkRowValue(item, 'Product', 'product');
  if (product !== undefined) {
    const trimmed = String(product).trim();
    if (trimmed) contact.product = trimmed;
  }

  const optInRaw = pickBulkRowValue(
    item,
    'Opt-in',
    'Opt In',
    'optIn',
    'opt_in',
    'Marketing Consent',
    'marketing_consent',
    'Consent',
    'consent',
  );
  contact.optIn = optInRaw !== undefined ? parseBulkOptIn(optInRaw) : null;

  const source = pickBulkRowValue(item, 'Source', 'source');
  if (source !== undefined) {
    contact.source = String(source).trim() || 'bulk_upload';
  }

  const leadScoreRaw = pickBulkRowValue(item, 'Lead Score', 'leadScore', 'lead_score');
  if (leadScoreRaw !== undefined) {
    const leadScore = Number.parseInt(leadScoreRaw, 10);
    if (!Number.isNaN(leadScore) && leadScore >= 0) contact.leadScore = leadScore;
  }

  const lifecycleStage = pickBulkRowValue(item, 'Lifecycle Stage', 'lifecycleStage', 'lifecycle_stage');
  if (lifecycleStage !== undefined) {
    const trimmed = String(lifecycleStage).trim();
    if (trimmed) contact.lifecycleStage = trimmed;
  }

  const dateOfBirth = parseBulkDateOfBirth(
    pickBulkRowValue(item, 'Date of Birth', 'dateOfBirth', 'date_of_birth'),
  );
  if (dateOfBirth) contact.dateOfBirth = dateOfBirth;

  return contact;
};

const parseBulkRows = (rows) => rows.map(buildBulkContactFromRow).filter(Boolean);

const writeBulkSampleWorkbook = (headers, rows, filename) => {
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Contacts');
  XLSX.writeFile(wb, filename);
};

const downloadBasicBulkSampleTemplate = () => {
  writeBulkSampleWorkbook(
    BULK_BASIC_TEMPLATE_HEADERS,
    [
      ['Ravi Sharma', '9876543210', '91', 'ravi@example.com', 'Male', 'VIP,Premium', 'Yes'],
      ['John Smith', '4155552671', '1', 'john@example.com', 'Male', '', ''],
    ],
    'audience_bulk_upload_template.xlsx',
  );
};

const downloadFullDetailsBulkSampleTemplate = () => {
  writeBulkSampleWorkbook(
    BULK_FULL_TEMPLATE_HEADERS,
    [
      [
        'User One',
        '9876543210',
        '91',
        'user1@example.com',
        'Male',
        'lead,jyotiq',
        25,
        'Ghaziabad',
        'Uttar Pradesh',
        'Hindi',
        '25k-50k',
        'whatsapp',
        'it',
        'android',
        'jyotiq',
        1,
        'bulk_upload',
        100,
        'lead',
        '1999-01-10',
      ],
      [
        'User Two',
        '9876543211',
        '91',
        'user2@example.com',
        'Female',
        'customer,karmeq',
        31,
        'Delhi',
        'Delhi',
        'English',
        '50k-1L',
        'whatsapp,email',
        'textile',
        'ios',
        'karmeq',
        1,
        'csv_import',
        300,
        'customer',
        '1993-11-21',
      ],
    ],
    'audience_bulk_upload_full_details_template.xlsx',
  );
};

export {
  pickBulkRowValue,
  parseBulkTags,
  parseBulkOptIn,
  parseBulkDateOfBirth,
  buildBulkContactFromRow,
  parseBulkRows,
  writeBulkSampleWorkbook,
  downloadBasicBulkSampleTemplate,
  downloadFullDetailsBulkSampleTemplate,
};
