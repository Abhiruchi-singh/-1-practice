import React, { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

/**
 * Marketing-focused dialog shell (no stepper, no generic Modal chrome).
 */
const CapacityUpgradeMarketingShell = ({
  open,
  onClose,
  badge,
  title,
  subtitle,
  children,
  accent = 'brand',
  closeDisabled = false,
  zIndexClass = 'z-[1100]',
}) => {
  const titleId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && !closeDisabled) onClose?.();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose, closeDisabled]);

  if (!open) return null;

  const barClass =
    accent === 'quota'
      ? 'from-[#6d28d9] via-[#8b5cf6] to-[#a78bfa]'
      : accent === 'overage'
        ? 'from-[#64748b] via-[#94a3b8] to-[#cbd5e1]'
        : 'from-[#1d4ed8] via-[#3b82f6] to-[#60a5fa]';

  const badgeClass =
    accent === 'quota'
      ? 'bg-violet-50 text-violet-700 border-violet-100'
      : accent === 'overage'
        ? 'bg-slate-100 text-slate-600 border-slate-200'
        : 'bg-blue-50 text-blue-700 border-blue-100';

  return createPortal(
    <div
      className={`fixed inset-0 ${zIndexClass} flex items-center justify-center p-3 sm:p-5`}
      role="presentation"
    >
      <button
        type="button"
        aria-label="Close"
        disabled={closeDisabled}
        onClick={onClose}
        className="absolute inset-0 bg-[#0f172a]/55 backdrop-blur-[2px] disabled:cursor-default"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative z-10 flex w-full max-w-[min(520px,calc(100vw-1.5rem))] max-h-[min(calc(100dvh-1.5rem),calc(100svh-1.5rem))] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl shadow-slate-900/25 ring-1 ring-slate-200/90 my-auto"
      >
        <div className={`h-1.5 shrink-0 bg-gradient-to-r ${barClass}`} />

        <div className="relative shrink-0 px-5 sm:px-6 pt-5 pb-4 border-b border-[#f0f2f5]">
          <button
            type="button"
            onClick={onClose}
            disabled={closeDisabled}
            className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-lg text-[#8696a0] hover:bg-[#f0f2f5] hover:text-[#111b21] transition-colors disabled:opacity-40"
          >
            <X size={16} strokeWidth={2.5} />
          </button>

          {badge ? (
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-widest ${badgeClass}`}
            >
              {badge}
            </span>
          ) : null}

          <h2
            id={titleId}
            className="mt-2 pr-8 text-[20px] sm:text-[22px] font-black text-[#111b21] leading-tight tracking-tight"
          >
            {title}
          </h2>
          {subtitle ? (
            <p className="mt-1.5 text-[13px] text-[#667781] leading-relaxed max-w-md">{subtitle}</p>
          ) : null}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 sm:px-6 py-4 sm:py-5">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default CapacityUpgradeMarketingShell;
