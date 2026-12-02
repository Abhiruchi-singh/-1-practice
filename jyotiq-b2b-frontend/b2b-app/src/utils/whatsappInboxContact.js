const TRUTHY = new Set(['1', 'true', 'y', 'yes']);

const isTruthyFlag = (value) => {
    if (value === true || value === 1) return true;
    if (value == null) return false;
    return TRUTHY.has(String(value).trim().toLowerCase());
};

/**
 * Detect WhatsApp group conversations from getContacts row shape.
 * Supports common API variants (@g.us ids, contact_type, is_group, etc.).
 */
export const isWhatsappGroupContact = (contact) => {
    if (!contact || typeof contact !== 'object') return false;

    if (
        isTruthyFlag(contact.is_group)
        || isTruthyFlag(contact.isGroup)
        || isTruthyFlag(contact.group_chat)
        || isTruthyFlag(contact.groupChat)
    ) {
        return true;
    }

    const type = String(
        contact.contact_type
        ?? contact.contactType
        ?? contact.chat_type
        ?? contact.chatType
        ?? contact.conversation_type
        ?? contact.conversationType
        ?? '',
    ).trim().toLowerCase();

    if (type === 'group' || type === 'groups') return true;

    const channel = String(contact.channel ?? '').trim().toLowerCase();
    if (channel === 'group' || channel === 'groups') return true;

    const phone = String(
        contact.contact_number
        ?? contact.contactNumber
        ?? contact.mobile
        ?? contact.mobile_no
        ?? '',
    ).trim().toLowerCase();

    if (phone.includes('@g.us')) return true;

    return false;
};

export const isUnreadContact = (contact) => Number(contact?.unread_count) > 0;

const assignmentKeysForContact = (contact) => {
    const keys = [];
    if (contact?.id != null) keys.push(String(contact.id));
    const phone = String(contact?.mobile ?? contact?.contact_number ?? contact?.mobile_no ?? '')
        .replace(/\D/g, '');
    if (phone) {
        keys.push(phone);
        if (phone.length > 10) keys.push(phone.slice(-10));
    }
    return keys;
};

/** Assigned to a team member (API field or live assignment map). */
export const isAssignedContact = (contact, assignments = {}) => {
    if (!contact) return false;

    const assignedUser = String(contact?.assigned_user ?? '').trim();
    if (assignedUser && assignedUser.toUpperCase() !== 'NA') return true;

    return assignmentKeysForContact(contact).some((key) => Boolean(assignments[key]));
};

/** @typedef {'all' | 'unread' | 'assigned' | 'groups' | 'campaigns'} InboxFilterId */

export const INBOX_FILTERS = [
    { id: 'all', labelKey: 'clientChat.filterAll' },
    { id: 'unread', labelKey: 'clientChat.filterUnread', countKey: 'unread' },
    { id: 'groups', labelKey: 'clientChat.filterGroups', countKey: 'groups' },
    { id: 'campaigns', labelKey: 'clientChat.filterCampaigns', countKey: 'campaigns' },
    { id: 'assigned', labelKey: 'clientChat.filterAssigned', countKey: 'assigned' },
];

/**
 * @param {InboxFilterId} inboxFilter
 * @param {{ assignments?: Record<string, unknown> }} [options]
 */
export const matchesInboxFilter = (contact, inboxFilter, options = {}) => {
    const { assignments = {} } = options;

    if (inboxFilter === 'unread') return isUnreadContact(contact);
    if (inboxFilter === 'groups') return isWhatsappGroupContact(contact);
    if (inboxFilter === 'assigned') return isAssignedContact(contact, assignments);
    return true;
};

export const countUnreadContacts = (contacts) =>
    contacts.filter(isUnreadContact).length;

export const countGroupContacts = (contacts) =>
    contacts.filter(isWhatsappGroupContact).length;

export const countAssignedContacts = (contacts, assignments = {}) =>
    contacts.filter((c) => isAssignedContact(c, assignments)).length;

export const buildInboxFilterCounts = (contacts, assignments = {}) => ({
    unread: countUnreadContacts(contacts),
    assigned: countAssignedContacts(contacts, assignments),
    groups: countGroupContacts(contacts),
});
