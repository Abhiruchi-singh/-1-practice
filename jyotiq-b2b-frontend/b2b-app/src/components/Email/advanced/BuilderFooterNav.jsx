import React from 'react';

/**
 * Footer actions — dark pill only; no heavy outer box.
 * @param {'sidebar' | 'panel'} [surface] — blends with sidebar gray or white form panel
 */
export function BuilderFooterNavShell({
  children,
  dataTour,
  'aria-label': ariaLabel,
  surface = 'sidebar',
}) {
  const fadeFrom = surface === 'panel' ? 'from-white' : 'from-[#f3f4f6]';

  return (
    <div
      className="relative mt-auto shrink-0 px-3 pb-7 pt-2 sm:pb-8"
      {...(dataTour ? { 'data-tour': dataTour } : {})}
    >
      <div
        className={`pointer-events-none absolute inset-x-0 -top-5 h-5 bg-gradient-to-b ${fadeFrom} to-transparent`}
        aria-hidden
      />
      <div className="relative flex w-full justify-center">
        <nav
          className="inline-flex max-w-full flex-wrap items-center justify-center gap-1 rounded-full bg-[#111b21] p-1.5 shadow-[0_8px_32px_rgba(17,27,33,0.25)]"
          aria-label={ariaLabel}
        >
          {children}
        </nav>
      </div>
    </div>
  );
}

export const builderFooterNavBackClass =
  'flex items-center gap-1 rounded-full px-3.5 py-2 text-[11px] font-semibold text-white/75 transition-all hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40';

export const builderFooterNavPrimaryClass =
  'flex items-center gap-1.5 rounded-full px-4 py-2 text-[11px] font-bold transition-all bg-[#1d4ed8] text-white hover:bg-[#2563eb] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/30';

/** Thin divider between groups inside the pill. */
export function BuilderFooterNavDivider() {
  return <span className="mx-0.5 h-6 w-px shrink-0 bg-white/15" aria-hidden />;
}

/** Progress dots between actions — matches EmailCampaignFloatingNav stepper. */
export function BuilderFooterNavStepper({ currentStep, totalSteps = 2, stepLabels }) {
  const steps = Array.from({ length: totalSteps }, (_, i) => i + 1);

  return (
    <div
      className="flex items-center gap-1.5 px-2.5"
      role="group"
      aria-label={
        stepLabels?.length
          ? `${stepLabels[currentStep - 1] ?? ''} (${currentStep} of ${totalSteps})`
          : `Step ${currentStep} of ${totalSteps}`
      }
    >
      {steps.map((id) => (
        <div
          key={id}
          className={`rounded-full transition-all duration-300 ${
            currentStep === id
              ? 'h-2 w-5 bg-white'
              : currentStep > id
                ? 'h-2 w-2 bg-[#1d4ed8]'
                : 'h-2 w-2 bg-white/25'
          }`}
          aria-hidden
        />
      ))}
    </div>
  );
}

export function BuilderFooterNavBackButton({ children, className = '', ...props }) {
  return (
    <button
      type="button"
      className={`${builderFooterNavBackClass} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}

export function BuilderFooterNavPrimaryButton({ children, className = '', ...props }) {
  return (
    <button
      type="button"
      className={`${builderFooterNavPrimaryClass} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}
