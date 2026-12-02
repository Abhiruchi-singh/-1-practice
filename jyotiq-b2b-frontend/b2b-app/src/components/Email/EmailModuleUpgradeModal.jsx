import React, { useEffect } from 'react';
import { BarChart3, Mail, Megaphone, Send, Sparkles } from 'lucide-react';
import { useLanguage } from '../../i18n';
import { useToast } from '../shared/Toast';
import { useEmailModulePurchase } from '../../hooks/useEmailModulePurchase.js';
import { useModulePricingDetails } from '../../hooks/useModulePricingDetails.js';
import { EMAIL_MODULE_ADDON } from '../../constants/emailModuleAddon.js';
import ModuleUpgradeModalLayout from '../shared/ModuleUpgradeModalLayout.jsx';

const BENEFIT_ICONS = [Mail, Send, Megaphone, BarChart3];

const EmailModuleUpgradeModal = ({ open, onClose, onUnlocked }) => {
  const { t } = useLanguage();
  const toast = useToast();
  const { startPurchase, processing, error, clearError } = useEmailModulePurchase({
    toast,
    onUnlocked,
  });
  const {
    pricing,
    loading: pricingLoading,
    error: pricingError,
    refetch: refetchPricing,
  } = useModulePricingDetails({
    moduleId: EMAIL_MODULE_ADDON.moduleId,
    enabled: open,
  });

  useEffect(() => {
    if (!open) clearError();
  }, [open, clearError]);

  const et = (key, fallback) => t(`layout.emailModule.${key}`, fallback);

  return (
    <ModuleUpgradeModalLayout
      open={open}
      onClose={onClose}
      processing={processing}
      theme="email"
      titleId="email-module-upgrade-title"
      closeLabel={et('close', 'Close')}
      badge={et('badge', 'Premium add-on')}
      title={et('title', 'Unlock Email Marketing')}
      subtitle={et(
        'subtitle',
        'Reach your clients where it matters most — their inbox. Send professional campaigns, nurture leads, and grow your business with powerful email marketing.',
      )}
      unlockTitle={et('unlockTitle', "What you'll unlock")}
      benefits={[
        et('benefit1', 'Design beautiful, branded email templates in minutes'),
        et('benefit2', 'Send targeted campaigns to your client list at scale'),
        et('benefit3', 'Promote services, offers & events directly to inboxes'),
        et('benefit4', 'Track delivery logs and measure campaign performance'),
      ]}
      benefitIcons={BENEFIT_ICONS}
      motivation={et('motivation', 'Stay top-of-mind with every client — automatically.')}
      buyNowLabel={et('buyNow', 'Buy Now — Unlock Email Marketing')}
      processingLabel={et('processing', 'Starting checkout…')}
      laterLabel={et('later', 'Maybe later')}
      pricing={pricing}
      pricingLoading={pricingLoading}
      pricingError={pricingError}
      onRetryPricing={refetchPricing}
      checkoutError={error}
      onStartPurchase={startPurchase}
      icon={Mail}
    />
  );
};

export default EmailModuleUpgradeModal;
