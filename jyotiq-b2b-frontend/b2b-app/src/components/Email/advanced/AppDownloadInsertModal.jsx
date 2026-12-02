import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Smartphone, ImageIcon, AlertCircle, Loader2 } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import {
  APP_DISPLAY_MODES,
  APP_PLATFORMS,
  APP_DOWNLOAD_MODAL_INITIAL,
  showsAndroid,
  showsIos,
  showsLogo,
} from './appDownloadConfig';
import { validateAppDownloadForm } from './validateAppDownloadForm';
import AppDownloadBlockPreview from './AppDownloadBlockPreview';
import { EMAIL_BUILDER_IMAGE_ACCEPT } from './uploadEmailBuilderImage';
import { useEmailBuilderImageUpload } from './useEmailBuilderImageUpload';

const inputClass =
  'w-full rounded-lg border bg-[#f0f2f5] px-3 py-2 text-[13px] text-[#111b21] outline-none transition-colors focus:border-[#1d4ed8] focus:bg-white';
const inputErrorClass = `${inputClass} border-[#fca5a5] focus:border-[#ef4444]`;

function SectionTitle({ step, children }) {
  return (
    <div className="flex items-center gap-2">
      {step != null && (
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1d4ed8] text-[10px] font-bold text-white">
          {step}
        </span>
      )}
      <h3 className="text-[11px] font-bold uppercase tracking-wide text-[#54656f]">{children}</h3>
    </div>
  );
}

export default function AppDownloadInsertModal({ isOpen, onClose, onConfirm }) {
  const { t } = useLanguage();
  const fileRef = useRef(null);
  const { uploadImage, uploading } = useEmailBuilderImageUpload();
  const [form, setForm] = useState({ ...APP_DOWNLOAD_MODAL_INITIAL });
  const [touched, setTouched] = useState(false);

  const validation = useMemo(() => validateAppDownloadForm(form), [form]);
  const previewBlock = useMemo(() => ({ type: 'appDownload', props: form }), [form]);

  useEffect(() => {
    if (!isOpen) return;
    setForm({ ...APP_DOWNLOAD_MODAL_INITIAL });
    setTouched(false);
  }, [isOpen]);

  const patch = (updates) => setForm((prev) => ({ ...prev, ...updates }));

  const handleLogoFile = async (file) => {
    const url = await uploadImage(file);
    if (!url) return;
    const nextDisplay = form.display === 'storeBadges' ? 'logoAndBadges' : form.display;
    patch({ logoSrc: url, display: nextDisplay });
  };

  const handleConfirm = () => {
    setTouched(true);
    if (!validation.valid) return;
    onConfirm(form);
    onClose();
  };

  if (!isOpen) return null;

  const showIosError = touched && validation.errors.iosUrl;
  const showAndroidError = touched && validation.errors.androidUrl;

  const getUrlErrorMessage = (field) => {
    const error = validation.errors[field];
    if (!error) return '';
    if (error === 'required') {
      return field === 'iosUrl'
        ? t('email.advancedBuilder.appUrlRequiredIos')
        : t('email.advancedBuilder.appUrlRequiredAndroid');
    }
    return field === 'iosUrl'
      ? t('email.advancedBuilder.appUrlInvalidIos')
      : t('email.advancedBuilder.appUrlInvalidAndroid');
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#111b21]/55 p-3 backdrop-blur-[3px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-download-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[min(92vh,800px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-[0_24px_60px_rgba(15,23,42,0.2)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-start gap-3 border-b border-[#f0f2f5] bg-gradient-to-r from-[#eff6ff] to-white px-4 py-4 sm:px-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1d4ed8] text-white">
            <Smartphone size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#1d4ed8]">
              {t('email.advancedBuilder.appModalEyebrow')}
            </p>
            <h2 id="app-download-modal-title" className="text-[17px] font-semibold text-[#111b21]">
              {t('email.advancedBuilder.appModalTitle')}
            </h2>
            <p className="mt-0.5 text-[12px] text-[#667781]">
              {t('email.advancedBuilder.appModalSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#667781] hover:bg-[#f0f2f5]"
            aria-label={t('common.close')}
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4 sm:flex-row sm:px-5 custom-scrollbar">
          <div className="min-w-0 flex-1 space-y-4">
            <section className="space-y-2">
              <SectionTitle step={1}>{t('email.advancedBuilder.appPlatformLabel')}</SectionTitle>
              <div className="grid grid-cols-3 gap-2">
                {APP_PLATFORMS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => patch({ platform: opt.id })}
                    className={`rounded-xl border px-2 py-3 text-[11px] font-semibold transition-all ${
                      form.platform === opt.id
                        ? 'border-[#1d4ed8] bg-[#eff6ff] text-[#1e40af] shadow-sm ring-1 ring-[#bfdbfe]'
                        : 'border-[#e5e7eb] bg-[#fafbfc] text-[#54656f] hover:border-[#bfdbfe]'
                    }`}
                  >
                    {t(`email.advancedBuilder.${opt.labelKey}`)}
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-2">
              <SectionTitle step={2}>{t('email.advancedBuilder.appDisplayLabel')}</SectionTitle>
              <div className="space-y-2">
                {APP_DISPLAY_MODES.map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => patch({ display: mode.id })}
                    className={`w-full rounded-xl border px-3 py-2.5 text-left transition-all ${
                      form.display === mode.id
                        ? 'border-[#1d4ed8] bg-[#eff6ff] ring-1 ring-[#bfdbfe]'
                        : 'border-[#e5e7eb] hover:border-[#bfdbfe]'
                    }`}
                  >
                    <span className="text-[12px] font-semibold text-[#111b21]">
                      {t(`email.advancedBuilder.${mode.labelKey}`)}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-[#667781]">
                      {t(`email.advancedBuilder.${mode.descKey}`)}
                    </span>
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-2">
              <SectionTitle step={3}>{t('email.advancedBuilder.appUrlsSection')}</SectionTitle>
              {showsIos(form.platform) && (
                <label className="block">
                  <span className="mb-1 block text-[11px] font-medium text-[#54656f]">
                    {t('email.advancedBuilder.appIosUrlLabel')}
                    <span className="text-[#ef4444]"> *</span>
                  </span>
                  <input
                    className={showIosError ? inputErrorClass : `${inputClass} border-[#e5e7eb]`}
                    value={form.iosUrl}
                    onChange={(e) => patch({ iosUrl: e.target.value })}
                    onBlur={() => setTouched(true)}
                    placeholder="https://apps.apple.com/app/id000000000"
                  />
                  {showIosError ? (
                    <span className="mt-1 flex items-center gap-1 text-[10px] text-[#dc2626]">
                      <AlertCircle size={12} />
                      {getUrlErrorMessage('iosUrl')}
                    </span>
                  ) : (
                    <span className="mt-1 block text-[10px] text-[#8696a0]">
                      {t('email.advancedBuilder.appIosUrlHint')}
                    </span>
                  )}
                </label>
              )}
              {showsAndroid(form.platform) && (
                <label className="block">
                  <span className="mb-1 block text-[11px] font-medium text-[#54656f]">
                    {t('email.advancedBuilder.appAndroidUrlLabel')}
                    <span className="text-[#ef4444]"> *</span>
                  </span>
                  <input
                    className={
                      showAndroidError ? inputErrorClass : `${inputClass} border-[#e5e7eb]`
                    }
                    value={form.androidUrl}
                    onChange={(e) => patch({ androidUrl: e.target.value })}
                    onBlur={() => setTouched(true)}
                    placeholder="https://play.google.com/store/apps/details?id=com.example.app"
                  />
                  {showAndroidError ? (
                    <span className="mt-1 flex items-center gap-1 text-[10px] text-[#dc2626]">
                      <AlertCircle size={12} />
                      {getUrlErrorMessage('androidUrl')}
                    </span>
                  ) : (
                    <span className="mt-1 block text-[10px] text-[#8696a0]">
                      {t('email.advancedBuilder.appAndroidUrlHint')}
                    </span>
                  )}
                </label>
              )}
            </section>

            {showsLogo(form.display) && (
              <section className="space-y-2">
                <SectionTitle step={4}>{t('email.advancedBuilder.appLogoLabel')}</SectionTitle>
                <p className="text-[10px] text-[#8696a0]">{t('email.advancedBuilder.appLogoOptional')}</p>
                <input
                  className={`${inputClass} border-[#e5e7eb]`}
                  value={form.logoSrc}
                  onChange={(e) => patch({ logoSrc: e.target.value })}
                  placeholder="https://your-cdn.com/app-icon.png"
                />
                <input
                  ref={fileRef}
                  type="file"
                  accept={EMAIL_BUILDER_IMAGE_ACCEPT}
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleLogoFile(file);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[#bfdbfe] bg-[#eff6ff] py-3 text-[12px] font-semibold text-[#1e40af] hover:bg-[#dbeafe] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {uploading ? (
                    <Loader2 size={16} className="animate-spin" aria-hidden />
                  ) : (
                    <ImageIcon size={16} aria-hidden />
                  )}
                  {uploading
                    ? t('email.advancedBuilder.imageUploading')
                    : t('email.advancedBuilder.browseImage')}
                </button>
              </section>
            )}
          </div>

          <div className="w-full shrink-0 sm:w-[232px]">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-[#8696a0]">
              {t('email.advancedBuilder.appPreviewLabel')}
            </p>
            <div className="rounded-xl border border-[#e5e7eb] bg-[#f9fafb] p-4 shadow-inner">
              <AppDownloadBlockPreview block={previewBlock} />
            </div>
            <div className="mt-3 rounded-lg border border-[#e0e7ff] bg-[#eef2ff] px-3 py-2.5">
              <p className="flex items-start gap-2 text-[11px] leading-relaxed text-[#4338ca]">
                <Smartphone size={14} className="mt-0.5 shrink-0" />
                {t('email.advancedBuilder.appPlacementHint')}
              </p>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#f0f2f5] bg-[#fafbfc] px-4 py-3 sm:px-5">
          <p className="text-[10px] text-[#8696a0]">{t('email.advancedBuilder.appModalFooterHint')}</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-full border border-[#e5e7eb] px-4 text-[12px] font-semibold text-[#54656f] hover:bg-white"
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={!validation.valid}
              className="h-9 rounded-full bg-[#1d4ed8] px-5 text-[12px] font-semibold text-white hover:bg-[#1e40af] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t('email.advancedBuilder.appModalAdd')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
