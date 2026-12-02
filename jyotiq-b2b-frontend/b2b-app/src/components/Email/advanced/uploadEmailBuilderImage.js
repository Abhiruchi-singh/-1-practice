import {
  fileToDataUrl,
  getB2bUploadedUrl,
  getB2bUploadMessage,
  isB2bUploadSuccess,
  uploadB2bFileDataUrl,
} from '../../../services/b2bUploadService';

/** Same rules as email template image replace (EmailTemplateImageReplacer). */
export const EMAIL_BUILDER_IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif';
export const EMAIL_BUILDER_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

const ALLOWED_TYPES = EMAIL_BUILDER_IMAGE_ACCEPT.split(',');

/**
 * @param {File | undefined | null} file
 * @returns {'missing' | 'invalidType' | 'maxSize' | null}
 */
export function validateEmailBuilderImageFile(file) {
  if (!file) return 'missing';
  if (!ALLOWED_TYPES.includes(file.type)) return 'invalidType';
  if (file.size > EMAIL_BUILDER_IMAGE_MAX_BYTES) return 'maxSize';
  return null;
}

/**
 * Upload image via POST /upload (file_type: image, file_data: data URL).
 * @param {File} file
 * @returns {Promise<string>} Public HTTPS URL for use in template HTML
 */
export async function uploadEmailBuilderImageFile(file) {
  const validationError = validateEmailBuilderImageFile(file);
  if (validationError === 'invalidType') {
    throw new Error('INVALID_TYPE');
  }
  if (validationError === 'maxSize') {
    throw new Error('MAX_SIZE');
  }
  if (validationError) {
    throw new Error('INVALID_FILE');
  }

  const fileDataUrl = await fileToDataUrl(file);
  const res = await uploadB2bFileDataUrl(fileDataUrl, 'image');

  if (!isB2bUploadSuccess(res)) {
    throw new Error(getB2bUploadMessage(res.data) || 'UPLOAD_FAILED');
  }

  const url = getB2bUploadedUrl(res.data);
  if (!url) {
    throw new Error('NO_URL');
  }

  return url;
}
