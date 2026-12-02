import { useCallback, useMemo, useRef, useState } from 'react';
import {
  addBlockToColumn,
  addRow,
  createStarterDesign,
  duplicateRow,
  duplicateBlock,
  getDefaultDropColumnId,
  getInsertTargetAfterBlock,
  moveBlock,
  removeBlock,
  removeRow,
  reorderRows,
  updateBlockProps,
  updateSettings,
} from './designDocument';
import { compileEmailHtml } from './compileEmailHtml';
import { insertAppDownloadBlock } from './insertAppDownload';

const HISTORY_LIMIT = 50;

export function useEmailBuilder(initialDesign) {
  const [design, setDesign] = useState(() => initialDesign ?? createStarterDesign());
  const [selectedBlockId, setSelectedBlockId] = useState(null);
  const [selectedRowId, setSelectedRowId] = useState(null);
  const [sidebarTab, setSidebarTab] = useState('content');
  const historyRef = useRef([design]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const pushHistory = useCallback((nextDesign) => {
    setHistoryIndex((idx) => {
      const stack = historyRef.current.slice(0, idx + 1);
      stack.push(nextDesign);
      if (stack.length > HISTORY_LIMIT) stack.shift();
      historyRef.current = stack;
      return stack.length - 1;
    });
    setDesign(nextDesign);
  }, []);

  const applyDesign = useCallback(
    (nextDesign, options = {}) => {
      const { recordHistory = true } = options;
      if (recordHistory) {
        pushHistory(nextDesign);
      } else {
        setDesign(nextDesign);
        historyRef.current = [nextDesign];
        setHistoryIndex(0);
      }
    },
    [pushHistory],
  );

  const resetDesign = useCallback(
    (nextDesign) => {
      setSelectedBlockId(null);
      setSelectedRowId(null);
      applyDesign(nextDesign ?? createStarterDesign(), { recordHistory: false });
    },
    [applyDesign],
  );

  const undo = useCallback(() => {
    if (historyIndex <= 0) return;
    const nextIndex = historyIndex - 1;
    setHistoryIndex(nextIndex);
    setDesign(historyRef.current[nextIndex]);
  }, [historyIndex]);

  const redo = useCallback(() => {
    if (historyIndex >= historyRef.current.length - 1) return;
    const nextIndex = historyIndex + 1;
    setHistoryIndex(nextIndex);
    setDesign(historyRef.current[nextIndex]);
  }, [historyIndex]);

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < historyRef.current.length - 1;

  const previewHtml = useMemo(() => compileEmailHtml(design), [design]);

  const handleAddRow = useCallback(
    (layoutId) => {
      const { design: next, rowId } = addRow(design, layoutId);
      applyDesign(next);
      setSelectedRowId(rowId);
      setSelectedBlockId(null);
    },
    [design, applyDesign],
  );

  const handleRemoveRow = useCallback(
    (rowId) => {
      applyDesign(removeRow(design, rowId));
      if (selectedRowId === rowId) setSelectedRowId(null);
    },
    [design, applyDesign, selectedRowId],
  );

  const handleDuplicateRow = useCallback(
    (rowId) => {
      applyDesign(duplicateRow(design, rowId));
    },
    [design, applyDesign],
  );

  const handleDropBlock = useCallback(
    (columnId, blockType, index) => {
      const result = addBlockToColumn(design, columnId, blockType, index);
      if (!result.blockId) return;
      applyDesign(result.design);
      setSelectedBlockId(result.blockId);
      setSelectedRowId(null);
    },
    [design, applyDesign],
  );

  const handleDropBlockOnEmptyCanvas = useCallback(
    (blockType) => {
      const { design: withRow, rowId } = addRow(design, 'full');
      const columnId = withRow.rows[withRow.rows.length - 1]?.columns[0]?.id;
      if (!columnId) return;
      const result = addBlockToColumn(withRow, columnId, blockType, 0);
      if (!result.blockId) return;
      applyDesign(result.design);
      setSelectedBlockId(result.blockId);
      setSelectedRowId(rowId);
    },
    [design, applyDesign],
  );

  const handleAddBlockFromPalette = useCallback(
    (blockType) => {
      if (selectedBlockId) {
        const target = getInsertTargetAfterBlock(design, selectedBlockId);
        if (target) {
          handleDropBlock(target.columnId, blockType, target.index);
          return;
        }
      }

      const columnId = getDefaultDropColumnId(design);
      if (columnId) {
        const col = design.rows
          .flatMap((r) => r.columns)
          .find((c) => c.id === columnId);
        handleDropBlock(columnId, blockType, col?.blocks?.length ?? 0);
        return;
      }

      handleDropBlockOnEmptyCanvas(blockType);
    },
    [design, selectedBlockId, handleDropBlock, handleDropBlockOnEmptyCanvas],
  );

  const handleMoveBlock = useCallback(
    (blockId, columnId, index) => {
      applyDesign(moveBlock(design, blockId, columnId, index));
      setSelectedBlockId(blockId);
    },
    [design, applyDesign],
  );

  const handleRemoveBlock = useCallback(
    (blockId) => {
      applyDesign(removeBlock(design, blockId));
      if (selectedBlockId === blockId) setSelectedBlockId(null);
    },
    [design, applyDesign, selectedBlockId],
  );

  const handleDuplicateBlock = useCallback(
    (blockId) => {
      const result = duplicateBlock(design, blockId);
      applyDesign(result.design);
      if (result.blockId) setSelectedBlockId(result.blockId);
    },
    [design, applyDesign],
  );

  const handleUpdateBlock = useCallback(
    (blockId, patch) => {
      applyDesign(updateBlockProps(design, blockId, patch));
    },
    [design, applyDesign],
  );

  const handleUpdateSettings = useCallback(
    (patch) => {
      applyDesign(updateSettings(design, patch));
    },
    [design, applyDesign],
  );

  const handleMoveRow = useCallback(
    (fromIndex, toIndex) => {
      applyDesign(reorderRows(design, fromIndex, toIndex));
    },
    [design, applyDesign],
  );

  const selectBlock = useCallback((blockId) => {
    setSelectedBlockId(blockId);
    setSelectedRowId(null);
  }, []);

  const selectRow = useCallback((rowId) => {
    setSelectedRowId(rowId);
    setSelectedBlockId(null);
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedBlockId(null);
    setSelectedRowId(null);
  }, []);

  const insertAppDownload = useCallback(
    (formValues) => {
      const { design: next, blockId, rowId } = insertAppDownloadBlock(design, formValues);
      applyDesign(next);
      setSelectedBlockId(blockId);
      setSelectedRowId(rowId);
      return blockId;
    },
    [design, applyDesign],
  );

  return {
    design,
    previewHtml,
    selectedBlockId,
    selectedRowId,
    sidebarTab,
    setSidebarTab,
    canUndo,
    canRedo,
    undo,
    redo,
    resetDesign,
    handleAddRow,
    handleRemoveRow,
    handleDuplicateRow,
    handleDropBlock,
    handleDropBlockOnEmptyCanvas,
    handleAddBlockFromPalette,
    handleMoveBlock,
    handleRemoveBlock,
    handleDuplicateBlock,
    handleUpdateBlock,
    handleUpdateSettings,
    handleMoveRow,
    selectBlock,
    selectRow,
    clearSelection,
    insertAppDownload,
  };
}
