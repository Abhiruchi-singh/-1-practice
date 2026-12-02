import { DRAG_TYPES } from './constants';
import { beginDrag, endDrag, getActiveDrag } from './dragSession';

export { beginDrag, endDrag, getActiveDrag };

export function setBlockTypeDrag(dataTransfer, blockType) {
  beginDrag({ kind: 'block', blockType });
  dataTransfer.effectAllowed = 'copy';
  dataTransfer.setData(DRAG_TYPES.BLOCK, blockType);
  dataTransfer.setData('text/plain', blockType);
}

export function setRowLayoutDrag(dataTransfer, layoutId) {
  beginDrag({ kind: 'row', layoutId });
  dataTransfer.effectAllowed = 'copy';
  dataTransfer.setData(DRAG_TYPES.ROW_LAYOUT, layoutId);
  dataTransfer.setData('text/plain', layoutId);
}

export function setBlockMoveDrag(dataTransfer, blockId) {
  beginDrag({ kind: 'move', blockId });
  dataTransfer.effectAllowed = 'move';
  dataTransfer.setData(DRAG_TYPES.BLOCK_MOVE, blockId);
  dataTransfer.setData('text/plain', blockId);
}

export function readDragPayload(dataTransfer) {
  const session = getActiveDrag();
  if (session) return session;

  const blockType = dataTransfer.getData(DRAG_TYPES.BLOCK);
  if (blockType) return { kind: 'block', blockType };

  const layoutId = dataTransfer.getData(DRAG_TYPES.ROW_LAYOUT);
  if (layoutId) return { kind: 'row', layoutId };

  const blockId = dataTransfer.getData(DRAG_TYPES.BLOCK_MOVE);
  if (blockId) return { kind: 'move', blockId };

  return null;
}

export function preventDragDefaults(e) {
  e.preventDefault();
  e.stopPropagation();
}

export function acceptsBlockDrag(dataTransfer) {
  const types = Array.from(dataTransfer?.types ?? []);
  return (
    types.includes(DRAG_TYPES.BLOCK) ||
    types.includes(DRAG_TYPES.BLOCK_MOVE) ||
    getActiveDrag()?.kind === 'block' ||
    getActiveDrag()?.kind === 'move'
  );
}

export function acceptsRowDrag(dataTransfer) {
  const types = Array.from(dataTransfer?.types ?? []);
  return types.includes(DRAG_TYPES.ROW_LAYOUT) || getActiveDrag()?.kind === 'row';
}

/**
 * Resolve insert index from pointer Y within a column list.
 * @param {HTMLElement | null} columnEl
 * @param {number} clientY
 */
export function resolveInsertIndex(columnEl, clientY) {
  if (!columnEl) return 0;
  const items = columnEl.querySelectorAll('[data-drop-block]');
  if (!items.length) return 0;

  for (let i = 0; i < items.length; i++) {
    const rect = items[i].getBoundingClientRect();
    const midpoint = rect.top + rect.height / 2;
    if (clientY < midpoint) return i;
  }
  return items.length;
}

export function applyDragGhost(e, label) {
  if (!e.dataTransfer) return;
  const node = document.createElement('div');
  node.textContent = label;
  node.style.cssText =
    'position:fixed;top:-1000px;left:-1000px;padding:8px 12px;background:#1d4ed8;color:#fff;border-radius:8px;font:600 12px Arial,sans-serif;box-shadow:0 4px 12px rgba(29,78,216,0.35);';
  document.body.appendChild(node);
  e.dataTransfer.setDragImage(node, 0, 0);
  requestAnimationFrame(() => node.remove());
}
