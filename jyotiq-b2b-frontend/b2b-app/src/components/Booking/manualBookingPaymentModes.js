import { Banknote, QrCode, CreditCard, Wifi } from 'lucide-react';

/** Backend payment-mode values used in the UI (ONLINE is not offered). */
export const PAYMENT_MODE = Object.freeze({
  CASH: 'CASH',
  QR: 'QR',
  CREDIT_CARD: 'CREDIT_CARD',
  PAYMENT_GATEWAY: 'PAYMENT_GATEWAY',
});

/** Fallback credit-card surcharge when previewOrderSummary has no paymentFeeConfig. */
export const CREDIT_CARD_FEE_RATE = 0.05;

/**
 * Shared payment-mode options for past booking panel + collect-payment modal.
 * `id` is sent to the API as `mode` / `paymentMethod`.
 */
export const MANUAL_BOOKING_PAYMENT_MODE_OPTIONS = [
  { id: PAYMENT_MODE.CASH, labelKey: 'booking.paymentTabCash', icon: Banknote },
  {
    id: PAYMENT_MODE.QR,
    labelKey: 'booking.paymentTabQr',
    labelKeyBr: 'booking.paymentTabPix',
    icon: QrCode,
  },
  {
    id: PAYMENT_MODE.PAYMENT_GATEWAY,
    labelKey: 'booking.paymentTabOnline',
    icon: Wifi,
  },
  { id: PAYMENT_MODE.CREDIT_CARD, labelKey: 'booking.paymentTabCard', icon: CreditCard },
];

/** Percent from paymentFeeConfig.feeValue (PERCENTAGE), else null. */
export function resolveCreditCardFeePercent(paymentFeeConfig) {
  const feeValue = Number(paymentFeeConfig?.feeValue);
  if (!Number.isFinite(feeValue)) return null;
  const feeType = String(paymentFeeConfig?.feeType || 'PERCENTAGE').toUpperCase();
  return feeType === 'PERCENTAGE' ? feeValue : null;
}

/** Label like "Credit card fee - 6%" from API feeValue (falls back to 5). */
export function formatCreditCardFeeLabel(template, paymentFeeConfig) {
  const percent = resolveCreditCardFeePercent(paymentFeeConfig);
  const display = percent != null ? percent : CREDIT_CARD_FEE_RATE * 100;
  return String(template || '').replace('{{percent}}', String(display));
}

/**
 * Build credit-card fee breakdown.
 * Prefer base + inclusive total from API; fall back to deriving base from fee rate.
 */
export function resolveCreditCardFeeBreakdown(baseAmount, totalWithFee, feeRate = CREDIT_CARD_FEE_RATE) {
  const total = Number(totalWithFee);
  const safeTotal = Number.isFinite(total) && total > 0 ? total : 0;
  const parsedBase = Number(baseAmount);
  const rate = Number(feeRate);
  const safeRate = Number.isFinite(rate) && rate > 0 ? rate : CREDIT_CARD_FEE_RATE;
  // Number(null) === 0 — treat null/undefined/invalid as missing so we can derive from total.
  const hasBase = baseAmount != null && baseAmount !== '' && Number.isFinite(parsedBase) && parsedBase >= 0;
  const base = hasBase
    ? parsedBase
    : (safeTotal > 0 ? safeTotal / (1 + safeRate) : 0);
  const fee = Math.max(0, safeTotal - base);
  return { base, fee, total: safeTotal };
}
