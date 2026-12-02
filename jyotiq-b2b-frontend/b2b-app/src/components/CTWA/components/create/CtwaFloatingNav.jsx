import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Send } from 'lucide-react';

/**
 * Mirrors Marketing/CreateCampaign FloatingNav — isolated for CTWA module.
 */
export default function CtwaFloatingNav({
  currentStep,
  totalSteps,
  onBack,
  onNext,
  onLaunch,
  isSubmitting,
  launchDisabled,
  stepReady,
  stepHint,
}) {
  const pillRef = useRef(null);
  const dragState = useRef({ dragging: false, startX: 0, startLeft: 0 });
  const [offsetX, setOffsetX] = useState(0);

  const handlePointerDown = (e) => {
    if (e.target.closest('button')) return;
    dragState.current = { dragging: true, startX: e.clientX, startLeft: offsetX };
    pillRef.current?.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!dragState.current.dragging) return;
    const delta = e.clientX - dragState.current.startX;
    const parent = pillRef.current?.parentElement;
    const pill = pillRef.current;
    if (!parent || !pill) return;
    const maxShift = (parent.offsetWidth - pill.offsetWidth) / 2;
    setOffsetX(Math.max(-maxShift, Math.min(maxShift, dragState.current.startLeft + delta)));
  };

  const handlePointerUp = () => {
    dragState.current.dragging = false;
  };

  const isLast = currentStep === totalSteps;
  const steps = Array.from({ length: totalSteps }, (_, i) => i + 1);

  return (
    <div
      ref={pillRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className="relative z-30 mx-auto flex cursor-grab touch-none select-none flex-col items-center gap-1.5 active:cursor-grabbing animate-in slide-in-from-bottom-4 duration-500"
      style={{ transform: `translateX(${offsetX}px)` }}
    >
      {!stepReady && stepHint && (
        <div className="animate-in fade-in rounded-full border border-[#fecaca] bg-[#fef2f2] px-3 py-1 shadow-sm duration-300">
          <p className="whitespace-nowrap text-[10px] font-semibold text-[#dc2626]">{stepHint}</p>
        </div>
      )}

      <div className="flex items-center gap-1 rounded-full bg-[#111b21] px-1.5 py-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.25)]">
        {currentStep > 1 && (
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1 rounded-full px-3 py-2 text-[11px] font-semibold text-white/70 transition-all hover:bg-white/10 hover:text-white"
          >
            <ChevronLeft size={14} />
            Previous
          </button>
        )}

        <div className="flex items-center gap-1.5 px-2.5">
          {steps.map((step) => (
            <div
              key={step}
              className={`rounded-full transition-all duration-300 ${
                currentStep === step
                  ? 'h-2 w-5 bg-white'
                  : currentStep > step
                    ? 'h-2 w-2 bg-[#1d4ed8]'
                    : 'h-2 w-2 bg-white/25'
              }`}
            />
          ))}
        </div>

        {!isLast ? (
          <button
            type="button"
            onClick={onNext}
            disabled={!stepReady}
            className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-[11px] font-bold transition-all duration-500 ${
              stepReady
                ? 'bg-[#1d4ed8] text-white hover:bg-[#2563eb]'
                : 'cursor-not-allowed bg-white/10 text-white/30'
            }`}
            style={
              stepReady
                ? {
                    boxShadow: '0 0 16px rgba(29,78,216,0.55), 0 0 40px rgba(29,78,216,0.2)',
                    animation: 'floatGlow 2s ease-in-out 3',
                  }
                : undefined
            }
          >
            Continue
            <ChevronRight size={14} />
          </button>
        ) : (
          <button
            type="button"
            onClick={onLaunch}
            disabled={launchDisabled || !stepReady}
            className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-[11px] font-bold transition-all duration-500 ${
              stepReady && !launchDisabled
                ? 'bg-[#1d4ed8] text-white hover:bg-[#2563eb]'
                : 'cursor-not-allowed bg-white/10 text-white/30'
            }`}
            style={
              stepReady && !launchDisabled
                ? {
                    boxShadow: '0 0 16px rgba(29,78,216,0.55), 0 0 40px rgba(29,78,216,0.2)',
                    animation: 'floatGlow 2s ease-in-out 3',
                  }
                : undefined
            }
          >
            {isSubmitting ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
            {isSubmitting ? 'Launching…' : 'Launch Campaign'}
          </button>
        )}
      </div>
    </div>
  );
}
