import React from 'react';
import { Bell, Globe, Sparkles } from 'lucide-react';
import { useLanguage } from '../../i18n';
import { getPremiumLanguageAddon } from '../../constants/addonFeatures.js';
import { useFeaturePricingDetails } from '../../hooks/useFeaturePricingDetails.js';
import ModuleUpgradeModalLayout from '../shared/ModuleUpgradeModalLayout.jsx';

const LANGUAGE_META = {
  pt: { labelKey: 'lang.pt', nativeName: 'Português' },
  es: { labelKey: 'lang.es', nativeName: 'Español' },
};

const BENEFIT_ICONS = [Globe, Sparkles, Bell];

const LanguageFeatureUpgradeModal = ({
  open,
  langCode,
  onClose,
  onUnlock,
  processing,
  checkoutError,
}) => {
  const { t } = useLanguage();
  const meta = LANGUAGE_META[langCode];
  const addon = langCode ? getPremiumLanguageAddon(langCode) : null;

  const {
    pricing,
    loading: pricingLoading,
    error: pricingError,
    refetch: refetchPricing,
  } = useFeaturePricingDetails({
    featureId: addon?.featureId,
    enabled: open && Boolean(addon?.featureId),
  });

  if (!langCode || !meta || !addon) return null;

  const languageLabel = t(meta.labelKey, meta.nativeName);
  const replaceTokens = (text) =>
    String(text || '')
      .replace(/\{language\}/g, languageLabel)
      .replace(/\{native\}/g, meta.nativeName);

  return (
    <ModuleUpgradeModalLayout
      open={open}
      onClose={onClose}
      processing={processing}
      theme="language"
      zIndex={1100}
      titleId="language-feature-upgrade-title"
      closeLabel={t('topNav.premiumLanguageClose', 'Close')}
      badge={t('layout.modulePricing.featureBadge', 'Premium feature')}
      title={replaceTokens(
        t('topNav.premiumLanguageUnlockHeading', 'Unlock {language}'),
      )}
      subtitle={replaceTokens(
        t(
          'topNav.premiumLanguageSubtitle',
          '{language} language support is available as a premium add-on.',
        ),
      )}
      unlockTitle={t('topNav.premiumLanguageUnlockTitle', "What you'll unlock")}
      benefits={[
        replaceTokens(
          t('topNav.premiumLanguageBenefit1', 'Full {language} translation'),
        ),
        t('topNav.premiumLanguageBenefit2', 'Multi-language customer support'),
        t('topNav.premiumLanguageBenefit3', 'Localized notifications & reports'),
      ]}
      benefitIcons={BENEFIT_ICONS}
      motivation={replaceTokens(
        t(
          'topNav.premiumLanguageMotivation',
          'Switch to {native} instantly after purchase.',
        ),
      )}
      buyNowLabel={t('topNav.premiumLanguageUnlock', 'Unlock & pay')}
      processingLabel={t('topNav.premiumLanguageProcessing', 'Processing…')}
      laterLabel={t('topNav.premiumLanguageLater', 'Maybe later')}
      pricing={pricing}
      pricingLoading={pricingLoading}
      pricingError={pricingError}
      onRetryPricing={refetchPricing}
      checkoutError={checkoutError}
      onStartPurchase={onUnlock}
      icon={Globe}
    />
  );
};

export default LanguageFeatureUpgradeModal;
