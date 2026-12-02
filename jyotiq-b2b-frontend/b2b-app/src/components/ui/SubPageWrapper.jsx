import React from 'react';

const VARIANT_BG = {
  default: 'bg-[#f0f2f5]',
  warm: 'bg-[#efeae2]',
};

/**
 * Scrollable body below PageWrapper — shared padding, max width, and background
 * so list and form pages align with the rest of the dashboard.
 */
const SubPageWrapper = ({
  children,
  variant = 'default',
  maxWidth = 'max-w-[1500px]',
  noPad = false,
  className = '',
  innerClassName = '',
}) => {
  const bg = VARIANT_BG[variant] ?? VARIANT_BG.default;
  const pad = noPad ? '' : 'px-3 py-3 md:px-4 md:py-4';
  const maxCls = maxWidth === 'none' ? 'w-full' : `mx-auto w-full min-h-0 ${maxWidth}`;

  return (
    <div
      className={`flex-1 min-h-0 overflow-y-auto custom-scrollbar ${bg} ${pad} ${className}`.trim()}
    >
      <div className={`${maxCls} ${innerClassName}`.trim()}>{children}</div>
    </div>
  );
};

export default SubPageWrapper;
