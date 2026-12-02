import React from 'react';
import { ChevronRight } from 'lucide-react';

/**
 * Centralized section header with title, optional subtitle, and optional action link.
 * Use inside cards and panels to keep section headings consistent.
 */
const SectionHeader = ({ title, subtitle, action, onAction, className = '' }) => (
  <div className={`flex items-start justify-between mb-3 shrink-0 ${className}`}>
    <div className="min-w-0">
      <p className="text-[13px] font-semibold text-[#111b21] leading-tight truncate">{title}</p>
      {subtitle && (
        <p className="text-[11px] text-[#667781] mt-0.5 truncate">{subtitle}</p>
      )}
    </div>
    {action && (
      <button
        onClick={onAction}
        className="flex items-center gap-0.5 text-[11px] font-semibold text-[#1d4ed8] hover:text-[#1e40af] transition-colors shrink-0 ml-3"
      >
        {action}
        <ChevronRight size={11} />
      </button>
    )}
  </div>
);

export default SectionHeader;
