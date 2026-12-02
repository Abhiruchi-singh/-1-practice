import React from 'react';
import Button from './Button';

/**
 * Centralized empty-state display.
 * Used when a list or data panel has no content.
 */
const EmptyState = ({
  icon: Icon,
  title = 'Nothing here yet',
  description,
  action,
  onAction,
  className = '',
}) => (
  <div className={`flex flex-col items-center justify-center py-16 px-6 text-center gap-4 ${className}`}>
    {Icon && (
      <div className="w-16 h-16 rounded-2xl bg-[#f0f2f5] border border-[#e9edef] flex items-center justify-center">
        <Icon size={28} className="text-[#8696a0]" strokeWidth={1.5} />
      </div>
    )}
    <div>
      <p className="text-[13px] font-semibold text-[#111b21]">{title}</p>
      {description && (
        <p className="text-[11px] text-[#667781] mt-1 max-w-xs leading-relaxed">{description}</p>
      )}
    </div>
    {action && onAction && (
      <Button variant="primary" size="sm" onClick={onAction}>
        {action}
      </Button>
    )}
  </div>
);

export default EmptyState;
