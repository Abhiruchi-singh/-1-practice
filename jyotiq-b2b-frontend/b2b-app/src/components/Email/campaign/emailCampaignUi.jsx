import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Send, Wand2 } from 'lucide-react';

export const EmailCampaignStepCard = ({
  stepLabel,
  title,
  subtitle,
  badge,
  icon: Icon,
  headerRight,
  searchBar,
  children,
  footer,
  scrollBody = true,
  className = '',
  noPad = false,
}) => (
  <div
    className={`flex flex-col overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-[0_1px_3px_rgba(11,20,26,0.08)] ${className}`}
  >
    <div className="border-b border-[#e9edef] px-4 py-3">
      <div className="flex items-center gap-2.5">
        {Icon && (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1d4ed8] text-white">
            <Icon size={15} />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            {stepLabel && (
              <span className="shrink-0 rounded bg-[#dbeafe] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#1e40af]">
                {stepLabel}
              </span>
            )}
            {badge && (
              <span className="shrink-0 rounded-full border border-[#bbf7d0] bg-[#dcfce7] px-2 py-0.5 text-[9px] font-semibold text-[#16a34a]">
                {badge}
              </span>
            )}
            {title && (
              <h3 className="truncate text-[14px] font-semibold leading-tight text-[#111b21]">{title}</h3>
            )}
          </div>
          {subtitle && <p className="mt-0.5 truncate text-[11px] text-[#667781]">{subtitle}</p>}
        </div>
        {headerRight && <div className="shrink-0">{headerRight}</div>}
      </div>
    </div>
    {searchBar && (
      <div className="shrink-0 border-b border-[#e9edef] bg-[#f7f8fa] px-4 py-2.5">{searchBar}</div>
    )}
    {scrollBody ? (
      <div className={`min-h-0 flex-1 overflow-y-auto ${noPad ? '' : 'p-5'}`}>{children}</div>
    ) : (
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</div>
    )}
    {footer}
  </div>
);

export const EmailCampaignFloatingNav = ({
  currentStep,
  steps,
  onBack,
  onNext,
  onLaunch,
  onShowTip,
  isSubmitting,
  launchDisabled,
  stepReady,
  stepHint,
  continueLabel = 'Continue',
  launchLabel = 'Launch Campaign',
  launchingLabel = 'Launching…',
  tipLabel = 'Hint',
}) => {
  const pillRef = useRef(null);
  const dragState = useRef({ dragging: false, moved: false, startX: 0, startLeft: 0 });
  const [offsetX, setOffsetX] = useState(0);

  const handlePointerDown = (e) => {
    if (e.target.closest('button')) return;
    dragState.current = { dragging: true, moved: false, startX: e.clientX, startLeft: offsetX };
    pillRef.current?.setPointerCapture(e.pointerId);
  };
  const handlePointerMove = (e) => {
    if (!dragState.current.dragging) return;
    const delta = e.clientX - dragState.current.startX;
    if (Math.abs(delta) > 4) dragState.current.moved = true;
    const parent = pillRef.current?.parentElement;
    const pill = pillRef.current;
    if (!parent || !pill) return;
    const maxShift = Math.max(0, (parent.offsetWidth - pill.offsetWidth) / 2);
    setOffsetX(Math.max(-maxShift, Math.min(maxShift, dragState.current.startLeft + delta)));
  };
  const handlePointerUp = (e) => {
    const suppressClick = dragState.current.dragging && dragState.current.moved;
    dragState.current.dragging = false;
    dragState.current.moved = false;
    try {
      pillRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      /* noop */
    }
    if (suppressClick) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const handleShowTip = () => {
    if (dragState.current.dragging) return;
    onShowTip?.();
  };

  const isLast = currentStep === steps.length;

  return (
    <div
      ref={pillRef}
      data-tour="ec-floating"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="pointer-events-none absolute bottom-5 left-1/2 z-[80] flex touch-none select-none animate-in slide-in-from-bottom-4 flex-col items-center gap-1.5 duration-500"
      style={{
        transform: `translateX(calc(-50% + ${offsetX}px))`,
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      {!stepReady && stepHint && (
        <div className="pointer-events-none rounded-full border border-[#fecaca] bg-[#fef2f2] px-3 py-1 shadow-sm">
          <p className="whitespace-nowrap text-[10px] font-semibold text-[#dc2626]">{stepHint}</p>
        </div>
      )}

      <div className="pointer-events-auto flex cursor-grab items-center gap-1 rounded-full bg-[#111b21] px-1.5 py-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.25)] active:cursor-grabbing">
        {onShowTip ? (
          <button
            type="button"
            onClick={handleShowTip}
            className="flex items-center gap-1 rounded-full border border-amber-400/40 bg-gradient-to-r from-amber-500/25 to-amber-400/15 px-3 py-2 text-[11px] font-semibold text-amber-100 transition-all hover:from-amber-500/35 hover:to-amber-400/25 hover:text-white"
            title={tipLabel}
          >
            <Wand2 size={14} className="shrink-0" aria-hidden />
            {tipLabel}
          </button>
        ) : null}

        {currentStep > 1 && (
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1 rounded-full px-3 py-2 text-[11px] font-semibold text-white/70 transition-all hover:bg-white/10 hover:text-white"
          >
            <ChevronLeft size={14} /> Previous
          </button>
        )}

        <div className="flex items-center gap-1.5 px-2.5">
          {steps.map((step) => (
            <div
              key={step.id}
              className={`rounded-full transition-all duration-300 ${
                currentStep === step.id
                  ? 'h-2 w-5 bg-white'
                  : currentStep > step.id
                    ? 'h-2 w-2 bg-[#1d4ed8]'
                    : 'h-2 w-2 bg-white/25'
              }`}
              aria-hidden
            />
          ))}
        </div>

        {!isLast ? (
          <button
            type="button"
            onClick={onNext}
            disabled={!stepReady}
            className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-[11px] font-bold transition-all ${
              stepReady
                ? 'bg-[#1d4ed8] text-white hover:bg-[#2563eb]'
                : 'cursor-not-allowed bg-white/10 text-white/30'
            }`}
          >
            {continueLabel} <ChevronRight size={14} />
          </button>
        ) : (
          <button
            type="button"
            onClick={onLaunch}
            disabled={launchDisabled || !stepReady}
            className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-[11px] font-bold transition-all ${
              stepReady && !launchDisabled
                ? 'bg-[#1d4ed8] text-white hover:bg-[#2563eb]'
                : 'cursor-not-allowed bg-white/10 text-white/30'
            }`}
          >
            {isSubmitting ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
            {isSubmitting ? launchingLabel : launchLabel}
          </button>
        )}
      </div>
    </div>
  );
};

export const contactInitials = (rawName) => {
  const name = String(rawName || '').trim();
  if (!name) return '?';
  const parts = name.split(/\s+/).filter(Boolean);
  const first = parts[0] || '';
  const a = first[0] || '';
  const b = parts.length > 1 ? parts[parts.length - 1][0] || '' : first[1] || '';
  const pair = `${a}${b}`.trim();
  if (!pair) return '?';
  if (pair.length === 1) return pair.toUpperCase();
  return `${pair[0].toUpperCase()}${pair[1].toLowerCase()}`;
};
