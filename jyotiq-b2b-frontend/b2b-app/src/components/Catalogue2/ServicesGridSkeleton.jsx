import React from 'react';
import ServiceCardSkeleton from './ServiceCardSkeleton';

export default function ServicesGridSkeleton({ count = 8, statusMessage = 'Loading services…' }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="outline-none" style={{ fontFamily: 'var(--font-primary)' }}>
      <span className="sr-only">{statusMessage}</span>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-hidden>
        {Array.from({ length: count }).map((_, i) => (
          <ServiceCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
