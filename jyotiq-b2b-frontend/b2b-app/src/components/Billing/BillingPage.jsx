import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CreditCard,
  RefreshCw,
  Shield,
  Receipt,
  XCircle,
  LayoutGrid,
  ArrowUpCircle,
  BarChart3,
} from 'lucide-react';
import PageWrapper, { ActionBtn } from '../Layout/PageWrapper';
import { Card, Button, SubPageWrapper, SpinnerPage } from '../ui';
import { useLanguage } from '../../i18n';
import { fetchEffectiveBilling } from '../../services/billingService.js';
import { usePricingCatalog } from '../../hooks/usePricingCatalog.js';
import useBusinessProfileGate from '../../hooks/useBusinessProfileGate.js';
import BusinessProfileIncompleteCard from '../BusinessProfile/BusinessProfileIncompleteCard.jsx';
import BillingChoosePlanCard from './BillingChoosePlanCard.jsx';
import BillingUpgradeSection from './BillingUpgradeSection.jsx';
import BillingInvoicesSection from './BillingInvoicesSection.jsx';
import BillingOverviewTab from './BillingOverviewTab.jsx';
import BillingUsageSection from './BillingUsageSection.jsx';
import BillingEntitlementsSection from './BillingEntitlementsSection.jsx';
import {
  BillingEntitlementsSectionSkeleton,
  BillingUpgradeSectionSkeleton,
} from './BillingSectionSkeletons.jsx';
import {
  formatBillingDate,
  subscriptionStatusVariant,
} from '../../utils/billingDisplay.js';
import { MISSING_BUSINESS_PROFILE_MESSAGE } from '../../utils/businessProfile.js';

const TABS = [
  { id: 'overview', icon: LayoutGrid },
  { id: 'usage', icon: BarChart3 },
  { id: 'invoices', icon: Receipt },
  { id: 'entitlements', icon: Shield },
  { id: 'upgrade', icon: ArrowUpCircle },
];

const BillingPage = () => {
  const { t } = useLanguage();
  const bt = useCallback((key, fallback) => {
    const v = t(`billing.${key}`);
    return v && v !== `billing.${key}` ? v : fallback;
  }, [t]);

  const bpt = useCallback((key, fallback) => {
    const v = t(`businessProfile.${key}`);
    return v && v !== `businessProfile.${key}` ? v : fallback;
  }, [t]);

  const {
    profileState,
    profileError,
    handleProfileComplete,
    refreshProfile,
    isChecking,
    isMissing,
    isReady,
  } = useBusinessProfileGate();

  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [invoicesRefreshKey, setInvoicesRefreshKey] = useState(0);
  const [usageRefreshKey, setUsageRefreshKey] = useState(0);
  const [pendingChargesRefreshKey, setPendingChargesRefreshKey] = useState(0);
  const [pendingBillsRefreshKey, setPendingBillsRefreshKey] = useState(0);
  const [error, setError] = useState('');
  const [noActiveSubscription, setNoActiveSubscription] = useState(false);
  const [subscription, setSubscription] = useState(null);
  const [entitlements, setEntitlements] = useState([]);

  const subscriptionId =
    subscription?.id ?? subscription?.subscription_id ?? subscription?.subscriptionId;

  const catalog = usePricingCatalog({
    excludeIncludedModules: true,
    alignWithActiveSubscription: true,
    includePlanTaxPricing: true,
    subscriptionId,
    billingSubscription: subscription,
  });
  const { refetch: refetchCatalog } = catalog;

  const loadBilling = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');

      try {
        const data = await fetchEffectiveBilling();
        setNoActiveSubscription(Boolean(data.noActiveSubscription));
        setSubscription(data.subscription);
        setEntitlements(data.entitlements);
        if (isRefresh) {
          refetchCatalog();
          setInvoicesRefreshKey((k) => k + 1);
          setUsageRefreshKey((k) => k + 1);
          setPendingChargesRefreshKey((k) => k + 1);
          setPendingBillsRefreshKey((k) => k + 1);
        }
      } catch (err) {
        if (err?.message === MISSING_BUSINESS_PROFILE_MESSAGE) {
          await refreshProfile(true);
        } else {
          setError(err?.message || bt('loadError', 'Failed to load billing information.'));
          setNoActiveSubscription(false);
          setSubscription(null);
          setEntitlements([]);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [bt, refetchCatalog, refreshProfile],
  );

  const loadBillingRef = useRef(loadBilling);
  loadBillingRef.current = loadBilling;

  useEffect(() => {
    if (!isReady) return;
    loadBillingRef.current(false);
  }, [isReady]);

  const onProfileComplete = useCallback(
    (business) => {
      handleProfileComplete(business);
      setLoading(true);
      refetchCatalog();
    },
    [handleProfileComplete, refetchCatalog],
  );

  const goToUpgradeTab = useCallback(() => {
    setActiveTab('upgrade');
  }, []);

  const initializeBilling = useCallback(
    async (isRefresh = false) => {
      const result = await refreshProfile(isRefresh);
      if (result.status === 'ready') {
        await loadBilling(isRefresh);
      } else if (result.status !== 'missing') {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [refreshProfile, loadBilling],
  );

  const activePlanName = useMemo(() => {
    if (catalog.subscriptionContext?.tierName) {
      return catalog.subscriptionContext.tierName;
    }
    const match = catalog.processedPlans?.find((p) => p.id === catalog.activePlanId);
    return match?.name || null;
  }, [catalog.processedPlans, catalog.activePlanId, catalog.subscriptionContext]);

  const staticPageSubtitle = bt(
    'subtitle',
    'Manage your subscription, entitlements, and upgrades',
  );

  const tabLabel = (id) => {
    const key = `billing.tab${id.charAt(0).toUpperCase()}${id.slice(1)}`;
    return t(key);
  };

  const headerToolbar = (
    <div
      className="flex items-center gap-0.5 p-0.5 bg-white border border-[#e9edef] rounded-full shadow-sm shrink-0 max-w-full overflow-x-auto"
      role="tablist"
      aria-label={bt('title', 'Billing sections')}
    >
      {TABS.map(({ id, icon: Icon }) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={activeTab === id}
          title={tabLabel(id)}
          onClick={() => setActiveTab(id)}
          className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-[12px] font-semibold transition-colors whitespace-nowrap ${
            activeTab === id
              ? 'bg-[#1d4ed8] text-white shadow-sm'
              : 'text-[#667781] hover:bg-[#f0f2f5] hover:text-[#111b21]'
          }`}
        >
          <Icon size={13} strokeWidth={activeTab === id ? 2.25 : 2} />
          <span className="hidden sm:inline">{tabLabel(id)}</span>
        </button>
      ))}
    </div>
  );

  const headerRight = (
    <ActionBtn
      onClick={() => initializeBilling(true)}
      title={bt('refresh', 'Refresh')}
      active={refreshing}
    >
      <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
    </ActionBtn>
  );

  const pageShell = (children) => (
    <PageWrapper
      title={bt('title', 'Billing & Plans')}
      subtitle={staticPageSubtitle}
      icon={CreditCard}
      headerToolbar={headerToolbar}
      headerRight={headerRight}
    >
      {children}
    </PageWrapper>
  );

  if (isChecking) {
    return pageShell(<SpinnerPage label={bt('loading', 'Loading billing…')} />);
  }

  if (isMissing) {
    return pageShell(
      <SubPageWrapper>
        <BusinessProfileIncompleteCard
          subtitle={bpt(
            'billingSubtitle',
            'Set up your business details to view billing, subscriptions, and payment history.',
          )}
          onComplete={onProfileComplete}
        />
      </SubPageWrapper>,
    );
  }

  const displayError = error || (profileState === 'error' ? profileError : '');

  if (displayError && !loading && !noActiveSubscription) {
    return pageShell(
      <SubPageWrapper>
        <Card padding="lg" className="max-w-lg mx-auto text-center">
          <XCircle size={32} className="mx-auto text-[#e53935] mb-3" />
          <p className="text-[14px] font-semibold text-[#111b21] mb-2">{displayError}</p>
          <Button variant="primary" size="sm" onClick={() => initializeBilling(false)}>
            {bt('tryAgain', 'Try again')}
          </Button>
        </Card>
      </SubPageWrapper>,
    );
  }

  const statusVariant = subscriptionStatusVariant(subscription?.status);
  const showOverview = activeTab === 'overview';
  const subscriptionReady = !loading && !displayError && isReady && !noActiveSubscription;

  const choosePlanCard = (
    <BillingChoosePlanCard bt={bt} onViewPlans={goToUpgradeTab} />
  );

  const showPlanPrompt = noActiveSubscription && activeTab !== 'upgrade';

  return pageShell(
    <SubPageWrapper maxWidth="max-w-[1500px]" innerClassName="space-y-4 pb-6 w-full">
      {subscriptionReady && subscription?.canceled_at && (
        <Card padding="md" variant="flat" className="border-[#f9dddb] bg-[#fff5f5] w-full">
          <p className="text-[13px] font-semibold text-[#e53935]">
            {bt('canceled', 'Canceled')} {formatBillingDate(subscription.canceled_at)}
            {subscription.cancel_reason && ` — ${subscription.cancel_reason}`}
          </p>
        </Card>
      )}

      {showOverview &&
        (showPlanPrompt ? (
          choosePlanCard
        ) : (
          <BillingOverviewTab
            bt={bt}
            subscriptionLoading={loading}
            subscription={subscription}
            activePlanName={activePlanName}
            statusVariant={statusVariant}
            currentPlanSummary={catalog.currentPlanSummary}
            pendingBillsRefreshKey={pendingBillsRefreshKey}
            pendingChargesRefreshKey={pendingChargesRefreshKey}
            onViewEntitlements={() => setActiveTab('entitlements')}
            onUpgrade={() => setActiveTab('upgrade')}
            onNavigateTab={setActiveTab}
          />
        ))}

      {activeTab === 'usage' && (showPlanPrompt ? choosePlanCard : <BillingUsageSection refreshKey={usageRefreshKey} bt={bt} />)}

      {activeTab === 'invoices' &&
        (showPlanPrompt ? choosePlanCard : <BillingInvoicesSection refreshKey={invoicesRefreshKey} bt={bt} />)}

      {activeTab === 'entitlements' &&
        (showPlanPrompt ? (
          choosePlanCard
        ) : loading ? (
          <BillingEntitlementsSectionSkeleton />
        ) : (
          <BillingEntitlementsSection entitlements={entitlements} bt={bt} />
        ))}

      {activeTab === 'upgrade' &&
        (catalog.loading ? (
          <BillingUpgradeSectionSkeleton />
        ) : (
          <BillingUpgradeSection catalog={catalog} />
        ))}
    </SubPageWrapper>,
  );
};

export default BillingPage;
