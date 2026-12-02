import { ShoppingCart, CheckCircle2, Layers } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';

export const QR_TYPE_CONFIG = {
  CATALOG: {
    icon: ShoppingCart,
    labelKey: 'whatsappQrCodes.typeCatalog',
    badge: 'bg-[#dbeafe] text-[#1e40af] border-[#bfdbfe]',
    accent: 'brand',
  },
  WHATSAPP: {
    icon: FaWhatsapp,
    labelKey: 'whatsappQrCodes.typeWhatsapp',
    badge: 'bg-[#dcfce7] text-[#166534] border-[#bbf7d0]',
    accent: 'teal',
  },
};

export const QR_STATUS_CONFIG = {
  ACTIVE: {
    icon: CheckCircle2,
    badge: 'bg-[#dcfce7] text-[#166534] border-[#bbf7d0]',
  },
  INACTIVE: {
    badge: 'bg-[#f0f2f5] text-[#667781] border-[#e9edef]',
  },
};

export const QR_VALIDITY_STATUS_CONFIG = {
  VALID: {
    labelKey: 'whatsappQrCodes.validityValid',
    badge: 'bg-[#dcfce7] text-[#166534] border-[#bbf7d0]',
  },
  EXPIRED: {
    labelKey: 'whatsappQrCodes.validityExpired',
    badge: 'bg-[#fee2e2] text-[#b91c1c] border-[#fecaca]',
  },
  UPCOMING: {
    labelKey: 'whatsappQrCodes.validityUpcoming',
    badge: 'bg-[#dbeafe] text-[#1e40af] border-[#bfdbfe]',
  },
};

export function getQrTypeConfig(type) {
  return QR_TYPE_CONFIG[String(type || '').toUpperCase()] || {
    icon: Layers,
    labelKey: null,
    badge: 'bg-[#f0f2f5] text-[#667781] border-[#e9edef]',
    accent: 'sky',
  };
}

export function getQrStatusConfig(status) {
  const key = String(status || '').toUpperCase();
  return QR_STATUS_CONFIG[key] || QR_STATUS_CONFIG.INACTIVE;
}

export function getQrValidityStatusConfig(status) {
  const key = String(status || '').toUpperCase();
  return QR_VALIDITY_STATUS_CONFIG[key] || {
    labelKey: null,
    badge: 'bg-[#f0f2f5] text-[#667781] border-[#e9edef]',
  };
}

export function normalizeWhatsappNumber(value) {
  return String(value || '').replace(/\D/g, '');
}

export function formatQrDate(value, locale = 'en-US') {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatQrDateShort(value, locale = 'en-US') {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function pad2(value) {
  return String(value).padStart(2, '0');
}

/** Converts Date, ISO string, or datetime-local value to API format `yyyy-MM-dd HH:mm:ss`. */
export function toApiDateTime(value) {
  if (!value) return '';

  const raw = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(raw)) return raw;

  const date = value instanceof Date ? value : new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;

  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

/** Converts Date or ISO string to `datetime-local` input value. */
export function toDatetimeLocalValue(value) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

/** Default QR validity: current hour through 24 hours later. */
export function defaultQrValidityRange() {
  const start = new Date();
  start.setMinutes(0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return {
    startDateTime: toDatetimeLocalValue(start),
    endDateTime: toDatetimeLocalValue(end),
  };
}
