import { DEFAULT_AUTO_CLOSE_MS, TYPE_CONFIG } from './feedbackPopupConfig';

const NO_AUTO_CLOSE_TYPES = new Set(['loading', 'confirm']);

export const normalizeAutoCloseMs = (type, autoClose) => {
  if (autoClose === false || autoClose === 0 || autoClose === null) return false;
  if (NO_AUTO_CLOSE_TYPES.has(type)) return false;

  if (autoClose === undefined) {
    const fallback = TYPE_CONFIG[type]?.defaultAutoClose;
    return fallback === false || fallback == null ? false : DEFAULT_AUTO_CLOSE_MS;
  }

  return DEFAULT_AUTO_CLOSE_MS;
};

export const withAutoCloseMs = (item) => {
  if (!item) return item;
  const autoCloseMs = normalizeAutoCloseMs(item.type, item.autoClose);
  return autoCloseMs ? { ...item, autoCloseMs } : item;
};
