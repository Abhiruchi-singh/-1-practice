import { DEFAULT_COUNTRY_CODE, resolveContactCountryCode, sanitizeDigits } from '../../../constants/countryCodes';
import { getCurrentTenantDefaults } from '../../../constants/tenantDefaults';
import { toISODateLocal } from '../../Catalogue3/OfferDatePicker.jsx';
import { parseContactTags } from './contactFormatters';
import { formatAllContactsText } from './allContactsText';

function defaultPhoneCountryCode() {
  return (
    sanitizeDigits(getCurrentTenantDefaults().phoneCountryCode) || DEFAULT_COUNTRY_CODE
  );
}

const buildAddContactPayload = (formData) => {
  const countryCode = sanitizeDigits(formData.countryCode) || defaultPhoneCountryCode();
  const payload = {
    contactName: formData.contactName?.trim() || '',
    contactNumber: sanitizeDigits(formData.contactNumber),
    contactEmail: formData.contactEmail?.trim() || '',
    gender: formData.gender || 'Other',
    tags: formData.tags || [],
    countryCode,
    source: formData.source || 'manual',
    optIn:
      formData.optIn === 1 || formData.optIn === '1' || formData.optIn === true
        ? 1
        : formData.optIn === 0 || formData.optIn === '0' || formData.optIn === false
          ? 0
          : null,
  };

  const age = Number.parseInt(formData.age, 10);
  if (!Number.isNaN(age) && age > 0) payload.age = age;

  const leadScore = Number.parseInt(formData.leadScore, 10);
  if (!Number.isNaN(leadScore) && leadScore >= 0) payload.leadScore = leadScore;

  if (formData.city?.trim()) payload.city = formData.city.trim();
  if (formData.state?.trim()) payload.state = formData.state.trim();
  if (formData.language) payload.language = formData.language;
  if (formData.incomeRange) payload.incomeRange = formData.incomeRange;
  if (formData.domain) payload.domain = formData.domain;
  if (formData.device) payload.device = formData.device;
  if (formData.product?.trim()) payload.product = formData.product.trim();
  if (formData.lifecycleStage) payload.lifecycleStage = formData.lifecycleStage;
  if (formData.dateOfBirth) payload.dateOfBirth = formData.dateOfBirth;

  payload.profile_image = formData.profileImage?.trim() || '';

  const channel = (formData.channels || []).filter(Boolean).join(',');
  if (channel) payload.channel = channel;

  return payload;
};

const parseContactChannels = (channel) => {
  if (!channel || typeof channel !== 'string') return ['whatsapp'];
  const parts = channel.split(',').map((item) => item.trim().toLowerCase()).filter(Boolean);
  return parts.length > 0 ? parts : ['whatsapp'];
};

const formatContactDateForInput = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return toISODateLocal(date);
};

const resolveContactOptIn = (contact) => {
  const raw = contact?.opt_in ?? contact?.optIn;
  if (raw === 1 || raw === '1' || raw === true) return 1;
  if (raw === 0 || raw === '0' || raw === false) return 0;
  return null;
};

const contactToFormData = (contact) => ({
  contactName: contact?.contact_name || contact?.contactName || '',
  contactNumber: sanitizeDigits(contact?.contact_number || contact?.contactNumber || ''),
  contactEmail: contact?.contact_email || contact?.contactEmail || '',
  gender: contact?.gender || 'Other',
  tags: parseContactTags(contact?.tags),
  countryCode:
    contact?.country_code ||
    contact?.countryCode ||
    resolveContactCountryCode(contact, defaultPhoneCountryCode()),
  age: contact?.age != null && contact?.age !== '' ? String(contact.age) : '',
  city: contact?.city || '',
  state: contact?.state || '',
  language: contact?.language || '',
  incomeRange: contact?.income_range || contact?.incomeRange || '',
  channels: parseContactChannels(contact?.channel),
  domain: contact?.domain || '',
  device: contact?.device || '',
  product: contact?.product || '',
  optIn: resolveContactOptIn(contact),
  source: contact?.source || 'manual',
  leadScore:
    contact?.lead_score != null || contact?.leadScore != null
      ? String(contact?.lead_score ?? contact?.leadScore ?? '')
      : '',
  lifecycleStage: contact?.lifecycle_stage || contact?.lifecycleStage || '',
  dateOfBirth: formatContactDateForInput(contact?.date_of_birth || contact?.dateOfBirth),
  profileImage: contact?.profile_image || contact?.profileImage || '',
});

const buildEditContactPayload = (contactId, formData) => ({
  contactId: String(contactId),
  ...buildAddContactPayload(formData),
});

const validateContactForm = (formData, popup, t) => {
  const msg = (key) => (t ? formatAllContactsText(t, key) : key);
  if (!formData.contactName?.trim() || !formData.contactNumber?.trim()) {
    popup.error(msg('form.validationNamePhone'));
    return false;
  }
  if (!sanitizeDigits(formData.countryCode)) {
    popup.error(msg('form.validationCountryCode'));
    return false;
  }
  if (formData.channels.length === 0) {
    popup.error(msg('form.validationChannel'));
    return false;
  }
  return true;
};

export {
  buildAddContactPayload,
  parseContactChannels,
  formatContactDateForInput,
  resolveContactOptIn,
  contactToFormData,
  buildEditContactPayload,
  validateContactForm,
};
