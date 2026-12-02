import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, XCircle } from 'lucide-react';
import { Badge, Button, Card, Skeleton } from '../ui';
import BillingSectionHeader from './BillingSectionHeader.jsx';
import BillingSectionBody from './BillingSectionBody.jsx';
import { UsageGridSkeleton } from './BillingSectionSkeletons.jsx';
import {
  BILLING_HEADER_ACTIONS_MIN_CLASS,
  USAGE_GRID_BODY_MIN_CLASS,
  USAGE_GRID_CLASS,
} from './billingLayoutConstants.js';
import { fetchUsageSummary } from '../../services/usageSummaryService.js';
import {
  formatUsageCounts,
  formatUsageCycleStart,
  formatUsagePlanLabel,
  usageBarClass,
  usagePercentAccent,
  usagePercentBarWidth,
} from '../../utils/usageSummaryDisplay.js';

const USAGE_ROW_MIN_CLASS = 'min-h-[5.5rem]';
const USAGE_BODY_PADDING = 'px-5 py-4 sm:px-6 sm:py-5';

function UsageServiceRow({ service, bt }) {
  const accent = usagePercentAccent(service.usagePercent);
  const barWidth = usagePercentBarWidth(service.usagePercent);
  const percentLabel = Number.isFinite(Number(service.usagePercent))
    ? `${Math.round(Number(service.usagePercent))}%`
    : '—';

  return (
    <div
      className={`rounded-xl border border-[#e9edef] bg-white px-4 py-3.5 flex flex-col justify-between ${USAGE_ROW_MIN_CLASS}`}
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-[#111b21]">
            {service.serviceLabel || service.serviceCode || bt('usageServiceFallback', 'Service')}
          </p>
          <p className="text-[11px] text-[#667781] mt-0.5">{formatUsageCounts(service)}</p>
        </div>
        <Badge
          variant={accent === 'brand' ? 'brand' : accent === 'warning' ? 'warning' : 'danger'}
          size="sm"
        >
          {service.isUnlimited ? bt('usageUnlimited', 'Unlimited') : percentLabel}
        </Badge>
      </div>
      <div className="h-2 rounded-full bg-[#eef2f6] overflow-hidden shrink-0">
        {!service.isUnlimited ? (
          <div
            className={`h-full rounded-full ${usageBarClass(accent)}`}
            style={{ width: `${barWidth}%` }}
          />
        ) : null}
      </div>
    </div>
  );
}

function UsageHeaderActions({ loading, planLabel, cycleStart, bt }) {
  if (loading) {
    return (
      <div className={BILLING_HEADER_ACTIONS_MIN_CLASS} aria-hidden>
        <Skeleton className="h-6 w-[7rem] rounded-full" rounded="full" />
        <Skeleton className="h-3 w-[8rem] rounded-md" rounded="md" />
      </div>
    );
  }

  if (!planLabel && (!cycleStart || cycleStart === '—')) {
    return null;
  }

  return (
    <div className={BILLING_HEADER_ACTIONS_MIN_CLASS}>
      {planLabel ? (
        <Badge variant="brand" size="sm">
          {planLabel} {bt('usagePlan', 'plan')}
        </Badge>
      ) : null}
      {cycleStart && cycleStart !== '—' ? (
        <span className="text-[10px] font-medium text-[#667781] whitespace-nowrap">
          {bt('usageCycleStart', 'Cycle start')}: {cycleStart}
        </span>
      ) : null}
    </div>
  );
}

const BillingUsageSection = ({ refreshKey = 0, bt }) => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [plan, setPlan] = useState(null);
  const [services, setServices] = useState([]);
  const requestIdRef = useRef(0);

  const loadUsage = useCallback(
    async (isRefresh = false) => {
      const requestId = ++requestIdRef.current;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');

      try {
        const data = await fetchUsageSummary();
        if (requestId !== requestIdRef.current) return;

        setPlan(data.plan);
        setServices(Array.isArray(data.services) ? data.services : []);
      } catch (err) {
        if (requestId !== requestIdRef.current) return;
        setError(err?.message || bt('usageLoadError', 'Failed to load usage summary.'));
        setPlan(null);
        setServices([]);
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
    const isRefresh = refreshKey > 0;
    loadUsage(isRefresh);
  }, [loadUsage, refreshKey]);

  const planLabel = useMemo(() => formatUsagePlanLabel(plan), [plan]);
  const cycleStart = useMemo(() => formatUsageCycleStart(plan), [plan]);

  const bodyClassName = `${USAGE_BODY_PADDING} ${USAGE_GRID_BODY_MIN_CLASS}`;

  const bodyContent = error ? (
    <div className="flex h-full min-h-[inherit] flex-col items-center justify-center text-center">
      <XCircle size={28} className="text-[#e53935] mb-2" />
      <p className="text-[13px] font-semibold text-[#111b21] mb-3">{error}</p>
      <Button variant="primary" size="sm" onClick={() => loadUsage(false)}>
        {bt('tryAgain', 'Try again')}
      </Button>
    </div>
  ) : services.length === 0 ? (
    <div className="flex h-full min-h-[inherit] flex-col items-center justify-center text-center">
      <BarChart3 size={28} className="text-[#8696a0] mb-2" />
      <p className="text-[13px] text-[#667781]">
        {bt('noUsage', 'No usage data available for this account.')}
      </p>
    </div>
  ) : (
    <div className={USAGE_GRID_CLASS}>
      {services.map((service) => (
        <UsageServiceRow
          key={service.serviceCode || service.serviceLabel}
          service={service}
          bt={bt}
        />
      ))}
    </div>
  );

  return (
    <Card
      padding="none"
      className="border-[#e9edef] shadow-sm overflow-hidden w-full"
      aria-busy={loading}
    >
      <BillingSectionHeader
        icon={BarChart3}
        title={bt('usageTitle', 'Usage summary')}
        description={bt(
          'usageDesc',
          'Track how much of each service you have used in the current billing cycle.',
        )}
      >
        <UsageHeaderActions
          loading={loading}
          planLabel={planLabel}
          cycleStart={cycleStart}
          bt={bt}
        />
      </BillingSectionHeader>

      <BillingSectionBody
        loading={loading}
        bodyClassName={bodyClassName}
        skeleton={<UsageGridSkeleton className={`h-full ${USAGE_BODY_PADDING}`} />}
      >
        {bodyContent}
      </BillingSectionBody>
    </Card>
  );
};

export default BillingUsageSection;
