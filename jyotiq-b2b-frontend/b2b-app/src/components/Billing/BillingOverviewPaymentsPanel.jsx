import React from 'react';
import BillingPendingBillPaymentSection from './BillingPendingBillPaymentSection.jsx';
import BillingPendingChargesSection from './BillingPendingChargesSection.jsx';
import { paymentsTheme } from './paymentsOverviewTheme.js';

/**
 * Unified payments overview — pending bills (left) + pending charges (right).
 */
const BillingOverviewPaymentsPanel = ({ bt, pendingBillsRefreshKey, pendingChargesRefreshKey }) => (
  <div className={paymentsTheme.shell}>
    <div className={paymentsTheme.split}>
      <BillingPendingBillPaymentSection
        refreshKey={pendingBillsRefreshKey}
        bt={bt}
        variant="overview"
        embedded
      />
      <BillingPendingChargesSection
        refreshKey={pendingChargesRefreshKey}
        bt={bt}
        variant="overview"
        embedded
      />
    </div>
  </div>
);

export default BillingOverviewPaymentsPanel;
