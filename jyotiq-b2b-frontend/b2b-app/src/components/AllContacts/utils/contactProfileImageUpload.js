import {
  fileToDataUrl,
  getB2bUploadedUrl,
  getB2bUploadMessage,
  isB2bUploadSuccess,
  uploadB2bFileDataUrl,
} from '../../../services/b2bUploadService';

export const CONTACT_PROFILE_IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif';
export const CONTACT_PROFILE_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

const ALLOWED_TYPES = CONTACT_PROFILE_IMAGE_ACCEPT.split(',');

export function validateContactProfileImageFile(file) {
  if (!file) return 'missing';
  if (!ALLOWED_TYPES.includes(file.type)) return 'invalidType';
  if (file.size > CONTACT_PROFILE_IMAGE_MAX_BYTES) return 'maxSize';
  return null;
}

/** POST /upload — returns hosted image URL for contact profile_image. */
export async function uploadContactProfileImage(file) {
  const validationError = validateContactProfileImageFile(file);
  if (validationError === 'invalidType') throw new Error('Please upload a JPG, PNG, WebP, or GIF image.');
  if (validationError === 'maxSize') throw new Error('Image must be 5 MB or smaller.');
  if (validationError) throw new Error('Please choose an image file.');

  const fileDataUrl = await fileToDataUrl(file);
  const res = await uploadB2bFileDataUrl(fileDataUrl, 'image');

  if (!isB2bUploadSuccess(res)) {
    throw new Error(getB2bUploadMessage(res.data) || 'Image upload failed');
  }

  const url = getB2bUploadedUrl(res.data);
  if (!url) throw new Error('Upload succeeded but no image URL was returned.');
  return url;
}
