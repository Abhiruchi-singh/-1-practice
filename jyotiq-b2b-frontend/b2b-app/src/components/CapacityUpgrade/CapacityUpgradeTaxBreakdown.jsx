import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { formatTaxLineValue } from '../../utils/pricingTaxDisplay.js';

const LineRow = ({ label, value, highlight = false }) => (
  <div className="flex items-center justify-between gap-3 text-[11px]">
    <span className={highlight ? 'font-semibold text-[#3b4a54]' : 'text-[#667781]'}>{label}</span>
    <span
      className={`tabular-nums shrink-0 ${
        highlight ? 'text-[14px] font-black text-[#111b21]' : 'font-semibold text-[#111b21]'
      }`}
    >
      {value}
    </span>
  </div>
);

/**
 * Purchase summary with GST / tax lines (plan, quota pack, or per-seat).
 */
const CapacityUpgradeTaxBreakdown = ({
  pricing,
  theme = 'brand',
  title,
  footnote,
  compact = false,
  originalPriceLabel = 'Plan price',
}) => {
  if (!pricing) return null;

  const totalBg =
    theme === 'quota'
      ? 'bg-violet-50 border-violet-100'
      : theme === 'overage'
        ? 'bg-slate-50 border-slate-200'
        : 'bg-[#eff6ff] border-[#bfdbfe]';

  const totalText =
    theme === 'quota' ? 'text-violet-800' : theme === 'overage' ? 'text-slate-800' : 'text-[#1d4ed8]';

  const taxLabel = pricing.taxName || 'Tax';
  const taxPct = pricing.taxPercentage
    ? ` (${Number.parseFloat(pricing.taxPercentage)}%)`
    : '';

  return (
    <div className={compact ? '' : 'mt-3'}>
      {title ? (
        <p className="text-[10px] font-bold uppercase tracking-widest text-[#8696a0] mb-2">{title}</p>
      ) : null}

      <div className="rounded-xl border border-[#e9edef] bg-white overflow-hidden">
        <div className={`space-y-2 ${compact ? 'px-3 py-2.5' : 'px-3.5 py-3'}`}>
          {pricing.originalPrice != null &&
          String(pricing.originalPrice) !== String(pricing.subtotal) ? (
            <LineRow
              label={originalPriceLabel}
              value={formatTaxLineValue(pricing, 'originalPrice')}
            />
          ) : null}

          {pricing.discountAmount ? (
            <LineRow
              label="Discount"
              value={`−${formatTaxLineValue(pricing, 'discountAmount')}`}
            />
          ) : null}

          <LineRow label="Subtotal" value={formatTaxLineValue(pricing, 'subtotal')} />

          <LineRow
            label={`${taxLabel}${taxPct}`}
            value={formatTaxLineValue(pricing, 'taxAmount')}
          />
        </div>

        <div className={`flex items-center justify-between gap-3 border-t px-3.5 py-2.5 ${totalBg}`}>
          <span className={`text-[10px] font-bold uppercase tracking-wide ${totalText}`}>
            Total payable
          </span>
          <span className={`text-[16px] font-black tabular-nums ${totalText}`}>
            {formatTaxLineValue(pricing, 'totalAmount')}
          </span>
        </div>
      </div>

      {footnote || pricing.isEstimated ? (
        <p className="mt-2 flex items-start gap-1 text-[10px] text-[#8696a0] leading-relaxed">
          <ShieldCheck size={10} className="shrink-0 mt-0.5" />
          <span>
            {footnote ||
              'GST split estimated from total seat fee (API provides total overage cost only).'}
          </span>
        </p>
      ) : null}
    </div>
  );
};

export default CapacityUpgradeTaxBreakdown;
