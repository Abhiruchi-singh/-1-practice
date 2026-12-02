import React from 'react';
import EmailMobileDynamicIsland from './EmailMobileDynamicIsland';

/**
 * iOS-style status row: time · Dynamic Island · signal / Wi‑Fi / battery (one line).
 */
export default function EmailMobileStatusBar() {
  return (
    <div
      className="grid shrink-0 items-center gap-x-3 bg-white px-3 pb-2 pt-[10px]"
      style={{ gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)' }}
    >
      {/* Time — left */}
      <span className="justify-self-start pl-0.5 text-[9px] font-semibold tabular-nums text-[#111b21]">
        9:41
      </span>

      {/* Dynamic Island — center, spaced from sides via grid gap */}
      <EmailMobileDynamicIsland />

      {/* Status icons — right, gap from island */}
      <div className="flex items-center justify-end gap-[4px] justify-self-end pr-0.5">
        <svg width="13" height="9" viewBox="0 0 16 11" fill="none" aria-hidden className="text-[#111b21]">
          <rect x="0.5" y="7" width="2.5" height="3.5" rx="0.5" fill="currentColor" />
          <rect x="4" y="4.5" width="2.5" height="6" rx="0.5" fill="currentColor" />
          <rect x="7.5" y="2" width="2.5" height="8.5" rx="0.5" fill="currentColor" />
          <rect x="11" y="0.5" width="2.5" height="10" rx="0.5" fill="currentColor" opacity="0.35" />
        </svg>
        <svg width="13" height="9" viewBox="0 0 16 10" fill="none" aria-hidden className="text-[#111b21]">
          <path
            d="M1 7.5C3.5 5 6 3.5 8 3.5s4.5 1.5 7 4"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <circle cx="8" cy="8" r="1.5" fill="currentColor" />
        </svg>
        <div className="flex h-[8px] w-[16px] items-center rounded-[2px] border border-[#111b21] px-[2px]">
          <div className="h-[4px] w-[9px] rounded-[1px] bg-[#111b21]" />
        </div>
      </div>
    </div>
  );
}
