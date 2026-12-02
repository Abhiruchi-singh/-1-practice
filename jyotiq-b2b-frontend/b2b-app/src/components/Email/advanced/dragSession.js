/**
 * In-memory drag payload — HTML5 getData() is often empty during dragover;
 * this session keeps the active drag reliable across browsers.
 */

/** @typedef {{ kind: 'block', blockType: string } | { kind: 'move', blockId: string } | { kind: 'row', layoutId: string }} DragPayload */

/** @type {DragPayload | null} */
let activeDrag = null;

/** @type {Set<() => void>} */
const listeners = new Set();

function notify() {
  listeners.forEach((fn) => fn());
}

export function subscribeDrag(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function beginDrag(payload) {
  activeDrag = payload;
  notify();
}

export function getActiveDrag() {
  return activeDrag;
}

export function endDrag() {
  activeDrag = null;
  notify();
}

export function isDragging() {
  return activeDrag != null;
}
