import React from 'react';
import { AlertCircle, CheckCircle2, CreditCard, XCircle } from 'lucide-react';
import { Button } from '../ui';
import BillingSectionBody from './BillingSectionBody.jsx';
import { PendingBillsBodySkeleton } from './BillingSectionSkeletons.jsx';
import { PENDING_BILLS_BODY_MIN_CLASS } from './billingLayoutConstants.js';
import { PendingBillCard } from './usePendingBillPayment.jsx';
import { formatMoney } from '../../utils/billingDisplay.js';
import {
  OVERVIEW_RECENT_BILLS_LIMIT,
  OverviewBillRow,
  OverviewDueHero,
  OverviewEmptyState,
  OverviewScrollBody,
  OverviewStatusBanner,
} from './overviewPaymentUi.jsx';

/**
 * Bill list body — used in BillingPendingBillPaymentSection (standalone or overview panel).
 */
const PendingBillPaymentContent = ({
  bt,
  loading,
  error,
  summary,
  hasAwaiting,
  loadBills,
  embedded = false,
  layout = 'default',
  billsSkeleton,
}) => {
  const isOverview = layout === 'overview' || embedded;

  const recentBills = isOverview
    ? summary.otherBills.slice(0, OVERVIEW_RECENT_BILLS_LIMIT)
    : summary.otherBills;
  const hiddenBillCount = isOverview
    ? Math.max(0, summary.otherBills.length - OVERVIEW_RECENT_BILLS_LIMIT)
    : 0;

  const body = error ? (
    <div className="flex flex-col items-center justify-center py-8 text-center px-4">
      <XCircle size={24} className="mx-auto text-[#e53935] mb-2" />
      <p className="text-[13px] font-semibold text-[#111b21] mb-3">{error}</p>
      <Button variant="primary" size="sm" onClick={() => loadBills(false)}>
        {bt('tryAgain', 'Try again')}
      </Button>
    </div>
  ) : !loading && summary.total === 0 ? (
    isOverview ? (
      <OverviewEmptyState
        tone="blue"
        title={bt('noPendingBillsTitle', 'No bills to pay')}
        description={bt(
          'noPendingBillsDesc',
          'When pending charges are invoiced at the end of your cycle, they will appear here for payment.',
        )}
      />
    ) : (
      <div className="flex flex-col items-center justify-center py-5 text-center">
        <CheckCircle2 size={22} className="mx-auto text-[#22c55e] mb-1.5" />
        <p className="text-[12px] font-semibold text-[#111b21]">{bt('noPendingBillsTitle', 'No bills to pay')}</p>
        <p className="text-[11px] text-[#667781] mt-0.5 max-w-sm">
          {bt(
            'noPendingBillsDesc',
            'When pending charges are invoiced at the end of your cycle, they will appear here for payment.',
          )}
        </p>
      </div>
    )
  ) : (
    <div className={isOverview ? 'space-y-3' : 'space-y-3'}>
      {hasAwaiting && isOverview ? (
        <OverviewDueHero
          label={bt('pendingBillTotalDueLabel', 'Total amount due')}
          amount={formatMoney(summary.totalDue)}
          meta={`${summary.awaiting} ${
            summary.awaiting === 1
              ? bt('pendingBillAwaitingSingular', 'unpaid bill')
              : bt('pendingBillAwaitingPlural', 'unpaid bills')
          }`}
        />
      ) : null}

      {hasAwaiting && !isOverview ? (
        <div className="flex flex-col gap-2 rounded-lg border border-[#bfdbfe] bg-[#eff6ff]/60 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 min-w-0">
            <CreditCard size={16} className="text-[#b45309] shrink-0 mt-0.5" />
            <div>
              <p className="text-[10px] font-semibold text-[#92400e] uppercase tracking-wide">
                {bt('pendingBillTotalDueLabel', 'Total amount due')}
              </p>
              <p className="text-[18px] font-bold text-[#111b21] tabular-nums leading-tight mt-0.5">
                {formatMoney(summary.totalDue)}
                <span className="ml-1.5 text-[11px] font-medium text-[#667781]">
                  · {summary.awaiting}{' '}
                  {summary.awaiting === 1
                    ? bt('pendingBillAwaitingSingular', 'unpaid bill')
                    : bt('pendingBillAwaitingPlural', 'unpaid bills')}
                </span>
              </p>
            </div>
          </div>
          <p className="text-[10px] text-[#1e3a8a] leading-snug sm:max-w-[55%] sm:text-right mt-2 sm:mt-0">
            {bt(
              'pendingBillNotice',
              'Secure checkout opens in a new step. After payment, refresh to see updated status.',
            )}
          </p>
        </div>
      ) : null}

      {hasAwaiting && (
        <div className="space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8696a0]">
            {bt('pendingBillDueSection', 'Payment required')}
          </p>
          <div className="grid grid-cols-1 gap-2.5">
            {summary.awaitingBills.map((bill) => (
              <PendingBillCard
                key={bill.id}
                bill={bill}
                bt={bt}
                variant={isOverview ? 'overview' : 'due'}
              />
            ))}
          </div>
        </div>
      )}

      {!hasAwaiting && summary.otherBills.length > 0 && (
        isOverview ? (
          <OverviewStatusBanner
            title={bt('pendingBillAllPaidTitle', 'All caught up')}
            description={bt(
              'overviewAllPaidDesc',
              'No outstanding bills. Your most recent bill is below.',
            )}
          />
        ) : (
          <div className="text-center py-3 rounded-lg border border-dashed border-[#e9edef] bg-white/80">
            <CheckCircle2 size={18} className="mx-auto text-[#22c55e] mb-1" />
            <p className="text-[12px] font-semibold text-[#111b21]">
              {bt('pendingBillAllPaidTitle', 'All caught up')}
            </p>
            <p className="text-[11px] text-[#667781]">
              {bt('pendingBillAllPaidDesc', 'No outstanding bills. Recent bills are listed below.')}
            </p>
          </div>
        )
      )}

      {recentBills.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#8696a0]">
              {bt('pendingBillHistorySection', 'Recent bills')}
            </p>
            {hiddenBillCount > 0 && (
              <p className="text-[10px] font-medium text-[#64748b]">
                +{hiddenBillCount} {bt('overviewMoreBills', 'more')}
              </p>
            )}
          </div>
          <div className="grid grid-cols-1 gap-2">
            {recentBills.map((bill) =>
              isOverview ? (
                <OverviewBillRow key={bill.id} bill={bill} bt={bt} />
              ) : (
                <PendingBillCard key={bill.id} bill={bill} bt={bt} />
              ),
            )}
          </div>
        </div>
      )}
    </div>
  );

  const paddingClass = isOverview ? '' : 'px-4 py-3 sm:px-5 sm:py-4';
  const embeddedSkeleton = billsSkeleton ?? (
    <PendingBillsBodySkeleton className="h-full" compact />
  );

  if (isOverview) {
    return (
      <BillingSectionBody
        loading={loading}
        bodyClassName="flex-1 flex flex-col min-h-0 h-full"
        skeleton={embeddedSkeleton}
      >
        <OverviewScrollBody>
          {body}
        </OverviewScrollBody>
      </BillingSectionBody>
    );
  }

  if (embedded) {
    return (
      <BillingSectionBody
        loading={loading}
        bodyClassName="min-h-[8rem]"
        skeleton={embeddedSkeleton}
      >
        <div className={paddingClass}>{body}</div>
      </BillingSectionBody>
    );
  }

  return (
    <BillingSectionBody
      loading={loading}
      bodyClassName={PENDING_BILLS_BODY_MIN_CLASS}
      skeleton={<PendingBillsBodySkeleton className="h-full" />}
    >
      <div className={paddingClass}>{body}</div>
    </BillingSectionBody>
  );
};

export default PendingBillPaymentContent;
