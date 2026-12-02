import React from 'react';
import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';

/**
 * Primary CTA + de-emphasized secondary link (no "step" language).
 */
const CapacityUpgradeActions = ({
  primaryLabel,
  onPrimary,
  primaryDisabled = false,
  processing = false,
  processingLabel = 'Please wait…',
  secondaryLabel,
  onSecondary,
  secondaryDisabled = false,
  backLabel,
  onBack,
  backDisabled = false,
  variant = 'brand',
}) => {
  const ctaClass =
    variant === 'quota'
      ? 'bg-violet-600 hover:bg-violet-700 shadow-violet-600/25'
      : variant === 'overage'
        ? 'bg-slate-700 hover:bg-slate-800 shadow-slate-600/20'
        : 'bg-[#1d4ed8] hover:bg-[#1e40af] shadow-[#1d4ed8]/25';

  return (
    <div className="space-y-3 pt-1">
      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          disabled={backDisabled || processing}
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#667781] hover:text-[#111b21] transition-colors disabled:opacity-50"
        >
          <ArrowLeft size={13} strokeWidth={2.5} />
          {backLabel}
        </button>
      ) : null}

      <button
        type="button"
        onClick={onPrimary}
        disabled={primaryDisabled || processing}
        className={`group flex h-11 w-full items-center justify-center gap-2 rounded-xl text-[14px] font-bold text-white shadow-lg transition-all active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55 ${ctaClass}`}
      >
        {processing ? (
          <>
            <Loader2 size={16} className="animate-spin" />
            {processingLabel}
          </>
        ) : (
          <>
            {primaryLabel}
            <ArrowRight
              size={16}
              strokeWidth={2.5}
              className="transition-transform group-hover:translate-x-0.5"
            />
          </>
        )}
      </button>

      {secondaryLabel && onSecondary ? (
        <button
          type="button"
          onClick={onSecondary}
          disabled={secondaryDisabled || processing}
          className="mx-auto block text-[11px] font-medium text-[#8696a0] hover:text-[#667781] underline-offset-2 hover:underline transition-colors disabled:opacity-50"
        >
          {secondaryLabel}
        </button>
      ) : null}
    </div>
  );
};

export default CapacityUpgradeActions;
