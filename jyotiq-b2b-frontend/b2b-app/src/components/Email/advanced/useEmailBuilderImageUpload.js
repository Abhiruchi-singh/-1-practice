import { useCallback, useState } from 'react';
import { useLanguage } from '../../../i18n';
import { useToast } from '../../shared/Toast';
import { uploadEmailBuilderImageFile } from './uploadEmailBuilderImage';

function mapUploadErrorToMessage(err, t) {
  const code = err?.message;
  if (code === 'INVALID_TYPE') return t('email.imageReplaceInvalidType');
  if (code === 'MAX_SIZE') return t('email.imageReplaceMaxSize');
  if (code === 'NO_URL' || code === 'UPLOAD_FAILED') {
    return t('email.imageReplaceUploadError');
  }
  if (typeof err?.message === 'string' && err.message && !/^[A-Z_]+$/.test(err.message)) {
    return err.message;
  }
  return t('email.imageReplaceUploadError');
}

/**
 * Upload builder images through B2B /upload API; returns hosted URL (not base64).
 */
export function useEmailBuilderImageUpload() {
  const { t } = useLanguage();
  const toast = useToast();
  const [uploading, setUploading] = useState(false);

  const uploadImage = useCallback(
    async (file) => {
      if (!file) return null;
      setUploading(true);
      try {
        const url = await uploadEmailBuilderImageFile(file);
        toast.success(t('email.advancedBuilder.imageUploadSuccess'));
        return url;
      } catch (err) {
        toast.error(mapUploadErrorToMessage(err, t));
        return null;
      } finally {
        setUploading(false);
      }
    },
    [toast, t],
  );

  return { uploadImage, uploading };
}
