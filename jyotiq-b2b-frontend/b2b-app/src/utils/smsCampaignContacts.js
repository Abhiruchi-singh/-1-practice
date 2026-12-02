/** @typedef {{ contact_name: string, contact_number: string, member_id?: string }} SmsCampaignContact */

export function getContactPhoneDigits(contact) {
  return String(
    contact?.contact_number ?? contact?.mobile ?? contact?.phone ?? contact?.contactNumber ?? '',
  ).replace(/\D/g, '');
}

export function contactHasPhone(contact) {
  return getContactPhoneDigits(contact).length >= 10;
}

/**
 * @param {Record<string, unknown>} contact
 * @returns {SmsCampaignContact | null}
 */
export function mapContactToSmsRecipient(contact) {
  if (!contact || typeof contact !== 'object') return null;

  const contact_number = getContactPhoneDigits(contact);
  if (contact_number.length < 10) return null;

  const contact_name =
    String(
      contact.contact_name ?? contact.fullName ?? contact.name ?? contact.contactName ?? '',
    ).trim() || `Contact ${contact_number.slice(-4)}`;

  const member_id = String(contact.id ?? contact.member_id ?? contact.memberId ?? contact_number);

  return { contact_name, contact_number, member_id };
}

export function parseContactsPagination(metadata, pageIndex, pageSize) {
  const p = metadata?.pagination || {};
  const totalItems = Number(p.totalItems) || 0;
  const currentPage = Number(p.currentPage) || pageIndex;
  const totalPages = totalItems > 0 ? Math.max(1, Math.ceil(totalItems / pageSize)) : 1;
  return { totalItems, currentPage, recordPerPage: pageSize, totalPages };
}

export function getSmsContactKey(contact) {
  return String(contact?.member_id ?? contact?.contact_number ?? '');
}
