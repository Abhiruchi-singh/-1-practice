import {
  DEFAULT_BLOCK_PROPS,
  DEFAULT_SETTINGS,
  DESIGN_VERSION,
  ROW_LAYOUTS,
} from './constants';
import { DEFAULT_APP_DOWNLOAD_PROPS, normalizeAppDownloadProps } from './appDownloadConfig';

let idCounter = 0;

export function createId(prefix = 'id') {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`;
}

export function createBlock(type, propsOverride) {
  const defaults =
    type === 'appDownload'
      ? { ...DEFAULT_APP_DOWNLOAD_PROPS }
      : { ...(DEFAULT_BLOCK_PROPS[type] ?? {}) };
  const props =
    type === 'appDownload'
      ? normalizeAppDownloadProps({ ...defaults, ...propsOverride })
      : { ...defaults, ...propsOverride };
  return {
    id: createId('block'),
    type,
    props,
  };
}

export function createRowFromLayout(layoutId) {
  const layout = ROW_LAYOUTS.find((l) => l.id === layoutId) ?? ROW_LAYOUTS[0];
  return {
    id: createId('row'),
    columns: layout.columns.map((widthPercent) => ({
      id: createId('col'),
      widthPercent,
      blocks: [],
    })),
  };
}

export function createStarterDesign() {
  const row = createRowFromLayout('full');
  row.columns[0].blocks = [
    createBlock('title'),
    createBlock('paragraph'),
    createBlock('spacer'),
  ];
  return {
    version: DESIGN_VERSION,
    settings: { ...DEFAULT_SETTINGS },
    rows: [row],
  };
}

export function createEmptyDesign() {
  return {
    version: DESIGN_VERSION,
    settings: { ...DEFAULT_SETTINGS },
    rows: [],
  };
}

function cloneDesign(design) {
  return JSON.parse(JSON.stringify(design));
}

export function findColumn(design, columnId) {
  for (const row of design.rows) {
    const col = row.columns.find((c) => c.id === columnId);
    if (col) return { row, column: col };
  }
  return null;
}

export function findBlock(design, blockId) {
  for (const row of design.rows) {
    for (const column of row.columns) {
      const index = column.blocks.findIndex((b) => b.id === blockId);
      if (index >= 0) {
        return { row, column, block: column.blocks[index], index };
      }
    }
  }
  return null;
}

export function countDesignBlocks(design) {
  const rows = Array.isArray(design?.rows) ? design.rows : [];
  return rows.reduce(
    (total, row) =>
      total +
      (row.columns || []).reduce((colTotal, column) => colTotal + (column.blocks?.length || 0), 0),
    0,
  );
}

export function addRow(design, layoutId, index = design.rows.length) {
  const next = cloneDesign(design);
  const row = createRowFromLayout(layoutId);
  next.rows.splice(index, 0, row);
  return { design: next, rowId: row.id };
}

export function removeRow(design, rowId) {
  const next = cloneDesign(design);
  next.rows = next.rows.filter((r) => r.id !== rowId);
  return next;
}

export function duplicateRow(design, rowId) {
  const next = cloneDesign(design);
  const idx = next.rows.findIndex((r) => r.id === rowId);
  if (idx < 0) return next;
  const copy = JSON.parse(JSON.stringify(next.rows[idx]));
  copy.id = createId('row');
  copy.columns = copy.columns.map((col) => ({
    ...col,
    id: createId('col'),
    blocks: col.blocks.map((block) => ({
      ...block,
      id: createId('block'),
    })),
  }));
  next.rows.splice(idx + 1, 0, copy);
  return next;
}

export function addBlockToColumn(design, columnId, blockType, index) {
  const next = cloneDesign(design);
  const found = findColumn(next, columnId);
  if (!found) return { design: next, blockId: null };
  const block = createBlock(blockType);
  const insertAt =
    typeof index === 'number' && index >= 0 ? index : found.column.blocks.length;
  found.column.blocks.splice(insertAt, 0, block);
  return { design: next, blockId: block.id };
}

export function removeBlock(design, blockId) {
  const next = cloneDesign(design);
  const found = findBlock(next, blockId);
  if (!found) return next;
  found.column.blocks.splice(found.index, 1);
  return next;
}

export function duplicateBlock(design, blockId) {
  const next = cloneDesign(design);
  const found = findBlock(next, blockId);
  if (!found) return { design: next, blockId: null };
  const copy = JSON.parse(JSON.stringify(found.block));
  copy.id = createId('block');
  found.column.blocks.splice(found.index + 1, 0, copy);
  return { design: next, blockId: copy.id };
}

export function moveBlock(design, blockId, targetColumnId, targetIndex) {
  const next = cloneDesign(design);
  const source = findBlock(next, blockId);
  if (!source) return next;

  const target = findColumn(next, targetColumnId);
  if (!target) return next;

  const sameColumn = source.column.id === targetColumnId;
  const fromIndex = source.index;
  let insertAt = Math.max(
    0,
    Math.min(
      typeof targetIndex === 'number' ? targetIndex : target.column.blocks.length,
      target.column.blocks.length,
    ),
  );

  const [block] = source.column.blocks.splice(fromIndex, 1);

  if (sameColumn && fromIndex < insertAt) {
    insertAt -= 1;
  }

  insertAt = Math.max(0, Math.min(insertAt, target.column.blocks.length));
  target.column.blocks.splice(insertAt, 0, block);
  return next;
}

/** First column of the last row, or null if no rows. */
export function getDefaultDropColumnId(design) {
  if (!design?.rows?.length) return null;
  const lastRow = design.rows[design.rows.length - 1];
  return lastRow.columns[0]?.id ?? null;
}

/** Insert after the selected block in its column, or end of that column. */
export function getInsertTargetAfterBlock(design, blockId) {
  const found = findBlock(design, blockId);
  if (!found) return null;
  return { columnId: found.column.id, index: found.index + 1 };
}

export function updateBlockProps(design, blockId, patch) {
  const next = cloneDesign(design);
  const found = findBlock(next, blockId);
  if (!found) return next;
  found.block.props = { ...found.block.props, ...patch };
  return next;
}

export function updateSettings(design, patch) {
  return {
    ...cloneDesign(design),
    settings: { ...design.settings, ...patch },
  };
}

export function reorderRows(design, fromIndex, toIndex) {
  const next = cloneDesign(design);
  if (fromIndex < 0 || fromIndex >= next.rows.length) return next;
  const [row] = next.rows.splice(fromIndex, 1);
  const safeTo = Math.max(0, Math.min(toIndex, next.rows.length));
  next.rows.splice(safeTo, 0, row);
  return next;
}
