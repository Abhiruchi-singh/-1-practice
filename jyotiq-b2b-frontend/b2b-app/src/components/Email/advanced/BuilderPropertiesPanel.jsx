import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, Copy, Crop, ImageIcon, Loader2, Plus, Trash2, X } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { findBlock } from './designDocument';
import { getSocialNetworkById } from './socialNetworks';
import SocialBrandIcon from './SocialBrandIcon';
import SocialNetworkSelect from './SocialNetworkSelect';
import { getBlockTypeLabelKey } from './blockTypeMeta';
import BlockIcon from './BlockIcon';
import AppDownloadProperties from './AppDownloadProperties';
import {
  AlignSegmented,
  ColorControl,
  InspectorField,
  InspectorSection,
  inspectorInputClass,
} from './InspectorUi';
import { EMAIL_BUILDER_IMAGE_ACCEPT } from './uploadEmailBuilderImage';
import { useEmailBuilderImageUpload } from './useEmailBuilderImageUpload';
import EmailVariablePickerModal from '../create/EmailVariablePickerModal';
import EmailVariableActionButtons from '../create/EmailVariableActionButtons';
import EmailBuilderImageCropModal from './EmailBuilderImageCropModal';
import EmailBuilderTextFormatToolbar from './EmailBuilderTextFormatToolbar';
import { cacheEmailBuilderImageFile } from './emailBuilderImageSourceCache';

function insertTokenAtField(fieldEl, currentText, token) {
  const current = String(currentText ?? '');
  const insert = String(token ?? '').trim();
  if (!insert) return current;
  if (!fieldEl || typeof fieldEl.selectionStart !== 'number') {
    return current + insert;
  }
  const start = fieldEl.selectionStart;
  const end = fieldEl.selectionEnd ?? start;
  const next = current.slice(0, start) + insert + current.slice(end);
  requestAnimationFrame(() => {
    fieldEl.focus();
    const pos = start + insert.length;
    fieldEl.setSelectionRange(pos, pos);
  });
  return next;
}

function BuilderImagePreview({ src, alt }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src?.trim()) {
    return (
      <div className="flex aspect-[5/3] w-full items-center justify-center rounded-lg border border-[#e5e7eb] bg-[#f8fafc] text-[#94a3b8]">
        <ImageIcon size={22} aria-hidden />
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-[#e5e7eb] bg-[#f8fafc]">
      <img
        src={src}
        alt={alt || ''}
        className="aspect-[5/3] w-full object-contain"
        loading="lazy"
        onError={() => setFailed(true)}
      />
    </div>
  );
}

export default function BuilderPropertiesPanel({
  design,
  blockId,
  onUpdateBlock,
  onRemoveBlock,
  onDuplicateBlock,
  onClose,
}) {
  const { t } = useLanguage();
  const fileRef = useRef(null);
  const panelRef = useRef(null);
  const textFieldRef = useRef(null);
  const [variablePickerOpen, setVariablePickerOpen] = useState(false);
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState('');
  const { uploadImage, uploading } = useEmailBuilderImageUpload();
  const found = findBlock(design, blockId);

  const insertVariableToken = useCallback(
    (token) => {
      if (!found) return;
      const nextText = insertTokenAtField(textFieldRef.current, found.block.props.text, token);
      onUpdateBlock(blockId, { text: nextText });
    },
    [found, blockId, onUpdateBlock],
  );

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !cropModalOpen) onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, cropModalOpen]);

  useEffect(() => {
    setVariablePickerOpen(false);
    setCropModalOpen(false);
    setCropImageSrc('');
  }, [blockId]);

  if (!found) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
        <p className="text-[12px] text-[#667781]">{t('email.advancedBuilder.blockNotFound')}</p>
        <button
          type="button"
          onClick={onClose}
          className="text-[12px] font-semibold text-[#1d4ed8] hover:underline"
        >
          {t('email.advancedBuilder.backToContent')}
        </button>
      </div>
    );
  }

  const { block } = found;
  const p = block.props;
  const patch = (updates) => onUpdateBlock(blockId, updates);
  const labelKey = getBlockTypeLabelKey(block.type);
  const blockTitle = t(`email.advancedBuilder.${labelKey}`);

  const handleImageFile = async (file) => {
    const url = await uploadImage(file);
    if (url) {
      cacheEmailBuilderImageFile(url, file);
      patch({ src: url });
    }
  };

  const handleCropApply = async (file) => {
    const url = await uploadImage(file);
    if (!url) {
      throw new Error('UPLOAD_FAILED');
    }
    cacheEmailBuilderImageFile(url, file);
    setCropModalOpen(false);
    setCropImageSrc('');
    patch({ src: url });
  };

  const addSocialLink = () => {
    const links = [...(p.links || [])];
    links.push({ network: 'facebook', url: 'https://' });
    patch({ links });
  };

  const removeSocialLink = (index) => {
    const links = [...(p.links || [])];
    links.splice(index, 1);
    patch({ links: links.length ? links : [{ network: 'facebook', url: 'https://' }] });
  };

  return (
    <div ref={panelRef} className="flex h-full min-h-0 flex-col bg-white">
      <header className="shrink-0 border-b border-[#e5e7eb] bg-gradient-to-r from-[#eff6ff] to-white">
        <div className="flex items-center justify-between gap-2 border-b border-[#e5e7eb]/60 px-2 py-1.5">
          <button
            type="button"
            onClick={onClose}
            className="flex min-w-0 items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-[#1d4ed8] transition-colors hover:bg-[#dbeafe]/50"
          >
            <ChevronLeft size={16} strokeWidth={2.5} className="shrink-0" />
            <span className="truncate">{t('email.advancedBuilder.backToContent')}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white px-2.5 text-[11px] font-semibold text-[#374151] shadow-sm transition-colors hover:border-[#bfdbfe] hover:bg-[#eff6ff] hover:text-[#1d4ed8]"
            title={t('email.advancedBuilder.closeProperties')}
            aria-label={t('email.advancedBuilder.closeProperties')}
          >
            <X size={14} strokeWidth={2.5} />
            <span className="hidden sm:inline">{t('email.advancedBuilder.closeProperties')}</span>
          </button>
        </div>

        <div className="flex items-start gap-3 px-4 pb-3 pt-2">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1d4ed8] text-white shadow-sm">
            <BlockIcon name={block.type} size={20} />
          </div>
          <div className="min-w-0 flex-1 pt-0.5">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#1d4ed8]">
              {t('email.advancedBuilder.blockProperties')}
            </p>
            <h2 className="truncate text-[15px] font-bold text-[#111b21]">{blockTitle}</h2>
            <p className="mt-0.5 text-[10px] text-[#667781]">{t('email.advancedBuilder.inspectorHint')}</p>
          </div>
        </div>

        <div className="flex gap-2 border-t border-[#e5e7eb]/80 px-3 py-2">
          <button
            type="button"
            onClick={() => onDuplicateBlock?.(blockId)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white py-2 text-[11px] font-semibold text-[#374151] transition-colors hover:border-[#bfdbfe] hover:bg-[#eff6ff] hover:text-[#1e40af]"
          >
            <Copy size={14} />
            {t('email.advancedBuilder.duplicateBlock')}
          </button>
          <button
            type="button"
            onClick={() => onRemoveBlock(blockId)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#fecaca] bg-[#fef2f2] py-2 text-[11px] font-semibold text-[#dc2626] transition-colors hover:bg-[#fee2e2]"
          >
            <Trash2 size={14} />
            {t('email.advancedBuilder.deleteBlock')}
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto custom-scrollbar">
        <div className="space-y-5 p-4">
          {(block.type === 'title' || block.type === 'paragraph') && (
            <>
              <InspectorSection title={t('email.advancedBuilder.sectionContent')}>
                <InspectorField
                  label={t('email.advancedBuilder.fieldText')}
                  hint={t('email.advancedBuilder.fieldTextVariablesHint')}
                >
                  {block.type === 'paragraph' ? (
                    <textarea
                      ref={textFieldRef}
                      className={`${inspectorInputClass} min-h-[88px] resize-y`}
                      value={p.text}
                      onChange={(e) => patch({ text: e.target.value })}
                      placeholder={t('email.advancedBuilder.placeholderParagraph')}
                    />
                  ) : (
                    <input
                      ref={textFieldRef}
                      type="text"
                      className={inspectorInputClass}
                      value={p.text}
                      onChange={(e) => patch({ text: e.target.value })}
                      placeholder={t('email.advancedBuilder.placeholderTitle')}
                    />
                  )}
                  <EmailVariableActionButtons
                    className="mt-1.5"
                    onAddVariable={() => setVariablePickerOpen(true)}
                  />
                </InspectorField>
                <InspectorField label={t('email.advancedBuilder.textFormatLabel')}>
                  <EmailBuilderTextFormatToolbar
                    textFieldRef={textFieldRef}
                    text={p.text}
                    fontFamily={p.fontFamily}
                    fontWeight={p.fontWeight}
                    fontStyle={p.fontStyle}
                    onTextChange={(nextText) => patch({ text: nextText })}
                    onPatch={patch}
                  />
                </InspectorField>
                {block.type === 'title' && (
                  <InspectorField label={t('email.advancedBuilder.fieldHeadingLevel')}>
                    <select
                      className={inspectorInputClass}
                      value={p.level}
                      onChange={(e) => patch({ level: e.target.value })}
                    >
                      <option value="h1">H1</option>
                      <option value="h2">H2</option>
                      <option value="h3">H3</option>
                    </select>
                  </InspectorField>
                )}
              </InspectorSection>
              <InspectorSection title={t('email.advancedBuilder.sectionStyle')}>
                <InspectorField label={t('email.advancedBuilder.fieldAlign')}>
                  <AlignSegmented value={p.align} onChange={(align) => patch({ align })} />
                </InspectorField>
                <InspectorField label={t('email.advancedBuilder.fieldColor')}>
                  <ColorControl value={p.color} onChange={(color) => patch({ color })} />
                </InspectorField>
              </InspectorSection>
            </>
          )}

          {block.type === 'image' && (
            <>
              <InspectorSection title={t('email.advancedBuilder.sectionContent')}>
                <InspectorField label={t('email.advancedBuilder.fieldImageUrl')}>
                  <input
                    className={inspectorInputClass}
                    value={p.src}
                    onChange={(e) => patch({ src: e.target.value })}
                    placeholder="https://"
                  />
                </InspectorField>
                <input
                  ref={fileRef}
                  type="file"
                  accept={EMAIL_BUILDER_IMAGE_ACCEPT}
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImageFile(file);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={uploading}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#bfdbfe] bg-[#eff6ff] py-2.5 text-[11px] font-semibold text-[#1d4ed8] hover:bg-[#dbeafe] disabled:cursor-not-allowed disabled:opacity-60"
                  onClick={() => fileRef.current?.click()}
                >
                  {uploading ? (
                    <Loader2 size={14} className="animate-spin" aria-hidden />
                  ) : null}
                  {uploading
                    ? t('email.advancedBuilder.imageUploading')
                    : t('email.advancedBuilder.browseImage')}
                </button>
                {p.src?.trim() ? (
                  <>
                    <InspectorField label={t('email.advancedBuilder.imagePreview')}>
                      <BuilderImagePreview src={p.src} alt={p.alt} />
                    </InspectorField>
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => {
                        setCropImageSrc(p.src);
                        setCropModalOpen(true);
                      }}
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-white py-2.5 text-[11px] font-semibold text-[#374151] transition-colors hover:border-[#bfdbfe] hover:bg-[#eff6ff] hover:text-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Crop size={14} aria-hidden />
                      {t('email.advancedBuilder.cropImage')}
                    </button>
                  </>
                ) : null}
                <InspectorField label={t('email.advancedBuilder.fieldAlt')}>
                  <input
                    className={inspectorInputClass}
                    value={p.alt}
                    onChange={(e) => patch({ alt: e.target.value })}
                  />
                </InspectorField>
              </InspectorSection>
              <InspectorSection title={t('email.advancedBuilder.sectionLink')}>
                <InspectorField label={t('email.advancedBuilder.fieldLink')}>
                  <input
                    className={inspectorInputClass}
                    value={p.href}
                    onChange={(e) => patch({ href: e.target.value })}
                    placeholder="https://"
                  />
                </InspectorField>
              </InspectorSection>
              <InspectorSection title={t('email.advancedBuilder.sectionStyle')}>
                <InspectorField label={t('email.advancedBuilder.fieldAlign')}>
                  <AlignSegmented value={p.align} onChange={(align) => patch({ align })} />
                </InspectorField>
                <InspectorField label={t('email.advancedBuilder.fieldWidth')}>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={10}
                      max={100}
                      className="flex-1"
                      value={p.width}
                      onChange={(e) => patch({ width: Number(e.target.value) })}
                    />
                    <span className="w-10 text-right text-[11px] font-semibold tabular-nums text-[#64748b]">
                      {p.width}%
                    </span>
                  </div>
                </InspectorField>
              </InspectorSection>
            </>
          )}

          {block.type === 'button' && (
            <>
              <InspectorSection title={t('email.advancedBuilder.sectionContent')}>
                <InspectorField label={t('email.advancedBuilder.fieldButtonText')}>
                  <input
                    className={inspectorInputClass}
                    value={p.text}
                    onChange={(e) => patch({ text: e.target.value })}
                  />
                </InspectorField>
                <InspectorField label={t('email.advancedBuilder.fieldLink')}>
                  <input
                    className={inspectorInputClass}
                    value={p.href}
                    onChange={(e) => patch({ href: e.target.value })}
                    placeholder="https://"
                  />
                </InspectorField>
              </InspectorSection>
              <InspectorSection title={t('email.advancedBuilder.sectionStyle')}>
                <InspectorField label={t('email.advancedBuilder.fieldAlign')}>
                  <AlignSegmented value={p.align} onChange={(align) => patch({ align })} />
                </InspectorField>
                <InspectorField label={t('email.advancedBuilder.fieldBgColor')}>
                  <ColorControl
                    value={p.backgroundColor}
                    onChange={(backgroundColor) => patch({ backgroundColor })}
                  />
                </InspectorField>
                <InspectorField label={t('email.advancedBuilder.fieldTextColor')}>
                  <ColorControl value={p.textColor} onChange={(textColor) => patch({ textColor })} />
                </InspectorField>
                <InspectorField label={t('email.advancedBuilder.fieldBorderRadius')}>
                  <input
                    type="number"
                    min={0}
                    max={32}
                    className={inspectorInputClass}
                    value={p.borderRadius}
                    onChange={(e) => patch({ borderRadius: Number(e.target.value) })}
                  />
                </InspectorField>
              </InspectorSection>
            </>
          )}

          {block.type === 'divider' && (
            <InspectorSection title={t('email.advancedBuilder.sectionStyle')}>
              <InspectorField label={t('email.advancedBuilder.fieldDividerColor')}>
                <ColorControl value={p.color} onChange={(color) => patch({ color })} />
              </InspectorField>
              <InspectorField label={t('email.advancedBuilder.fieldDividerWidth')}>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={20}
                    max={100}
                    className="flex-1"
                    value={p.widthPercent}
                    onChange={(e) => patch({ widthPercent: Number(e.target.value) })}
                  />
                  <span className="w-10 text-right text-[11px] font-semibold tabular-nums text-[#64748b]">
                    {p.widthPercent}%
                  </span>
                </div>
              </InspectorField>
              <InspectorField label={t('email.advancedBuilder.fieldHeight')}>
                <input
                  type="number"
                  min={1}
                  max={8}
                  className={inspectorInputClass}
                  value={p.height}
                  onChange={(e) => patch({ height: Number(e.target.value) })}
                />
              </InspectorField>
            </InspectorSection>
          )}

          {block.type === 'appDownload' && (
            <InspectorSection>
              <AppDownloadProperties props={p} onPatch={patch} />
            </InspectorSection>
          )}

          {(block.type === 'appStore' || block.type === 'playStore') && (
            <InspectorSection title={t('email.advancedBuilder.sectionLink')}>
              <InspectorField label={t('email.advancedBuilder.fieldStoreUrl')}>
                <input
                  className={inspectorInputClass}
                  value={p.href}
                  onChange={(e) => patch({ href: e.target.value })}
                  placeholder="https://"
                />
              </InspectorField>
              <InspectorField label={t('email.advancedBuilder.fieldAlign')}>
                <AlignSegmented value={p.align} onChange={(align) => patch({ align })} />
              </InspectorField>
            </InspectorSection>
          )}

          {block.type === 'spacer' && (
            <InspectorSection title={t('email.advancedBuilder.sectionStyle')}>
              <InspectorField label={t('email.advancedBuilder.fieldHeight')}>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={4}
                    max={120}
                    className="flex-1"
                    value={p.height}
                    onChange={(e) => patch({ height: Number(e.target.value) })}
                  />
                  <span className="w-12 text-right text-[11px] font-semibold tabular-nums text-[#64748b]">
                    {p.height}px
                  </span>
                </div>
              </InspectorField>
            </InspectorSection>
          )}

          {block.type === 'html' && (
            <InspectorSection title={t('email.advancedBuilder.sectionContent')}>
              <InspectorField label={t('email.advancedBuilder.fieldHtml')}>
                <textarea
                  className={`${inspectorInputClass} min-h-[140px] resize-y font-mono text-[11px]`}
                  value={p.code}
                  onChange={(e) => patch({ code: e.target.value })}
                />
              </InspectorField>
            </InspectorSection>
          )}

          {block.type === 'social' && (
            <InspectorSection title={t('email.advancedBuilder.socialLinks')}>
              <InspectorField label={t('email.advancedBuilder.fieldAlign')}>
                <AlignSegmented value={p.align} onChange={(align) => patch({ align })} />
              </InspectorField>
              {(p.links || []).map((link, index) => (
                <div
                  key={index}
                  className="space-y-2 rounded-xl border border-[#e5e7eb] bg-[#fafbfc] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <SocialBrandIcon network={link.network} size={20} />
                      <span className="truncate text-[10px] font-bold uppercase tracking-wide text-[#94a3b8]">
                        {getSocialNetworkById(link.network)?.label ||
                          t('email.advancedBuilder.socialLinkN').replace('{n}', String(index + 1))}
                      </span>
                    </div>
                    {(p.links?.length ?? 0) > 1 && (
                      <button
                        type="button"
                        onClick={() => removeSocialLink(index)}
                        className="text-[10px] font-semibold text-[#dc2626] hover:underline"
                      >
                        {t('email.advancedBuilder.removeLink')}
                      </button>
                    )}
                  </div>
                  <SocialNetworkSelect
                    value={link.network}
                    onChange={(network) => {
                      const links = [...p.links];
                      const meta = getSocialNetworkById(network);
                      links[index] = {
                        ...links[index],
                        network,
                        url: links[index].url?.trim() ? links[index].url : meta?.defaultUrl || 'https://',
                      };
                      patch({ links });
                    }}
                  />
                  <input
                    className={inspectorInputClass}
                    value={link.url}
                    placeholder="https://"
                    onChange={(e) => {
                      const links = [...p.links];
                      links[index] = { ...links[index], url: e.target.value };
                      patch({ links });
                    }}
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={addSocialLink}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#bfdbfe] py-2.5 text-[11px] font-semibold text-[#1d4ed8] hover:bg-[#eff6ff]"
              >
                <Plus size={14} />
                {t('email.advancedBuilder.addSocialLink')}
              </button>
            </InspectorSection>
          )}
        </div>
      </div>

      <EmailVariablePickerModal
        isOpen={variablePickerOpen}
        target="body"
        onClose={() => setVariablePickerOpen(false)}
        onSelect={(attr) => {
          insertVariableToken(attr.placeholder);
          setVariablePickerOpen(false);
        }}
      />

      <EmailBuilderImageCropModal
        isOpen={cropModalOpen}
        imageSrc={cropImageSrc}
        onClose={() => {
          setCropModalOpen(false);
          setCropImageSrc('');
        }}
        onApply={handleCropApply}
        applying={uploading}
      />
    </div>
  );
}
