import React from 'react';

const FRAME = '#1c1c1e';
const FRAME_EDGE = '#080b10';

/** Fixed 9:19.5 phone frame — aspect ratio does not change on zoom (scroll parent if needed). */
const PHONE_WIDTH_CLASS = 'w-full max-w-[280px]';

/**
 * Realistic smartphone frame for email preview — proper Dynamic Island & home indicator.
 */
export default function EmailMobileFrame({ children, className = '' }) {
  return (
    <div
      className={`mx-auto select-none ${PHONE_WIDTH_CLASS} ${className}`.trim()}
      role="img"
      aria-label="Mobile phone preview"
    >
      <div
        className="relative rounded-[2.35rem] p-[9px] shadow-[0_22px_50px_-14px_rgba(0,0,0,0.45)]"
        style={{
          background: `linear-gradient(145deg, #3a3a3c 0%, ${FRAME} 35%, ${FRAME_EDGE} 100%)`,
          border: `5px solid ${FRAME}`,
        }}
      >
        <div
          className="pointer-events-none absolute -right-[7px] top-[22%] h-[36px] w-[3px] rounded-r-sm bg-[#2c2c2e]"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -left-[7px] top-[18%] h-[22px] w-[3px] rounded-l-sm bg-[#2c2c2e]"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -left-[7px] top-[28%] h-[32px] w-[3px] rounded-l-sm bg-[#2c2c2e]"
          aria-hidden
        />

        <div className="relative aspect-[9/19.5] w-full overflow-hidden rounded-[1.75rem] bg-black ring-1 ring-black/80">
          <div className="relative flex h-full w-full flex-col overflow-hidden bg-white">
            {children}
          </div>

          <div
            className="pointer-events-none absolute bottom-[7px] left-1/2 z-30 h-[4px] w-[108px] -translate-x-1/2 rounded-full bg-[#111b21]/25"
            aria-hidden
          />
        </div>
      </div>
    </div>
  );
}
