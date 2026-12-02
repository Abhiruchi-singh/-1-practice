/** Canonical delivery states for outbound WhatsApp messages. */
export const MESSAGE_DELIVERY_STATUS = {
  SENDING: 'sending',
  SENT: 'sent',
  DELIVERED: 'delivered',
  READ: 'read',
  FAILED: 'failed',
};

const KNOWN_STATUSES = new Set(Object.values(MESSAGE_DELIVERY_STATUS));

/**
 * Normalize API / websocket payload fields into a delivery status string.
 * getWhatsappConversation returns `message_status` (sent, delivered, read, failed).
 */
export function normalizeMessageDeliveryStatus(raw) {
  if (raw == null || raw === '') return MESSAGE_DELIVERY_STATUS.SENT;

  const value = String(raw).trim().toLowerCase();

  if (value === 'accepted') return MESSAGE_DELIVERY_STATUS.DELIVERED;
  if (value === 'pending' || value === 'queued' || value === 'processing') {
    return MESSAGE_DELIVERY_STATUS.SENDING;
  }
  if (KNOWN_STATUSES.has(value)) return value;

  return MESSAGE_DELIVERY_STATUS.SENT;
}

/** Read delivery status from a conversation message row. */
export function resolveMessageDeliveryStatus(msg) {
  const raw =
    msg?.message_status ??
    msg?.messageStatus ??
    msg?.status ??
    msg?.delivery_status ??
    msg?.deliveryStatus;

  return normalizeMessageDeliveryStatus(raw);
}

export function getMessageStatusLabel(status) {
  const normalized = normalizeMessageDeliveryStatus(status);

  switch (normalized) {
    case MESSAGE_DELIVERY_STATUS.SENDING:
      return 'Sending…';
    case MESSAGE_DELIVERY_STATUS.SENT:
      return 'Sent';
    case MESSAGE_DELIVERY_STATUS.DELIVERED:
      return 'Delivered';
    case MESSAGE_DELIVERY_STATUS.READ:
      return 'Read';
    case MESSAGE_DELIVERY_STATUS.FAILED:
      return 'Not delivered';
    default:
      return 'Sent';
  }
}
