const STORAGE_KEY = 'catalogue3:assigned-provider-ids';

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

/** Provider IDs assigned via POST .../providers/assign (persisted for this browser session). */
export function getAssignedProviderIds(serviceId) {
  if (serviceId == null || serviceId === '') return [];
  const map = readMap();
  const ids = map[String(serviceId)];
  return Array.isArray(ids) ? ids.map(String) : [];
}

export function addAssignedProviderId(serviceId, providerId) {
  if (serviceId == null || providerId == null) return;
  const key = String(serviceId);
  const pid = String(providerId);
  const map = readMap();
  const set = new Set(getAssignedProviderIds(serviceId));
  set.add(pid);
  map[key] = [...set];
  writeMap(map);
}

export function syncAssignedProviderIds(serviceId, providerIds) {
  if (serviceId == null || !Array.isArray(providerIds)) return;
  const map = readMap();
  const merged = new Set([...getAssignedProviderIds(serviceId), ...providerIds.map(String)]);
  map[String(serviceId)] = [...merged];
  writeMap(map);
}
