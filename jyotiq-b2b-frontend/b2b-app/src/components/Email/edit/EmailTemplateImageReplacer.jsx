import React, { useMemo, useRef, useState } from 'react';
import { ImageIcon, Loader2, Upload } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { useToast } from '../../shared/Toast';
import EmailSection from '../EmailSection';
import {
  fileToDataUrl,
  getB2bUploadedUrl,
  getB2bUploadMessage,
  isB2bUploadSuccess,
  uploadB2bFileDataUrl,
} from '../../../services/b2bUploadService';
import {
  extractEmailTemplateImages,
  getEmailImageFileName,
  replaceEmailTemplateImageAtIndex,
} from './emailTemplateImages';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_BYTES = 5 * 1024 * 1024;

function ImageThumb({ src, alt, compact = false }) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#f0f2f5] text-[#8696a0]">
        <ImageIcon size={compact ? 14 : 18} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className="h-full w-full object-cover"
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

export default function EmailTemplateImageReplacer({
  bodyHtml,
  onBodyHtmlChange,
  disabled = false,
  compact = false,
}) {
  const { t } = useLanguage();
  const toast = useToast();
  const fileInputRef = useRef(null);
  const replaceIndexRef = useRef(null);
  const [uploadingIndex, setUploadingIndex] = useState(null);

  const images = useMemo(() => extractEmailTemplateImages(bodyHtml), [bodyHtml]);

  const openFilePicker = (index) => {
    if (disabled || uploadingIndex != null) return;
    replaceIndexRef.current = index;
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    const index = replaceIndexRef.current;
    replaceIndexRef.current = null;
    if (!file || index == null) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error(t('email.imageReplaceInvalidType'));
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error(t('email.imageReplaceMaxSize'));
      return;
    }

    setUploadingIndex(index);
    try {
      const fileDataUrl = await fileToDataUrl(file);
      const res = await uploadB2bFileDataUrl(fileDataUrl, 'image');
      if (!isB2bUploadSuccess(res)) {
        throw new Error(getB2bUploadMessage(res.data) || t('email.imageReplaceUploadError'));
      }
      const url = getB2bUploadedUrl(res.data);
      if (!url) {
        throw new Error(t('email.imageReplaceUploadError'));
      }

      onBodyHtmlChange(replaceEmailTemplateImageAtIndex(bodyHtml, index, url));
      toast.success(t('email.imageReplaceSuccess'));
    } catch (err) {
      toast.error(err?.message || t('email.imageReplaceUploadError'));
    } finally {
      setUploadingIndex(null);
    }
  };

  if (!images.length) return null;

  return (
    <EmailSection
      title={t('email.sectionImages')}
      subtitle={t('email.sectionImagesHint')}
      compact={compact}
      className="shrink-0"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept={ALLOWED_TYPES.join(',')}
        className="sr-only"
        onChange={handleFileChange}
      />

      <div className={compact ? 'space-y-2' : 'grid grid-cols-1 gap-2 sm:grid-cols-2'}>
        {images.map((img) => {
          const isUploading = uploadingIndex === img.index;
          const fileName = getEmailImageFileName(img.src);

          return (
            <div
              key={img.id}
              className={`rounded-lg border border-[#e9edef] bg-[#fafbfc] ${
                compact ? 'p-2' : 'flex items-center gap-3 rounded-xl p-2.5'
              }`}
            >
              <div className={compact ? 'flex items-center gap-2' : 'flex items-center gap-3'}>
                <div
                  className={`relative shrink-0 overflow-hidden rounded-md border border-[#e9edef] bg-white ${
                    compact ? 'h-10 w-10' : 'h-16 w-16 rounded-lg'
                  }`}
                >
                  <ImageThumb src={img.src} alt={img.alt || fileName} compact={compact} />
                </div>

                <div className="min-w-0 flex-1">
                  <p
                    className={`truncate font-semibold text-[#111b21] ${
                      compact ? 'text-[10px]' : 'text-[12px]'
                    }`}
                    title={img.alt || fileName}
                  >
                    {img.alt || t('email.imageReplaceUntitled')}
                  </p>
                  {!compact ? (
                    <p className="mt-0.5 truncate text-[10px] text-[#8696a0]" title={img.src}>
                      {fileName}
                    </p>
                  ) : null}
                </div>
              </div>

              <button
                type="button"
                disabled={disabled || isUploading || uploadingIndex != null}
                onClick={() => openFilePicker(img.index)}
                className={`inline-flex items-center justify-center gap-1 rounded-lg border border-[#bfdbfe] bg-[#eff6ff] font-semibold text-[#1e40af] hover:bg-[#dbeafe] disabled:cursor-not-allowed disabled:opacity-50 ${
                  compact
                    ? 'mt-2 h-7 w-full text-[10px]'
                    : 'mt-2 h-7 px-2.5 text-[10px]'
                }`}
              >
                {isUploading ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <Upload size={12} />
                )}
                {isUploading ? t('email.imageReplaceUploading') : t('email.imageReplaceButton')}
              </button>
            </div>
          );
        })}
      </div>
    </EmailSection>
  );
}
