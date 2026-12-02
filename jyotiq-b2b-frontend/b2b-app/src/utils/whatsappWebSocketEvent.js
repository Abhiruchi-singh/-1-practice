import { normalizeClientNumberValue } from '../services/userAssignmentService';
import { normalizeMessageDeliveryStatus } from './whatsappMessageStatus';

const HANDSHAKE_TYPES = new Set(['connected', 'subscribed']);
const IGNORED_TYPES = new Set(['message_status']);

const CONTACT_ALERT_COOLDOWN_MS = 4000;
const recentMessageAlerts = new Map();
const contactNameCache = new Map();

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

export const extractMessageContactRef = (data) => {
    if (!data || typeof data !== 'object') return null;

    const candidates = [
        data.waId,
        data.wa_id,
        data.contactWaId,
        data.contact_wa_id,
        data.contactNumber,
        data.contact_number,
        data.recipientId,
        data.phone,
        data.mobile,
    ];

    for (const candidate of candidates) {
        const normalized = normalizeClientNumberValue(candidate);
        if (normalized) return normalized;
    }
    return null;
};

const extractMessageId = (data) => {
    if (!data || typeof data !== 'object') return null;

    const candidates = [
        data.waMessageId,
        data.wa_message_id,
        data.messageId,
        data.message_id,
        data.wamid,
    ];

    for (const candidate of candidates) {
        if (candidate != null && candidate !== '') return String(candidate);
    }
    return null;
};

const pruneStaleEntries = (store, maxAgeMs) => {
    const now = Date.now();
    for (const [key, timestamp] of store) {
        if (now - timestamp > maxAgeMs) {
            store.delete(key);
        }
    }
};

const reserveMessageAlertSlot = (messageId) => {
    if (!messageId) return true;

    const now = Date.now();
    const lastSeen = recentMessageAlerts.get(messageId);
    if (lastSeen != null && now - lastSeen < CONTACT_ALERT_COOLDOWN_MS) {
        return false;
    }

    recentMessageAlerts.set(messageId, now);
    pruneStaleEntries(recentMessageAlerts, CONTACT_ALERT_COOLDOWN_MS * 4);
    return true;
};

const cacheContactName = (contactRef, name) => {
    if (!contactRef || !name) return;
    contactNameCache.set(contactRef, { name, at: Date.now() });
};

const readCachedContactName = (contactRef) => {
    const cached = contactNameCache.get(contactRef);
    if (!cached) return null;
    if (Date.now() - cached.at > CONTACT_ALERT_COOLDOWN_MS * 4) {
        contactNameCache.delete(contactRef);
        return null;
    }
    return cached.name;
};

const resolveContactName = (data, contactRef, contacts = []) => {
    const cachedName = readCachedContactName(contactRef);
    if (cachedName) return cachedName;

    const fromEvent = [data?.contactName, data?.contact_name]
        .find((value) => typeof value === 'string' && value.trim());

    if (fromEvent) {
        const name = fromEvent.trim();
        cacheContactName(contactRef, name);
        return name;
    }

    for (const contactRow of contacts) {
        const phone = contactRow?.mobile ?? contactRow?.contact_number ?? contactRow?.mobile_no;
        if (phonesMatch(phone, contactRef)) {
            const name = (contactRow?.name || contactRow?.contact_name || 'Customer').trim();
            cacheContactName(contactRef, name);
            return name;
        }
    }

    return 'Customer';
};

/**
 * GrovIT WS contract (observed):
 * - incoming_message → customer message (notify once)
 * - message_status   → sent/delivered/read updates (ignore for toast/sound)
 */
export const isIncomingWhatsappMessageEvent = (data) => {
    if (!data || typeof data !== 'object') return false;

    const type = String(data.type || '').toLowerCase();
    if (HANDSHAKE_TYPES.has(type) || IGNORED_TYPES.has(type)) return false;

    if (type === 'incoming_message') return true;

    if (data.fromMe === true || data.from_me === true || data.is_sent === true) return false;
    if (data.direction === 'out' || data.direction === 'outgoing') return false;

    return false;
};

const isViewingSameContact = (contactRef, activeContact) => {
    if (!contactRef || !activeContact) return false;

    const activePhone = normalizeClientNumberValue(
        activeContact.mobile_no ?? activeContact.contact_number ?? activeContact.mobile,
    );
    if (!activePhone) return false;

    return phonesMatch(contactRef, activePhone);
};

export const isMessageStatusWebSocketEvent = (data) =>
  data != null && String(data.type || '').toLowerCase() === 'message_status';

/** Patch payload for live tick updates (sent / delivered / read / failed). */
export const resolveMessageStatusUpdate = (data) => {
  if (!isMessageStatusWebSocketEvent(data)) return null;

  const messageId = extractMessageId(data);
  const recipientId =
    extractMessageContactRef(data) ?? normalizeClientNumberValue(data.recipientId);

  return {
    messageId,
    recipientId,
    status: normalizeMessageDeliveryStatus(data.status ?? data.message_status),
  };
};

export const resolveIncomingMessageNotification = (data, { activeContact, contacts = [] } = {}) => {
    if (!isIncomingWhatsappMessageEvent(data)) return null;

    const contactRef = extractMessageContactRef(data);
    if (!contactRef) return null;
    if (isViewingSameContact(contactRef, activeContact)) return null;

    const messageId = extractMessageId(data);
    if (!reserveMessageAlertSlot(messageId)) return null;

    const senderName = resolveContactName(data, contactRef, contacts);

    return {
        title: 'New message',
        message: `New message from ${senderName}`,
        contactRef,
        messageId,
        preview: typeof data?.messageBody === 'string' ? data.messageBody.trim() : null,
    };
};
