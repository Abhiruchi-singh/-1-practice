import React, { useRef } from 'react';
import { Loader2 } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import {
  APP_DISPLAY_MODES,
  APP_PLATFORMS,
  normalizeAppDownloadProps,
  showsAndroid,
  showsIos,
  showsLogo,
} from './appDownloadConfig';
import { EMAIL_BUILDER_IMAGE_ACCEPT } from './uploadEmailBuilderImage';
import { useEmailBuilderImageUpload } from './useEmailBuilderImageUpload';

const inputClass =
  'w-full rounded-lg border border-[#e5e7eb] bg-white px-2 py-1.5 text-[12px] text-[#111b21] outline-none focus:border-[#1d4ed8]';

function Field({ label, hint, children }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] font-medium text-[#54656f]">{label}</span>
      {children}
      {hint ? <span className="text-[10px] text-[#8696a0] leading-snug">{hint}</span> : null}
    </label>
  );
}

function ChoiceChip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
        active
          ? 'border-[#1d4ed8] bg-[#eff6ff] text-[#1e40af]'
          : 'border-[#e5e7eb] bg-white text-[#54656f] hover:border-[#bfdbfe]'
      }`}
    >
      {children}
    </button>
  );
}

export default function AppDownloadProperties({ props, onPatch }) {
  const { t } = useLanguage();
  const fileRef = useRef(null);
  const { uploadImage, uploading } = useEmailBuilderImageUpload();
  const p = normalizeAppDownloadProps(props);
  const patch = onPatch;

  const handleLogoFile = async (file) => {
    const url = await uploadImage(file);
    if (url) patch({ logoSrc: url });
  };

  return (
    <div className="space-y-3">
      <p className="text-[10px] leading-relaxed text-[#8696a0]">
        {t('email.advancedBuilder.appDownloadDragHint')}
      </p>

      <Field label={t('email.advancedBuilder.appPlatformLabel')}>
        <div className="flex flex-wrap gap-1.5">
          {APP_PLATFORMS.map((opt) => (
            <ChoiceChip
              key={opt.id}
              active={p.platform === opt.id}
              onClick={() => patch({ platform: opt.id })}
            >
              {t(`email.advancedBuilder.${opt.labelKey}`)}
            </ChoiceChip>
          ))}
        </div>
      </Field>

      <Field label={t('email.advancedBuilder.appDisplayLabel')}>
        <div className="space-y-1.5">
          {APP_DISPLAY_MODES.map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => patch({ display: mode.id })}
              className={`w-full rounded-lg border px-2.5 py-2 text-left transition-colors ${
                p.display === mode.id
                  ? 'border-[#1d4ed8] bg-[#eff6ff]'
                  : 'border-[#e5e7eb] bg-white hover:border-[#bfdbfe]'
              }`}
            >
              <span className="block text-[11px] font-semibold text-[#111b21]">
                {t(`email.advancedBuilder.${mode.labelKey}`)}
              </span>
              <span className="mt-0.5 block text-[10px] text-[#667781]">
                {t(`email.advancedBuilder.${mode.descKey}`)}
              </span>
            </button>
          ))}
        </div>
      </Field>

      {showsIos(p.platform) && (
        <Field
          label={
            <>
              {t('email.advancedBuilder.appIosUrlLabel')}
              <span className="text-[#ef4444]"> *</span>
            </>
          }
          hint={t('email.advancedBuilder.appIosUrlHint')}
        >
          <input
            className={inputClass}
            value={p.iosUrl}
            onChange={(e) => patch({ iosUrl: e.target.value })}
            placeholder="https://apps.apple.com/app/id000000000"
          />
        </Field>
      )}

      {showsAndroid(p.platform) && (
        <Field
          label={
            <>
              {t('email.advancedBuilder.appAndroidUrlLabel')}
              <span className="text-[#ef4444]"> *</span>
            </>
          }
          hint={t('email.advancedBuilder.appAndroidUrlHint')}
        >
          <input
            className={inputClass}
            value={p.androidUrl}
            onChange={(e) => patch({ androidUrl: e.target.value })}
            placeholder="https://play.google.com/store/apps/details?id=com.example.app"
          />
        </Field>
      )}

      {showsLogo(p.display) && (
        <>
          <Field label={t('email.advancedBuilder.appLogoLabel')}>
            <input
              className={inputClass}
              value={p.logoSrc}
              onChange={(e) => patch({ logoSrc: e.target.value })}
              placeholder="https://"
            />
          </Field>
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
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#bfdbfe] bg-[#eff6ff] py-2 text-[11px] font-semibold text-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => fileRef.current?.click()}
          >
            {uploading ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null}
            {uploading
              ? t('email.advancedBuilder.imageUploading')
              : t('email.advancedBuilder.browseImage')}
          </button>
          <Field label={t('email.advancedBuilder.appLogoWidth')}>
            <input
              type="range"
              min={40}
              max={160}
              value={p.logoWidth}
              onChange={(e) => patch({ logoWidth: Number(e.target.value) })}
            />
            <span className="text-[10px] text-[#667781]">{p.logoWidth}px</span>
          </Field>
          {p.display === 'logoOnly' && (
            <Field label={t('email.advancedBuilder.appLogoLinkMode')}>
              <select
                className={inputClass}
                value={p.logoLinkMode}
                onChange={(e) => patch({ logoLinkMode: e.target.value })}
              >
                <option value="auto">{t('email.advancedBuilder.appLogoLinkAuto')}</option>
                {showsIos(p.platform) && (
                  <option value="ios">{t('email.advancedBuilder.appLogoLinkIos')}</option>
                )}
                {showsAndroid(p.platform) && (
                  <option value="android">{t('email.advancedBuilder.appLogoLinkAndroid')}</option>
                )}
                <option value="custom">{t('email.advancedBuilder.appLogoLinkCustom')}</option>
              </select>
            </Field>
          )}
          {p.logoLinkMode === 'custom' && (
            <Field label={t('email.advancedBuilder.appLogoCustomUrl')}>
              <input
                className={inputClass}
                value={p.logoHref}
                onChange={(e) => patch({ logoHref: e.target.value })}
                placeholder="https://"
              />
            </Field>
          )}
        </>
      )}

      <Field label={t('email.advancedBuilder.appHeadlineLabel')}>
        <input
          className={inputClass}
          value={p.headline}
          onChange={(e) => patch({ headline: e.target.value })}
        />
        <label className="mt-1 flex items-center gap-2 text-[11px] text-[#54656f]">
          <input
            type="checkbox"
            checked={p.showHeadline}
            onChange={(e) => patch({ showHeadline: e.target.checked })}
            className="rounded border-[#d1d5db]"
          />
          {t('email.advancedBuilder.appShowHeadline')}
        </label>
      </Field>

      <Field label={t('email.advancedBuilder.fieldAlign')}>
        <select
          className={inputClass}
          value={p.align}
          onChange={(e) => patch({ align: e.target.value })}
        >
          <option value="left">{t('email.advancedBuilder.align_left')}</option>
          <option value="center">{t('email.advancedBuilder.align_center')}</option>
          <option value="right">{t('email.advancedBuilder.align_right')}</option>
        </select>
      </Field>

      {(p.display === 'storeBadges' || p.display === 'logoAndBadges') && (
        <Field label={t('email.advancedBuilder.appBadgeSize')}>
          <select
            className={inputClass}
            value={p.badgeSize}
            onChange={(e) => patch({ badgeSize: e.target.value })}
          >
            <option value="small">{t('email.advancedBuilder.appBadgeSmall')}</option>
            <option value="medium">{t('email.advancedBuilder.appBadgeMedium')}</option>
            <option value="large">{t('email.advancedBuilder.appBadgeLarge')}</option>
          </select>
        </Field>
      )}
    </div>
  );
}
