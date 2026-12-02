function sanitizeFilenamePart(value, fallback = 'qr-code') {
  const cleaned = String(value || '')
    .trim()
    .replace(/[^\w.-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || fallback;
}

function triggerAnchorDownload(href, filename) {
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

function downloadBlob(blob, filename) {
  const objectUrl = URL.createObjectURL(blob);
  triggerAnchorDownload(objectUrl, filename);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

function toProxiedImageFetchUrl(url) {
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

function getImageFetchCandidates(imageSrc) {
  const proxied = toProxiedImageFetchUrl(imageSrc);
  return proxied !== imageSrc ? [proxied, imageSrc] : [imageSrc];
}

function isSameOriginUrl(url) {
  try {
    return new URL(url, window.location.origin).origin === window.location.origin;
  } catch {
    return false;
  }
}

async function fetchImageBlob(imageSrc) {
  const seen = new Set();

  for (const candidate of getImageFetchCandidates(imageSrc)) {
    if (!candidate || seen.has(candidate)) continue;
    seen.add(candidate);

    try {
      const response = await fetch(candidate, { credentials: 'omit' });
      if (!response.ok) continue;

      const blob = await response.blob();
      if (blob.size === 0) continue;
      if (blob.type && !blob.type.startsWith('image/')) continue;

      return blob;
    } catch {
      // Try the next candidate URL.
    }
  }

  throw new Error('Unable to download QR code.');
}

function canvasImageToBlob(imageSrc) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!isSameOriginUrl(imageSrc)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Unable to download QR code.'));
        return;
      }
      ctx.drawImage(img, 0, 0);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Unable to download QR code.'));
        },
        'image/png',
      );
    };
    img.onerror = () => reject(new Error('Unable to download QR code.'));
    img.src = imageSrc;
  });
}

async function resolveImageBlob(imageSrc) {
  try {
    return await fetchImageBlob(imageSrc);
  } catch {
    // Fetch failed — try canvas for each candidate (proxied URL is same-origin in dev).
  }

  const seen = new Set();
  for (const candidate of getImageFetchCandidates(imageSrc)) {
    if (!candidate || seen.has(candidate)) continue;
    seen.add(candidate);

    try {
      return await canvasImageToBlob(candidate);
    } catch {
      // Try the next candidate URL.
    }
  }

  throw new Error('Unable to download QR code.');
}

/**
 * Downloads a QR image from a remote URL or data URL.
 * @param {string} imageSrc
 * @param {string} filename
 */
export async function downloadQrImage(imageSrc, filename = 'whatsapp-qr.png') {
  if (!imageSrc) {
    throw new Error('QR image is not available for download.');
  }

  const safeName = sanitizeFilenamePart(filename, 'whatsapp-qr.png');
  const downloadName = safeName.endsWith('.png') ? safeName : `${safeName}.png`;

  if (imageSrc.startsWith('data:image/')) {
    triggerAnchorDownload(imageSrc, downloadName);
    return;
  }

  downloadBlob(await resolveImageBlob(imageSrc), downloadName);
}

export function buildQrDownloadFilename(row) {
  const type = sanitizeFilenamePart(row?.qrType, 'qr');
  const id = sanitizeFilenamePart(row?.id, 'code');
  return `${type}-${id}.png`;
}
