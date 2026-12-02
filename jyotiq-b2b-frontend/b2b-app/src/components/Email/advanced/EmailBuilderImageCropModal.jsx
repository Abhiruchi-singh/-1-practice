import React, { useCallback, useEffect, useRef, useState } from 'react';
import ReactCrop, { centerCrop, convertToPixelCrop, makeAspectCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { Loader2, X } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { useToast } from '../../shared/Toast';
import { cropEmailBuilderImageToFile } from './cropEmailBuilderImage';
import { resolveEmailBuilderImageForCrop } from './emailBuilderImageSourceCache';

const ASPECT_PRESETS = [
  { id: 'free', labelKey: 'imageCropAspectFree', value: undefined },
  { id: 'square', labelKey: 'imageCropAspectSquare', value: 1 },
  { id: 'wide', labelKey: 'imageCropAspectWide', value: 16 / 9 },
  { id: 'standard', labelKey: 'imageCropAspectStandard', value: 4 / 3 },
];

function buildInitialCrop(width, height, aspect) {
  if (aspect) {
    return centerCrop(
      makeAspectCrop({ unit: '%', width: 90 }, aspect, width, height),
      width,
      height,
    );
  }
  return { unit: '%', x: 5, y: 5, width: 90, height: 90 };
}

export default function EmailBuilderImageCropModal({
  isOpen,
  imageSrc,
  onClose,
  onApply,
  applying = false,
}) {
  const { t } = useLanguage();
  const toast = useToast();
  const imageRef = useRef(null);
  const revokeRef = useRef(null);
  const [resolvedSrc, setResolvedSrc] = useState('');
  const [loadingImage, setLoadingImage] = useState(false);
  const [aspectPreset, setAspectPreset] = useState('free');
  const [crop, setCrop] = useState();
  const [completedCrop, setCompletedCrop] = useState();
  const [submitting, setSubmitting] = useState(false);

  const aspect = ASPECT_PRESETS.find((preset) => preset.id === aspectPreset)?.value;
  const isSubmitting = submitting || applying;

  useEffect(() => {
    if (!isOpen || !imageSrc) return undefined;

    let cancelled = false;
    setLoadingImage(true);
    setResolvedSrc('');
    setCrop(undefined);
    setCompletedCrop(undefined);
    setAspectPreset('free');
    setSubmitting(false);

    resolveEmailBuilderImageForCrop(imageSrc)
      .then(({ src, revoke }) => {
        if (cancelled) {
          revoke?.();
          return;
        }
        revokeRef.current?.();
        revokeRef.current = revoke;
        setResolvedSrc(src);
      })
      .catch(() => {
        if (!cancelled) {
          toast.error(t('email.advancedBuilder.imageCropFailed'));
          onClose?.();
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingImage(false);
      });

    return () => {
      cancelled = true;
      revokeRef.current?.();
      revokeRef.current = null;
    };
  }, [isOpen, imageSrc, onClose, t, toast]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && !isSubmitting && !loadingImage) {
        e.stopPropagation();
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose, isSubmitting, loadingImage]);

  const onImageLoad = useCallback(
    (e) => {
      const { width, height } = e.currentTarget;
      const nextCrop = buildInitialCrop(width, height, aspect);
      setCrop(nextCrop);
      setCompletedCrop(undefined);
    },
    [aspect],
  );

  useEffect(() => {
    if (isSubmitting) return;
    const image = imageRef.current;
    if (!image || !image.width || !image.height) return;
    const nextCrop = buildInitialCrop(image.width, image.height, aspect);
    setCrop(nextCrop);
    setCompletedCrop(undefined);
  }, [aspect, resolvedSrc, isSubmitting]);

  const handleApply = async () => {
    const image = imageRef.current;
    if (!image || !crop || isSubmitting) return;

    const pixelCrop =
      completedCrop?.width && completedCrop?.height
        ? completedCrop
        : convertToPixelCrop(crop, image.width, image.height);

    if (!pixelCrop?.width || !pixelCrop?.height) return;

    setSubmitting(true);
    try {
      const file = await cropEmailBuilderImageToFile(image, pixelCrop, imageSrc);
      await onApply?.(file);
    } catch (err) {
      setSubmitting(false);
      const code = err?.message;
      toast.error(
        code === 'IMAGE_LOAD_FAILED' || code === 'CROP_FAILED'
          ? t('email.advancedBuilder.imageCropFailed')
          : t('email.imageReplaceUploadError'),
      );
    }
  };

  if (!isOpen || !imageSrc) return null;

  const busy = isSubmitting || loadingImage;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#111b21]/55 p-3 backdrop-blur-[3px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="email-builder-crop-title"
      onClick={busy ? undefined : onClose}
    >
      <div
        className="flex max-h-[min(92vh,720px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-[0_24px_60px_rgba(15,23,42,0.2)]"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#e5e7eb] px-4 py-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#1d4ed8]">
              {t('email.advancedBuilder.sectionContent')}
            </p>
            <h2 id="email-builder-crop-title" className="truncate text-[15px] font-bold text-[#111b21]">
              {isSubmitting
                ? t('email.advancedBuilder.imageCropping')
                : t('email.advancedBuilder.imageCropTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e5e7eb] text-[#64748b] transition-colors hover:border-[#bfdbfe] hover:bg-[#eff6ff] hover:text-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-50"
            aria-label={t('email.advancedBuilder.imageCropCancel')}
          >
            <X size={16} strokeWidth={2.5} />
          </button>
        </header>

        <div className="relative min-h-[280px] flex-1 overflow-auto bg-[#0f172a] p-3 sm:min-h-[360px]">
          {isSubmitting ? (
            <div className="flex h-full min-h-[280px] flex-col items-center justify-center gap-3 text-[#e2e8f0] sm:min-h-[360px]">
              <Loader2 size={28} className="animate-spin text-[#60a5fa]" aria-hidden />
              <p className="text-[13px] font-semibold">{t('email.advancedBuilder.imageCropping')}</p>
              <p className="max-w-xs text-center text-[11px] text-[#94a3b8]">
                {t('email.advancedBuilder.imageCropApplyingHint')}
              </p>
            </div>
          ) : loadingImage ? (
            <div className="flex h-full min-h-[280px] items-center justify-center text-[#94a3b8] sm:min-h-[360px]">
              <Loader2 size={24} className="animate-spin" aria-hidden />
            </div>
          ) : (
            <div className="mx-auto flex max-h-[min(52vh,480px)] justify-center">
              <ReactCrop
                crop={crop}
                aspect={aspect}
                keepSelection
                ruleOfThirds
                minWidth={24}
                minHeight={24}
                className="max-h-[min(52vh,480px)]"
                onChange={(_, percentCrop) => setCrop(percentCrop)}
                onComplete={(pixelCrop) => setCompletedCrop(pixelCrop)}
              >
                <img
                  ref={imageRef}
                  src={resolvedSrc}
                  alt=""
                  onLoad={onImageLoad}
                  className="max-h-[min(52vh,480px)] w-auto max-w-full object-contain"
                  style={{ touchAction: 'none' }}
                />
              </ReactCrop>
            </div>
          )}
        </div>

        {!isSubmitting ? (
          <div className="shrink-0 space-y-3 border-t border-[#e5e7eb] px-4 py-3">
            <p className="text-[10px] text-[#64748b]">
              {aspectPreset === 'free'
                ? t('email.advancedBuilder.imageCropFreeHint')
                : t('email.advancedBuilder.imageCropAspectHint')}
            </p>

            <div className="flex flex-wrap gap-1.5">
              {ASPECT_PRESETS.map((preset) => {
                const active = aspectPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={busy}
                    onClick={() => setAspectPreset(preset.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                      active
                        ? 'border-[#1d4ed8] bg-[#eff6ff] text-[#1d4ed8]'
                        : 'border-[#e5e7eb] bg-white text-[#64748b] hover:border-[#bfdbfe] hover:bg-[#f8fafc]'
                    }`}
                  >
                    {t(`email.advancedBuilder.${preset.labelKey}`)}
                  </button>
                );
              })}
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                className="flex flex-1 items-center justify-center rounded-lg border border-[#e5e7eb] bg-white py-2.5 text-[12px] font-semibold text-[#374151] transition-colors hover:bg-[#f8fafc] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t('email.advancedBuilder.imageCropCancel')}
              </button>
              <button
                type="button"
                onClick={handleApply}
                disabled={busy || !crop?.width || !crop?.height}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#1d4ed8] py-2.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#1e40af] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {t('email.advancedBuilder.imageCropApply')}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
