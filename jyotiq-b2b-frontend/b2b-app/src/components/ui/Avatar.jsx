import React, { useEffect, useState } from 'react';
import { User } from 'lucide-react';

/**
 * Derive up to two initials from a display name or email local-part.
 * @param {string|null|undefined} name
 * @returns {string|null}
 */
export function getAvatarInitials(name) {
  const trimmed = String(name ?? '').trim();
  if (!trimmed) return null;

  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  const word = parts[0];
  if (word.includes('@')) {
    const local = word.split('@')[0]?.replace(/[._-]+/g, ' ').trim();
    if (local) return getAvatarInitials(local);
    return word.charAt(0).toUpperCase();
  }

  if (word.length >= 2) return word.slice(0, 2).toUpperCase();
  return word.charAt(0).toUpperCase();
}

const PALETTE = [
  'bg-[#dbeafe] text-[#1e40af]',
  'bg-[#e8f4fb] text-[#1565c0]',
  'bg-[#f3e8ff] text-[#7c3aed]',
  'bg-[#fef3c7] text-[#b45309]',
  'bg-[#fdecea] text-[#c62828]',
  'bg-sky-50 text-sky-700',
  'bg-indigo-50 text-indigo-700',
  'bg-pink-50 text-pink-700',
];

function paletteIndex(name) {
  const label = String(name ?? '').trim() || '?';
  let hash = 0;
  for (let i = 0; i < label.length; i += 1) {
    hash = label.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash) % PALETTE.length;
}

const SIZES = {
  xs: 'w-6 h-6 text-[9px]',
  sm: 'w-8 h-8 text-[10px]',
  md: 'w-10 h-10 text-[11px]',
  lg: 'w-12 h-12 text-[13px]',
  xl: 'w-16 h-16 text-[16px]',
  '2xl': 'w-14 h-14 text-[15px]',
};

const ICON_SIZES = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 22,
  '2xl': 24,
};

const SHAPES = {
  circle: 'rounded-full',
  rounded: 'rounded-xl',
};

/**
 * Avatar — image with graceful fallback to initials or user icon.
 */
const Avatar = ({
  name = '',
  src,
  size = 'md',
  shape = 'circle',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);
  const trimmedSrc = typeof src === 'string' ? src.trim() : '';
  const showImage = Boolean(trimmedSrc) && !imgError;

  useEffect(() => {
    setImgError(false);
  }, [trimmedSrc]);

  const displayName = String(name ?? '').trim();
  const initials = getAvatarInitials(displayName);
  const sz = SIZES[size] || SIZES.md;
  const radius = SHAPES[shape] || SHAPES.circle;
  const palette = PALETTE[paletteIndex(displayName || initials || '?')];
  const iconSize = ICON_SIZES[size] || ICON_SIZES.md;

  if (showImage) {
    return (
      <img
        src={trimmedSrc}
        alt={displayName || 'Profile'}
        onError={() => setImgError(true)}
        className={`${sz} ${radius} object-cover border border-[#e9edef] shrink-0 bg-white ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sz} ${radius} ${palette} flex items-center justify-center font-bold shrink-0 select-none border border-[#e9edef]/80 ${className}`}
      title={displayName || undefined}
      role={initials || displayName ? 'img' : undefined}
      aria-label={!initials && !displayName ? 'Profile' : displayName || undefined}
    >
      {initials ? (
        <span className="leading-none tracking-tight">{initials}</span>
      ) : (
        <User size={iconSize} strokeWidth={2.2} aria-hidden />
      )}
    </div>
  );
};

export default Avatar;
