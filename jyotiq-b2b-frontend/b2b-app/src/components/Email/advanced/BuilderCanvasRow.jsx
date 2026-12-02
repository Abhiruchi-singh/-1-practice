import React from 'react';
import { ArrowDown, ArrowUp, Copy, Trash2, GripHorizontal } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { ROW_LAYOUTS } from './constants';
import { EDITOR_ACCENT } from './canvasTheme';
import ColumnDropArea from './ColumnDropArea';

function getRowLayoutLabel(row) {
  const widths = row.columns.map((c) => Math.round(c.widthPercent));
  const layout = ROW_LAYOUTS.find((l) => {
    const cols = l.columns.map((w) => Math.round(w));
    return cols.length === widths.length && cols.every((w, i) => Math.abs(w - widths[i]) < 2);
  });
  return layout?.labelKey ?? 'rowFull';
}

export default function BuilderCanvasRow({
  row,
  rowIndex,
  rowCount,
  isSelected,
  isMobile,
  selectedBlockId,
  draggingBlockId,
  globalDragActive,
  onSelectRow,
  onSelectBlock,
  onDropBlock,
  onMoveBlock,
  onDraggingBlockIdChange,
  onMoveRow,
  onDuplicateRow,
  onRemoveRow,
  dropHint,
  linkColor,
}) {
  const { t } = useLanguage();
  const layoutKey = getRowLayoutLabel(row);
  const multiColumn = row.columns.length > 1;

  return (
    <div
      className={`group/row relative mb-0.5 px-1 ${isSelected ? 'pt-8' : 'pt-2'}`}
      style={{
        outline: isSelected
          ? `2px solid ${EDITOR_ACCENT.selectionRing}`
          : undefined,
        outlineOffset: 0,
        backgroundColor: isSelected ? EDITOR_ACCENT.rowSelectedTint : undefined,
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelectRow(row.id);
      }}
    >
      {isSelected && (
        <div
          className="absolute left-2 right-2 top-1 z-20 flex items-center justify-between gap-2 rounded-t-md px-2 py-1 text-white shadow-sm"
          style={{ backgroundColor: EDITOR_ACCENT.primary }}
        >
          <div className="flex items-center gap-1.5">
            <GripHorizontal size={12} className="opacity-90" />
            <span className="text-[10px] font-bold uppercase tracking-wide">
              {t('email.advancedBuilder.rowLabel')}
            </span>
            <span className="rounded bg-white/20 px-1.5 py-0.5 text-[9px] font-medium tracking-normal">
              {t(`email.advancedBuilder.${layoutKey}`)}
            </span>
          </div>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              className="rounded p-1 hover:bg-white/20 disabled:opacity-40"
              title={t('email.advancedBuilder.moveRowUp')}
              disabled={rowIndex === 0}
              onClick={(e) => {
                e.stopPropagation();
                if (rowIndex > 0) onMoveRow(rowIndex, rowIndex - 1);
              }}
            >
              <ArrowUp size={12} />
            </button>
            <button
              type="button"
              className="rounded p-1 hover:bg-white/20 disabled:opacity-40"
              title={t('email.advancedBuilder.moveRowDown')}
              disabled={rowIndex >= rowCount - 1}
              onClick={(e) => {
                e.stopPropagation();
                if (rowIndex < rowCount - 1) onMoveRow(rowIndex, rowIndex + 1);
              }}
            >
              <ArrowDown size={12} />
            </button>
            <button
              type="button"
              className="rounded p-1 hover:bg-white/20"
              title={t('email.advancedBuilder.duplicateRow')}
              onClick={(e) => {
                e.stopPropagation();
                onDuplicateRow(row.id);
              }}
            >
              <Copy size={12} />
            </button>
            <button
              type="button"
              className="rounded p-1 hover:bg-white/20"
              onClick={(e) => {
                e.stopPropagation();
                onRemoveRow(row.id);
              }}
            >
              <Trash2 size={12} />
            </button>
          </div>
        </div>
      )}

      <div
        className={`flex min-h-[52px] ${!isSelected ? 'hover:bg-[#eff6ff]/60' : ''}`}
        style={{ flexDirection: isMobile ? 'column' : 'row' }}
      >
        {row.columns.map((column, colIndex) => (
          <div
            key={column.id}
            className="relative min-w-0"
            style={{
              width: isMobile ? '100%' : `${column.widthPercent}%`,
              flex: isMobile ? '1 1 100%' : `0 0 ${column.widthPercent}%`,
            }}
          >
            {multiColumn && !isMobile && colIndex > 0 && (
              <div
                className="pointer-events-none absolute left-0 top-3 bottom-3 z-[1] w-0 border-l-2 border-dashed border-[#bfdbfe]"
                aria-hidden
              />
            )}
            <ColumnDropArea
              column={column}
              selectedBlockId={selectedBlockId}
              draggingBlockId={draggingBlockId}
              globalDragActive={globalDragActive}
              onDraggingBlockIdChange={onDraggingBlockIdChange}
              onSelectBlock={onSelectBlock}
              onDropBlock={onDropBlock}
              onMoveBlock={onMoveBlock}
              dropHint={dropHint}
              linkColor={linkColor}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
