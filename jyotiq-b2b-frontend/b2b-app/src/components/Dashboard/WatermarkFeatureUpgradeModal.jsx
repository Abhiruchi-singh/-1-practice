import React from 'react';
import { Crown, Download, Share2, Sparkles } from 'lucide-react';
import { WATERMARK_ADDON_FEATURE } from '../../constants/addonFeatures.js';
import { useFeaturePricingDetails } from '../../hooks/useFeaturePricingDetails.js';
import ModuleUpgradeModalLayout from '../shared/ModuleUpgradeModalLayout.jsx';

const BENEFIT_ICONS = [Sparkles, Download, Share2];

const WatermarkFeatureUpgradeModal = ({
  open,
  onClose,
  onUnlock,
  processing,
  checkoutError,
}) => {
  const {
    pricing,
    loading: pricingLoading,
    error: pricingError,
    refetch: refetchPricing,
  } = useFeaturePricingDetails({
    featureId: WATERMARK_ADDON_FEATURE.featureId,
    enabled: open,
  });

  return (
    <ModuleUpgradeModalLayout
      open={open}
      onClose={onClose}
      processing={processing}
      theme="watermark"
      titleId="watermark-feature-upgrade-title"
      closeLabel="Close"
      badge="Premium add-on"
      title="Remove review watermark"
      subtitle="Remove the GroVIT watermark from all your review cards and share polished, brand-ready visuals."
      unlockTitle="What you'll unlock"
      benefits={[
        'Clean, watermark-free review cards',
        'Professional brand presentation',
        'Unlimited downloads & shares',
      ]}
      benefitIcons={BENEFIT_ICONS}
      motivation="Present your best reviews without distractions."
      buyNowLabel="Unlock watermark removal"
      processingLabel="Starting checkout…"
      laterLabel="Maybe later"
      pricing={pricing}
      pricingLoading={pricingLoading}
      pricingError={pricingError}
      onRetryPricing={refetchPricing}
      checkoutError={checkoutError}
      onStartPurchase={onUnlock}
      icon={Crown}
    />
  );
};

export default WatermarkFeatureUpgradeModal;
