import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Send } from 'lucide-react';

export const SmsCampaignStepCard = ({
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
  noPad = false,
  className = '',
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
          <div className="flex flex-wrap items-center gap-2">
            {stepLabel && (
              <span className="shrink-0 rounded bg-[#dbeafe] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#1e40af]">
                {stepLabel}
              </span>
            )}
            {badge && (
              <span className="shrink-0 rounded-full border border-[#bfdbfe] bg-[#eff6ff] px-2 py-0.5 text-[9px] font-semibold text-[#1e40af]">
                {badge}
              </span>
            )}
            {title && (
              <h3 className="truncate text-[14px] font-semibold leading-tight text-[#111b21]">{title}</h3>
            )}
          </div>
          {subtitle && <p className="mt-0.5 text-[11px] text-[#667781]">{subtitle}</p>}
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

export const SmsCampaignFloatingNav = ({
  currentStep,
  steps,
  onBack,
  onNext,
  onLaunch,
  isSubmitting,
  launchDisabled,
  stepReady,
  stepHint,
  continueLabel = 'Continue',
  launchLabel = 'Launch campaign',
  launchingLabel = 'Launching…',
  backLabel = 'Previous',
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
    const pill = pillRef.current;
    if (!pill) return;
    const containerWidth = pill.parentElement?.clientWidth ?? window.innerWidth;
    const edgePad = 12;
    const maxShift = Math.max(0, (containerWidth - pill.offsetWidth) / 2 - edgePad);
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

  const isLast = currentStep === steps.length;

  return (
    <div
      ref={pillRef}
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
        {currentStep > 1 && (
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1 rounded-full px-3 py-2 text-[11px] font-semibold text-white/70 transition-all hover:bg-white/10 hover:text-white"
          >
            <ChevronLeft size={14} />
            {backLabel}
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
            {continueLabel}
            <ChevronRight size={14} />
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

export const smsInputClass =
  'h-10 w-full rounded-lg border border-[#e9edef] bg-white px-3 text-[12px] text-[#111b21] outline-none transition-colors focus:border-[#1d4ed8]';

export const smsPrimaryBtnClass =
  'inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#1d4ed8] px-4 text-[11px] font-semibold text-white transition-colors hover:bg-[#1e40af] disabled:opacity-50';

export const smsSecondaryBtnClass =
  'inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#e9edef] bg-white px-3 text-[11px] font-semibold text-[#54656f] transition-colors hover:bg-[#f0f2f5]';

export const smsAccentBtnClass =
  'inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#bfdbfe] bg-[#eff6ff] px-3 text-[11px] font-semibold text-[#1e40af] transition-colors hover:bg-[#dbeafe]';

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

export function SmsCampaignAudiencePagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  loading,
  onPageChange,
}) {
  if (totalItems === 0) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);
  const navBtnClass =
    'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#e9edef] bg-white text-[#111b21] transition-colors hover:bg-[#f0f2f5] disabled:opacity-40 disabled:cursor-not-allowed';

  return (
    <div className="shrink-0 space-y-2 border-t border-[#e9edef] bg-[#f8fafc] px-3 py-2.5 shadow-[0_-4px_12px_rgba(11,20,26,0.04)]">
      <p className="text-center text-[10px] font-medium text-[#667781] sm:text-left sm:text-[11px]">
        Showing{' '}
        <span className="font-semibold text-[#111b21]">
          {startItem}–{endItem}
        </span>{' '}
        of <span className="font-semibold text-[#111b21]">{totalItems}</span> contacts
      </p>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1 || loading}
          className={navBtnClass}
          aria-label="Previous page"
        >
          <ChevronLeft size={14} />
        </button>
        <span className="text-[11px] font-semibold text-[#111b21]">
          Page {currentPage} of {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages || loading}
          className={navBtnClass}
          aria-label="Next page"
        >
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}
