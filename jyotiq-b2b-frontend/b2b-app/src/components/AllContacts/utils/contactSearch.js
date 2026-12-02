import marketingService from '../../../services/marketingService';
import { SELECTION_CONTACTS_LIMIT } from '../constants/pagination';
import { normalizeContact, getContactMatchKey, mergeSearchRowWithFullContact } from './contactNormalize';

const enrichSearchResults = async (searchRows) => {
  if (!Array.isArray(searchRows) || searchRows.length === 0) return [];

  const fullRes = await marketingService.getContacts(1, SELECTION_CONTACTS_LIMIT).catch(() => null);
  const fullRaw = fullRes?.data || fullRes?.response?.data || fullRes?.response || [];
  const fullContacts = Array.isArray(fullRaw) ? fullRaw.map(normalizeContact) : [];

  const fullById = new Map();
  const fullByPhone = new Map();
  fullContacts.forEach((contact) => {
    const { id, phone } = getContactMatchKey(contact);
    if (id) fullById.set(id, contact);
    if (phone) fullByPhone.set(phone, contact);
  });

  return searchRows.map((row) => {
    const { id, phone } = getContactMatchKey(row);
    const fullContact = (id && fullById.get(id)) || (phone && fullByPhone.get(phone));
    return mergeSearchRowWithFullContact(row, fullContact);
  });
};

export { enrichSearchResults };
