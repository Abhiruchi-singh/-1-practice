import { entityId, mergeServicesById } from './catalogue3Utils';

const STORAGE_KEY = 'catalogue3:sub-services-by-parent';

function readMap() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeMap(map) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch { /* ignore */ }
}

/** Sub-services saved via POST when GET /subservices does not return them yet. */
export function getCachedSubServices(parentServiceId) {
  if (parentServiceId == null) return [];
  const map = readMap();
  const list = map[String(parentServiceId)];
  return Array.isArray(list) ? list : [];
}

export function addCachedSubService(parentServiceId, subService) {
  if (parentServiceId == null || !subService) return;
  const key = String(parentServiceId);
  const map = readMap();
  const existing = getCachedSubServices(parentServiceId);
  const merged = mergeServicesById([...existing, subService]);
  map[key] = merged;
  writeMap(map);
}

export function removeCachedSubService(parentServiceId, subServiceId) {
  if (parentServiceId == null || subServiceId == null) return;
  const key = String(parentServiceId);
  const map = readMap();
  const filtered = getCachedSubServices(parentServiceId).filter(
    (s) => String(entityId(s)) !== String(subServiceId),
  );
  if (filtered.length) map[key] = filtered;
  else delete map[key];
  writeMap(map);
}

export function setCachedSubServices(parentServiceId, subServices) {
  if (parentServiceId == null) return;
  const key = String(parentServiceId);
  const map = readMap();
  map[key] = Array.isArray(subServices) ? subServices : [];
  writeMap(map);
}
