import React from 'react';
import EmailMonitorStand from './EmailMonitorStand';

/**
 * Realistic desktop monitor mockup — thin bezels, glass screen, desk stand, desk ambiance.
 */
export default function EmailDesktopMonitorFrame({ children, className = '', fitViewport = false }) {
  const screenMaxClass = fitViewport
    ? 'max-h-[min(42dvh,380px)]'
    : '';

  return (
    <div
      className={`relative mx-auto w-full min-w-0 ${className}`.trim()}
      role="img"
      aria-label="Desktop monitor preview"
    >
      <div className="relative select-none rounded-2xl bg-white px-2 pb-1 pt-2 shadow-[0_2px_16px_rgba(15,23,42,0.06)]">
        {/* Soft shadow behind display only */}
        <div
          className="pointer-events-none absolute left-1/2 top-[6%] h-[38%] w-[76%] -translate-x-1/2 rounded-[20px] bg-black/[0.04] blur-[20px]"
          aria-hidden
        />

        {/* ── Display unit ───────────────────────────────────────────── */}
        <div className="relative mx-auto max-w-full">
          {/* Outer shell */}
          <div
            className="relative rounded-[14px] border border-[#080b10] bg-[#080b10] p-[3px] shadow-[0_20px_48px_-14px_rgba(0,0,0,0.35)]"
          >
            {/* Top edge shine */}
            <div
              className="pointer-events-none absolute inset-x-4 top-[4px] h-px rounded-full bg-gradient-to-r from-transparent via-white/35 to-transparent"
              aria-hidden
            />

            {/* Inner bezel frame */}
            <div className="rounded-[11px] bg-[#080b10] p-[7px] pb-[10px] shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)]">
              {/* Thin top / side bezels visual — screen recess */}
              <div className="overflow-hidden rounded-[6px] bg-[#000000] p-[2px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.04)]">
                <div
                  className={`relative aspect-[16/10] w-full overflow-hidden rounded-[4px] bg-[#0f172a] ${screenMaxClass}`}
                >
                  {/* Live content */}
                  <div className="absolute inset-0 z-[1] overflow-hidden">{children}</div>

                  {/* Glass reflection */}
                  <div
                    className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-br from-white/[0.14] via-transparent to-transparent"
                    aria-hidden
                  />
                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-[28%] bg-gradient-to-b from-white/[0.06] to-transparent"
                    aria-hidden
                  />

                  {/* Subtle vignette */}
                  <div
                    className="pointer-events-none absolute inset-0 z-[2] shadow-[inset_0_0_40px_rgba(0,0,0,0.08)]"
                    aria-hidden
                  />
                </div>
              </div>

              {/* Chin bar */}
              <div className="mt-2 flex items-center justify-center gap-3 px-2">
                <div className="h-px flex-1 max-w-[48px] bg-gradient-to-r from-transparent to-white/10" aria-hidden />
                <div
                  className="flex h-[14px] w-[14px] items-center justify-center rounded-full border border-white/10 bg-gradient-to-b from-[#2a3544] to-[#141a22] shadow-inner"
                  aria-hidden
                >
                  <div className="h-[4px] w-[4px] rounded-full bg-[#4ade80] shadow-[0_0_8px_rgba(74,222,128,0.8)]" />
                </div>
                <div className="h-px flex-1 max-w-[48px] bg-gradient-to-l from-transparent to-white/10" aria-hidden />
              </div>
            </div>
          </div>
        </div>

        {/* Stand — neck overlaps chin so no visible gap */}
        <div className="relative overflow-visible">
          <EmailMonitorStand />
        </div>
      </div>
    </div>
  );
}
