/** Max contacts Voice Agent accepts per followup job. */
export const AI_CALLING_MAX_CONTACTS = Infinity;

/**
 * Normalize phone for de-dupe only (Voice Agent still receives original phone string).
 * @param {string} phone
 */
function phoneDedupeKey(phone) {
  const digits = String(phone).replace(/\D/g, '');
  return digits || String(phone).trim();
}

/**
 * Map filtered GrovIT WhatsApp log rows → Voice Agent contact payloads.
 * Contract: mobile→phone, contact_name→name, row id→externalId.
 * Falls back to contact/phone when mobile is absent (common on WA logs).
 * De-dupes by phone digits so the same number is not dialed twice.
 *
 * @param {unknown[]} logs
 * @returns {{
 *   contacts: Array<{ phone: string, name?: string, externalId?: string }>,
 *   totalAvailable: number,
 *   truncated: boolean,
 *   skippedNoPhone: number,
 *   skippedDuplicate: number,
 * }}
 */
export function mapCampaignLogsToCallContacts(logs = []) {
  const rows = Array.isArray(logs) ? logs : [];
  const contacts = [];
  const seenPhones = new Set();
  let skippedNoPhone = 0;
  let skippedDuplicate = 0;

  for (const log of rows) {
    if (!log || typeof log !== 'object') continue;

    const phoneRaw = log.mobile ?? log.contact ?? log.phone ?? '';
    const phone = String(phoneRaw ?? '').trim();
    if (!phone) {
      skippedNoPhone += 1;
      continue;
    }

    const dedupeKey = phoneDedupeKey(phone);
    if (seenPhones.has(dedupeKey)) {
      skippedDuplicate += 1;
      continue;
    }
    seenPhones.add(dedupeKey);

    /** @type {{ phone: string, name?: string, externalId?: string }} */
    const contact = { phone };

    const name = log.contact_name ?? log.name;
    if (name != null && String(name).trim()) {
      contact.name = String(name).trim();
    }

    if (log.id != null && String(log.id).trim() !== '') {
      contact.externalId = String(log.id);
    }

    contacts.push(contact);
  }

  const totalAvailable = contacts.length;

  return {
    contacts,
    totalAvailable,
    truncated: false,
    skippedNoPhone,
    skippedDuplicate,
  };
}
