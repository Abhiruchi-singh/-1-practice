import { resolveContactCountryCode } from '../../../constants/countryCodes';
import { parseContactTags } from './contactFormatters';

const normalizeContact = (c) => ({
  ...c,
  id: c?.contact_id || c?.contactId || c?.id,
  contact_name: c?.contact_name || c?.contactName || c?.name || '',
  contact_number: c?.contact_number || c?.contactNumber || c?.mobile || '',
  contact_email: c?.contact_email || c?.contactEmail || c?.email || '',
  country_code: c?.country_code || c?.countryCode || resolveContactCountryCode(c),
  countryCode: c?.country_code || c?.countryCode || resolveContactCountryCode(c),
  city: c?.city ?? c?.contact_city ?? '',
  state: c?.state ?? c?.contact_state ?? '',
  tags: parseContactTags(c?.tags),
  profile_image: c?.profile_image || c?.profileImage || '',
  opt_in: c?.opt_in ?? c?.optIn ?? null,
  optIn: c?.opt_in ?? c?.optIn ?? null,
});

const getContactMatchKey = (contact) => {
  const id = contact?.id ?? contact?.contact_id ?? contact?.contactId;
  const phone = contact?.contact_number ?? contact?.contactNumber ?? contact?.mobile;
  return { id: id != null ? String(id) : '', phone: phone ? String(phone) : '' };
};

const mergeSearchRowWithFullContact = (searchRow, fullContact) => {
  if (!fullContact) return normalizeContact(searchRow);
  return normalizeContact({
    ...fullContact,
    ...searchRow,
    contact_name: searchRow.contact_name || searchRow.contactName || fullContact.contact_name,
    contact_number: searchRow.contact_number || searchRow.contactNumber || fullContact.contact_number,
    contact_email: searchRow.contact_email || searchRow.contactEmail || fullContact.contact_email,
    tags: searchRow.tags ?? fullContact.tags,
  });
};

export {
  normalizeContact,
  getContactMatchKey,
  mergeSearchRowWithFullContact,
};
