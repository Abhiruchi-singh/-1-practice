import { showsAndroid, showsIos } from './appDownloadConfig';

function isValidHttpUrl(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return false;
  try {
    const url = new URL(trimmed);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

function validateUrlField(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return 'required';
  if (!isValidHttpUrl(trimmed)) return 'invalid';
  return null;
}

/**
 * @param {object} form
 * @returns {{ valid: boolean, errors: { iosUrl?: 'required' | 'invalid', androidUrl?: 'required' | 'invalid' } }}
 */
export function validateAppDownloadForm(form) {
  const platform = form?.platform ?? 'both';
  const errors = {};

  if (showsIos(platform)) {
    const iosError = validateUrlField(form?.iosUrl);
    if (iosError) errors.iosUrl = iosError;
  }

  if (showsAndroid(platform)) {
    const androidError = validateUrlField(form?.androidUrl);
    if (androidError) errors.androidUrl = androidError;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
