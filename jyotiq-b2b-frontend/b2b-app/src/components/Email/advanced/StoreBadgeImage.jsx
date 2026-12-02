import React, { useState } from 'react';
import { getStoreBadgeSrc } from './storeBadgeAssets';
import StoreBadgeFallback from './StoreBadgeFallback';

/**
 * Store badge with bundled/CDN src and inline SVG fallback if the image fails to load.
 */
export default function StoreBadgeImage({ store, width, alt, className = 'inline-block h-auto' }) {
  const [failed, setFailed] = useState(false);
  const src = getStoreBadgeSrc(store, { forEmail: false });

  if (failed) {
    return <StoreBadgeFallback store={store} width={width} />;
  }

  return (
    <img
      src={src}
      alt={alt}
      width={width}
      style={{ width, height: 'auto', maxWidth: '100%' }}
      className={className}
      onError={() => setFailed(true)}
      loading="lazy"
      decoding="async"
    />
  );
}
