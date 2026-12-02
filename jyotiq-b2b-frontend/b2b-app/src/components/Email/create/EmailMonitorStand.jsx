import React from 'react';

/** Matches monitor bezel / screen outline */
const BEZEL = '#080b10';
const BEZEL_DEEP = '#000000';
const BEZEL_SOFT = '#0f1419';

const STAND_FACE = `linear-gradient(90deg, ${BEZEL_DEEP} 0%, ${BEZEL_SOFT} 48%, #1a1f26 50%, ${BEZEL_SOFT} 52%, ${BEZEL_DEEP} 100%)`;
const STAND_FILL = BEZEL_DEEP;

const STEM_WIDTH_PX = 38;
const STEM_HEIGHT_PX = 40;

/**
 * Black monitor stand — one straight vertical bar + flat foot on white surface.
 */
export default function EmailMonitorStand() {
  return (
    <div className="relative mx-auto flex w-full flex-col items-center bg-white px-2 pb-2 pt-0" aria-hidden>
      {/* Single straight column (no width change, no corner radius) */}
      <div
        className="relative z-[1] shrink-0"
        style={{
          width: STEM_WIDTH_PX,
          height: STEM_HEIGHT_PX,
          marginTop: -4,
          background: STAND_FACE,
          borderRadius: 0,
          boxShadow:
            '0 3px 10px rgba(0,0,0,0.18), inset 1px 0 0 rgba(255,255,255,0.04), inset -1px 0 0 rgba(0,0,0,0.3)',
        }}
      >
        <div
          className="pointer-events-none absolute inset-y-0 left-[15%] w-[18%]"
          style={{
            background: 'linear-gradient(90deg, rgba(255,255,255,0.06), transparent)',
          }}
        />
      </div>

      {/* Foot — stem meets base with same width, no rounded cap */}
      <div
        className="relative shrink-0 bg-white"
        style={{
          width: '54%',
          minWidth: 148,
          maxWidth: 220,
          marginTop: -1,
        }}
      >
        {/* Flush join: same width as stem, square edges */}
        <div
          className="absolute left-1/2 top-0 z-[2] -translate-x-1/2"
          style={{
            width: STEM_WIDTH_PX,
            height: 6,
            background: STAND_FILL,
            borderRadius: 0,
          }}
        />

        <div
          className="relative pt-[4px]"
          style={{ perspective: '480px', perspectiveOrigin: '50% 0%' }}
        >
          <div
            style={{
              transform: 'rotateX(7deg)',
              transformOrigin: '50% 0%',
            }}
          >
            <div
              style={{
                height: 12,
                background: STAND_FILL,
                borderRadius: 2,
                boxShadow: '0 6px 14px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.05)',
              }}
            />
          </div>
        </div>

        <div className="pointer-events-none absolute -bottom-[5px] left-1/2 h-[8px] w-[86%] -translate-x-1/2 rounded-[100%] bg-black/[0.07] blur-[4px]" />
      </div>
    </div>
  );
}
