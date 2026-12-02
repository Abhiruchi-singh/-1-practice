import React, { useCallback, useMemo } from 'react';
import { CAPACITY_UPGRADE_STEPS } from '../../constants/capacityUpgradeSteps.js';
import { useCapacityUpgradeFlow } from '../../hooks/useCapacityUpgradeFlow.js';
import { useLanguage } from '../../i18n';
import CapacityUpgradeMarketingShell from './CapacityUpgradeMarketingShell.jsx';
import CapacityUpgradePlanStep from './steps/CapacityUpgradePlanStep.jsx';
import CapacityUpgradeQuotaStep from './steps/CapacityUpgradeQuotaStep.jsx';
import CapacityUpgradeOverageStep from './steps/CapacityUpgradeOverageStep.jsx';

const SHELL_META = {
  [CAPACITY_UPGRADE_STEPS.PLAN]: {
    accent: 'brand',
    badgeKey: 'badgePlan',
    titleKey: 'headlinePlan',
    subtitleKey: 'subheadPlan',
  },
  [CAPACITY_UPGRADE_STEPS.QUOTA]: {
    accent: 'quota',
    badgeKey: 'badgeQuota',
    titleKey: 'headlineQuota',
    subtitleKey: 'subheadQuota',
  },
  [CAPACITY_UPGRADE_STEPS.OVERAGE]: {
    accent: 'overage',
    badgeKey: 'badgeOverage',
    titleKey: 'headlineOverage',
    subtitleKey: 'subheadOverage',
  },
};

/**
 * Reusable capacity upsell funnel (plan → quota → per-seat). No visible stepper.
 */
const CapacityUpgradeFlowModal = ({
  open,
  onClose,
  serviceCode,
  serviceLabel,
  pricingAccess = null,
  onComplete,
}) => {
  const { t } = useLanguage();

  const tx = useCallback(
    (key, vars = {}) => {
      let text = t(`capacityUpgrade.${key}`);
      if (text === `capacityUpgrade.${key}`) return key;
      Object.entries(vars).forEach(([name, value]) => {
        text = text.replace(`{${name}}`, String(value));
      });
      return text;
    },
    [t],
  );

  const flow = useCapacityUpgradeFlow({
    open,
    serviceCode,
    onComplete: () => {
      onClose();
      onComplete();
    },
  });

  const meta = SHELL_META[flow.step] ?? SHELL_META[CAPACITY_UPGRADE_STEPS.PLAN];

  const shellProps = useMemo(
    () => ({
      accent: meta.accent,
      badge: tx(meta.badgeKey),
      title: tx(meta.titleKey),
      subtitle: tx(meta.subtitleKey, { service: serviceLabel || serviceCode }),
    }),
    [meta, tx, serviceLabel, serviceCode],
  );

  const handleClose = () => {
    if (!flow.processing) onClose();
  };

  return (
    <CapacityUpgradeMarketingShell
      open={open}
      onClose={handleClose}
      closeDisabled={flow.processing}
      {...shellProps}
    >
      {flow.step === CAPACITY_UPGRADE_STEPS.PLAN && (
        <CapacityUpgradePlanStep
          tx={tx}
          recommendedPlan={flow.recommendedPlan}
          catalogLoading={flow.catalog.loading}
          planPricingLoading={flow.planPricingLoading}
          pricingAccess={pricingAccess}
          onUpgrade={flow.handleUpgradePlan}
          onSkip={flow.skipToNext}
          processing={flow.processing}
          checkoutError={flow.checkoutError}
        />
      )}

      {flow.step === CAPACITY_UPGRADE_STEPS.QUOTA && (
        <CapacityUpgradeQuotaStep
          tx={tx}
          serviceCode={serviceCode}
          packages={flow.servicePackages}
          recommendedPackage={flow.recommendedQuotaPackage}
          loading={flow.quotaLoading}
          error={flow.quotaError}
          onRetry={flow.loadQuotaPackages}
          onBuy={flow.handleBuyQuotaPackage}
          onSkip={flow.skipToNext}
          onBack={flow.goToPreviousStep}
          processing={flow.processing}
          checkoutError={flow.checkoutError}
        />
      )}

      {flow.step === CAPACITY_UPGRADE_STEPS.OVERAGE && (
        <CapacityUpgradeOverageStep
          tx={tx}
          pricingAccess={pricingAccess}
          onContinue={flow.completeLegacyFlow}
          onBack={flow.goToPreviousStep}
        />
      )}
    </CapacityUpgradeMarketingShell>
  );
};

export default CapacityUpgradeFlowModal;
