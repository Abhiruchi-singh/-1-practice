import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../../../i18n';
import { isDragging, getActiveDrag, subscribeDrag } from './dragSession';
import BuilderCanvasFooter from './BuilderCanvasFooter';
import BuilderCanvasRow from './BuilderCanvasRow';
import DropZonePlaceholder from './DropZonePlaceholder';
import { CANVAS } from './canvasTheme';
import {
  acceptsBlockDrag,
  acceptsRowDrag,
  endDrag,
  preventDragDefaults,
  readDragPayload,
} from './dndHelpers';

export default function BuilderCanvas({
  design,
  selectedBlockId,
  selectedRowId,
  device,
  onDeviceChange,
  onSelectBlock,
  onSelectRow,
  onClearSelection,
  onDropBlock,
  onMoveBlock,
  onDuplicateRow,
  onRemoveRow,
  onMoveRow,
  onAddRow,
  onDropBlockOnEmptyCanvas,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}) {
  const { t } = useLanguage();
  const settings = design.settings || {};
  const contentWidth = Math.min(800, Math.max(320, Number(settings.contentWidth) || 600));
  const isMobile = device === 'mobile';

  const [draggingBlockId, setDraggingBlockId] = useState(null);
  const [rowDropActive, setRowDropActive] = useState(false);
  const [canvasEmptyOver, setCanvasEmptyOver] = useState(false);
  const rowDropDepthRef = useRef(0);
  const canvasEmptyDepthRef = useRef(0);

  const [dragTick, setDragTick] = useState(0);
  useEffect(() => subscribeDrag(() => setDragTick((n) => n + 1)), []);

  const globalDragActive = useMemo(() => {
    if (!isDragging()) return false;
    const kind = getActiveDrag()?.kind;
    return kind === 'block' || kind === 'move';
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dragTick re-runs on session change
  }, [dragTick, draggingBlockId]);

  const dropHint = t('email.advancedBuilder.dropBlocksHere');

  const handleCanvasEmptyDragEnter = useCallback((e) => {
    if (!acceptsBlockDrag(e.dataTransfer)) return;
    canvasEmptyDepthRef.current += 1;
    setCanvasEmptyOver(true);
  }, []);

  const handleCanvasEmptyDragLeave = useCallback(() => {
    canvasEmptyDepthRef.current = Math.max(0, canvasEmptyDepthRef.current - 1);
    if (canvasEmptyDepthRef.current === 0) setCanvasEmptyOver(false);
  }, []);

  const handleCanvasEmptyDragOver = useCallback((e) => {
    if (!acceptsBlockDrag(e.dataTransfer)) return;
    preventDragDefaults(e);
    e.dataTransfer.dropEffect = 'copy';
    setCanvasEmptyOver(true);
  }, []);

  const handleCanvasEmptyDrop = useCallback(
    (e) => {
      preventDragDefaults(e);
      canvasEmptyDepthRef.current = 0;
      setCanvasEmptyOver(false);
      const payload = readDragPayload(e.dataTransfer);
      endDrag();
      setDraggingBlockId(null);
      if (payload?.kind === 'block') {
        onDropBlockOnEmptyCanvas?.(payload.blockType);
      }
    },
    [onDropBlockOnEmptyCanvas],
  );

  const handleRowDropEnter = useCallback((e) => {
    if (!acceptsRowDrag(e.dataTransfer)) return;
    rowDropDepthRef.current += 1;
    setRowDropActive(true);
  }, []);

  const handleRowDropLeave = useCallback(() => {
    rowDropDepthRef.current = Math.max(0, rowDropDepthRef.current - 1);
    if (rowDropDepthRef.current === 0) setRowDropActive(false);
  }, []);

  const handleRowDropOver = useCallback((e) => {
    if (!acceptsRowDrag(e.dataTransfer)) return;
    preventDragDefaults(e);
    e.dataTransfer.dropEffect = 'copy';
    setRowDropActive(true);
  }, []);

  const handleRowDrop = useCallback(
    (e) => {
      preventDragDefaults(e);
      rowDropDepthRef.current = 0;
      setRowDropActive(false);
      const payload = readDragPayload(e.dataTransfer);
      endDrag();
      if (payload?.kind === 'row') onAddRow(payload.layoutId);
    },
    [onAddRow],
  );

  return (
    <div
      className="flex min-h-0 flex-1 flex-col overflow-hidden"
      style={{ backgroundColor: CANVAS.workspace }}
      onClick={onClearSelection}
    >
      <div className="flex min-h-0 flex-1 flex-col">
        <BuilderCanvasFooter
          design={design}
          device={device}
          onDeviceChange={onDeviceChange}
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={onUndo}
          onRedo={onRedo}
        />

        <div
          className="flex min-h-0 flex-1 justify-center overflow-y-auto overflow-x-hidden px-4 py-6 md:px-8 custom-scrollbar"
          data-tour="eb-canvas"
        >
          <div
            className="w-full transition-[max-width] duration-300 ease-out"
            style={{ maxWidth: isMobile ? 375 : contentWidth + 80 }}
          >
            {/* Outer email "inbox" frame — body background from settings */}
            <div
              className="mx-auto overflow-hidden rounded-sm"
              style={{
                backgroundColor: settings.backgroundColor,
                boxShadow: CANVAS.stageShadow,
              }}
            >
              {/* Content area — white card */}
              <div
                className="mx-auto min-h-[320px]"
                style={{
                  maxWidth: contentWidth,
                  backgroundColor: settings.contentBackgroundColor,
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {design.rows.length === 0 ? (
                  <div
                    className="p-6"
                    onDragEnter={handleCanvasEmptyDragEnter}
                    onDragLeave={handleCanvasEmptyDragLeave}
                    onDragOver={handleCanvasEmptyDragOver}
                    onDrop={handleCanvasEmptyDrop}
                  >
                    <DropZonePlaceholder
                      active={canvasEmptyOver}
                      label={t('email.advancedBuilder.emptyCanvasTitle')}
                      sublabel={t('email.advancedBuilder.emptyCanvasDropHint')}
                      variant="row"
                    />
                    <p className="mt-4 text-center text-[11px] text-[#94a3b8]">
                      {t('email.advancedBuilder.emptyCanvasSteps')}
                    </p>
                  </div>
                ) : (
                  <div className="py-2">
                    {design.rows.map((row, rowIndex) => (
                      <BuilderCanvasRow
                        key={row.id}
                        row={row}
                        rowIndex={rowIndex}
                        rowCount={design.rows.length}
                        isSelected={selectedRowId === row.id}
                        isMobile={isMobile}
                        selectedBlockId={selectedBlockId}
                        draggingBlockId={draggingBlockId}
                        globalDragActive={globalDragActive}
                        onSelectRow={onSelectRow}
                        onSelectBlock={onSelectBlock}
                        onDropBlock={onDropBlock}
                        onMoveBlock={onMoveBlock}
                        onDraggingBlockIdChange={setDraggingBlockId}
                        onMoveRow={onMoveRow}
                        onDuplicateRow={onDuplicateRow}
                        onRemoveRow={onRemoveRow}
                        dropHint={dropHint}
                        linkColor={settings.linkColor}
                      />
                    ))}

                    <div
                      className="mx-3 mb-4 mt-2"
                      onDragEnter={handleRowDropEnter}
                      onDragLeave={handleRowDropLeave}
                      onDragOver={handleRowDropOver}
                      onDrop={handleRowDrop}
                    >
                      <DropZonePlaceholder
                        active={rowDropActive}
                        label={t('email.advancedBuilder.dropRowHere')}
                        sublabel={t('email.advancedBuilder.dropRowSublabel')}
                        variant="row"
                        compact
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
