import React, { useEffect } from 'react';
import { History, MessageSquare, Megaphone, Send, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../../i18n';
import { useToast } from '../shared/Toast';
import { useSmsModulePurchase } from '../../hooks/useSmsModulePurchase.js';
import { useModulePricingDetails } from '../../hooks/useModulePricingDetails.js';
import { SMS_MODULE_ADDON } from '../../constants/smsModuleAddon.js';
import ModuleUpgradeModalLayout from '../shared/ModuleUpgradeModalLayout.jsx';

const BENEFIT_ICONS = [MessageSquare, Send, Megaphone, History];

const SmsModuleUpgradeModal = ({ open, onClose, onUnlocked }) => {
  const { t } = useLanguage();
  const toast = useToast();
  const { startPurchase, processing, error, clearError } = useSmsModulePurchase({
    toast,
    onUnlocked,
  });
  const {
    pricing,
    loading: pricingLoading,
    error: pricingError,
    refetch: refetchPricing,
  } = useModulePricingDetails({
    moduleId: SMS_MODULE_ADDON.moduleId,
    enabled: open,
  });

  useEffect(() => {
    if (!open) clearError();
  }, [open, clearError]);

  const st = (key, fallback) => t(`layout.smsModule.${key}`, fallback);

  return (
    <ModuleUpgradeModalLayout
      open={open}
      onClose={onClose}
      processing={processing}
      theme="sms"
      titleId="sms-module-upgrade-title"
      closeLabel={st('close', 'Close')}
      badge={st('badge', 'Premium add-on')}
      title={st('title', 'Unlock SMS Marketing')}
      subtitle={st(
        'subtitle',
        'Reach clients instantly on their phones. Send DLT-approved SMS campaigns, promotions, and reminders at scale.',
      )}
      unlockTitle={st('unlockTitle', "What you'll unlock")}
      benefits={[
        st('benefit1', 'Import and manage DLT-approved SMS templates'),
        st('benefit2', 'Launch instant or scheduled SMS campaigns'),
        st('benefit3', 'Send promotions, alerts, and reminders to your contact list'),
        st('benefit4', 'Track delivery logs and monitor campaign performance'),
      ]}
      benefitIcons={BENEFIT_ICONS}
      motivation={st('motivation', 'Stay connected with every client — right on their mobile.')}
      buyNowLabel={st('buyNow', 'Buy Now — Unlock SMS Marketing')}
      processingLabel={st('processing', 'Starting checkout…')}
      laterLabel={st('later', 'Maybe later')}
      pricing={pricing}
      pricingLoading={pricingLoading}
      pricingError={pricingError}
      onRetryPricing={refetchPricing}
      checkoutError={error}
      onStartPurchase={startPurchase}
      icon={ShieldCheck}
    />
  );
};

export default SmsModuleUpgradeModal;
