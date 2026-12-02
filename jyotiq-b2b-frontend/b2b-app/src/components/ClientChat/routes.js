/** Client Chat module — canonical routes and nav page ids */

export const CLIENT_CHAT_PATH = '/dashboard/client-chat';
export const LEGACY_CLIENT_CHAT_PATH = '/dashboard/customer-management';

export const CLIENT_CHAT_TABS = {
    customers: 'customers',
    bookings: 'bookings',
    delegation: 'delegation',
};

/** @param {'customers'|'bookings'|'delegation'|null|undefined} tab */
export const buildClientChatUrl = (tab) => {
    if (!tab || tab === CLIENT_CHAT_TABS.customers) return CLIENT_CHAT_PATH;
    return `${CLIENT_CHAT_PATH}?tab=${tab}`;
};

/**
 * Deep-link into a specific WhatsApp conversation on Client Chat.
 * @param {{ contact?: string, contactId?: string|number, name?: string, tab?: string }} opts
 */
export const buildClientChatOpenUrl = ({ contact, contactId, name, tab } = {}) => {
    const params = new URLSearchParams();
    if (tab && tab !== CLIENT_CHAT_TABS.customers) params.set('tab', tab);
    if (contactId != null && String(contactId).trim()) {
        params.set('contactId', String(contactId).trim());
    }
    const digits = String(contact ?? '').replace(/\D/g, '');
    if (digits) params.set('contact', digits);
    if (name && String(name).trim()) params.set('name', String(name).trim());
    const qs = params.toString();
    return qs ? `${CLIENT_CHAT_PATH}?${qs}` : CLIENT_CHAT_PATH;
};

export const CLIENT_CHAT_NAV = {
    clients: 'client-chat-clients',
    bookings: 'client-chat-bookings',
    delegations: 'client-chat-delegations',
};

/** @param {string|null} tab */
export const resolveClientChatNavPage = (tab) => {
    if (tab === CLIENT_CHAT_TABS.bookings) return CLIENT_CHAT_NAV.bookings;
    if (tab === CLIENT_CHAT_TABS.delegation) return CLIENT_CHAT_NAV.delegations;
    return CLIENT_CHAT_NAV.clients;
};

/** Legacy nav ids → still resolve for old bookmarks in sidebar state */
export const LEGACY_NAV_TO_CLIENT_CHAT = {
    'customer-management-clients': CLIENT_CHAT_NAV.clients,
    'customer-management-bookings': CLIENT_CHAT_NAV.bookings,
    'customer-management-delegations': CLIENT_CHAT_NAV.delegations,
};
