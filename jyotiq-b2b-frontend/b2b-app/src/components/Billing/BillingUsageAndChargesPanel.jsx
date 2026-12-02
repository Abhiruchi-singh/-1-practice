import React from 'react';
import { BarChart3, Wallet, Receipt } from 'lucide-react';
import { Card } from '../ui';
import BillingUsageSection from './BillingUsageSection.jsx';
import BillingPendingChargesSection from './BillingPendingChargesSection.jsx';
import BillingPendingBillPaymentSection from './BillingPendingBillPaymentSection.jsx';

/** Section ids for composable ordering (Overview vs Usage tab). */
export const BILLING_CHARGE_SECTION = {
  BILLS: 'bills',
  CHARGES: 'charges',
  USAGE: 'usage',
};

/** Default stack: pending bill → pending charges → usage. */
export const BILLING_USAGE_AND_CHARGES_ORDER = [
  BILLING_CHARGE_SECTION.BILLS,
  BILLING_CHARGE_SECTION.CHARGES,
  BILLING_CHARGE_SECTION.USAGE,
];

const INTRO_ITEMS = [
  { id: BILLING_CHARGE_SECTION.BILLS, icon: Receipt, labelKey: 'pendingBillTitle', fallback: 'Pending bill payment' },
  { id: BILLING_CHARGE_SECTION.CHARGES, icon: Wallet, labelKey: 'pendingChargesTitle', fallback: 'Pending charges' },
  { id: BILLING_CHARGE_SECTION.USAGE, icon: BarChart3, labelKey: 'usageTitle', fallback: 'Usage summary' },
];

function renderBillingChargeSection(id, props) {
  const { usageRefreshKey, pendingChargesRefreshKey, pendingBillsRefreshKey, bt } = props;
  switch (id) {
    case BILLING_CHARGE_SECTION.BILLS:
      return (
        <BillingPendingBillPaymentSection key={id} refreshKey={pendingBillsRefreshKey} bt={bt} />
      );
    case BILLING_CHARGE_SECTION.CHARGES:
      return (
        <BillingPendingChargesSection key={id} refreshKey={pendingChargesRefreshKey} bt={bt} />
      );
    case BILLING_CHARGE_SECTION.USAGE:
      return <BillingUsageSection key={id} refreshKey={usageRefreshKey} bt={bt} />;
    default:
      return null;
  }
}

/**
 * Usage summary, pending extra charges, and pending bill payment — shared by Overview and Usage tab.
 * @param {string[]} [sectionOrder] — subset/order of `bills` | `charges` | `usage`
 */
const BillingUsageAndChargesPanel = ({
  bt,
  usageRefreshKey = 0,
  pendingChargesRefreshKey = 0,
  pendingBillsRefreshKey = 0,
  showIntro = false,
  sectionOrder = BILLING_USAGE_AND_CHARGES_ORDER,
}) => {
  const sectionProps = { bt, usageRefreshKey, pendingChargesRefreshKey, pendingBillsRefreshKey };
  const introOrder = showIntro
    ? INTRO_ITEMS.filter((item) => sectionOrder.includes(item.id))
    : [];

  return (
    <div className="space-y-4 w-full">
      {showIntro && introOrder.length > 0 && (
        <Card
          padding="md"
          className="border-[#e9edef] shadow-sm bg-gradient-to-r from-[#f8fafc] via-white to-[#eff6ff] w-full"
        >
          <h2 className="text-[15px] font-semibold text-[#111b21]">
            {bt('tabUsageIntroTitle', 'Usage & billing activity')}
          </h2>
          <p className="text-[12px] text-[#667781] mt-1.5 leading-relaxed max-w-2xl">
            {bt(
              'tabUsageIntroDesc',
              'See how much you have used this cycle, track overage charges before they are invoiced, and pay consolidated bills when they are ready.',
            )}
          </p>
          <ul className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {introOrder.map(({ icon: Icon, labelKey, fallback }) => (
              <li
                key={labelKey}
                className="flex items-center gap-2 rounded-lg border border-[#e9edef] bg-white/90 px-3 py-2 text-[12px] font-medium text-[#111b21]"
              >
                <Icon size={14} className="text-[#1d4ed8] shrink-0" />
                <span>{bt(labelKey, fallback)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {sectionOrder.map((id) => renderBillingChargeSection(id, sectionProps))}
    </div>
  );
};

export default BillingUsageAndChargesPanel;
