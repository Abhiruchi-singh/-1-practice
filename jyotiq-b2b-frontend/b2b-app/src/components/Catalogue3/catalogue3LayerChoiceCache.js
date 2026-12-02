const STORAGE_KEY = 'catalogue3:service-layer-choice';

function readMap() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeMap(map) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch { /* ignore */ }
}

/** Persisted Layer 2 path after a successful add/assign (survives empty lists and page reloads). */
export function getServiceLayerChoice(serviceId) {
  if (serviceId == null || serviceId === '') return null;
  const kind = readMap()[String(serviceId)];
  if (kind === 'variants' || kind === 'subservices' || kind === 'providers') return kind;
  return null;
}

export function setServiceLayerChoice(serviceId, kind) {
  if (serviceId == null || kind == null) return;
  if (kind !== 'variants' && kind !== 'subservices' && kind !== 'providers') return;
  const map = readMap();
  map[String(serviceId)] = kind;
  writeMap(map);
}
