import React from 'react';
import { AlertCircle, CheckCircle2, Receipt } from 'lucide-react';
import { Card } from '../ui';
import BillingSectionHeader from './BillingSectionHeader.jsx';
import PendingBillPaymentContent from './PendingBillPaymentContent.jsx';
import { usePendingBillPayment } from './usePendingBillPayment.jsx';
import {
  OverviewColumnShell,
  OverviewPanelColumnHeader,
} from './overviewPaymentUi.jsx';

/** Pending bill payment card — used on Overview panel and Usage tab. */
const BillingPendingBillPaymentSection = ({
  refreshKey = 0,
  bt,
  variant = 'default',
  embedded = false,
}) => {
  const bills = usePendingBillPayment({ refreshKey, bt });
  const isOverview = variant === 'overview';

  const paymentNotice = bills.paymentNotice && !bills.loading && (
    <div
      className={`mx-4 rounded-lg border px-3 py-2 flex items-start gap-2 shrink-0 ${
        embedded ? 'mt-3' : 'mt-3 sm:mx-5'
      } ${
        bills.paymentNotice.variant === 'success'
          ? 'border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]'
          : 'border-[#f9dddb] bg-[#fff5f5] text-[#b91c1c]'
      }`}
    >
      {bills.paymentNotice.variant === 'success' ? (
        <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
      ) : (
        <AlertCircle size={16} className="shrink-0 mt-0.5" />
      )}
      <p className="text-[12px] font-medium leading-snug">{bills.paymentNotice.message}</p>
    </div>
  );

  const content = (
    <>
      {embedded ? (
        <OverviewPanelColumnHeader
          icon={Receipt}
          title={bt('pendingBillTitle', 'Pending bill payment')}
          accent="blue"
        >
          {bills.headerActions}
        </OverviewPanelColumnHeader>
      ) : (
        <BillingSectionHeader
          icon={Receipt}
          title={bt('pendingBillTitle', 'Pending bill payment')}
          description={
            isOverview
              ? null
              : bt(
                  'pendingBillDesc',
                  'After your billing cycle closes, pending charges are combined into a bill. Pay here to settle the amount.',
                )
          }
        >
          {bills.headerActions}
        </BillingSectionHeader>
      )}

      {paymentNotice}

      <PendingBillPaymentContent
        bt={bt}
        loading={bills.loading}
        error={bills.error}
        summary={bills.summary}
        hasAwaiting={bills.hasAwaiting}
        loadBills={bills.loadBills}
        embedded={embedded}
        layout={isOverview ? 'overview' : 'default'}
      />
    </>
  );

  if (embedded) {
    return (
      <OverviewColumnShell className="bg-white" aria-busy={bills.loading}>
        {content}
      </OverviewColumnShell>
    );
  }

  return (
    <Card
      padding="none"
      className="border-[#e9edef] shadow-sm overflow-hidden w-full h-full"
      aria-busy={bills.loading}
    >
      {content}
    </Card>
  );
};

export default BillingPendingBillPaymentSection;
