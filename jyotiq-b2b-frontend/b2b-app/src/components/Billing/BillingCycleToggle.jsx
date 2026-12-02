import React from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, Sparkles } from 'lucide-react';
import { Skeleton } from '../ui';
import { upgradeTheme } from './billingUpgradeTheme.js';

/**
 * Monthly / yearly segmented toggle — inline for section headers.
 */
const BillingCycleToggle = ({
  billingCycle,
  onToggle,
  monthlyLabel,
  yearlyLabel,
  saveBadgeLabel,
  previewHint,
  loading = false,
  ariaLabel,
  inline = true,
}) => {
  const isMonthly = billingCycle === 'MONTHLY';
  const isYearly = !isMonthly;

  if (loading) {
    return inline ? (
      <Skeleton className="h-8 w-48 shrink-0" rounded="full" />
    ) : (
      <div className={upgradeTheme.cycleBar}>
        <Skeleton className="h-8 w-52" rounded="full" />
      </div>
    );
  }

  const control = (
    <div className={upgradeTheme.cycleShell}>
      <div className={upgradeTheme.cycleSegmentTrack} role="group" aria-label={ariaLabel}>
        <motion.div
          className={upgradeTheme.cycleSegmentHighlight}
          initial={false}
          animate={{ x: isMonthly ? '0%' : '100%' }}
          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
        />

        <button
          type="button"
          onClick={() => !isMonthly && onToggle()}
          className={`${upgradeTheme.cycleSegmentBtn} ${
            isMonthly ? upgradeTheme.cycleSegmentBtnActive : upgradeTheme.cycleSegmentBtnIdle
          }`}
          aria-pressed={isMonthly}
        >
          {monthlyLabel}
        </button>

        <button
          type="button"
          onClick={() => isMonthly && onToggle()}
          className={`${upgradeTheme.cycleSegmentBtn} ${
            isYearly ? upgradeTheme.cycleSegmentBtnActive : upgradeTheme.cycleSegmentBtnIdle
          }`}
          aria-pressed={isYearly}
        >
          {yearlyLabel}
        </button>
      </div>

      <span
        className={`${upgradeTheme.cycleSaveBadge} ${
          isYearly ? upgradeTheme.cycleSaveBadgeActive : upgradeTheme.cycleSaveBadgeIdle
        }`}
      >
        <Sparkles size={9} className="shrink-0" aria-hidden />
        {saveBadgeLabel}
      </span>
    </div>
  );

  if (inline) {
    return (
      <div className={upgradeTheme.cycleInlineWrap}>
        {control}
        {previewHint ? (
          <p className={upgradeTheme.cyclePreviewHintInline}>
            <RefreshCw size={10} className="shrink-0 text-[#8696a0]" aria-hidden />
            <span>{previewHint}</span>
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className={upgradeTheme.cycleBar}>
      <div className={upgradeTheme.cycleBarInner}>
        {control}
        {previewHint ? (
          <p className={upgradeTheme.cyclePreviewHint}>
            <RefreshCw size={10} className="shrink-0 text-[#8696a0]" aria-hidden />
            <span>{previewHint}</span>
          </p>
        ) : null}
      </div>
    </div>
  );
};

export default BillingCycleToggle;
