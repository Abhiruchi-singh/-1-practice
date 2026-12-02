import { formatCampaignMemberMobile, resolveContactCountryCode } from '../../../constants/countryCodes';
import { isWhatsappGroupContact } from '../../../utils/whatsappInboxContact';
import userAssignmentService from '../../../services/userAssignmentService';

const parseContactTags = (tags) => {
    if (Array.isArray(tags)) return tags;
    if (typeof tags !== 'string' || !tags.trim()) return [];
    try {
        const parsed = JSON.parse(tags);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return tags.split(',').map((t) => t.trim()).filter(Boolean);
    }
};

const normalizePrmotoContact = (contact) => {
    const id = contact?.id ?? contact?.contact_id;
    const mobile = String(contact?.contact_number ?? contact?.mobile ?? '').trim();
    return {
        ...contact,
        id,
        name: (contact?.contact_name || contact?.name || mobile || 'Unnamed').trim(),
        mobile,
        contact_number: mobile,
        country_code: resolveContactCountryCode(contact),
        email: contact?.contact_email ?? contact?.email ?? '',
        gender: contact?.gender ?? null,
        tags: parseContactTags(contact?.tags),
        last_conversation: contact?.last_conversation ?? '',
        unread_count: Number(contact?.unread_count) || 0,
        assigned_user: contact?.assigned_user ?? 'NA',
        timestamp: contact?.update ?? contact?.indate ?? null,
        status: contact?.status ?? 'Y',
        is_group: isWhatsappGroupContact(contact),
    };
};

const resolveWhatsappContactRef = (chat, contactPool = []) => {
    if (!chat) return '';
    const memberId = chat.user_id ?? chat.id;
    const fullContact = contactPool.find(
        (c) => memberId != null && String(c.id ?? c.member_id) === String(memberId),
    );
    return formatCampaignMemberMobile(fullContact || chat);
};

const mapContactToSelectedClient = (contact) => ({
    user_id: contact.id,
    mobile_no: contact.contact_number ?? contact.mobile,
    contact_number: contact.contact_number ?? contact.mobile,
    country_code: resolveContactCountryCode(contact),
    name: contact.name,
    email: contact.email,
    gender: contact.gender,
});

/** Stable keys for assignment map: contact id + normalized phone */
const getContactAssignmentKeys = (contact) => {
    const keys = [];
    if (contact?.id != null) keys.push(String(contact.id));
    const phone = userAssignmentService.normalizeClientNumberValue(
        contact?.mobile ?? contact?.mobile_no ?? contact?.contact_number,
    );
    if (phone) {
        keys.push(phone);
        if (phone.length > 10) keys.push(phone.slice(-10));
    }
    return keys;
};

const lookupAssignment = (chat, assignmentMap) => {
    if (!chat || !assignmentMap) return null;
    const keys = getContactAssignmentKeys({
        id: chat.id,
        mobile: chat.mobile,
        mobile_no: chat.mobile,
    });
    for (const key of keys) {
        if (assignmentMap[key]) return assignmentMap[key];
    }
    return null;
};

const getConversationSnippet = (text, t) => {
    if (!text) return t ? t('clientChat.noMessagesSnippet') : 'No messages yet';
    if (typeof text !== 'string') return String(text);
    if (text.startsWith('http')) return t ? t('clientChat.snippetAttachment') : 'Attachment';
    if (text === 'review_request') return t ? t('clientChat.snippetReviewRequest') : 'Review request';
    return text.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
};

const normalizeContactPhone = (value) => String(value ?? '').replace(/\D/g, '');

const phonesMatchForContact = (a, b) => {
    const na = normalizeContactPhone(a);
    const nb = normalizeContactPhone(b);
    if (!na || !nb) return false;
    if (na === nb) return true;
    if (na.length >= 10 && nb.length >= 10) return na.slice(-10) === nb.slice(-10);
    return false;
};

/** Find an inbox contact by CRM id and/or WhatsApp phone number. */
const findContactByPhoneOrId = (contacts, { contactId, phone } = {}) => {
    if (!Array.isArray(contacts) || contacts.length === 0) return null;
    if (contactId != null) {
        const byId = contacts.find((c) => String(c.id) === String(contactId));
        if (byId) return byId;
    }
    if (phone) {
        return contacts.find((c) => phonesMatchForContact(c.mobile || c.contact_number, phone)) ?? null;
    }
    return null;
};

const formatContactTime = (timestamp) => {
    if (!timestamp) return '';
    try {
        const date = new Date(timestamp);
        if (Number.isNaN(date.getTime())) return '';
        const now = new Date();
        if (date.toDateString() === now.toDateString()) {
            return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }
        return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    } catch {
        return '';
    }
};

export {
    parseContactTags,
    normalizePrmotoContact,
    resolveWhatsappContactRef,
    mapContactToSelectedClient,
    getContactAssignmentKeys,
    lookupAssignment,
    getConversationSnippet,
    formatContactTime,
    normalizeContactPhone,
    phonesMatchForContact,
    findContactByPhoneOrId,
};

