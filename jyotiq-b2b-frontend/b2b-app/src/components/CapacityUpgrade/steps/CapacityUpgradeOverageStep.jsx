import React, { useMemo } from 'react';
import { UserPlus } from 'lucide-react';
import { deriveUserSeatBilling } from '../../../utils/userSeatBilling.js';
import { deriveOverageTaxPricing } from '../../../utils/pricingTaxDisplay.js';
import CapacityUpgradeActions from '../CapacityUpgradeActions.jsx';
import CapacityUpgradeTaxBreakdown from '../CapacityUpgradeTaxBreakdown.jsx';

/**
 * Final, low-friction path — add one member (per-seat), no stepper cues.
 */
const CapacityUpgradeOverageStep = ({ tx, pricingAccess, onContinue, onBack }) => {
  const billing = useMemo(() => deriveUserSeatBilling(pricingAccess), [pricingAccess]);
  const overageTax = useMemo(() => {
    if (!billing?.willIncurOverage || billing.overageCost <= 0) return null;
    const pct = pricingAccess?.quota?.tax_percentage ?? 18;
    return deriveOverageTaxPricing(billing.overageCost, billing.currency, pct);
  }, [billing, pricingAccess]);

  return (
    <div className="space-y-4">
      <p className="text-[13px] text-[#667781] leading-relaxed">{tx('overageIntro')}</p>

      <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] px-4 py-3.5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-[#e9edef] text-[#64748b]">
            <UserPlus size={18} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-bold text-[#111b21]">{tx('overageCardTitle')}</p>
            <p className="text-[11px] text-[#667781] mt-0.5 leading-snug">{tx('overageCardDesc')}</p>
          </div>
        </div>
      </div>

      {overageTax ? (
        <CapacityUpgradeTaxBreakdown
          pricing={overageTax}
          theme="overage"
          title={tx('taxSummaryTitle')}
          footnote={tx('overageTaxEstimate')}
        />
      ) : (
        <p className="text-[12px] font-semibold text-[#15803d]">{tx('overageIncluded')}</p>
      )}

      <p className="text-[10px] text-[#8696a0] leading-relaxed text-center px-2">
        {tx('overageFinePrint')}
      </p>

      <CapacityUpgradeActions
        variant="overage"
        primaryLabel={tx('overagePrimaryCta')}
        onPrimary={onContinue}
        processing={false}
        backLabel={tx('back')}
        onBack={onBack}
      />
    </div>
  );
};

export default CapacityUpgradeOverageStep;
