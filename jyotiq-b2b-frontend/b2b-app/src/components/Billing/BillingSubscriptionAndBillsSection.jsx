import React from 'react';
import { ArrowUpCircle, Shield } from 'lucide-react';
import { CURRENT_PLAN_BODY_MIN_CLASS } from './billingLayoutConstants.js';
import {
  PlanAndBillingHeaderActionsSkeleton,
  CurrentPlanBodySkeleton,
} from './BillingSectionSkeletons.jsx';
import BillingSectionBody from './BillingSectionBody.jsx';
import BillingOverviewQuickLinks from './BillingOverviewQuickLinks.jsx';
import { overviewTheme } from './billingOverviewTheme.js';
import {
  formatBillingCycle,
  formatBillingDate,
  formatMoney,
} from '../../utils/billingDisplay.js';

function cycleUnitLabel(cycle) {
  const c = String(cycle || '').toUpperCase();
  if (c === 'MONTHLY') return 'month';
  if (c === 'YEARLY') return 'year';
  return formatBillingCycle(cycle).toLowerCase();
}

function WalletBadge({ children }) {
  return <span className={overviewTheme.walletBadge}>{children}</span>;
}

function DateCell({ label, value, emphasis = false }) {
  return (
    <div className="min-w-0">
      <p className={overviewTheme.walletDateLabel}>{label}</p>
      <p
        className={`mt-0.5 text-[11px] sm:text-[12px] font-bold tabular-nums truncate ${
          emphasis ? overviewTheme.walletDateEmphasis : overviewTheme.walletDateValue
        }`}
      >
        {value || '—'}
      </p>
    </div>
  );
}

function buildWalletDescription(bt, { statusLabel, billingCycle, renewsOn }) {
  const note = bt('gstIncluded', 'GST included');

  if (!renewsOn || renewsOn === '—') {
    return bt(
      'currentPlanSectionDesc',
      'Manage your subscription details, billing cycle, and plan access from here.',
    );
  }

  const template = bt(
    'currentPlanWalletDesc',
    '{status} {cycle} plan · renews {date}. {note}. Review your billing period below or upgrade anytime.',
  );

  return template
    .replace('{status}', statusLabel)
    .replace('{cycle}', billingCycle.toLowerCase())
    .replace('{date}', renewsOn)
    .replace('{note}', note);
}

/**
 * Membership wallet (light brand blue left) + explore tile grid (right).
 * Intentionally unlike standard dashboard cards.
 */
const BillingSubscriptionAndBillsSection = ({
  bt,
  subscriptionLoading,
  subscription,
  activePlanName,
  currentPlanSummary = null,
  onViewEntitlements,
  onUpgrade,
  onNavigateTab,
}) => {
  const planName =
    activePlanName || currentPlanSummary?.name || bt('currentPlan', 'Current subscription');
  const billingCycle = formatBillingCycle(
    subscription?.billing_cycle ?? currentPlanSummary?.billingCycle,
  );
  const periodStart = formatBillingDate(subscription?.starts_at);
  const renewsOn = formatBillingDate(subscription?.renews_at ?? subscription?.ends_at);
  const periodEnd = formatBillingDate(subscription?.ends_at);
  const amountLabel =
    currentPlanSummary?.displayPrice ||
    formatMoney(subscription?.base_amount, subscription?.currency_code);
  const cycleUnit = cycleUnitLabel(subscription?.billing_cycle ?? currentPlanSummary?.billingCycle);

  const statusLabel = subscription?.status
    ? String(subscription.status).charAt(0) + String(subscription.status).slice(1).toLowerCase()
    : '—';

  const walletDesc = buildWalletDescription(bt, {
    statusLabel,
    billingCycle,
    renewsOn,
  });

  const statusBadges = subscriptionLoading ? (
    <PlanAndBillingHeaderActionsSkeleton />
  ) : (
    <div className="flex flex-wrap items-center gap-1.5">
      <WalletBadge>{statusLabel}</WalletBadge>
      <WalletBadge>{billingCycle}</WalletBadge>
    </div>
  );

  const subscriptionBody = (
    <div className={overviewTheme.split}>
      {/* Left — membership wallet */}
      <section className={overviewTheme.wallet}>
        <div className={overviewTheme.walletPattern} aria-hidden />
        <div className={overviewTheme.walletGrid} aria-hidden />

        <div className="relative flex flex-1 flex-col">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#1d4ed8]">
              {bt('yourCurrentPlanTitle', 'Your current plan')}
            </p>
            {statusBadges}
          </div>

          <h3 className="mt-3 text-[22px] sm:text-[26px] font-black leading-[1.1] tracking-tight truncate text-[#0f172a]">
            {planName}
          </h3>

          <div className="mt-2 flex flex-wrap items-end gap-x-2 gap-y-1">
            <span className="text-[30px] sm:text-[34px] font-black tabular-nums leading-none tracking-tight text-[#1d4ed8]">
              {amountLabel}
            </span>
            <span className="pb-0.5 text-[13px] font-semibold text-[#64748b]">/ {cycleUnit}</span>
          </div>

          <p className={overviewTheme.walletMeta}>
            {billingCycle} billing
            <span className="mx-1.5 text-[#94a3b8]">·</span>
            {bt('gstIncluded', 'GST included')}
          </p>

          <p className={overviewTheme.walletDesc}>{walletDesc}</p>

          <div
            className={`mt-3 grid grid-cols-3 gap-2 border-t ${overviewTheme.walletDivider} pt-3`}
          >
            <DateCell label={bt('periodStart', 'Period start')} value={periodStart} />
            <DateCell label={bt('periodEnd', 'Period end')} value={periodEnd} />
            <DateCell label={bt('renewsOn', 'Renews on')} value={renewsOn} emphasis />
          </div>

          <div className="mt-auto pt-3 flex flex-col gap-1.5 sm:flex-row">
            <button type="button" onClick={onViewEntitlements} className={overviewTheme.walletBtnSecondary}>
              <Shield size={13} />
              {bt('viewEntitlements', 'View plan access')}
            </button>
            <button type="button" onClick={onUpgrade} className={overviewTheme.walletBtnPrimary}>
              <ArrowUpCircle size={14} />
              {bt('upgradePlans', 'Upgrade plan')}
            </button>
          </div>
        </div>
      </section>

      {/* Right — explore tiles */}
      {onNavigateTab ? (
        <section className={overviewTheme.exploreCol}>
          <BillingOverviewQuickLinks bt={bt} onNavigate={onNavigateTab} variant="tiles" />
        </section>
      ) : null}
    </div>
  );

  return (
    <div className={`${overviewTheme.shell} w-full`} aria-busy={subscriptionLoading}>
      <BillingSectionBody
        loading={subscriptionLoading}
        bodyClassName={CURRENT_PLAN_BODY_MIN_CLASS}
        skeleton={<CurrentPlanBodySkeleton />}
      >
        {subscriptionBody}
      </BillingSectionBody>
    </div>
  );
};

export default BillingSubscriptionAndBillsSection;
