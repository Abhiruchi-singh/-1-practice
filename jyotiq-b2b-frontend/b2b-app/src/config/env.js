/**
 * Low-level helpers for reading Vite environment variables.
 * Values are injected at build time from `.env.[mode]` files or the hosting platform.
 */

export function normalizeUrl(url) {
  return String(url).trim().replace(/\/$/, '');
}

export function readEnv(key) {
  const raw = import.meta.env?.[key];
  if (raw == null) return '';
  return String(raw).trim();
}

export function requireEnv(key) {
  const value = readEnv(key);
  if (!value) {
    throw new Error(
      `[config] Missing required environment variable "${key}". ` +
        'Set it in `.env.development` / `.env.production` or your deployment platform.',
    );
  }
  return normalizeUrl(value);
}

/** True only while running the Vite dev server (`npm run dev`). */
export function isViteDevServer() {
  return Boolean(import.meta.env?.DEV);
}
