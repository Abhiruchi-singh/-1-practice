import { formatCampaignMemberMobile } from '../../../constants/countryCodes';

const getContactDisplayName = (contact) =>
  (contact?.contact_name ?? contact?.contactName ?? contact?.name ?? '').trim();

const getContactEmail = (contact) =>
  (contact?.contact_email ?? contact?.contactEmail ?? contact?.email ?? '').trim();

const getContactPhoneDigits = (contact) => formatCampaignMemberMobile(contact);

const getContactId = (contact) => {
  const id = contact?.id ?? contact?.contact_id ?? contact?.contactId;
  return id != null && String(id).trim() ? String(id).trim() : '';
};

export {
  getContactDisplayName,
  getContactEmail,
  getContactPhoneDigits,
  getContactId,
};
