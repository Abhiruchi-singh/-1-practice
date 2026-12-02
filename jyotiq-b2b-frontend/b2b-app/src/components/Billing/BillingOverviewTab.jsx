import React from 'react';
import BillingSubscriptionAndBillsSection from './BillingSubscriptionAndBillsSection.jsx';
import BillingOverviewPaymentsPanel from './BillingOverviewPaymentsPanel.jsx';
/**
 * Enterprise billing overview — subscription hero, payment obligations, and quick navigation.
 */
const BillingOverviewTab = ({
  bt,
  subscriptionLoading,
  subscription,
  activePlanName,
  statusVariant,
  currentPlanSummary = null,
  pendingBillsRefreshKey,
  pendingChargesRefreshKey,
  onViewEntitlements,
  onUpgrade,
  onNavigateTab,
}) => (
  <div className="space-y-5 w-full">
    <BillingSubscriptionAndBillsSection
      bt={bt}
      subscriptionLoading={subscriptionLoading}
      subscription={subscription}
      activePlanName={activePlanName}
      statusVariant={statusVariant}
      currentPlanSummary={currentPlanSummary}
      onViewEntitlements={onViewEntitlements}
      onUpgrade={onUpgrade}
      onNavigateTab={onNavigateTab}
    />

    <BillingOverviewPaymentsPanel
      bt={bt}
      pendingBillsRefreshKey={pendingBillsRefreshKey}
      pendingChargesRefreshKey={pendingChargesRefreshKey}
    />
  </div>
);

export default BillingOverviewTab;
