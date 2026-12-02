import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, Send, Wand2 } from 'lucide-react';

const EMAIL_SEND_FLOW_STEPS = [{ id: 1 }, { id: 2 }, { id: 3 }];

/**
 * Viewport-fixed floating send pill — independent of page scroll and sections.
 */
export default function EmailFloatingSendNav({
  flowStep,
  onSend,
  onShowTip,
  isSubmitting,
  sendEnabled,
  hint,
  sendLabel,
  sendingLabel,
  tipLabel,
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
    const pill = pillRef.current;
    if (!pill) return;
    const edgePad = 12;
    const maxShift = Math.max(0, (window.innerWidth - pill.offsetWidth) / 2 - edgePad);
    setOffsetX(Math.max(-maxShift, Math.min(maxShift, dragState.current.startLeft + delta)));
  };

  const handlePointerUp = (e) => {
    dragState.current.dragging = false;
    try {
      pillRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      /* noop */
    }
  };

  const pill = (
    <div
      ref={pillRef}
      data-tour="es-floating"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="fixed bottom-5 left-1/2 z-[80] flex flex-col items-center gap-1.5 select-none touch-none cursor-grab active:cursor-grabbing animate-in slide-in-from-bottom-4 duration-500"
      style={{
        transform: `translateX(calc(-50% + ${offsetX}px))`,
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      {!sendEnabled && hint ? (
        <div className="px-3 py-1 rounded-full bg-[#dcfce7] border border-[#86efac] shadow-sm animate-in fade-in duration-300 pointer-events-none">
          <p className="text-[10px] font-semibold text-[#166534] whitespace-nowrap">{hint}</p>
        </div>
      ) : null}

      <div className="flex items-center gap-1 rounded-full bg-[#111b21] px-1.5 py-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.25)]">
        {onShowTip ? (
          <button
            type="button"
            onClick={onShowTip}
            className="flex items-center gap-1 rounded-full border border-amber-400/40 bg-gradient-to-r from-amber-500/25 to-amber-400/15 px-3 py-2 text-[11px] font-semibold text-amber-100 transition-all hover:from-amber-500/35 hover:to-amber-400/25 hover:text-white"
            title={tipLabel}
          >
            <Wand2 size={14} className="shrink-0" aria-hidden />
            {tipLabel}
          </button>
        ) : null}

        <div className="flex items-center gap-1.5 px-2.5">
          {EMAIL_SEND_FLOW_STEPS.map((step) => (
            <div
              key={step.id}
              className={`rounded-full transition-all duration-300 ${
                flowStep === step.id
                  ? 'w-5 h-2 bg-white'
                  : flowStep > step.id
                    ? 'w-2 h-2 bg-[#1d4ed8]'
                    : 'w-2 h-2 bg-white/25'
              }`}
              aria-hidden
            />
          ))}
        </div>

        <button
          type="button"
          onClick={onSend}
          disabled={!sendEnabled || isSubmitting}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-[11px] font-bold transition-all duration-500 ${
            sendEnabled && !isSubmitting
              ? 'bg-[#1d4ed8] hover:bg-[#2563eb] text-white'
              : 'bg-white/10 text-white/30 cursor-not-allowed'
          }`}
          style={
            sendEnabled && !isSubmitting
              ? {
                  boxShadow: '0 0 16px rgba(29,78,216,0.55), 0 0 40px rgba(29,78,216,0.2)',
                }
              : undefined
          }
        >
          {isSubmitting ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
          {isSubmitting ? sendingLabel : sendLabel}
        </button>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(pill, document.body);
}
