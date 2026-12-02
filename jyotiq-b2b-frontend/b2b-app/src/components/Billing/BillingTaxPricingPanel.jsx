import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { formatTaxLineValue } from '../../utils/pricingTaxDisplay.js';

const TaxLine = ({ label, value, accent = false, tone = 'default' }) => (
  <div className="flex items-center justify-between gap-3 text-[11px]">
    <span className={tone === 'brand' ? 'text-[#667781]' : 'text-[#8696a0]'}>{label}</span>
    <span
      className={`shrink-0 tabular-nums font-semibold ${
        accent ? 'text-emerald-600' : tone === 'brand' ? 'text-[#111b21]' : 'text-[#3b4a54]'
      }`}
    >
      {value}
    </span>
  </div>
);

const BillingTaxPricingPanel = ({
  pricing,
  originalPriceLabel = 'Price',
  className = '',
  collapsible = false,
  defaultExpanded = false,
  totalLabel = 'Total',
  inclGstLabel = 'incl. GST',
  priceBreakdownLabel = 'Price breakdown',
  tone = 'default',
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);

  if (!pricing) return null;

  const isBrand = tone === 'brand';
  const taxLabel = pricing.taxName || 'GST';
  const parsedTax = Number.parseFloat(pricing.taxPercentage);
  const taxPct = Number.isFinite(parsedTax)
    ? ` (${parsedTax}%)`
    : '';
  const parsedDiscount = Number.parseFloat(pricing.discountValue);
  const discountLabel =
    pricing.discountType === 'PERCENTAGE' && Number.isFinite(parsedDiscount)
      ? `Discount (${parsedDiscount}%)`
      : 'Discount';
  const showOriginalPrice =
    pricing.originalPrice != null &&
    String(pricing.originalPrice) !== String(pricing.subtotal);
  const totalValue = formatTaxLineValue(pricing, 'totalAmount');

  if (collapsible && !expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        className={`group flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-all ${
          isBrand
            ? 'border-[#bfdbfe] bg-white/80 hover:bg-white hover:border-[#93c5fd]'
            : 'border-[#e9edef] bg-[#f8fafc] hover:border-[#bfdbfe] hover:bg-[#eff6ff]/60'
        } ${className}`}
      >
        <span className="text-[10px] font-medium text-[#667781]">{totalLabel} · {inclGstLabel}</span>
        <span className="flex items-center gap-1">
          <span className="text-[13px] font-bold tabular-nums text-[#1d4ed8]">{totalValue}</span>
          <ChevronDown size={13} className="text-[#8696a0] transition-transform group-hover:translate-y-0.5" />
        </span>
      </button>
    );
  }

  return (
    <div
      className={`overflow-hidden rounded-lg border ${
        isBrand
          ? 'border-[#bfdbfe] bg-white/90'
          : 'border-[#e9edef] bg-[#f8fafc]'
      } ${className}`}
    >
      {collapsible ? (
        <button
          type="button"
          onClick={() => setExpanded(false)}
          className="flex w-full items-center justify-between border-b border-[#f0f2f5] px-3 py-2 text-left hover:bg-[#f8fafc]"
        >
          <span className="text-[9px] font-bold uppercase tracking-widest text-[#8696a0]">
            {priceBreakdownLabel}
          </span>
          <ChevronDown size={13} className="rotate-180 text-[#8696a0]" />
        </button>
      ) : null}

      <div className="space-y-1.5 px-3 py-2.5">
        {showOriginalPrice ? (
          <TaxLine
            label={originalPriceLabel}
            value={formatTaxLineValue(pricing, 'originalPrice')}
            tone={tone}
          />
        ) : null}
        {pricing.discountAmount ? (
          <TaxLine
            label={discountLabel}
            value={`−${formatTaxLineValue(pricing, 'discountAmount')}`}
            accent
            tone={tone}
          />
        ) : null}
        <TaxLine label="Subtotal" value={formatTaxLineValue(pricing, 'subtotal')} tone={tone} />
        <TaxLine
          label={`${taxLabel}${taxPct}`}
          value={formatTaxLineValue(pricing, 'taxAmount')}
          tone={tone}
        />
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-[#dbeafe] bg-[#eff6ff] px-3 py-2">
        <span className="text-[9px] font-bold uppercase tracking-widest text-[#1e40af]">
          {totalLabel}
        </span>
        <span className="text-[14px] font-black tabular-nums text-[#1d4ed8]">{totalValue}</span>
      </div>
    </div>
  );
};

export default BillingTaxPricingPanel;
