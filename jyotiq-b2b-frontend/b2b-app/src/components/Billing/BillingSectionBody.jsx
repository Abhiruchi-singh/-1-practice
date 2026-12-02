import React from 'react';

/**
 * Fixed-height body: shimmer overlay until loading finishes, then shows children only.
 */
const BillingSectionBody = ({
  loading,
  bodyClassName = '',
  skeleton,
  children,
}) => (
  <div className={`relative ${bodyClassName}`}>
    {loading ? (
      <div className="absolute inset-0 z-[1] bg-white" aria-busy="true" aria-live="polite">
        {skeleton}
      </div>
    ) : (
      children
    )}
  </div>
);

export default BillingSectionBody;
