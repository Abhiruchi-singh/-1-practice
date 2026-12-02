import React from 'react';
import { ArrowUp, LayoutGrid } from 'lucide-react';
import { EDITOR_ACCENT } from './canvasTheme';

/**
 * Empty drop target: light blue fill, dashed border, icon + label.
 */
export default function DropZonePlaceholder({
  active,
  label,
  sublabel,
  variant = 'column',
  compact = false,
}) {
  const isRow = variant === 'row';

  return (
    <div
      className={`flex flex-col items-center justify-center text-center transition-all duration-150 ${
        compact ? 'min-h-[72px] px-2 py-4' : isRow ? 'min-h-[56px] px-4 py-5' : 'min-h-[100px] px-3 py-8'
      } ${active ? 'scale-[1.01]' : ''}`}
      style={{
        backgroundColor: active ? EDITOR_ACCENT.dropBgActive : EDITOR_ACCENT.dropBg,
        borderWidth: 2,
        borderStyle: 'dashed',
        borderColor: active ? EDITOR_ACCENT.dropBorderActive : EDITOR_ACCENT.dropBorder,
        borderRadius: isRow ? 8 : 6,
      }}
    >
      <div
        className="mb-2 flex items-center justify-center rounded-full"
        style={{
          width: isRow ? 28 : 32,
          height: isRow ? 28 : 32,
          backgroundColor: active ? EDITOR_ACCENT.primary : EDITOR_ACCENT.iconInactiveBg,
          color: active ? '#fff' : EDITOR_ACCENT.primary,
        }}
      >
        {isRow ? (
          <LayoutGrid size={isRow ? 14 : 16} strokeWidth={2.25} />
        ) : (
          <ArrowUp size={16} strokeWidth={2.25} />
        )}
      </div>
      <span
        className="text-[11px] font-semibold leading-snug"
        style={{ color: active ? EDITOR_ACCENT.primary : EDITOR_ACCENT.dropText }}
      >
        {label}
      </span>
      {sublabel ? (
        <span
          className="mt-1 max-w-[200px] text-[10px] leading-snug opacity-80"
          style={{ color: EDITOR_ACCENT.dropText }}
        >
          {sublabel}
        </span>
      ) : null}
    </div>
  );
}
