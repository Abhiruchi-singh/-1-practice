import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, IndianRupee, Wallet, XCircle } from 'lucide-react';
import { Badge, Button, Card, Skeleton } from '../ui';
import BillingSectionHeader from './BillingSectionHeader.jsx';
import BillingSectionBody from './BillingSectionBody.jsx';
import { PendingChargesBodySkeleton } from './BillingSectionSkeletons.jsx';
import { BILLING_HEADER_ACTIONS_MIN_CLASS, PENDING_CHARGES_BODY_MIN_CLASS } from './billingLayoutConstants.js';
import { fetchBillingData } from '../../services/billingService.js';
import {
  billingStatusVariant,
  formatBillingDate,
  formatMoney,
} from '../../utils/billingDisplay.js';
import {
  OverviewChargeRow,
  OverviewChargesHero,
  OverviewColumnShell,
  OverviewEmptyState,
  OverviewPanelColumnHeader,
  OverviewScrollBody,
} from './overviewPaymentUi.jsx';

function PendingChargeRow({ item, bt, compact = false }) {
  const statusVariant = billingStatusVariant(item.billingStatus);

  if (compact) {
    return <OverviewChargeRow item={item} bt={bt} />;
  }

  return (
    <div className="rounded-xl border border-[#e9edef] bg-white px-4 py-3.5">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <p className="text-[13px] font-semibold text-[#111b21]">{item.serviceLabel}</p>
            <Badge variant="violet" size="sm">
              {item.actionLabel}
            </Badge>
            <Badge variant={statusVariant} size="sm" dot={statusVariant === 'warning'}>
              {item.billingStatusLabel}
            </Badge>
          </div>
          {item.tierLabel && (
            <p className="text-[12px] text-[#667781]">
              {bt('pricingTier', 'Pricing tier')}:{' '}
              <span className="font-medium text-[#111b21]">{item.tierLabel}</span>
            </p>
          )}
          <p className="text-[11px] text-[#8696a0] mt-1.5">
            {bt('addedOn', 'Added on')} {formatBillingDate(item.createdAt)}
          </p>
        </div>

        <div className="sm:text-right shrink-0 sm:pl-4 sm:border-l border-[#f0f2f5]">
          <p className="text-[11px] font-bold uppercase tracking-wide text-[#8696a0]">
            {bt('chargeLabel', 'Charge')}
          </p>
          <p className="text-[18px] font-bold text-[#111b21] tabular-nums mt-0.5">
            {formatMoney(item.totalCost)}
          </p>
          {item.quantity > 0 && item.unitPrice != null && (
            <p className="text-[11px] text-[#667781] mt-0.5 tabular-nums">
              {item.quantity} × {formatMoney(item.unitPrice)}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

const BillingPendingChargesSection = ({
  refreshKey = 0,
  bt,
  variant = 'default',
  embedded = false,
}) => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [totalBillAmount, setTotalBillAmount] = useState(0);
  const [billItems, setBillItems] = useState([]);
  const requestIdRef = useRef(0);

  const loadBillingData = useCallback(
    async (isRefresh = false) => {
      const requestId = ++requestIdRef.current;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');

      try {
        const data = await fetchBillingData();
        if (requestId !== requestIdRef.current) return;
        setTotalBillAmount(data.totalBillAmount);
        setBillItems(Array.isArray(data.billItems) ? data.billItems : []);
      } catch (err) {
        if (requestId !== requestIdRef.current) return;
        setError(err?.message || bt('pendingChargesLoadError', 'Failed to load pending charges.'));
        setTotalBillAmount(0);
        setBillItems([]);
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [bt],
  );

  useEffect(() => {
    loadBillingData(refreshKey > 0);
  }, [loadBillingData, refreshKey]);

  const summary = useMemo(() => {
    const pending = billItems.filter(
      (item) => String(item.billingStatus || '').toUpperCase() === 'PENDING',
    ).length;
    const services = new Set(billItems.map((item) => item.serviceCode).filter(Boolean));
    return { pending, services: services.size, total: billItems.length };
  }, [billItems]);

  const headerActions = loading ? (
    <div className={BILLING_HEADER_ACTIONS_MIN_CLASS} aria-hidden>
      <Skeleton className="h-6 w-28 rounded-full" rounded="full" />
    </div>
  ) : summary.total > 0 ? (
    <Badge variant="warning" size="sm">
      {summary.pending} {bt('pendingChargesAwaiting', 'awaiting invoice')}
    </Badge>
  ) : null;

  const isOverview = variant === 'overview';

  const bodyContent = error ? (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-8 text-center min-h-[12rem]">
      <XCircle size={28} className="text-[#e53935] mb-2" />
      <p className="text-[13px] font-semibold text-[#111b21] mb-3">{error}</p>
      <Button variant="primary" size="sm" onClick={() => loadBillingData(false)}>
        {bt('tryAgain', 'Try again')}
      </Button>
    </div>
  ) : billItems.length === 0 ? (
    isOverview ? (
      <OverviewEmptyState
        tone="amber"
        title={bt('noPendingChargesTitle', 'No pending charges right now')}
        description={bt(
          'noPendingChargesDesc',
          'You are within your plan limits. Any overage usage will show up here before it is invoiced.',
        )}
      />
    ) : (
      <div className="flex h-full min-h-[inherit] flex-col items-center justify-center px-5 py-12 text-center">
        <CheckCircle2 size={28} className="mx-auto text-[#22c55e] mb-2" />
        <p className="text-[14px] font-semibold text-[#111b21] mb-1">
          {bt('noPendingChargesTitle', 'No pending charges right now')}
        </p>
        <p className="text-[13px] text-[#667781] max-w-md mx-auto">
          {bt(
            'noPendingChargesDesc',
            'You are within your plan limits. Any overage usage will show up here before it is invoiced.',
          )}
        </p>
      </div>
    )
  ) : (
    <>
      {!isOverview && (
        <div className="border-b border-[#f0f2f5] bg-gradient-to-r from-[#fffbeb] via-white to-[#fffbeb] px-5 py-4 sm:px-6 min-h-[7.5rem]">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#fef3c7] border border-[#fde68a] flex items-center justify-center shrink-0">
                <IndianRupee size={18} className="text-[#b45309]" />
              </div>
              <div>
                <p className="text-[12px] font-semibold text-[#92400e] uppercase tracking-wide">
                  {bt('pendingChargesTotalLabel', 'Total pending amount')}
                </p>
                <p className="text-[28px] font-bold text-[#111b21] tabular-nums leading-none mt-1">
                  {formatMoney(totalBillAmount)}
                </p>
                <p className="text-[12px] text-[#667781] mt-1.5">
                  {summary.total}{' '}
                  {summary.total === 1
                    ? bt('pendingChargesItemSingular', 'charge')
                    : bt('pendingChargesItemPlural', 'charges')}{' '}
                  · {summary.services}{' '}
                  {summary.services === 1
                    ? bt('pendingChargesServiceSingular', 'service')
                    : bt('pendingChargesServicePlural', 'services')}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-xl border border-[#fde68a] bg-[#fffbeb] px-4 py-3 max-w-md">
              <AlertCircle size={16} className="text-[#b45309] shrink-0 mt-0.5" />
              <p className="text-[12px] text-[#92400e] leading-relaxed">
                {bt(
                  'pendingChargesNotice',
                  'These charges are not billed yet. They will appear on your next invoice once your billing cycle closes.',
                )}
              </p>
            </div>
          </div>
        </div>
      )}

      {isOverview ? (
        <OverviewChargesHero
          label={bt('pendingChargesTotalLabel', 'Total pending amount')}
          amount={formatMoney(totalBillAmount)}
          meta={`${summary.total} ${
            summary.total === 1
              ? bt('pendingChargesItemSingular', 'charge')
              : bt('pendingChargesItemPlural', 'charges')
          } · ${summary.services} ${
            summary.services === 1
              ? bt('pendingChargesServiceSingular', 'service')
              : bt('pendingChargesServicePlural', 'services')
          }`}
        />
      ) : null}

      <div className={isOverview ? 'space-y-2.5' : 'px-5 py-4 sm:px-6 sm:py-5'}>
        {!isOverview && (
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#8696a0] mb-3">
            {bt('pendingChargesBreakdown', 'Charge breakdown')}
          </p>
        )}
        {isOverview && (
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8696a0]">
            {bt('pendingChargesBreakdown', 'Charge breakdown')}
          </p>
        )}
        <div className="grid grid-cols-1 gap-2">
          {billItems.map((item) => (
            <PendingChargeRow
              key={item.id ?? `${item.serviceCode}-${item.createdAt}`}
              item={item}
              bt={bt}
              compact={isOverview}
            />
          ))}
        </div>
      </div>
    </>
  );

  const shell = (
    <>
      {embedded ? (
        <OverviewPanelColumnHeader
          icon={Wallet}
          title={bt('pendingChargesTitle', 'Pending charges')}
          accent="amber"
        >
          {headerActions}
        </OverviewPanelColumnHeader>
      ) : (
        <BillingSectionHeader
          icon={Wallet}
          title={bt('pendingChargesTitle', 'Pending charges')}
          description={
            isOverview
              ? null
              : bt(
                  'pendingChargesDesc',
                  'Charges from usage beyond your plan limits. These will be added to your next invoice.',
                )
          }
        >
          {headerActions}
        </BillingSectionHeader>
      )}

      <BillingSectionBody
        loading={loading}
        bodyClassName={
          embedded || isOverview
            ? 'flex-1 flex flex-col min-h-0 h-full'
            : PENDING_CHARGES_BODY_MIN_CLASS
        }
        skeleton={
          <PendingChargesBodySkeleton className="h-full" compact={embedded || isOverview} />
        }
      >
        {embedded || isOverview ? (
          <OverviewScrollBody>{bodyContent}</OverviewScrollBody>
        ) : (
          bodyContent
        )}
      </BillingSectionBody>
    </>
  );

  if (embedded) {
    return (
      <OverviewColumnShell className="bg-white" aria-busy={loading}>
        {shell}
      </OverviewColumnShell>
    );
  }

  return (
    <Card
      padding="none"
      className="border-[#e9edef] shadow-sm overflow-hidden w-full h-full"
      aria-busy={loading}
    >
      {shell}
    </Card>
  );
};

export default BillingPendingChargesSection;
