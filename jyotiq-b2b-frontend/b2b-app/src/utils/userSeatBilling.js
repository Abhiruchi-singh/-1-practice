import {
  formatServiceMoney,
  formatServicePlanLabel,
} from './serviceAccessDisplay.js';

/**
 * Derive display-friendly seat billing from checkPricingAccess (USERS) response.
 * @param {object|null|undefined} userQuota
 */
export function deriveUserSeatBilling(userQuota) {
  if (!userQuota) return null;

  const quota = userQuota.quota ?? {};
  const effectiveLimit =
    userQuota.effectiveLimit ?? quota.effective_limit ?? null;
  const currentUsage =
    userQuota.currentUsage ?? quota.current_usage ?? 0;
  const currency = quota.currency_code ?? 'INR';
  const planLabel = formatServicePlanLabel(quota.plan_name);
  const freeRemaining =
    effectiveLimit != null ? Math.max(0, effectiveLimit - currentUsage) : null;
  const usageAfterAdd = currentUsage + 1;
  const atOrOverLimit =
    effectiveLimit != null && currentUsage >= effectiveLimit;
  const withinQuota = userQuota.withinQuota === true;
  const overageCost = Number(userQuota.overageCost ?? 0);
  const overageUnits = Number(userQuota.overageUnits ?? 0);
  const breakdown = Array.isArray(userQuota.breakdown) ? userQuota.breakdown : [];
  const willIncurOverage = !withinQuota && overageCost > 0;
  const formattedOverage = formatServiceMoney(overageCost, currency);
  const formattedZero = formatServiceMoney(0, currency);
  const existingOverageUnits = Number(quota.overage_units ?? 0);

  const usagePercent =
    effectiveLimit != null && effectiveLimit > 0
      ? Math.round((currentUsage / effectiveLimit) * 100)
      : 0;

  return {
    effectiveLimit,
    currentUsage,
    currency,
    planLabel,
    freeRemaining,
    usageAfterAdd,
    atOrOverLimit,
    withinQuota,
    overageCost,
    overageUnits,
    breakdown,
    willIncurOverage,
    formattedOverage,
    formattedZero,
    existingOverageUnits,
    usagePercent,
    quota,
  };
}
