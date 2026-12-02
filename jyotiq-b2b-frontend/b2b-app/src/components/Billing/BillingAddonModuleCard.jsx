import React from 'react';
import { Check, Layers, Loader2, Plus } from 'lucide-react';
import { Button } from '../ui';
import BillingTaxPricingPanel from './BillingTaxPricingPanel.jsx';
import { formatTaxLineValue } from '../../utils/pricingTaxDisplay.js';
import { formatMoney } from '../../utils/billingDisplay.js';
import { upgradeTheme } from './billingUpgradeTheme.js';

const BillingAddonModuleCard = ({
  mod,
  processing,
  onBuy,
  addModuleLabel,
  addonPriceLabel,
  moreFeaturesLabel,
  inclGstLabel = 'incl. GST',
  totalLabel = 'Total',
  priceBreakdownLabel = 'Price breakdown',
}) => {
  const features = mod.features ?? [];
  const visibleFeatures = features.slice(0, 3);
  const hiddenFeatureCount = Math.max(0, features.length - visibleFeatures.length);

  const displayTotal = mod.taxPricing
    ? formatTaxLineValue(mod.taxPricing, 'totalAmount')
    : formatMoney(mod.totalAmount ?? mod.addonPrice, mod.currencyCode ?? 'INR');

  return (
    <article className={upgradeTheme.addonCard}>
      <div className="flex items-start gap-2.5">
        <div className={upgradeTheme.addonIcon}>
          <Layers size={15} className="text-[#1d4ed8]" strokeWidth={2} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-[13px] font-bold leading-tight text-[#111b21] line-clamp-2">
              {mod.moduleName}
            </h4>
            <div className="shrink-0 text-right">
              <p className="text-[14px] font-black tabular-nums leading-none text-[#1d4ed8]">
                {displayTotal}
              </p>
              <p className="mt-0.5 text-[9px] font-medium text-[#8696a0]">{inclGstLabel}</p>
            </div>
          </div>
          {mod.description ? (
            <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-[#667781]">
              {mod.description}
            </p>
          ) : null}
        </div>
      </div>

      {visibleFeatures.length > 0 ? (
        <ul className="mt-2.5 flex flex-wrap gap-1">
          {visibleFeatures.map((feature) => (
            <li
              key={feature.id}
              className="inline-flex max-w-full items-center gap-1 rounded-md border border-[#f0f2f5] bg-[#f8fafc] px-1.5 py-0.5 text-[9px] font-medium text-[#3b4a54]"
            >
              <Check size={8} className="shrink-0 text-[#1d4ed8]" strokeWidth={3} />
              <span className="truncate">{feature.featureName}</span>
            </li>
          ))}
          {hiddenFeatureCount > 0 ? (
            <li className="inline-flex items-center rounded-md bg-[#eff6ff] px-1.5 py-0.5 text-[9px] font-semibold text-[#1e40af]">
              +{hiddenFeatureCount} {moreFeaturesLabel}
            </li>
          ) : null}
        </ul>
      ) : null}

      <div className="mt-auto space-y-2 pt-3">
        {mod.taxPricing ? (
          <BillingTaxPricingPanel
            pricing={mod.taxPricing}
            originalPriceLabel={addonPriceLabel}
            collapsible
            totalLabel={totalLabel}
            inclGstLabel={inclGstLabel}
            priceBreakdownLabel={priceBreakdownLabel}
            className="w-full"
          />
        ) : null}
        <Button
          variant="secondary"
          size="sm"
          className="h-8 w-full text-[11px]"
          disabled={processing}
          onClick={() => onBuy(mod)}
        >
          {processing ? (
            <Loader2 size={13} className="animate-spin" />
          ) : (
            <>
              <Plus size={13} />
              {addModuleLabel}
            </>
          )}
        </Button>
      </div>
    </article>
  );
};

export default BillingAddonModuleCard;
