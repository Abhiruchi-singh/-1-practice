import React from 'react';
import { Share2 } from 'lucide-react';
import { getSocialIconUrlForNetwork, getSocialNetworkById } from './socialNetworks';

/** Square social icon tile — brand SVG on white (matches compiled email). */
export default function SocialBrandIcon({
  network,
  size = 24,
  className = '',
  title,
}) {
  const meta = getSocialNetworkById(network);
  const px = Math.max(12, Number(size) || 24);
  const src = meta ? getSocialIconUrlForNetwork(meta.id) : null;
  const label = title || meta?.label || 'Social';
  const pad = Math.max(2, Math.round(px * 0.15));

  if (!src) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-md border border-[#e5e7eb] bg-[#f3f4f6] text-[#64748b] ${className}`.trim()}
        style={{ width: px, height: px }}
        title={label}
      >
        <Share2 size={Math.round(px * 0.45)} aria-hidden />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-md border border-[#e5e7eb] bg-white shadow-sm ${className}`.trim()}
      style={{ width: px, height: px, padding: pad }}
      title={label}
    >
      <img
        src={src}
        alt=""
        width={px - pad * 2}
        height={px - pad * 2}
        className="block h-full w-full object-contain"
        loading="lazy"
        decoding="async"
      />
    </span>
  );
}
