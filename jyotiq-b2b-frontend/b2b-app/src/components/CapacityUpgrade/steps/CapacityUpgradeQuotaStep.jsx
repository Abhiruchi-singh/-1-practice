import React, { useMemo, useState } from 'react';
import { Check, Loader2, Package, Sparkles, Users } from 'lucide-react';
import { formatServiceMoney } from '../../../utils/serviceAccessDisplay.js';
import CapacityUpgradeActions from '../CapacityUpgradeActions.jsx';
import CapacityUpgradeTaxBreakdown from '../CapacityUpgradeTaxBreakdown.jsx';

const CapacityUpgradeQuotaStep = ({
  tx,
  serviceCode,
  packages,
  recommendedPackage,
  loading,
  error,
  onRetry,
  onBuy,
  onSkip,
  onBack,
  processing,
  checkoutError,
}) => {
  const [selectedPricingId, setSelectedPricingId] = useState(null);

  const displayPackages = useMemo(() => {
    const list = packages.length > 0 ? packages : recommendedPackage ? [recommendedPackage] : [];
    if (list.length <= 3) return list;
    const recId = recommendedPackage?.pricingId;
    const picked = list.filter((p) => p.pricingId === recId);
    const rest = list.filter((p) => p.pricingId !== recId).slice(0, 2);
    return [...picked, ...rest].slice(0, 3);
  }, [packages, recommendedPackage]);

  const selected =
    displayPackages.find((p) => p.pricingId === selectedPricingId) ??
    recommendedPackage ??
    displayPackages[0] ??
    null;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-violet-100 bg-violet-50/80 px-3.5 py-2.5">
        <p className="text-[12px] font-bold text-violet-900">{tx('quotaHeroLine')}</p>
        <p className="text-[11px] text-violet-700/90 mt-0.5 leading-snug">{tx('quotaHeroSub')}</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-8 text-[#667781]">
          <Loader2 size={18} className="animate-spin text-violet-600" />
          <span className="text-[12px] font-medium">{tx('quotaLoading')}</span>
        </div>
      ) : error ? (
        <div className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3">
          <p className="text-[12px] text-[#b91c1c]">{error}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-2 text-[11px] font-bold text-violet-700 hover:underline"
            >
              {tx('retry')}
            </button>
          )}
        </div>
      ) : displayPackages.length === 0 ? (
        <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] px-4 py-6 text-center">
          <p className="text-[12px] text-[#667781]">{tx('quotaUnavailable')}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {displayPackages.map((pkg, index) => {
            const isSelected = selected?.pricingId === pkg.pricingId;
            const isFeatured = pkg.pricingId === recommendedPackage?.pricingId || index === 0;
            const priceLabel = formatServiceMoney(pkg.totalAmount, pkg.currencyCode);
            return (
              <button
                key={pkg.pricingId ?? pkg.addonId}
                type="button"
                onClick={() => setSelectedPricingId(pkg.pricingId)}
                className={`relative w-full text-left rounded-xl border px-3.5 py-3 transition-all ${
                  isSelected
                    ? 'border-violet-500 bg-violet-50 ring-2 ring-violet-200'
                    : 'border-[#e9edef] bg-white hover:border-violet-200'
                }`}
              >
                {isFeatured && (
                  <span className="absolute -top-2 left-3 inline-flex items-center gap-0.5 rounded-full bg-violet-600 px-2 py-px text-[8px] font-black uppercase tracking-wide text-white">
                    <Sparkles size={8} />
                    {tx('quotaPopular')}
                  </span>
                )}
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isSelected ? 'bg-violet-600 text-white' : 'bg-violet-50 text-violet-600'
                    }`}
                  >
                    {serviceCode === 'USERS' ? <Users size={18} /> : <Package size={18} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-bold text-[#111b21]">{pkg.addonName}</p>
                    <p className="text-[11px] text-[#667781]">
                      +{pkg.quotaAmount.toLocaleString()} {tx('quotaUnits')} ·{' '}
                      {pkg.validityType || tx('monthly')}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[16px] font-black text-violet-700 tabular-nums">{priceLabel}</p>
                    {pkg.taxPercentage ? (
                      <p className="text-[9px] font-semibold text-[#8696a0]">
                        {tx('quotaGstLine', { pct: pkg.taxPercentage })}
                      </p>
                    ) : null}
                  </div>
                </div>
                {isSelected && pkg.taxPricing ? (
                  <div className="mt-3 pt-3 border-t border-violet-100">
                    <CapacityUpgradeTaxBreakdown
                      pricing={pkg.taxPricing}
                      theme="quota"
                      title={tx('taxSummaryTitle')}
                      compact
                    />
                  </div>
                ) : isSelected ? (
                  <p className="mt-2 flex items-center gap-1 text-[10px] font-semibold text-violet-700">
                    <Check size={11} />
                    {tx('quotaSelected')}
                  </p>
                ) : null}
              </button>
            );
          })}
        </div>
      )}

      {checkoutError ? (
        <p className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-[11px] text-[#b91c1c]">
          {checkoutError}
        </p>
      ) : null}

      <CapacityUpgradeActions
        variant="quota"
        primaryLabel={tx('quotaPrimaryCta')}
        onPrimary={() => selected && onBuy(selected)}
        primaryDisabled={!selected}
        processing={processing}
        processingLabel={tx('processing')}
        secondaryLabel={tx('quotaSecondaryLink')}
        onSecondary={onSkip}
        backLabel={tx('back')}
        onBack={onBack}
      />
    </div>
  );
};

export default CapacityUpgradeQuotaStep;
