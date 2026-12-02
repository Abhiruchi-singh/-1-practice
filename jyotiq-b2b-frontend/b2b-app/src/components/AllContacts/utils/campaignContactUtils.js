import {
  formatCampaignMemberMobile,
  resolveContactCountryCode,
  resolveContactDisplayName,
  resolveLocalContactNumber,
  sanitizeDigits,
  splitPhoneDigits,
} from '../../../constants/countryCodes';
import { normalizeContact, mergeSearchRowWithFullContact } from './contactNormalize';

const resolveCampaignContactId = (row) => {
  const contactId = String(row?.contact_id ?? row?.contactId ?? '').trim();
  if (contactId) return contactId;
  const mobile = sanitizeDigits(row?.mobile ?? '');
  if (mobile) return `mobile:${mobile}`;
  const logId = row?.id;
  return logId != null ? String(logId) : '';
};

const normalizeCampaignContactRow = (row) => {
  const mobileDigits = sanitizeDigits(row?.mobile ?? '');
  const split = mobileDigits ? splitPhoneDigits(mobileDigits) : null;
  const countryCode = row?.country_code ?? row?.countryCode ?? split?.countryCode ?? resolveContactCountryCode(row);
  const localNumber = resolveLocalContactNumber({
    ...row,
    country_code: countryCode,
    mobile: mobileDigits,
  }) || split?.localNumber || '';
  const contactId = resolveCampaignContactId(row);

  return normalizeContact({
    ...row,
    id: contactId,
    contact_id: String(row?.contact_id ?? row?.contactId ?? '').trim() || contactId,
    contact_name: resolveContactDisplayName(row),
    contact_number: localNumber,
    mobile: mobileDigits || formatCampaignMemberMobile({ ...row, country_code: countryCode, contact_number: localNumber }),
    country_code: countryCode,
    campaign_status: row?.status ?? '',
    campaign_log_id: row?.id ?? null,
    retry_count: row?.retry_count ?? row?.retryCount ?? null,
  });
};

const buildContactPoolIndex = (pool = []) => {
  const byPhone = new Map();
  const byId = new Map();

  pool.forEach((contact) => {
    const normalized = normalizeContact(contact);
    const phone = formatCampaignMemberMobile(normalized);
    if (phone) byPhone.set(phone, normalized);
    if (normalized.id != null) byId.set(String(normalized.id), normalized);
  });

  return { byPhone, byId };
};

const enrichCampaignContacts = (rows = [], pool = []) => {
  const { byPhone, byId } = buildContactPoolIndex(pool);

  return rows.map((row) => {
    const campaignContact = normalizeCampaignContactRow(row);
    const phone = formatCampaignMemberMobile(campaignContact);
    const contactId = String(campaignContact.contact_id ?? '').trim();
    const fullContact =
      (contactId && byId.get(contactId))
      || (phone && byPhone.get(phone))
      || null;

    if (!fullContact) return campaignContact;

    return mergeSearchRowWithFullContact(campaignContact, {
      ...fullContact,
      campaign_status: campaignContact.campaign_status,
      campaign_log_id: campaignContact.campaign_log_id,
      retry_count: campaignContact.retry_count,
    });
  });
};

const extractCampaignContactRows = (response) => {
  if (!response || response.responseCode !== '00') return [];
  const rows = response?.data || response?.response?.data || response?.response || [];
  return Array.isArray(rows) ? rows : [];
};

export {
  normalizeCampaignContactRow,
  enrichCampaignContacts,
  extractCampaignContactRows,
};
