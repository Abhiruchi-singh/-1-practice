import React, { useCallback, useRef, useState } from 'react';
import { GripVertical } from 'lucide-react';
import BuilderBlockPreview from './BuilderBlockPreview';
import { BlockFlowArrow, BlockOrderBadge, BlockTypeBadge } from './CanvasBlockChrome';
import DropZonePlaceholder from './DropZonePlaceholder';
import { EDITOR_ACCENT } from './canvasTheme';
import {
  acceptsBlockDrag,
  endDrag,
  preventDragDefaults,
  readDragPayload,
  resolveInsertIndex,
  setBlockMoveDrag,
} from './dndHelpers';
import { getActiveDrag } from './dragSession';

function InsertionIndicator() {
  return (
    <div
      className="pointer-events-none relative my-1 py-0.5"
      aria-hidden
    >
      <div
        className="h-0.5 rounded-full"
        style={{
          backgroundColor: EDITOR_ACCENT.primary,
          boxShadow: `0 0 8px ${EDITOR_ACCENT.primary}66`,
        }}
      />
    </div>
  );
}

export default function ColumnDropArea({
  column,
  selectedBlockId,
  draggingBlockId,
  globalDragActive,
  onDraggingBlockIdChange,
  onSelectBlock,
  onDropBlock,
  onMoveBlock,
  dropHint,
  linkColor,
}) {
  const columnRef = useRef(null);
  const dragDepthRef = useRef(0);
  const [isOver, setIsOver] = useState(false);
  const [insertIndex, setInsertIndex] = useState(null);

  const blocks = column.blocks ?? [];
  const isEmpty = blocks.length === 0;
  const showEmptyHighlight = isEmpty && (isOver || globalDragActive);

  const updateInsertIndex = useCallback((clientY) => {
    const idx = resolveInsertIndex(columnRef.current, clientY);
    setInsertIndex(idx);
  }, []);

  const handleDragEnter = useCallback(
    (e) => {
      if (!acceptsBlockDrag(e.dataTransfer)) return;
      dragDepthRef.current += 1;
      setIsOver(true);
      updateInsertIndex(e.clientY);
    },
    [updateInsertIndex],
  );

  const handleDragLeave = useCallback((e) => {
    if (!acceptsBlockDrag(e.dataTransfer)) return;
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsOver(false);
      setInsertIndex(null);
    }
  }, []);

  const handleDragOver = useCallback(
    (e) => {
      if (!acceptsBlockDrag(e.dataTransfer)) return;
      preventDragDefaults(e);
      const isMove =
        getActiveDrag()?.kind === 'move' ||
        e.dataTransfer.types.includes('application/x-jyotiq-block-id');
      e.dataTransfer.dropEffect = isMove ? 'move' : 'copy';
      setIsOver(true);
      updateInsertIndex(e.clientY);
    },
    [updateInsertIndex],
  );

  const handleDrop = useCallback(
    (e) => {
      preventDragDefaults(e);
      dragDepthRef.current = 0;
      setIsOver(false);
      const index = resolveInsertIndex(columnRef.current, e.clientY);
      setInsertIndex(null);

      const payload = readDragPayload(e.dataTransfer);
      endDrag();
      onDraggingBlockIdChange?.(null);

      if (!payload) return;
      if (payload.kind === 'move') {
        onMoveBlock(payload.blockId, column.id, index);
      } else if (payload.kind === 'block') {
        onDropBlock(column.id, payload.blockType, index);
      }
    },
    [column.id, onDropBlock, onMoveBlock, onDraggingBlockIdChange],
  );

  const showIndex = isOver && insertIndex != null ? insertIndex : null;

  return (
    <div
      ref={columnRef}
      className="min-h-[56px] flex-1 p-2 transition-colors duration-150"
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {isEmpty ? (
        <DropZonePlaceholder active={showEmptyHighlight} label={dropHint} />
      ) : (
        <div className="group/col flex flex-col gap-0.5">
          {blocks.map((block, index) => {
            const selected = selectedBlockId === block.id;
            const isDragging = draggingBlockId === block.id;
            const showLineBefore = showIndex === index;
            const showOrderHints = blocks.length > 1;

            return (
              <React.Fragment key={block.id}>
                {showLineBefore ? <InsertionIndicator /> : null}
                {showOrderHints && index > 0 ? <BlockFlowArrow show /> : null}
                <div
                  data-drop-block
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectBlock(block.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectBlock(block.id);
                    }
                  }}
                  draggable
                  onDragStart={(e) => {
                    setBlockMoveDrag(e.dataTransfer, block.id);
                    onDraggingBlockIdChange?.(block.id);
                    e.currentTarget.style.opacity = '0.5';
                  }}
                  onDragEnd={(e) => {
                    e.currentTarget.style.opacity = '';
                    onDraggingBlockIdChange?.(null);
                    endDrag();
                  }}
                  className={`group/block relative rounded-md border bg-white px-3 pb-3 pt-6 transition-all ${
                    isDragging ? 'cursor-grabbing shadow-lg' : 'cursor-grab shadow-sm'
                  }`}
                  style={{
                    borderColor: selected ? EDITOR_ACCENT.blockSelection : '#e5e7eb',
                    boxShadow: selected
                      ? `0 0 0 2px ${EDITOR_ACCENT.primary}33`
                      : undefined,
                  }}
                >
                  <BlockTypeBadge
                    blockType={block.type}
                    selected={selected}
                    isDragging={isDragging}
                  />
                  <BlockOrderBadge
                    index={index}
                    total={blocks.length}
                    selected={selected}
                  />
                  <div
                    className="absolute -left-0.5 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-0.5 opacity-0 transition-opacity group-hover/block:opacity-100"
                    aria-hidden
                  >
                    <GripVertical
                      size={14}
                      className="cursor-grab text-[#93c5fd] active:cursor-grabbing"
                    />
                  </div>
                  <BuilderBlockPreview block={block} linkColor={linkColor} />
                </div>
              </React.Fragment>
            );
          })}
          {showIndex === blocks.length ? <InsertionIndicator /> : null}
        </div>
      )}
    </div>
  );
}
