import React from 'react';

/** Inline SVG badges when remote/bundled images fail — always visible in the builder. */
export default function StoreBadgeFallback({ store, width }) {
  const h = Math.round(width * (store === 'android' ? 250 / 646 : 83 / 250));

  if (store === 'android') {
    return (
      <svg
        width={width}
        height={h}
        viewBox="0 0 646 250"
        role="img"
        aria-label="Get it on Google Play"
        className="inline-block"
      >
        <rect width="646" height="250" rx="8" fill="#000" />
        <text x="180" y="95" fill="#fff" fontSize="28" fontFamily="Arial,sans-serif">
          GET IT ON
        </text>
        <text x="180" y="155" fill="#fff" fontSize="52" fontWeight="bold" fontFamily="Arial,sans-serif">
          Google Play
        </text>
        <polygon points="72,50 72,200 155,125" fill="#34a853" />
        <polygon points="72,50 155,125 115,125 72,85" fill="#fbbc04" />
        <polygon points="72,200 155,125 115,125 72,165" fill="#ea4335" />
        <polygon points="155,125 195,95 195,155" fill="#4285f4" />
      </svg>
    );
  }

  return (
    <svg
      width={width}
      height={h}
      viewBox="0 0 250 83"
      role="img"
      aria-label="Download on the App Store"
      className="inline-block"
    >
      <rect width="250" height="83" rx="10" fill="#000" />
      <text x="44" y="28" fill="#fff" fontSize="11" fontFamily="Arial,sans-serif">
        Download on the
      </text>
      <text x="44" y="58" fill="#fff" fontSize="24" fontWeight="600" fontFamily="Arial,sans-serif">
        App Store
      </text>
      <circle cx="22" cy="41" r="14" fill="none" stroke="#fff" strokeWidth="2" />
    </svg>
  );
}
