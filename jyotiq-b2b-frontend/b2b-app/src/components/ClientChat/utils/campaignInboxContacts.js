import { sanitizeDigits, splitPhoneDigits } from '../../../constants/countryCodes';
import { extractCampaignContactRows } from '../../AllContacts/utils/campaignContactUtils';
import { findContactByPhoneOrId, normalizePrmotoContact } from './contactHelpers';

const mapCampaignRowToInboxContact = (row, inboxContacts = []) => {
  const mobile = sanitizeDigits(row?.mobile ?? '');
  const contactId = row?.contact_id ?? row?.contactId;

  const matched = findContactByPhoneOrId(inboxContacts, {
    contactId: contactId || undefined,
    phone: mobile,
  });

  if (matched) {
    return normalizePrmotoContact({
      ...matched,
      contact_name: matched.name || row?.contact_name,
      campaign_status: row?.status ?? '',
      campaign_log_id: row?.id ?? null,
    });
  }

  const split = mobile ? splitPhoneDigits(mobile) : { countryCode: '91', localNumber: '' };

  return normalizePrmotoContact({
    id: contactId || mobile || row?.id,
    contact_id: contactId,
    mobile,
    contact_number: split.localNumber || mobile,
    country_code: row?.country_code ?? row?.countryCode ?? split.countryCode,
    contact_name: row?.contact_name ?? row?.contactName,
    name: row?.contact_name ?? row?.contactName,
    campaign_status: row?.status ?? '',
    campaign_log_id: row?.id ?? null,
  });
};

const mapCampaignRowsToInboxContacts = (rows = [], inboxContacts = []) =>
  (Array.isArray(rows) ? rows : [])
    .map((row) => mapCampaignRowToInboxContact(row, inboxContacts))
    .filter((contact) => contact.id != null);

/** Map getContacts / getContactsV2 rows into inbox contact shape, preferring live inbox data. */
const mapContactApiRowsToInboxContacts = (rows = [], inboxContacts = []) =>
  (Array.isArray(rows) ? rows : [])
    .map((row) => {
      const contactId = row?.id ?? row?.contact_id;
      const mobile = sanitizeDigits(row?.contact_number ?? row?.mobile ?? '');
      const matched = findContactByPhoneOrId(inboxContacts, {
        contactId: contactId || undefined,
        phone: mobile || undefined,
      });
      if (matched) {
        return normalizePrmotoContact({
          ...matched,
          contact_name: matched.name || row?.contact_name || row?.name,
        });
      }
      return normalizePrmotoContact(row);
    })
    .filter((contact) => contact.id != null);

export {
  extractCampaignContactRows,
  mapCampaignRowToInboxContact,
  mapCampaignRowsToInboxContacts,
  mapContactApiRowsToInboxContacts,
};
