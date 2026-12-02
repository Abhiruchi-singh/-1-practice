import React from 'react';
import { Card, Skeleton, SkeletonCircle, SkeletonText } from '../ui';
import {
  SUBSCRIPTION_OVERVIEW_CARD_MIN_CLASS,
  USAGE_SKELETON_SLOT_COUNT,
  USAGE_GRID_BODY_MIN_CLASS,
  PENDING_CHARGES_BODY_MIN_CLASS,
  PENDING_BILLS_BODY_MIN_CLASS,
} from './billingLayoutConstants.js';

const SECTION_CARD =
  'border-[#e9edef] shadow-sm overflow-hidden w-full';

/** Matches compact BillingSectionHeader layout — stable height across sections. */
export function BillingSectionHeaderSkeleton({ actions = 1 }) {
  return (
    <div
      className="border-b border-[#f0f2f5] bg-gradient-to-r from-[#f8fafc] via-white to-[#f8fafc]"
      aria-hidden
    >
      <div className="px-4 py-2.5 sm:px-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 min-h-[52px]">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <SkeletonCircle size={32} />
          <div className="flex-1 min-w-0 space-y-1.5">
            <Skeleton className="h-3.5 w-32 sm:w-40 max-w-full" rounded="md" />
            <Skeleton className="h-2.5 w-full max-w-sm" rounded="md" />
          </div>
        </div>
        {actions > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {Array.from({ length: actions }).map((_, i) => (
              <Skeleton
                key={i}
                className={`h-8 ${i === 0 ? 'w-48' : 'w-16'} rounded-full`}
                rounded="full"
              />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function SectionCardSkeleton({ children, minHeight }) {
  return (
    <Card
      padding="none"
      className={SECTION_CARD}
      style={minHeight ? { minHeight } : undefined}
      aria-busy="true"
      aria-label="Loading section"
    >
      {children}
    </Card>
  );
}

/** Current plan header — status badges only. */
export function PlanAndBillingHeaderActionsSkeleton() {
  return (
    <div className="flex items-center gap-1.5 shrink-0" aria-hidden>
      <Skeleton className="h-6 w-[4.5rem] rounded-full" rounded="full" />
      <Skeleton className="h-6 w-[3.75rem] rounded-full" rounded="full" />
    </div>
  );
}

/** Matches compact subscription block in BillingSubscriptionAndBillsSection. */
export function PlanSubscriptionBlockSkeleton() {
  return (
    <div className="px-4 py-3 sm:px-5 h-full min-h-[inherit] space-y-2.5" aria-hidden>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <Skeleton className="h-5 w-[3.25rem] rounded-full" rounded="full" />
          <Skeleton className="h-5 w-[4.5rem] rounded-full" rounded="full" />
          <Skeleton className="h-4 w-20 max-w-[40%]" rounded="md" />
        </div>
        <Skeleton className="h-5 w-[5.5rem] shrink-0" rounded="md" />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="h-3 w-full max-w-[18rem]" rounded="md" />
        <div className="flex gap-1.5 shrink-0">
          <Skeleton className="h-8 w-[6.25rem] rounded-lg" rounded="lg" />
          <Skeleton className="h-8 w-[5.25rem] rounded-lg" rounded="lg" />
        </div>
      </div>
    </div>
  );
}

/** Bills list shimmer inside Plan & billing (subsection title stays mounted). */
export function PlanAndBillingBillsBodySkeleton() {
  return (
    <div className="px-4 py-3 sm:px-5 h-full min-h-[inherit] space-y-2" aria-hidden>
      <Skeleton className="h-12 w-full max-w-sm rounded-lg" rounded="lg" />
      <BillCardSkeleton />
    </div>
  );
}

/** Bills subsection label + body (full block placeholder). */
export function PlanAndBillingBillsSubsectionSkeleton() {
  return (
    <div className="bg-[#f8fafc]/60 border-t border-[#f0f2f5]" aria-hidden>
      <div className="px-4 py-2.5 sm:px-5 flex items-center gap-2 border-b border-[#e9edef]/80">
        <Skeleton className="h-3.5 w-3.5 rounded" rounded="md" />
        <Skeleton className="h-3 w-36" rounded="md" />
      </div>
      <PlanAndBillingBillsBodySkeleton />
    </div>
  );
}

/** @deprecated Use PlanSubscriptionBlockSkeleton + PlanAndBillingBillsSubsectionSkeleton. */
export function SubscriptionAndBillsCardSkeleton() {
  return (
    <>
      <PlanSubscriptionBlockSkeleton />
      <PlanAndBillingBillsSubsectionSkeleton />
    </>
  );
}

/** Current plan body shimmer — header stays mounted in BillingSubscriptionAndBillsSection. */
export function CurrentPlanBodySkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] lg:items-stretch h-full min-h-[inherit]" aria-hidden>
      <div className="px-4 py-4 sm:px-5 sm:py-4 bg-gradient-to-br from-[#eff6ff] via-[#dbeafe] to-[#bfdbfe]/70 space-y-3">
        <div className="flex justify-between gap-3">
          <Skeleton className="h-3 w-32 bg-[#1d4ed8]/15" rounded="md" />
          <div className="flex gap-1.5">
            <Skeleton className="h-5 w-14 rounded-full bg-white/80" rounded="full" />
            <Skeleton className="h-5 w-12 rounded-full bg-white/80" rounded="full" />
          </div>
        </div>
        <Skeleton className="h-6 w-40 max-w-full bg-[#1d4ed8]/12" rounded="md" />
        <Skeleton className="h-8 w-28 bg-[#1d4ed8]/15" rounded="md" />
        <Skeleton className="h-3 w-36 bg-[#1d4ed8]/10" rounded="md" />
        <Skeleton className="h-8 w-full max-w-md bg-[#1d4ed8]/8" rounded="md" />
        <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#bfdbfe]/80">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-full bg-[#1d4ed8]/8" rounded="md" />
          ))}
        </div>
        <div className="flex gap-1.5 pt-0.5">
          <Skeleton className="h-8 flex-1 rounded-full bg-white/90" rounded="full" />
          <Skeleton className="h-8 flex-1 rounded-full bg-[#1d4ed8]/20" rounded="full" />
        </div>
      </div>
      <div className="px-4 py-4 sm:px-5 sm:py-4 space-y-2.5">
        <Skeleton className="h-3 w-28" rounded="md" />
        <Skeleton className="h-3 w-52 max-w-full" rounded="md" />
        <Skeleton className="h-7 w-full max-w-sm" rounded="md" />
        <div className="grid grid-cols-2 gap-2 pt-0.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[5.75rem] w-full rounded-xl" rounded="xl" />
          ))}
        </div>
      </div>
    </div>
  );
}

/** @deprecated Use CurrentPlanBodySkeleton inside current plan Card. */
export function SubscriptionOverviewCardSkeleton() {
  return (
    <>
      <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-[#f0f2f5] bg-gradient-to-r from-[#f8fafc] via-white to-[#f8fafc]">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-6 items-center">
          <div className="space-y-3">
            <div className="flex gap-2">
              <Skeleton className="h-6 w-20 rounded-full" rounded="full" />
              <Skeleton className="h-6 w-24 rounded-full" rounded="full" />
            </div>
            <Skeleton className="h-6 w-48 max-w-full" rounded="md" />
            <Skeleton className="h-3 w-64 max-w-full" rounded="md" />
          </div>
          <div className="text-center lg:text-right lg:pl-6 lg:border-l border-[#e9edef] space-y-2">
            <Skeleton className="h-3 w-16 mx-auto lg:ml-auto lg:mr-0" rounded="md" />
            <Skeleton className="h-9 w-28 mx-auto lg:ml-auto lg:mr-0" rounded="lg" />
            <Skeleton className="h-3 w-24 mx-auto lg:ml-auto lg:mr-0" rounded="md" />
          </div>
        </div>
      </div>

      <div className="px-5 py-4 sm:px-6 border-b border-[#f0f2f5]">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-xl border border-[#e9edef] bg-[#f8fafc]/80 px-4 py-3 min-h-[72px]"
            >
              <Skeleton className="h-9 w-9 shrink-0" rounded="lg" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-2.5 w-16" rounded="md" />
                <Skeleton className="h-4 w-24" rounded="md" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="px-5 py-4 sm:px-6 border-b border-[#f0f2f5]">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl border border-[#e9edef] bg-white px-4 py-3.5 min-h-[88px] space-y-2"
            >
              <Skeleton className="h-3 w-20" rounded="md" />
              <Skeleton className="h-7 w-12" rounded="md" />
              <Skeleton className="h-2.5 w-16" rounded="md" />
            </div>
          ))}
        </div>
      </div>

      <div className="px-5 py-4 sm:px-6 flex flex-col sm:flex-row flex-wrap justify-end gap-3 bg-[#f8fafc]/50 min-h-[72px]">
        <Skeleton className="h-9 w-full sm:w-[9.25rem] rounded-lg" rounded="lg" />
        <Skeleton className="h-9 w-full sm:w-[9.25rem] rounded-lg" rounded="lg" />
        <Skeleton className="h-9 w-full sm:w-[9.25rem] rounded-lg" rounded="lg" />
      </div>
    </>
  );
}

/** @deprecated Use SubscriptionOverviewCardSkeleton inside overview Card. */
export function BillingSubscriptionCardSkeleton() {
  return (
    <Card padding="none" className={`${SECTION_CARD} ${SUBSCRIPTION_OVERVIEW_CARD_MIN_CLASS}`}>
      <SubscriptionOverviewCardSkeleton />
    </Card>
  );
}

function UsageRowSkeleton() {
  return (
    <div className="rounded-xl border border-[#e9edef] bg-white px-4 py-3.5 min-h-[5.5rem] flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-28" rounded="md" />
          <Skeleton className="h-3 w-36" rounded="md" />
        </div>
        <Skeleton className="h-6 w-14 shrink-0" rounded="full" />
      </div>
      <Skeleton className="h-2 w-full shrink-0" rounded="full" />
    </div>
  );
}

/** Usage grid shimmer only — card shell + header stay mounted in BillingUsageSection. */
export function UsageGridSkeleton({ className = '' }) {
  return (
    <div className={className} aria-hidden>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 content-start h-full">
        {Array.from({ length: USAGE_SKELETON_SLOT_COUNT }).map((_, i) => (
          <UsageRowSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}

/** @deprecated Full-card usage skeleton — prefer UsageGridSkeleton inside BillingUsageSection. */
export function BillingUsageSectionSkeleton() {
  return (
    <SectionCardSkeleton>
      <BillingSectionHeaderSkeleton actions={1} />
      <UsageGridSkeleton className={`px-5 py-4 sm:px-6 sm:py-5 ${USAGE_GRID_BODY_MIN_CLASS}`} />
    </SectionCardSkeleton>
  );
}

function ChargeRowSkeleton() {
  return (
    <div className="rounded-xl border border-[#e9edef] bg-white px-4 py-3.5 min-h-[100px]">
      <div className="flex flex-col sm:flex-row sm:justify-between gap-3">
        <div className="flex-1 space-y-2">
          <div className="flex gap-2 flex-wrap">
            <Skeleton className="h-4 w-32" rounded="md" />
            <Skeleton className="h-5 w-16" rounded="full" />
            <Skeleton className="h-5 w-20" rounded="full" />
          </div>
          <Skeleton className="h-3 w-40" rounded="md" />
        </div>
        <div className="sm:text-right space-y-2 sm:pl-4 sm:border-l border-[#f0f2f5] shrink-0">
          <Skeleton className="h-3 w-12 sm:ml-auto" rounded="md" />
          <Skeleton className="h-6 w-20 sm:ml-auto" rounded="md" />
        </div>
      </div>
    </div>
  );
}

/** Pending charges body shimmer (card + header stay mounted). */
export function PendingChargesBodySkeleton({ className = '' }) {
  return (
    <div className={className} aria-hidden>
      <div className="border-b border-[#f0f2f5] px-5 py-4 sm:px-6 min-h-[7.5rem]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3 flex-1">
            <SkeletonCircle size={40} />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-3 w-36" rounded="md" />
              <Skeleton className="h-8 w-28" rounded="lg" />
              <Skeleton className="h-3 w-44" rounded="md" />
            </div>
          </div>
          <Skeleton className="h-16 w-full sm:max-w-md rounded-xl" rounded="xl" />
        </div>
      </div>
      <div className="px-5 py-4 sm:px-6 sm:py-5">
        <Skeleton className="h-3 w-32 mb-3" rounded="md" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <ChargeRowSkeleton />
          <ChargeRowSkeleton />
        </div>
      </div>
    </div>
  );
}

/** @deprecated Use PendingChargesBodySkeleton inside BillingPendingChargesSection. */
export function BillingPendingChargesSectionSkeleton() {
  return (
    <SectionCardSkeleton>
      <BillingSectionHeaderSkeleton actions={1} />
      <PendingChargesBodySkeleton />
    </SectionCardSkeleton>
  );
}

function BillCardSkeleton() {
  return (
    <div className="rounded-lg border border-[#e9edef] bg-white px-3 py-2.5 sm:px-4 min-h-[3.25rem]">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <Skeleton className="h-4 w-16" rounded="md" />
          <Skeleton className="h-5 w-20" rounded="full" />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Skeleton className="h-5 w-16" rounded="md" />
          <Skeleton className="h-8 w-24" rounded="lg" />
        </div>
      </div>
      <Skeleton className="h-3 w-full max-w-md mt-2" rounded="md" />
    </div>
  );
}

/** Pending bills body shimmer (card + header stay mounted). */
export function PendingBillsBodySkeleton({ className = '', compact = false }) {
  if (compact) {
    return (
      <div className={className} aria-hidden>
        <div className="px-4 py-3 sm:px-5 space-y-2">
          <Skeleton className="h-14 w-full rounded-lg" rounded="lg" />
          <BillCardSkeleton />
        </div>
      </div>
    );
  }

  return (
    <div className={className} aria-hidden>
      <div className="border-b border-[#f0f2f5] px-4 py-3 sm:px-5 min-h-[4.5rem]">
        <div className="flex items-center gap-2.5">
          <SkeletonCircle size={32} />
          <div className="space-y-1.5 flex-1">
            <Skeleton className="h-2.5 w-28" rounded="md" />
            <Skeleton className="h-6 w-32" rounded="lg" />
          </div>
        </div>
      </div>
      <div className="px-4 py-3 sm:px-5 sm:py-4">
        <Skeleton className="h-2.5 w-24 mb-2" rounded="md" />
        <BillCardSkeleton />
      </div>
    </div>
  );
}

/** @deprecated Use PendingBillsBodySkeleton inside BillingPendingBillPaymentSection. */
export function BillingPendingBillPaymentSectionSkeleton() {
  return (
    <SectionCardSkeleton>
      <BillingSectionHeaderSkeleton actions={1} />
      <PendingBillsBodySkeleton />
    </SectionCardSkeleton>
  );
}

function InvoiceTableRowSkeleton() {
  return (
    <tr className="border-b border-[#f0f2f5]">
      <td className="px-4 py-3">
        <Skeleton className="h-4 w-24" rounded="md" />
      </td>
      <td className="px-4 py-3 hidden md:table-cell">
        <Skeleton className="h-4 w-40" rounded="md" />
      </td>
      <td className="px-4 py-3">
        <Skeleton className="h-4 w-20" rounded="md" />
      </td>
      <td className="px-4 py-3 text-right">
        <Skeleton className="h-4 w-16 ml-auto" rounded="md" />
      </td>
      <td className="px-4 py-3">
        <Skeleton className="h-5 w-16" rounded="full" />
      </td>
      <td className="px-4 py-3 text-right">
        <Skeleton className="h-4 w-10 ml-auto" rounded="md" />
      </td>
    </tr>
  );
}

/** Invoice history table. */
export function BillingInvoicesSectionSkeleton() {
  return (
    <SectionCardSkeleton minHeight={400}>
      <BillingSectionHeaderSkeleton actions={1} />
      <div className="px-5 py-4 sm:px-6 border-b border-[#f0f2f5] min-h-[52px]">
        <div className="flex gap-6">
          <Skeleton className="h-3 w-16" rounded="md" />
          <Skeleton className="h-3 w-28" rounded="md" />
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px]">
          <thead>
            <tr className="bg-[#f8fafc]">
              {Array.from({ length: 6 }).map((_, i) => (
                <th key={i} className="px-4 py-2.5">
                  <Skeleton className="h-2.5 w-14" rounded="md" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 5 }).map((_, i) => (
              <InvoiceTableRowSkeleton key={i} />
            ))}
          </tbody>
        </table>
      </div>
    </SectionCardSkeleton>
  );
}

function EntitlementBlockSkeleton() {
  return (
    <div className="border-l-[3px] border-l-[#e9edef]">
      <div className="flex items-center gap-3 px-4 py-3">
        <Skeleton className="h-8 w-8 shrink-0" rounded="lg" />
        <SkeletonText lines={2} className="flex-1" />
        <Skeleton className="h-5 w-10 shrink-0" rounded="md" />
      </div>
    </div>
  );
}

/** Entitlements tab. */
export function BillingEntitlementsSectionSkeleton() {
  return (
    <SectionCardSkeleton minHeight={420}>
      <BillingSectionHeaderSkeleton actions={1} />
      <div className="border-b border-[#f0f2f5] bg-gradient-to-r from-[#f8fafc] via-white to-[#f8fafc] px-5 py-3.5 sm:px-6">
        <div className="overflow-hidden rounded-xl border border-[#e9edef] bg-white">
          <div className="grid grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-[#f0f2f5]">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-2 px-3 py-3">
                <Skeleton className="h-8 w-8 shrink-0" rounded="lg" />
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-8" rounded="md" />
                  <Skeleton className="h-2 w-14" rounded="md" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="px-5 py-4 sm:px-6 sm:py-5">
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
          <div className="rounded-xl border border-[#e9edef] bg-white overflow-hidden">
            <div className="flex items-center gap-3 border-b border-[#ede9fe] bg-[#f5f3ff]/50 px-4 py-3.5">
              <Skeleton className="h-9 w-9 shrink-0" rounded="lg" />
              <SkeletonText lines={2} className="flex-1" />
            </div>
            <div className="divide-y divide-[#f0f2f5]">
              <EntitlementBlockSkeleton />
            </div>
          </div>
          <div className="rounded-xl border border-[#e9edef] bg-white overflow-hidden">
            <div className="flex items-center gap-3 border-b border-[#f0f2f5] bg-[#f8fafc]/80 px-4 py-3.5">
              <Skeleton className="h-9 w-9 shrink-0" rounded="lg" />
              <SkeletonText lines={2} className="flex-1" />
            </div>
            <div className="divide-y divide-[#f0f2f5]">
              <EntitlementBlockSkeleton />
              <EntitlementBlockSkeleton />
              <EntitlementBlockSkeleton />
            </div>
          </div>
        </div>
      </div>
    </SectionCardSkeleton>
  );
}

/** Upgrade tab plan grid placeholder. */
export function BillingUpgradeSectionSkeleton() {
  return (
    <SectionCardSkeleton minHeight={360}>
      <BillingSectionHeaderSkeleton actions={1} />
      <div className="px-5 py-4 sm:px-6 sm:py-5">
        <Skeleton className="h-4 w-32 mb-4" rounded="md" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl border border-[#e9edef] bg-white p-5 min-h-[200px] space-y-3"
            >
              <Skeleton className="h-5 w-24" rounded="md" />
              <Skeleton className="h-8 w-20" rounded="lg" />
              <Skeleton className="h-3 w-full" rounded="md" />
              <Skeleton className="h-3 w-[80%]" rounded="md" />
              <Skeleton className="h-10 w-full mt-4" rounded="lg" />
            </div>
          ))}
        </div>
      </div>
    </SectionCardSkeleton>
  );
}
