import React from 'react';

/** Center pill for mobile status row (camera + FaceTime). */
export default function EmailMobileDynamicIsland() {
  return (
    <div
      className="relative mx-auto flex h-[22px] shrink-0 items-center justify-center rounded-full bg-black"
      style={{
        width: 84,
        boxShadow:
          '0 0 0 1px rgba(255,255,255,0.06), 0 2px 6px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.04)',
      }}
      aria-hidden
    >
      <div
        className="absolute right-[11px] h-[7px] w-[7px] rounded-full"
        style={{
          background: 'radial-gradient(circle at 35% 35%, #3d3d5c, #0a0a12 70%)',
          boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.08)',
        }}
      />
    </div>
  );
}
