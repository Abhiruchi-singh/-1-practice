import { normalizeClientNumberValue } from '../services/userAssignmentService';
import {
    extractMessageContactRef,
    isIncomingWhatsappMessageEvent,
} from './whatsappWebSocketEvent';

const phonesMatch = (left, right) => {
    const a = normalizeClientNumberValue(left);
    const b = normalizeClientNumberValue(right);
    if (!a || !b) return false;
    if (a === b) return true;
    if (a.length >= 10 && b.length >= 10) {
        return a.slice(-10) === b.slice(-10);
    }
    return false;
};

const getContactPhone = (contact) =>
    normalizeClientNumberValue(contact?.mobile ?? contact?.contact_number ?? contact?.mobile_no);

const toTimestampMs = (value) => {
    if (value == null || value === '') return 0;
    const parsed = new Date(value).getTime();
    return Number.isNaN(parsed) ? 0 : parsed;
};

export const sortContactsByRecent = (contacts) =>
    [...contacts].sort((a, b) => toTimestampMs(b.timestamp) - toTimestampMs(a.timestamp));

const isViewingSameContact = (contactRef, activeContact) => {
    if (!contactRef || !activeContact) return false;
    const activePhone = normalizeClientNumberValue(
        activeContact.mobile_no ?? activeContact.contact_number ?? activeContact.mobile,
    );
    if (!activePhone) return false;
    return phonesMatch(contactRef, activePhone);
};

const resolveLastConversationPreview = (data) => {
    const body = typeof data?.messageBody === 'string' ? data.messageBody.trim() : '';
    if (body) return body;

    const messageType = String(data?.messageType || '').toLowerCase();
    if (!messageType || messageType === 'text') return '';

    const labels = {
        image: 'Photo',
        video: 'Video',
        audio: 'Audio',
        document: 'Document',
        sticker: 'Sticker',
        location: 'Location',
        contacts: 'Contact',
        template: 'Template',
    };
    return labels[messageType] || messageType.charAt(0).toUpperCase() + messageType.slice(1);
};

const resolveEventTimestamp = (data) => {
    if (data?.ts != null && !Number.isNaN(Number(data.ts))) {
        return new Date(Number(data.ts)).toISOString();
    }
    return new Date().toISOString();
};

const findContactIndex = (contacts, contactRef) =>
    contacts.findIndex((contact) => phonesMatch(getContactPhone(contact), contactRef));

/**
 * Instantly move the sender to the top and update preview, time, and unread badge.
 */
export const applyIncomingMessageToContacts = (contacts, data, { activeContact } = {}) => {
    if (!isIncomingWhatsappMessageEvent(data)) return contacts;

    const contactRef = extractMessageContactRef(data);
    if (!contactRef) return contacts;

    const preview = resolveLastConversationPreview(data);
    const eventTime = resolveEventTimestamp(data);
    const contactName = typeof data?.contactName === 'string' ? data.contactName.trim() : '';
    const isViewing = isViewingSameContact(contactRef, activeContact);
    const matchIndex = findContactIndex(contacts, contactRef);

    if (matchIndex >= 0) {
        const matched = contacts[matchIndex];
        const bumped = {
            ...matched,
            name: contactName || matched.name,
            last_conversation: preview || matched.last_conversation,
            timestamp: eventTime,
            unread_count: isViewing
                ? 0
                : (Number(matched.unread_count) || 0) + 1,
        };
        const rest = contacts.filter((_, index) => index !== matchIndex);
        return [bumped, ...rest];
    }

    const placeholder = {
        id: `pending-${contactRef}`,
        name: contactName || 'Customer',
        mobile: contactRef,
        contact_number: contactRef,
        last_conversation: preview || 'New message',
        timestamp: eventTime,
        unread_count: isViewing ? 0 : 1,
        assigned_user: 'NA',
        tags: [],
        status: 'Y',
    };

    return [placeholder, ...contacts];
};

/**
 * Keep optimistic ordering after API refresh when the server list is still catching up.
 */
export const mergeContactsOnRefresh = (previousContacts, apiContacts) => {
    if (!Array.isArray(apiContacts) || apiContacts.length === 0) {
        return sortContactsByRecent(previousContacts);
    }

    const previousByPhone = new Map();
    for (const contact of previousContacts) {
        const phone = getContactPhone(contact);
        if (phone) previousByPhone.set(phone, contact);
    }

    const merged = apiContacts.map((apiContact) => {
        const phone = getContactPhone(apiContact);
        const optimistic = phone ? previousByPhone.get(phone) : null;
        if (!optimistic) return apiContact;

        const optimisticTime = toTimestampMs(optimistic.timestamp);
        const apiTime = toTimestampMs(apiContact.timestamp);

        if (optimisticTime >= apiTime) {
            return {
                ...apiContact,
                name: optimistic.name || apiContact.name,
                last_conversation: optimistic.last_conversation || apiContact.last_conversation,
                timestamp: optimistic.timestamp || apiContact.timestamp,
                unread_count: Math.max(
                    Number(optimistic.unread_count) || 0,
                    Number(apiContact.unread_count) || 0,
                ),
            };
        }

        return apiContact;
    });

    const mergedPhones = new Set(
        merged.map((contact) => getContactPhone(contact)).filter(Boolean),
    );

    for (const [phone, optimistic] of previousByPhone) {
        if (mergedPhones.has(phone)) continue;
        if (String(optimistic.id || '').startsWith('pending-')) {
            merged.unshift(optimistic);
            mergedPhones.add(phone);
        }
    }

    return sortContactsByRecent(merged);
};
