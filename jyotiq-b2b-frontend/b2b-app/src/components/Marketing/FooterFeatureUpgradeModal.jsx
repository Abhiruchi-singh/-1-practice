import React from 'react';
import { MessageSquareText, PenLine, Sparkles, Type } from 'lucide-react';
import { useLanguage } from '../../i18n';
import { FOOTER_ADDON_FEATURE } from '../../constants/addonFeatures.js';
import { useFeaturePricingDetails } from '../../hooks/useFeaturePricingDetails.js';
import ModuleUpgradeModalLayout from '../shared/ModuleUpgradeModalLayout.jsx';

const BENEFIT_ICONS = [PenLine, Type, Sparkles];

const FooterFeatureUpgradeModal = ({
  open,
  onClose,
  onUnlock,
  processing,
  checkoutError,
}) => {
  const { t } = useLanguage();
  const ft = (key, fallback) => t(`marketing.createTemplateForm.${key}`, fallback);

  const {
    pricing,
    loading: pricingLoading,
    error: pricingError,
    refetch: refetchPricing,
  } = useFeaturePricingDetails({
    featureId: FOOTER_ADDON_FEATURE.featureId,
    enabled: open,
  });

  return (
    <ModuleUpgradeModalLayout
      open={open}
      onClose={onClose}
      processing={processing}
      theme="footer"
      titleId="footer-feature-upgrade-title"
      closeLabel={ft('footerModalClose', 'Close')}
      badge={ft('footerBadge', 'Premium add-on')}
      title={ft('footerModalTitle', 'Customize message footer')}
      subtitle={ft(
        'footerModalDesc',
        'Edit the footer line on your WhatsApp templates and match your brand voice.',
      )}
      unlockTitle={ft('footerUnlockTitle', "What you'll unlock")}
      benefits={[
        ft('footerBullet1', 'Remove or edit the default footer'),
        ft('footerBullet2', 'Add your business name or tagline'),
        ft('footerBullet3', 'Professional, branded template messages'),
      ]}
      benefitIcons={BENEFIT_ICONS}
      motivation={ft('footerMotivation', 'Make every WhatsApp message feel on-brand.')}
      buyNowLabel={ft('footerPay', 'Unlock footer editing')}
      processingLabel={ft('footerProcessing', 'Starting checkout…')}
      laterLabel={ft('footerLater', 'Maybe later')}
      pricing={pricing}
      pricingLoading={pricingLoading}
      pricingError={pricingError}
      onRetryPricing={refetchPricing}
      checkoutError={checkoutError}
      onStartPurchase={onUnlock}
      icon={MessageSquareText}
    />
  );
};

export default FooterFeatureUpgradeModal;
