/** Display helpers for usage summary UI */

import { formatAccessCodeLabel, formatBillingDate, formatServiceCodeLabel } from './billingDisplay.js';

function formatPlanCodeLabel(planCode) {
  if (!planCode) return null;
  return formatAccessCodeLabel(String(planCode).replace(/_/g, ' '));
}

function usagePercentFromCounts(used, limit) {
  const total = Number(limit);
  const current = Number(used);
  if (!Number.isFinite(total) || total <= 0) {
    return current > 0 ? 100 : 0;
  }
  return Math.min(100, (current / total) * 100);
}

/**
 * Maps GET /pricing/usage payload to the shape used by BillingUsageSection.
 * @param {object|null|undefined} raw
 */
export function normalizeUsageSummaryResponse(raw) {
  const summary = Array.isArray(raw?.summary) ? raw.summary : [];

  const services = summary.map((item) => {
    const effectiveLimit = Number(item?.effective_limit ?? 0) || 0;
    const currentUsage = Number(item?.current_usage ?? 0) || 0;

    return {
      serviceCode: item?.service_code ?? '',
      serviceLabel: formatServiceCodeLabel(item?.service_code),
      usedCount: currentUsage,
      totalAllowed: effectiveLimit,
      freeLimit: Number(item?.base_limit ?? 0) || 0,
      addonLimit: Number(item?.addon_limit ?? 0) || 0,
      remaining: Number(item?.remaining ?? 0) || 0,
      overageUnits: Number(item?.overage_units ?? 0) || 0,
      accruedOverageCost: Number(item?.accrued_overage_cost ?? 0) || 0,
      usagePercent: usagePercentFromCounts(currentUsage, effectiveLimit),
      isUnlimited: false,
      billingCycleStart: item?.billing_cycle_start ?? null,
      billingCycleEnd: item?.billing_cycle_end ?? null,
      planCode: item?.plan_code ?? null,
    };
  });

  const first = summary[0];
  const plan = first
    ? {
        planName: formatPlanCodeLabel(first.plan_code),
        plan_code: first.plan_code ?? null,
        billingCycleStart: first.billing_cycle_start ?? null,
        billing_cycle_start: first.billing_cycle_start ?? null,
      }
    : null;

  return {
    plan,
    services,
    totalOverageCost: Number(raw?.totalOverageCost ?? 0) || 0,
  };
}

/**
 * @param {number|null|undefined} percent
 */
export function usagePercentBarWidth(percent) {
  const n = Number(percent);
  if (!Number.isFinite(n)) return 0;
  return Math.min(100, Math.max(0, n));
}

/**
 * @param {number|null|undefined} percent
 * @returns {'brand'|'warning'|'danger'}
 */
export function usagePercentAccent(percent) {
  const n = Number(percent);
  if (!Number.isFinite(n) || n < 70) return 'brand';
  if (n < 90) return 'warning';
  return 'danger';
}

const ACCENT_BAR = {
  brand: 'bg-[#1d4ed8]',
  warning: 'bg-amber-500',
  danger: 'bg-[#e53935]',
};

/**
 * @param {'brand'|'warning'|'danger'} accent
 */
export function usageBarClass(accent) {
  return ACCENT_BAR[accent] || ACCENT_BAR.brand;
}

/**
 * @param {object|null} plan
 */
export function formatUsagePlanLabel(plan) {
  if (!plan) return null;
  const name = plan.planName ?? plan.plan_name ?? plan.name;
  if (!name) return null;
  return String(name).charAt(0).toUpperCase() + String(name).slice(1);
}

/**
 * @param {object|null} plan
 */
export function formatUsageCycleStart(plan) {
  const raw = plan?.billingCycleStart ?? plan?.billing_cycle_start ?? plan?.cycleStart;
  return formatBillingDate(raw);
}

/**
 * @param {object} service
 */
export function formatUsageCounts(service) {
  if (service.isUnlimited) {
    return `${service.usedCount ?? 0} used · Unlimited`;
  }
  const used = service.usedCount ?? 0;
  const total = service.totalAllowed ?? service.freeLimit ?? 0;
  const remaining = service.remaining ?? Math.max(0, total - used);
  const overage = Number(service.overageUnits ?? 0) || 0;
  if (overage > 0) {
    return `${used} / ${total} used · ${overage} over limit`;
  }
  return `${used} / ${total} used · ${remaining} left`;
}
