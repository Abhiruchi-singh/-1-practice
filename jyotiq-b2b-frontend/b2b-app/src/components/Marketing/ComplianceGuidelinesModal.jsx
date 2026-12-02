import React, { useRef, useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ShieldCheck, CheckCircle2, ScrollText } from 'lucide-react';

const LOCALSTORAGE_KEY = 'grovit_compliance_guidelines_acknowledged';

/** Check whether the user has previously acknowledged the compliance guidelines. */
export function hasAcknowledgedGuidelines() {
  try {
    return localStorage.getItem(LOCALSTORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

/** Persist the acknowledgment flag so the overlay does not auto-open again. */
function setAcknowledged() {
  try {
    localStorage.setItem(LOCALSTORAGE_KEY, 'true');
  } catch {
    /* localStorage unavailable — silent fail */
  }
}

/**
 * ComplianceGuidelinesModal
 *
 * Full-screen overlay that presents WhatsApp template compliance guidelines.
 * The "I Understand" button in the sticky footer is disabled until the user
 * scrolls to the bottom of the content area.
 *
 * Props:
 *   isOpen        – controls visibility
 *   guidelines    – array of { id, title, description }
 *   onClose       – called when X / backdrop is clicked (does NOT set localStorage)
 *   onAcknowledge – called when "I Understand" is clicked (sets localStorage)
 */
export default function ComplianceGuidelinesModal({
  isOpen,
  guidelines = [],
  onClose,
  onAcknowledge,
}) {
  const scrollRef = useRef(null);
  const sentinelRef = useRef(null);
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);

  /* Reset scroll state every time the modal opens */
  useEffect(() => {
    if (isOpen) {
      setHasScrolledToBottom(false);
    }
  }, [isOpen]);

  /* Handle manual scroll */
  const handleScroll = useCallback(() => {
    const scrollContainer = scrollRef.current;
    if (!scrollContainer) return;
    
    // Check if we have scrolled to the bottom (10px buffer)
    const { scrollTop, scrollHeight, clientHeight } = scrollContainer;
    if (scrollHeight - scrollTop - clientHeight < 10) {
      setHasScrolledToBottom(true);
    }
  }, []);

  /* Check on mount or when guidelines load if content fits without scrolling */
  useEffect(() => {
    if (!isOpen) return;
    if (!guidelines || guidelines.length === 0) return;

    // A small delay ensures the layout has rendered/animated before checking
    const timer = setTimeout(() => {
      const scrollContainer = scrollRef.current;
      if (!scrollContainer) return;

      if (scrollContainer.scrollHeight <= scrollContainer.clientHeight + 10) {
        setHasScrolledToBottom(true);
      }
    }, 300); // 300ms accounts for framer-motion animation

    return () => clearTimeout(timer);
  }, [isOpen, guidelines]);

  const handleAcknowledge = useCallback(() => {
    setAcknowledged();
    onAcknowledge?.();
  }, [onAcknowledge]);

  /* Lock body scroll while open */
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="compliance-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.55)' }}
          onClick={onClose}
        >
          {/* ── Modal card ──────────────────────────────────────────── */}
          <motion.div
            key="compliance-card"
            initial={{ opacity: 0, scale: 0.95, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 24 }}
            transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            style={{ maxHeight: 'min(90vh, 640px)' }}
          >
            {/* ── Header ──────────────────────────────────────────── */}
            <div
              className="flex shrink-0 items-center gap-3 border-b border-[#e9edef] px-5 py-4"
              style={{
                background: 'linear-gradient(135deg, #eff6ff 0%, #f8fbff 50%, #ffffff 100%)',
              }}
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1d4ed8] text-white shadow-md">
                <ShieldCheck size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-[15px] font-bold leading-tight text-[#111b21]">
                  Compliance Guidelines
                </h2>
                <p className="mt-0.5 text-[11px] leading-tight text-[#667781]">
                  Please review all guidelines before creating a template
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#667781] transition-colors hover:bg-[#f0f2f5] hover:text-[#111b21]"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            {/* ── Scrollable content ──────────────────────────────── */}
            <div
              ref={scrollRef}
              onScroll={handleScroll}
              className="flex-1 overflow-y-auto px-5 py-4"
              style={{ scrollBehavior: 'smooth' }}
            >
              <div className="space-y-3">
                {(!guidelines || guidelines.length === 0) ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <div
                      key={`skeleton-${i}`}
                      className="flex animate-pulse gap-3 rounded-xl border border-[#e9edef] bg-[#fafbfc] p-3.5"
                    >
                      <div className="h-7 w-7 shrink-0 rounded-full bg-slate-200"></div>
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="h-4 w-1/3 rounded bg-slate-200"></div>
                        <div className="h-3 w-5/6 rounded bg-slate-200"></div>
                        <div className="h-3 w-2/3 rounded bg-slate-200"></div>
                      </div>
                    </div>
                  ))
                ) : (
                  guidelines.map((item, index) => (
                    <div
                      key={item.id ?? index}
                      className="flex gap-3 rounded-xl border border-[#e9edef] bg-[#fafbfc] p-3.5 transition-colors hover:border-[#bfdbfe] hover:bg-[#f8fbff]"
                    >
                      {/* Number badge */}
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1d4ed8] text-[11px] font-bold text-white shadow-sm">
                        {index + 1}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-[12px] font-semibold leading-snug text-[#111b21]">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#667781]">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Scroll sentinel — triggers bottom detection */}
              <div ref={sentinelRef} className="h-1" aria-hidden />
            </div>

            {/* ── Sticky footer ───────────────────────────────────── */}
            <div className="shrink-0 border-t border-[#e9edef] bg-white px-5 py-3.5">
              {!hasScrolledToBottom && (
                <p className="mb-2 flex items-center justify-center gap-1.5 text-[10px] font-medium text-[#667781]">
                  <ScrollText size={12} className="shrink-0" />
                  Scroll down to read all guidelines
                </p>
              )}
              <button
                type="button"
                disabled={!hasScrolledToBottom}
                onClick={handleAcknowledge}
                className={`flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-[13px] font-bold transition-all duration-300 ${
                  hasScrolledToBottom
                    ? 'bg-[#1d4ed8] text-white shadow-lg shadow-blue-500/25 hover:bg-[#1e40af] active:scale-[0.98]'
                    : 'cursor-not-allowed bg-[#e9edef] text-[#8696a0]'
                }`}
              >
                <CheckCircle2 size={16} />
                I Understand
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
