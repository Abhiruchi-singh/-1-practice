import React, { useEffect } from 'react';
import { CalendarCheck, ShoppingBag, Sparkles, Store, TrendingUp } from 'lucide-react';
import { useLanguage } from '../../i18n';
import { useToast } from '../shared/Toast';
import { useCatalogModulePurchase } from '../../hooks/useCatalogModulePurchase.js';
import { useModulePricingDetails } from '../../hooks/useModulePricingDetails.js';
import { CATALOG_MODULE_ADDON } from '../../constants/catalogModuleAddon.js';
import ModuleUpgradeModalLayout from '../shared/ModuleUpgradeModalLayout.jsx';

const BENEFIT_ICONS = [Store, CalendarCheck, TrendingUp, Sparkles];

const CatalogModuleUpgradeModal = ({ open, onClose, onUnlocked }) => {
  const { t } = useLanguage();
  const toast = useToast();
  const { startPurchase, processing, error, clearError } = useCatalogModulePurchase({
    toast,
    onUnlocked,
  });
  const {
    pricing,
    loading: pricingLoading,
    error: pricingError,
    refetch: refetchPricing,
  } = useModulePricingDetails({
    moduleId: CATALOG_MODULE_ADDON.moduleId,
    enabled: open,
  });

  useEffect(() => {
    if (!open) clearError();
  }, [open, clearError]);

  const ct = (key, fallback) => t(`layout.catalogModule.${key}`, fallback);

  return (
    <ModuleUpgradeModalLayout
      open={open}
      onClose={onClose}
      processing={processing}
      theme="catalog"
      titleId="catalog-module-upgrade-title"
      closeLabel={ct('close', 'Close')}
      badge={ct('badge', 'Premium add-on')}
      title={ct('title', 'Unlock your Service Catalogue')}
      subtitle={ct(
        'subtitle',
        'List your services, accept bookings around the clock, and grow your practice with a catalogue built for astrologers and wellness professionals.',
      )}
      unlockTitle={ct('unlockTitle', "What you'll unlock")}
      benefits={[
        ct('benefit1', 'Showcase services with a professional online catalogue'),
        ct('benefit2', 'Accept bookings directly from clients — 24/7'),
        ct('benefit3', 'Manage providers, pricing, packages & special offers'),
        ct('benefit4', 'Turn your expertise into steady, scalable revenue'),
      ]}
      benefitIcons={BENEFIT_ICONS}
      motivation={ct('motivation', 'Join professionals who sell smarter — not harder.')}
      buyNowLabel={ct('buyNow', 'Buy Now — Unlock Catalogue')}
      processingLabel={ct('processing', 'Starting checkout…')}
      laterLabel={ct('later', 'Maybe later')}
      pricing={pricing}
      pricingLoading={pricingLoading}
      pricingError={pricingError}
      onRetryPricing={refetchPricing}
      checkoutError={error}
      onStartPurchase={startPurchase}
      icon={ShoppingBag}
    />
  );
};

export default CatalogModuleUpgradeModal;
