/** @type {Map<string, File>} */
const uploadedFileByUrl = new Map();

/**
 * Remember the original File for a hosted URL (same browser session).
 * Enables cropping without cross-origin canvas restrictions.
 * @param {string} url
 * @param {File} file
 */
export function cacheEmailBuilderImageFile(url, file) {
  const key = String(url || '').trim();
  if (!key || !file) return;
  uploadedFileByUrl.set(key, file);
}

/**
 * @param {string} url
 * @returns {File | null}
 */
export function getCachedEmailBuilderImageFile(url) {
  return uploadedFileByUrl.get(String(url || '').trim()) || null;
}

function isSameOriginOrInlineUrl(src) {
  const value = String(src || '').trim();
  if (!value) return false;
  if (value.startsWith('data:') || value.startsWith('blob:')) return true;
  try {
    return new URL(value, window.location.origin).origin === window.location.origin;
  } catch {
    return false;
  }
}

/**
 * In dev, route remote grovit image URLs through the Vite proxy (same-origin fetch).
 * @param {string} url
 * @returns {string}
 */
function toDevProxiedImageUrl(url) {
  if (!import.meta.env.DEV) return url;
  try {
    const parsed = new URL(url);
    if (parsed.hostname === 'grovit.ai' || parsed.hostname.endsWith('.grovit.ai')) {
      return `/image-proxy${parsed.pathname}${parsed.search}`;
    }
  } catch {
    // Keep original URL when parsing fails.
  }
  return url;
}

/**
 * Resolve any image src to a same-origin blob/data URL safe for canvas export.
 * @param {string} src
 * @returns {Promise<{ src: string, revoke: (() => void) | null }>}
 */
export async function resolveEmailBuilderImageForCrop(src) {
  const original = String(src || '').trim();
  if (!original) {
    throw new Error('IMAGE_LOAD_FAILED');
  }

  if (isSameOriginOrInlineUrl(original)) {
    return { src: original, revoke: null };
  }

  const cachedFile = getCachedEmailBuilderImageFile(original);
  if (cachedFile) {
    const blobUrl = URL.createObjectURL(cachedFile);
    return {
      src: blobUrl,
      revoke: () => URL.revokeObjectURL(blobUrl),
    };
  }

  const candidates = [toDevProxiedImageUrl(original), original];
  const seen = new Set();

  for (const candidate of candidates) {
    if (!candidate || seen.has(candidate)) continue;
    seen.add(candidate);

    try {
      const response = await fetch(candidate, { credentials: 'omit' });
      if (!response.ok) continue;
      const blob = await response.blob();
      if (!blob.type.startsWith('image/')) continue;
      const blobUrl = URL.createObjectURL(blob);
      return {
        src: blobUrl,
        revoke: () => URL.revokeObjectURL(blobUrl),
      };
    } catch {
      // Try the next candidate URL.
    }
  }

  throw new Error('IMAGE_LOAD_FAILED');
}
