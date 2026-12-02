import React from 'react';
import { ChevronDown } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { getBlockTypeLabelKey } from './blockTypeMeta';

/**
 * Subtle order hints within a column (not global email numbering).
 * Hidden when the column has only one block to avoid noise.
 */
export function BlockFlowArrow({ show }) {
  if (!show) return null;
  return (
    <div
      className="pointer-events-none flex justify-center py-0.5 opacity-40 transition-opacity duration-150 group-hover/col:opacity-70"
      aria-hidden
    >
      <ChevronDown size={12} className="text-[#94a3b8]" strokeWidth={2.25} />
    </div>
  );
}

/**
 * What this block is (Title, Image, etc.). Shown on hover or when selected — hidden while dragging.
 */
export function BlockTypeBadge({ blockType, selected, isDragging }) {
  const { t } = useLanguage();
  if (isDragging || !blockType) return null;

  const label = t(`email.advancedBuilder.${getBlockTypeLabelKey(blockType)}`);

  return (
    <span
      className={`pointer-events-none absolute left-2 top-1.5 z-10 max-w-[min(120px,calc(100%-4.5rem))] truncate rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide transition-opacity duration-150 ${
        selected
          ? 'border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8] opacity-100'
          : 'border-[#e5e7eb] bg-white/95 text-[#64748b] opacity-0 shadow-sm group-hover/block:opacity-100 group-focus-within/block:opacity-100'
      }`}
      title={label}
      aria-hidden={!selected}
    >
      {label}
    </span>
  );
}

export function BlockOrderBadge({ index, total, selected }) {
  const { t } = useLanguage();
  if (total < 2) return null;

  const n = index + 1;
  const label = t('email.advancedBuilder.blockOrderInColumn')
    .replace('{n}', String(n))
    .replace('{total}', String(total));

  return (
    <span
      className={`pointer-events-none absolute right-2 top-2 z-10 flex h-5 min-w-[20px] items-center justify-center rounded-md px-1 text-[10px] font-bold tabular-nums transition-all duration-150 ${
        selected
          ? 'bg-[#1d4ed8] text-white shadow-sm opacity-100'
          : 'bg-[#f1f5f9] text-[#94a3b8] opacity-50 group-hover/block:opacity-100'
      }`}
      title={label}
      aria-label={label}
    >
      {n}
    </span>
  );
}
