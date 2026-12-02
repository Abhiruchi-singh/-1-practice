import { sanitizeDigits } from '../../../constants/countryCodes';

/** Applied to every contact uploaded from Get New Contacts search results. */
export const GET_NEW_CONTACTS_BULK_TAG = 'Professional services';

/**
 * Maps a discovered place row to the bulk upload contact shape used by
 * marketingService.uploadBulkContact (same contract as All Contacts bulk upload).
 */
export const placeToBulkContact = (place, { entity = '', source = 'get_new_contacts' } = {}) => {
  const contactNumber = sanitizeDigits(place.contactNumber);
  const countryCode = sanitizeDigits(place.countryCode) || '91';

  if (!contactNumber) return null;

  const tags = ['discovered', GET_NEW_CONTACTS_BULK_TAG];
  const trimmedEntity = String(entity || '').trim();
  if (trimmedEntity) tags.push(trimmedEntity);

  const contact = {
    contactName: String(place.name || 'Unnamed').trim() || 'Unnamed',
    contactNumber,
    countryCode,
    contactEmail: '',
    gender: 'Other',
    tags,
    source,
    optIn: 1,
  };

  if (place.address?.trim()) {
    contact.city = place.address.trim().slice(0, 120);
  }

  return contact;
};

export const placesToBulkContacts = (places, options = {}) =>
  (Array.isArray(places) ? places : [])
    .map((place) => placeToBulkContact(place, options))
    .filter(Boolean);

export const getAddablePlaces = (places) =>
  (Array.isArray(places) ? places : []).filter((place) => place.canAddToContacts);
