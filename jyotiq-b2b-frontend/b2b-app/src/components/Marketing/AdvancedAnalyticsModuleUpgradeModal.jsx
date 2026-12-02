import React, { useEffect } from 'react';
import { BarChart3, LineChart, PieChart, Sparkles, Target, TrendingUp } from 'lucide-react';
import { useLanguage } from '../../i18n';
import { useToast } from '../shared/Toast';
import { useAnalyticsModulePurchase } from '../../hooks/useAnalyticsModulePurchase.js';
import { useModulePricingDetails } from '../../hooks/useModulePricingDetails.js';
import { ANALYTICS_MODULE_ADDON } from '../../constants/analyticsModuleAddon.js';
import ModuleUpgradeModalLayout from '../shared/ModuleUpgradeModalLayout.jsx';

const BENEFIT_ICONS = [LineChart, TrendingUp, Target, PieChart];

const AdvancedAnalyticsModuleUpgradeModal = ({ open, onClose, onUnlocked }) => {
  const { t } = useLanguage();
  const toast = useToast();
  const { startPurchase, processing, error, clearError } = useAnalyticsModulePurchase({
    toast,
    onUnlocked,
  });
  const {
    pricing,
    loading: pricingLoading,
    error: pricingError,
    refetch: refetchPricing,
  } = useModulePricingDetails({
    moduleId: ANALYTICS_MODULE_ADDON.moduleId,
    enabled: open,
  });

  useEffect(() => {
    if (!open) clearError();
  }, [open, clearError]);

  const at = (key, fallback) => t(`layout.analyticsModule.${key}`, fallback);

  return (
    <ModuleUpgradeModalLayout
      open={open}
      onClose={onClose}
      processing={processing}
      theme="analytics"
      titleId="analytics-module-upgrade-title"
      closeLabel={at('close', 'Close')}
      badge={at('badge', 'Premium add-on')}
      title={at('title', 'Unlock Advanced Analytics')}
      subtitle={at(
        'subtitle',
        'See what is working, fix what is not, and scale your campaigns with rich analytics built for growth-focused businesses.',
      )}
      unlockTitle={at('unlockTitle', "What you'll unlock")}
      benefits={[
        at('benefit1', 'Deep campaign performance insights across WhatsApp & email'),
        at('benefit2', 'Track delivery, read rates, replies & conversion metrics'),
        at('benefit3', 'Filter analytics by campaign, time range & channel'),
        at('benefit4', 'Make data-driven decisions to grow your outreach ROI'),
      ]}
      benefitIcons={BENEFIT_ICONS}
      motivation={at('motivation', 'Turn campaign data into your competitive advantage.')}
      buyNowLabel={at('buyNow', 'Buy Now — Unlock Advanced Analytics')}
      processingLabel={at('processing', 'Starting checkout…')}
      laterLabel={at('later', 'Maybe later')}
      pricing={pricing}
      pricingLoading={pricingLoading}
      pricingError={pricingError}
      onRetryPricing={refetchPricing}
      checkoutError={error}
      onStartPurchase={startPurchase}
      icon={BarChart3}
    />
  );
};

export default AdvancedAnalyticsModuleUpgradeModal;
