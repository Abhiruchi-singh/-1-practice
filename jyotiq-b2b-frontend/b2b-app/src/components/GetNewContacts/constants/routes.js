/** Canonical dashboard path for the Get New Contacts page. */
export const GET_NEW_CONTACTS_PATH = '/dashboard/get-new-contacts';

export const isGetNewContactsPath = (pathname = '') =>
  pathname.includes(GET_NEW_CONTACTS_PATH);
