const STORAGE_KEY = 'combined-analytics-saved-views';
const MAX_VIEWS = 10;

export function loadSavedViews() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveView(name, snapshot) {
  const views = loadSavedViews();
  const entry = {
    id: `view-${Date.now()}`,
    name: String(name || 'Saved view').trim() || 'Saved view',
    savedAt: new Date().toISOString(),
    filters: snapshot,
  };
  const next = [entry, ...views.filter((v) => v.name !== entry.name)].slice(0, MAX_VIEWS);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return entry;
}

export function deleteSavedView(id) {
  const next = loadSavedViews().filter((v) => v.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}
