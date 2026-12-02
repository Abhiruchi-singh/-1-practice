import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Badge, Button, Skeleton } from '../ui';
import { BILLING_HEADER_ACTIONS_MIN_CLASS } from './billingLayoutConstants.js';
import { fetchTenantBills, initiateBillPayment } from '../../services/billsService.js';
import {
  detectPaymentOutcomeFromSearch,
  redirectToAddonPayment,
} from '../../services/paymentCollectionService.js';
import {
  formatBillAmount,
  formatBillPeriodLabel,
  isBillAwaitingPayment,
} from '../../utils/billDisplay.js';
import { formatBillingDate, formatMoney } from '../../utils/billingDisplay.js';
import { CreditCard, ExternalLink } from 'lucide-react';

export function PendingBillCard({ bill, bt, variant = 'due' }) {
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');

  const payable = isBillAwaitingPayment(bill);
  const isDue = (variant === 'due' || variant === 'overview') && payable;

  const handlePay = async () => {
    if (!bill?.id) return;
    setPaying(true);
    setPayError('');
    try {
      const { paymentUrl } = await initiateBillPayment({
        tenantId: bill.tenantId,
        billId: bill.id,
      });
      redirectToAddonPayment(paymentUrl, {
        returnPath: '/dashboard/billing',
        featureKey: 'bill_payment',
      });
    } catch (err) {
      setPayError(err?.message || bt('pendingBillPayError', 'Could not start payment. Please try again.'));
      setPaying(false);
    }
  };

  const periodLabel = formatBillPeriodLabel(bill);

  if (variant === 'overview' && payable) {
    return (
      <div className="rounded-xl border border-[#93c5fd] bg-white overflow-hidden shadow-[0_4px_16px_rgba(29,78,216,0.1)]">
        <div className="h-[3px] bg-gradient-to-r from-[#1d4ed8] to-[#3b82f6]" aria-hidden />
        <div className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[14px] font-bold text-[#111b21]">
                {bt('pendingBillLabel', 'Bill')} #{bill.id}
              </p>
              <Badge variant={bill.statusVariant} size="sm" dot>
                {bill.statusLabel}
              </Badge>
            </div>
            {periodLabel ? (
              <p className="text-[11px] text-[#667781] mt-1 truncate">{periodLabel}</p>
            ) : null}
            {bill.dueAt && (
              <p className="text-[10px] text-[#b45309] mt-1 font-semibold">
                {bt('pendingBillDue', 'Due')} {formatBillingDate(bill.dueAt)}
              </p>
            )}
          </div>
          <div className="flex items-center gap-3 shrink-0 sm:border-l sm:border-[#f0f2f5] sm:pl-4">
            <p className="text-[20px] font-black text-[#111b21] tabular-nums">{formatBillAmount(bill)}</p>
            <Button
              variant="primary"
              size="sm"
              className="shadow-sm shrink-0"
              onClick={handlePay}
              disabled={paying}
            >
              <CreditCard size={14} className="mr-1 shrink-0" />
              {paying ? bt('pendingBillPaying', 'Opening payment…') : bt('pendingBillPayNow', 'Pay now')}
            </Button>
          </div>
        </div>
        {payError ? (
          <p className="px-4 pb-3 text-[11px] font-medium text-[#e53935]">{payError}</p>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border bg-white overflow-hidden ${
        isDue
          ? 'border-[#fde68a] shadow-sm ring-1 ring-[#fef3c7]/50'
          : 'border-[#e9edef]'
      }`}
    >
      <div className={`h-1 ${isDue ? 'bg-[#f59e0b]' : 'bg-[#22c55e]/60'}`} aria-hidden />

      <div className="px-4 py-3.5 sm:px-5">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <p className="text-[14px] font-semibold text-[#111b21]">
                {bt('pendingBillLabel', 'Bill')} #{bill.id}
              </p>
              <Badge variant={bill.statusVariant} size="sm" dot={payable}>
                {bill.statusLabel}
              </Badge>
              {bill.itemCount != null && bill.itemCount > 0 && (
                <span className="text-[11px] text-[#8696a0]">
                  {bill.itemCount}{' '}
                  {bill.itemCount === 1
                    ? bt('pendingBillLineSingular', 'line item')
                    : bt('pendingBillLinePlural', 'line items')}
                </span>
              )}
            </div>

            {periodLabel && (
              <p className="text-[12px] text-[#667781]">
                <span className="font-medium text-[#475569]">
                  {bt('pendingBillPeriod', 'Billing period')}:
                </span>{' '}
                {periodLabel}
              </p>
            )}

            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#8696a0]">
              {bill.createdAt && (
                <span>
                  {bt('pendingBillCreated', 'Generated')}{' '}
                  <span className="font-medium text-[#667781]">
                    {formatBillingDate(bill.createdAt)}
                  </span>
                </span>
              )}
              {bill.dueAt && payable && (
                <span>
                  {bt('pendingBillDue', 'Due')}{' '}
                  <span className="font-medium text-[#b45309]">
                    {formatBillingDate(bill.dueAt)}
                  </span>
                </span>
              )}
              {!payable && bill.paidAt && (
                <span>
                  {bt('pendingBillPaidOn', 'Paid on')}{' '}
                  <span className="font-medium text-[#166534]">
                    {formatBillingDate(bill.paidAt)}
                  </span>
                </span>
              )}
            </div>

            {bill.description && (
              <p className="mt-1.5 text-[11px] text-[#8696a0] line-clamp-2">{bill.description}</p>
            )}
          </div>

          <div className="sm:text-right shrink-0 sm:pl-4 sm:border-l border-[#f0f2f5] sm:min-w-[9.5rem]">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8696a0] mb-0.5">
              {bt('pendingBillAmount', 'Amount due')}
            </p>
            <p className="text-[22px] font-bold text-[#111b21] tabular-nums leading-none">
              {formatBillAmount(bill)}
            </p>
            {payable && (
              <Button
                variant="primary"
                size="sm"
                className="mt-2.5 w-full sm:w-auto shrink-0"
                onClick={handlePay}
                disabled={paying}
              >
                <CreditCard size={14} className="mr-1 shrink-0" />
                {paying
                  ? bt('pendingBillPaying', 'Opening payment…')
                  : bt('pendingBillPayNow', 'Pay now')}
                <ExternalLink size={12} className="ml-0.5 opacity-70" />
              </Button>
            )}
          </div>
        </div>

        {payError && (
          <p className="mt-2.5 text-[11px] font-medium text-[#e53935] rounded-lg bg-[#fff5f5] px-2.5 py-1.5">
            {payError}
          </p>
        )}
      </div>
    </div>
  );
}

export function usePendingBillPayment({ refreshKey = 0, bt }) {
  const location = useLocation();
  const navigate = useNavigate();
  const paymentReturnHandled = useRef(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [paymentNotice, setPaymentNotice] = useState(null);
  const [bills, setBills] = useState([]);
  const requestIdRef = useRef(0);

  const loadBills = useCallback(
    async (isRefresh = false) => {
      const requestId = ++requestIdRef.current;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');

      try {
        const list = await fetchTenantBills();
        if (requestId !== requestIdRef.current) return;
        setBills(Array.isArray(list) ? list : []);
      } catch (err) {
        if (requestId !== requestIdRef.current) return;
        setError(err?.message || bt('pendingBillLoadError', 'Failed to load bills.'));
        setBills([]);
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
    loadBills(refreshKey > 0);
  }, [loadBills, refreshKey]);

  useEffect(() => {
    if (paymentReturnHandled.current) return;

    const params = new URLSearchParams(location.search);
    if (params.get('addon_feature') !== 'bill_payment') return;

    const outcome = detectPaymentOutcomeFromSearch(location.search);
    if (!outcome) return;

    paymentReturnHandled.current = true;

    if (outcome === 'success') {
      setPaymentNotice({
        variant: 'success',
        message: bt(
          'pendingBillPaymentSuccess',
          'Payment completed. Your bill status will update shortly.',
        ),
      });
      loadBills(true);
    } else {
      setPaymentNotice({
        variant: 'error',
        message: bt(
          'pendingBillPaymentFailed',
          'Payment did not complete. You can try again below.',
        ),
      });
    }

    params.delete('addon_payment');
    params.delete('addon_feature');
    const qs = params.toString();
    navigate(qs ? `${location.pathname}?${qs}` : location.pathname, { replace: true });
  }, [location.search, location.pathname, navigate, bt, loadBills]);

  const summary = useMemo(() => {
    const awaiting = bills.filter((b) => isBillAwaitingPayment(b));
    const paid = bills.filter((b) => !isBillAwaitingPayment(b));
    const totalDue = awaiting.reduce((sum, b) => sum + (Number(b.totalAmount) || 0), 0);
    return {
      awaiting: awaiting.length,
      paid: paid.length,
      total: bills.length,
      totalDue,
      awaitingBills: awaiting,
      otherBills: paid,
    };
  }, [bills]);

  const hasAwaiting = summary.awaiting > 0;

  const headerActions = loading ? (
    <div className={BILLING_HEADER_ACTIONS_MIN_CLASS} aria-hidden>
      <Skeleton className="h-6 w-20 rounded-full" rounded="full" />
    </div>
  ) : hasAwaiting ? (
    <Badge variant="warning" size="sm">
      {summary.awaiting}{' '}
      {summary.awaiting === 1
        ? bt('pendingBillDueSingular', 'bill due')
        : bt('pendingBillDuePlural', 'bills due')}
    </Badge>
  ) : null;

  return {
    loading,
    refreshing,
    error,
    paymentNotice,
    summary,
    hasAwaiting,
    headerActions,
    loadBills,
    bt,
  };
}
