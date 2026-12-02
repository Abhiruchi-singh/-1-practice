import React from 'react';
import { AlertCircle, Check, CheckCheck, Clock } from 'lucide-react';
import {
  MESSAGE_DELIVERY_STATUS,
  getMessageStatusLabel,
  normalizeMessageDeliveryStatus,
} from '../../../../utils/whatsappMessageStatus';

/**
 * WhatsApp-style delivery ticks for outbound messages.
 * sent → single gray | delivered → double gray | read → double blue | failed → red alert
 */
const MessageStatusTicks = ({ status, size = 12, className = '', variant = 'default' }) => {
  const normalized = normalizeMessageDeliveryStatus(status);
  const label = getMessageStatusLabel(normalized);
  const onMedia = variant === 'onMedia';

  const toneClass = (() => {
    if (normalized === MESSAGE_DELIVERY_STATUS.FAILED) return 'text-[#e53935]';
    if (normalized === MESSAGE_DELIVERY_STATUS.READ) return 'text-[#53bdeb]';
    if (onMedia) return 'text-white/90';
    return 'text-[#8696a0]';
  })();

  const iconProps = { size, strokeWidth: 2.5, className, 'aria-hidden': true };
  const wrap = (icon) => (
    <span className={`inline-flex ${toneClass}${normalized === MESSAGE_DELIVERY_STATUS.SENDING ? ' animate-pulse' : ''}`} title={label} aria-label={label}>
      {icon}
    </span>
  );

  switch (normalized) {
    case MESSAGE_DELIVERY_STATUS.SENDING:
      return wrap(<Clock {...iconProps} />);
    case MESSAGE_DELIVERY_STATUS.SENT:
      return wrap(<Check {...iconProps} />);
    case MESSAGE_DELIVERY_STATUS.DELIVERED:
      return wrap(<CheckCheck {...iconProps} />);
    case MESSAGE_DELIVERY_STATUS.READ:
      return wrap(<CheckCheck {...iconProps} />);
    case MESSAGE_DELIVERY_STATUS.FAILED:
      return wrap(<AlertCircle {...iconProps} />);
    default:
      return wrap(<Check {...iconProps} />);
  }
};

export default MessageStatusTicks;
