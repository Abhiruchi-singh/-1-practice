import React from 'react';
import ProviderCardSkeleton from './ProviderCardSkeleton';

const DEFAULT_COUNT = 8;

/**
 * Loading state for catalogue provider grid — same breakpoints as ProvidersPanel.
 */
export default function CatalogProvidersGridSkeleton({
  count = DEFAULT_COUNT,
  statusMessage = 'Loading catalogue…',
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="outline-none"
      style={{ fontFamily: 'var(--font-primary)' }}
    >
      <span className="sr-only">{statusMessage}</span>
      <div
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        aria-hidden
      >
        {Array.from({ length: count }).map((_, i) => (
          <ProviderCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
