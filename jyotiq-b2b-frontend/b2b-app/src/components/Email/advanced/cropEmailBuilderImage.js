/**
 * @param {string} imageSrc
 * @returns {'image/png' | 'image/jpeg'}
 */
function getOutputMimeType(imageSrc) {
  const lower = String(imageSrc || '').toLowerCase();
  if (lower.includes('image/png') || lower.endsWith('.png')) {
    return 'image/png';
  }
  return 'image/jpeg';
}

/**
 * Crop using display-space pixels from react-image-crop, scaled to natural image size.
 * @param {HTMLImageElement} image
 * @param {{ x: number, y: number, width: number, height: number }} pixelCrop
 * @param {string} mimeType
 * @param {number | undefined} quality
 * @returns {Promise<Blob>}
 */
function canvasToBlob(image, pixelCrop, mimeType, quality) {
  const scaleX = image.naturalWidth / image.width;
  const scaleY = image.naturalHeight / image.height;

  const sourceX = pixelCrop.x * scaleX;
  const sourceY = pixelCrop.y * scaleY;
  const sourceWidth = pixelCrop.width * scaleX;
  const sourceHeight = pixelCrop.height * scaleY;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return Promise.reject(new Error('CROP_FAILED'));
  }

  canvas.width = Math.max(1, Math.round(sourceWidth));
  canvas.height = Math.max(1, Math.round(sourceHeight));

  ctx.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    0,
    0,
    canvas.width,
    canvas.height,
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('CROP_FAILED'));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality,
    );
  });
}

/**
 * @param {HTMLImageElement} image
 * @param {{ x: number, y: number, width: number, height: number }} pixelCrop
 * @param {string} [originalSrc]
 * @returns {Promise<File>}
 */
export async function cropEmailBuilderImageToFile(image, pixelCrop, originalSrc = '') {
  if (!image?.naturalWidth || !pixelCrop?.width || !pixelCrop?.height) {
    throw new Error('CROP_FAILED');
  }

  const mimeType = getOutputMimeType(originalSrc || image.currentSrc || image.src);
  const quality = mimeType === 'image/jpeg' ? 0.92 : undefined;
  const blob = await canvasToBlob(image, pixelCrop, mimeType, quality);
  const extension = mimeType === 'image/png' ? 'png' : 'jpg';
  const fileName = `email-builder-crop-${Date.now()}.${extension}`;
  return new File([blob], fileName, { type: mimeType });
}
