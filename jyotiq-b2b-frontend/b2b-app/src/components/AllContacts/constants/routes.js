/** Canonical dashboard path for the All Contacts page. */
export const ALL_CONTACTS_PATH = '/dashboard/allcontacts';

/** @deprecated Redirects to ALL_CONTACTS_PATH. */
export const LEGACY_AUDIENCE_PATH = '/dashboard/whatsapp/audience';

/** @deprecated Redirects to ALL_CONTACTS_PATH. */
export const LEGACY_WHATSAPP_ALLCONTACTS_PATH = '/dashboard/whatsapp/allcontacts';

export const isAllContactsPath = (pathname = '') =>
  pathname.includes(ALL_CONTACTS_PATH)
  || pathname.includes(LEGACY_AUDIENCE_PATH)
  || pathname.includes(LEGACY_WHATSAPP_ALLCONTACTS_PATH);
