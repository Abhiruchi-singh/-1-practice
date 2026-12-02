import React, { useContext, useRef, useState, useCallback } from 'react';
import { AlertCircle, BookOpen, ImageIcon, Trash2, Upload } from 'lucide-react';
import {
  fileToDataUrl,
  getB2bUploadedUrl,
  getB2bUploadMessage,
  isB2bUploadSuccess,
  uploadB2bFileDataUrl,
} from '../../services/b2bUploadService';
import { MyContext } from '../../context/MyContext.jsx';
import { useLanguage } from '../../i18n';
import { Button, Modal } from '../ui';
import TemplateLibraryPicker from './TemplateLibraryPicker';

const TEMPLATE_TYPE_VALUES = ['Festive', 'Discount', 'Promotion', 'Seasonal', 'Offer'];
const TEMPLATE_TYPE_KEYS = {
  Festive: 'typeFestive',
  Discount: 'typeDiscount',
  Promotion: 'typePromotion',
  Seasonal: 'typeSeasonal',
  Offer: 'typeOffer',
};
const LANGUAGES = ['English', 'Hindi', 'Marathi', 'Gujarati', 'Tamil', 'Telugu'];
const LANGUAGE_CODES = { English: 'en', Hindi: 'hi', Marathi: 'mr', Gujarati: 'gu', Tamil: 'ta', Telugu: 'te' };

const labelClass = 'block text-[12px] font-medium text-[#54656f] mb-1.5';
const inputClass =
  'w-full h-10 rounded-xl border border-[#e9edef] bg-[#f8fafc] px-3.5 text-[13px] font-medium text-[#111b21] shadow-sm placeholder:text-[#8696a0] transition-all focus:border-[#1d4ed8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/10';
const selectClass = `${inputClass} appearance-none cursor-pointer pr-9`;
const textareaClass =
  'w-full min-h-[120px] resize-y rounded-xl border border-[#e9edef] bg-[#f8fafc] px-3.5 py-2.5 text-[13px] font-medium leading-relaxed text-[#111b21] shadow-sm placeholder:text-[#8696a0] transition-all focus:border-[#1d4ed8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/10';

function toApiCategory(templateType) {
  const value = String(templateType || '').trim().toLowerCase();
  if (value === 'festive') return 'festival';
  return value;
}

function fillI18n(str, vars = {}) {
  return Object.entries(vars).reduce(
    (out, [k, v]) => out.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v ?? '')),
    String(str ?? ''),
  );
}

export default function CreateTemplateModal({ userID, onClose, onSuccess }) {
  const { baseUrl, config } = useContext(MyContext);
  const { t } = useLanguage();
  const tm = (key) => t(`templateLibrary.createModal.${key}`);
  const fileRef = useRef(null);

  const [form, setForm] = useState({
    templateBody: '',
    templateType: '',
    language: '',
  });

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('scratch'); // 'scratch' | 'library'

  const charCount = form.templateBody?.length || 0;
  const busy = uploading || submitting;

  const validate = () => {
    if (!imageFile) return tm('imageRequired');
    if (!String(form.templateBody || '').trim()) return tm('bodyRequired');
    if (!String(form.templateType || '').trim()) return tm('typeRequired');
    if (!String(form.language || '').trim()) return tm('languageRequired');
    return '';
  };

  const uploadTemplateImage = async () => {
    if (!imageFile) throw new Error(tm('imageRequired'));
    const fileDataUrl = await fileToDataUrl(imageFile);
    const result = await uploadB2bFileDataUrl(fileDataUrl, 'image');
    if (!isB2bUploadSuccess(result)) {
      throw new Error(getB2bUploadMessage(result.data) || tm('uploadFailed'));
    }
    const url = getB2bUploadedUrl(result.data);
    if (!url) throw new Error(tm('uploadNoUrl'));
    return url;
  };

  const handleClose = () => {
    if (!busy) onClose?.();
  };

  const handleFileChange = (e) => {
    const f = e.target.files?.[0] || null;
    if (!f) return;
    setImageFile(f);
    setError('');
    fileToDataUrl(f).then(setImagePreview).catch(() => setImagePreview(null));
  };

  const clearImage = (e) => {
    e.stopPropagation();
    setImageFile(null);
    setImagePreview(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const onSubmit = async () => {
    setError('');
    const msg = validate();
    if (msg) {
      setError(msg);
      return;
    }

    const languageCode = LANGUAGE_CODES[form.language] || 'en';

    setSubmitting(true);
    try {
      setUploading(true);
      const templateImageUrl = await uploadTemplateImage();
      setUploading(false);

      const payload = {
        userid: userID,
        templateBody: form.templateBody.trim(),
        templateImage: templateImageUrl,
        templateType: 'image',
        language: languageCode,
        category: toApiCategory(form.templateType),
      };

      const res = await fetch(`${baseUrl}/api/marketing/whatsapp/v1/createLibraryTemplates`, {
        method: 'POST',
        headers: config?.headers,
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data?.responseCode !== '00') throw new Error(data?.responseMessage || tm('createFailed'));

      await onSuccess?.();
      onClose?.();
    } catch (e) {
      setError(e.message || tm('createFailed'));
    } finally {
      setUploading(false);
      setSubmitting(false);
    }
  };

  const handleLibrarySelect = useCallback((template) => {
    setForm((prev) => ({
      ...prev,
      templateBody: template.template_body || prev.templateBody,
      templateType: template.category || prev.templateType,
      language: template.language || prev.language,
    }));
    setActiveTab('scratch');
  }, []);

  const submitLabel = uploading ? tm('uploading') : submitting ? tm('creating') : tm('createTemplate');

  return (
    <Modal
      open
      onClose={handleClose}
      title={
        <span className="inline-flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#dbeafe] text-[#1d4ed8]">
            <BookOpen size={16} strokeWidth={2.25} />
          </span>
          {tm('title')}
        </span>
      }
      subtitle={tm('subtitle')}
      size="lg"
      headerAccent
      closeOnBackdrop={!busy}
      zIndexClass="z-[1200]"
      bodyClassName="px-4 py-4 sm:px-5 sm:py-5"
      footer={
        <>
          <Button variant="secondary" size="md" onClick={handleClose} disabled={busy}>
            {tm('cancel')}
          </Button>
          <Button variant="primary" size="md" onClick={onSubmit} disabled={busy} loading={busy}>
            {submitLabel}
          </Button>
        </>
      }
    >
      <div className="mb-4 flex items-center justify-center rounded-xl bg-[#f0f2f5] p-1">
        <button
          onClick={() => setActiveTab('scratch')}
          className={`flex-1 rounded-lg py-1.5 text-[12px] font-semibold transition-all ${
            activeTab === 'scratch' ? 'bg-white text-[#111b21] shadow-sm' : 'text-[#667781] hover:text-[#111b21]'
          }`}
        >
          Start from scratch
        </button>
        <button
          onClick={() => setActiveTab('library')}
          className={`flex-1 rounded-lg py-1.5 text-[12px] font-semibold transition-all ${
            activeTab === 'library' ? 'bg-white text-[#111b21] shadow-sm' : 'text-[#667781] hover:text-[#111b21]'
          }`}
        >
          Start from library
        </button>
      </div>

      {activeTab === 'library' ? (
        <TemplateLibraryPicker userID={userID} onSelect={handleLibrarySelect} />
      ) : (
        <div className="space-y-5">
          <div>
          <label className={labelClass}>
            {tm('imageLabel')} <span className="text-[#e53935]">*</span>
          </label>
          <div
            className={[
              'group relative overflow-hidden rounded-2xl border-2 border-dashed transition-all',
              imagePreview
                ? 'border-[#bfdbfe] bg-[#eff6ff]/40'
                : 'border-[#e9edef] bg-[#fafbfc] hover:border-[#93c5fd] hover:bg-[#eff6ff]/30',
              busy ? 'pointer-events-none opacity-70' : 'cursor-pointer',
            ].join(' ')}
            onClick={() => !busy && fileRef.current?.click()}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !busy) {
                e.preventDefault();
                fileRef.current?.click();
              }
            }}
            role="button"
            tabIndex={0}
          >
            {imagePreview ? (
              <>
                <img
                  className="block h-48 w-full object-cover sm:h-52"
                  src={imagePreview}
                  alt={tm('previewAlt')}
                />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-slate-900/70 to-transparent px-4 py-3">
                  <span className="text-[11px] font-semibold text-white/90 truncate">
                    {imageFile?.name || tm('selectedImage')}
                  </span>
                  <button
                    type="button"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#e53935] shadow-sm transition hover:bg-white"
                    onClick={clearImage}
                  >
                    <Trash2 size={12} strokeWidth={2.25} />
                    {tm('remove')}
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center sm:py-12">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#e9edef] bg-white text-[#8696a0] shadow-sm transition group-hover:border-[#bfdbfe] group-hover:text-[#1d4ed8]">
                  <ImageIcon size={22} strokeWidth={1.75} />
                </span>
                <p className="text-[13px] font-semibold text-[#111b21]">{tm('clickToUpload')}</p>
                <p className="text-[11px] font-medium text-[#8696a0]">{tm('fileTypesHint')}</p>
                <span className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-[#e9edef] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#54656f] shadow-sm transition group-hover:border-[#bfdbfe] group-hover:text-[#1d4ed8]">
                  <Upload size={13} strokeWidth={2.25} />
                  {tm('chooseFile')}
                </span>
              </div>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={busy}
            onChange={handleFileChange}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="tl-template-type">
              {tm('typeLabel')} <span className="text-[#e53935]">*</span>
            </label>
            <div className="relative">
              <select
                id="tl-template-type"
                className={selectClass}
                value={form.templateType}
                disabled={busy}
                onChange={(e) => setForm((p) => ({ ...p, templateType: e.target.value }))}
              >
                <option value="">{tm('selectType')}</option>
                {TEMPLATE_TYPE_VALUES.map((typeValue) => (
                  <option key={typeValue} value={typeValue}>
                    {tm(TEMPLATE_TYPE_KEYS[typeValue])}
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[#8696a0]" aria-hidden>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </span>
            </div>
          </div>

          <div>
            <label className={labelClass} htmlFor="tl-template-language">
              {tm('languageLabel')} <span className="text-[#e53935]">*</span>
            </label>
            <div className="relative">
              <select
                id="tl-template-language"
                className={selectClass}
                value={form.language}
                disabled={busy}
                onChange={(e) => setForm((p) => ({ ...p, language: e.target.value }))}
              >
                <option value="">{tm('selectLanguage')}</option>
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[#8696a0]" aria-hidden>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </span>
            </div>
          </div>
        </div>

        <div>
          <label className={labelClass} htmlFor="tl-template-body">
            {tm('bodyLabel')} <span className="text-[#e53935]">*</span>
          </label>
          <textarea
            id="tl-template-body"
            className={textareaClass}
            rows={5}
            value={form.templateBody}
            disabled={busy}
            onChange={(e) => setForm((p) => ({ ...p, templateBody: e.target.value }))}
            placeholder={tm('bodyPlaceholder')}
          />
          <p className="mt-1.5 text-[11px] font-medium text-[#8696a0] tabular-nums">
            {fillI18n(tm('characters'), { count: charCount })}
          </p>
        </div>

        {error ? (
          <div
            className="flex items-start gap-2.5 rounded-xl border border-[#f9dddb] bg-[#fdecea] px-3.5 py-3 text-[12px] font-medium leading-snug text-[#b3261e]"
            role="alert"
          >
            <AlertCircle size={16} strokeWidth={2.25} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}
        </div>
      )}
    </Modal>
  );
}
