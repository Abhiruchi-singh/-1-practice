import React, { useMemo } from 'react';
import { Check, Loader2, Sparkles } from 'lucide-react';
import { deriveUserSeatBilling } from '../../../utils/userSeatBilling.js';
import CapacityUpgradeActions from '../CapacityUpgradeActions.jsx';
import CapacityUpgradeTaxBreakdown from '../CapacityUpgradeTaxBreakdown.jsx';

const CapacityUpgradePlanStep = ({
  tx,
  recommendedPlan,
  catalogLoading,
  planPricingLoading = false,
  pricingAccess,
  onUpgrade,
  onSkip,
  processing,
  checkoutError,
}) => {
  const billing = useMemo(() => deriveUserSeatBilling(pricingAccess), [pricingAccess]);

  const usageLine =
    billing?.effectiveLimit != null
      ? tx('planUsageLine', {
          used: billing.currentUsage,
          limit: billing.effectiveLimit,
        })
      : null;

  return (
    <div className="space-y-4">
      {usageLine ? (
        <div className="rounded-xl border border-[#fecaca] bg-gradient-to-r from-[#fff1f2] to-[#fff7ed] px-3.5 py-2.5">
          <p className="text-[12px] font-bold text-[#9f1239]">{usageLine}</p>
          <p className="text-[11px] text-[#667781] mt-0.5">{tx('planUrgency')}</p>
        </div>
      ) : (
        <p className="text-[13px] text-[#667781] leading-relaxed">{tx('planHeroSub')}</p>
      )}

      {catalogLoading || planPricingLoading ? (
        <div className="flex items-center justify-center gap-2 py-8 text-[#667781]">
          <Loader2 size={18} className="animate-spin text-[#1d4ed8]" />
          <span className="text-[12px] font-medium">{tx('planLoading')}</span>
        </div>
      ) : recommendedPlan ? (
        <div className="relative overflow-hidden rounded-2xl border-2 border-[#1d4ed8] bg-gradient-to-br from-[#eff6ff] via-white to-[#f0fdf4] p-4 shadow-[0_12px_32px_-16px_rgba(29,78,216,0.45)]">
          <div className="absolute top-3 right-3">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#1d4ed8] px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-white shadow-sm">
              <Sparkles size={10} />
              {tx('planBestValue')}
            </span>
          </div>

          <p className="text-[10px] font-bold uppercase tracking-widest text-[#1d4ed8]">
            {tx('recommendedBadge')}
          </p>
          <h3 className="mt-1 text-[22px] font-black text-[#111b21] leading-none">
            {recommendedPlan.name}
          </h3>
          <p className="mt-2 flex items-baseline gap-1">
            <span className="text-[28px] font-black text-[#1d4ed8] tabular-nums leading-none">
              {recommendedPlan.displayTotal ?? recommendedPlan.price}
            </span>
            <span className="text-[13px] font-semibold text-[#667781]">{recommendedPlan.period}</span>
          </p>
          {recommendedPlan.taxPricing ? (
            <CapacityUpgradeTaxBreakdown
              pricing={recommendedPlan.taxPricing}
              theme="brand"
              title={tx('taxSummaryTitle')}
              compact
            />
          ) : null}

          {recommendedPlan.features?.length > 0 && (
            <ul className="mt-3 space-y-1.5 border-t border-[#dbeafe]/80 pt-3">
              {recommendedPlan.features.slice(0, 4).map((feature) => (
                <li key={feature} className="flex items-start gap-2 text-[11px] text-[#3b4a54]">
                  <Check size={12} className="text-[#15803d] shrink-0 mt-0.5" />
                  {feature}
                </li>
              ))}
            </ul>
          )}

          <p className="mt-3 text-[11px] font-medium text-[#15803d]">{tx('planSocialProof')}</p>
        </div>
      ) : (
        <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] px-4 py-6 text-center">
          <p className="text-[12px] text-[#667781]">{tx('planUnavailable')}</p>
        </div>
      )}

      {checkoutError ? (
        <p className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-[11px] text-[#b91c1c]">
          {checkoutError}
        </p>
      ) : null}

      <CapacityUpgradeActions
        primaryLabel={tx('planPrimaryCta', { plan: recommendedPlan?.name ?? '' })}
        onPrimary={onUpgrade}
        primaryDisabled={!recommendedPlan}
        processing={processing}
        processingLabel={tx('processing')}
        secondaryLabel={tx('planSecondaryLink')}
        onSecondary={onSkip}
        variant="brand"
      />
    </div>
  );
};

export default CapacityUpgradePlanStep;
