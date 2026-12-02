import React, { useMemo, useState } from 'react';
import { Upload, ImageIcon, Loader2, UserCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, Modal } from '../ui';
import { getCatalogConfig } from './catalogConfig';
import { catalogRequest, fileToBase64NoPrefix, safeUploadName, uploadImageBase64 } from './catalogApi';
import { formatCatalogueString, useCatalogueCopy } from './catalogueI18n';

const fieldLabel = 'block text-[12px] font-medium text-slate-600 mb-1';
const inputClass =
  'w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-900 shadow-sm placeholder:text-slate-400 transition-[border,box-shadow] focus:border-[#93c5fd] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/20';
const textareaClass =
  'w-full min-h-[72px] resize-y rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-900 shadow-sm placeholder:text-slate-400 transition-[border,box-shadow] focus:border-[#93c5fd] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/20';

function TagInput({ value, onChange, placeholder, enterHint }) {
  const [draft, setDraft] = useState('');
  const tags = Array.isArray(value) ? value : [];

  const add = () => {
    const t = draft.trim();
    if (!t) return;
    if (tags.some((x) => String(x).toLowerCase() === t.toLowerCase())) {
      setDraft('');
      return;
    }
    onChange([...tags, t]);
    setDraft('');
  };

  return (
    <div className="space-y-2">
      {tags.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {tags.map((t) => (
            <span
              key={t}
              className="inline-flex items-center gap-1 rounded-full bg-[#eff6ff] px-2.5 py-0.5 text-[11px] font-semibold text-[#1d4ed8] ring-1 ring-[#bfdbfe]"
            >
              {t}
              <button
                type="button"
                className="flex h-4 w-4 items-center justify-center rounded-full text-[#1d4ed8] hover:bg-[#dbeafe]"
                onClick={() => onChange(tags.filter((x) => x !== t))}
                aria-label={`Remove ${t}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      ) : null}
      <input
        className={inputClass}
        placeholder={placeholder}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            add();
          }
        }}
      />
      {enterHint ? <p className="text-[10px] text-slate-500">{enterHint}</p> : null}
    </div>
  );
}

export default function AddProviderModal({ open = true, userID, providerType, onClose, onSaved }) {
  const cfg = useMemo(() => getCatalogConfig(providerType), [providerType]);
  const { labels, tx, tf, t } = useCatalogueCopy(providerType);
  const addModalLabel = labels.providerAddModalLabel ?? labels.providerLabel;
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState('');

  const [form, setForm] = useState({
    provider_type: providerType,
    name: '',
    description: '',
    profile_image: '',
    experience_info: '',
    languages: [],
    specializations: [],
    location_info: { country: 'India', state: '', city: '' },
    slot_duration_mins: 30,
  });

  const set = (patch) => setForm((p) => ({ ...p, ...patch }));

  const handleFile = async (file) => {
    if (!file) return;
    const okTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!okTypes.includes(file.type)) {
      toast.error(tx('invalidImageType'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error(tx('maxFileSize'));
      return;
    }

    setUploading(true);
    try {
      const base64 = await fileToBase64NoPrefix(file);
      const name = safeUploadName('provider', file.name);
      const url = await uploadImageBase64({ base64, name });
      set({ profile_image: url });
      setPreview(url);
      toast.success(tx('imageUploaded'));
    } catch (e) {
      toast.error(e.message || tx('uploadFailed'));
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    if (!String(form.name || '').trim()) {
      toast.error(tx('nameRequired'));
      return;
    }
    setSaving(true);
    try {
      await catalogRequest('addProvider', { ...form, userid: userID });
      toast.success(formatCatalogueString(tx('added'), { label: labels.providerLabel }));
      onSaved?.();
    } catch (e) {
      toast.error(e.message || tx('saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={tf('addEntityTitle', { label: addModalLabel }, `Add ${addModalLabel}`)}
      subtitle={tf('addProviderSubtitle', { label: addModalLabel.toLowerCase() }, `Create a new ${addModalLabel.toLowerCase()} for your catalogue. Required fields are marked.`)}
      size="2xl"
      headerAccent
      zIndexClass="z-[1200]"
      footer={
        <>
          <Button variant="secondary" size="sm" type="button" onClick={onClose} disabled={saving || uploading}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" size="sm" type="button" onClick={submit} disabled={saving || uploading} loading={saving}>
            {labels.saveProviderText}
          </Button>
        </>
      }
    >
      <div className="space-y-4 bg-[#fafbfc]/80 px-4 py-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={fieldLabel}>
              {tx('name')} <span className="font-bold text-red-500 normal-case tracking-normal">*</span>
            </label>
            <input
              className={inputClass}
              value={form.name}
              onChange={(e) => set({ name: e.target.value })}
              placeholder={labels.providerNamePlaceholder}
              autoComplete="off"
            />
          </div>
          <div>
            <label className={fieldLabel}>{tx('slotDurationMins')}</label>
            <input
              className={inputClass}
              type="number"
              value={form.slot_duration_mins}
              onChange={(e) => set({ slot_duration_mins: Number(e.target.value || 0) })}
              min={5}
            />
          </div>
        </div>

        <div>
          <label className={fieldLabel}>{tx('description')}</label>
          <textarea
            className={textareaClass}
            value={form.description}
            onChange={(e) => set({ description: e.target.value })}
            rows={3}
            placeholder={tx('optional')}
          />
        </div>

        <div>
          <label className={fieldLabel}>{tx('profileImage')}</label>
          <div className="rounded-xl border border-slate-200/90 bg-white p-3 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                {preview || form.profile_image ? (
                  <img className="h-full w-full object-cover" src={preview || form.profile_image} alt="" />
                ) : (
                  <ImageIcon className="text-slate-300" size={28} strokeWidth={1.5} />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-[12px] font-semibold text-slate-800">{tx('uploadPhoto')}</p>
                <p className="text-[11px] leading-snug text-slate-500">{tx('uploadFormats')}</p>
                <label
                  className={[
                    'inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-slate-700 shadow-sm transition-all hover:border-[#93c5fd] hover:bg-[#eff6ff] hover:text-[#1d4ed8]',
                    uploading ? 'pointer-events-none opacity-60' : '',
                  ].join(' ')}
                >
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin text-[#1d4ed8]" /> : <Upload className="h-4 w-4 text-[#1d4ed8]" />}
                  {uploading ? tx('uploading') : tx('chooseFile')}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploading}
                    className="sr-only"
                    onChange={(e) => handleFile(e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>
          </div>
        </div>

        {cfg.showExperienceInfo && (
          <div>
            <label className={fieldLabel}>{labels.experienceInfoLabel}</label>
            <textarea
              className={textareaClass}
              value={form.experience_info}
              onChange={(e) => set({ experience_info: e.target.value })}
              placeholder={labels.experienceInfoPlaceholder}
              rows={3}
            />
          </div>
        )}

        {cfg.showLanguages && (
          <div>
            <label className={fieldLabel}>{tx('languages')}</label>
            <TagInput
              value={form.languages}
              onChange={(languages) => set({ languages })}
              placeholder={tx('tagInputPlaceholder')}
              enterHint={tx('pressEnterToAdd')}
            />
          </div>
        )}

        {cfg.showSpecializations && (
          <div>
            <label className={fieldLabel}>{labels.specializationsLabel}</label>
            <TagInput
              value={form.specializations}
              onChange={(specializations) => set({ specializations })}
              placeholder={labels.specializationsPlaceholder}
              enterHint={tx('pressEnterToAdd')}
            />
          </div>
        )}

        <div>
          <div className="mb-2 flex items-center gap-1.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#eff6ff] text-[#1d4ed8] ring-1 ring-[#bfdbfe]/80">
              <UserCircle2 size={14} strokeWidth={2.2} />
            </span>
            <h3 className="text-[12px] font-semibold text-slate-600">{tx('location')}</h3>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className={fieldLabel}>{tx('country')}</label>
              <input
                className={inputClass}
                value={form.location_info.country}
                onChange={(e) => set({ location_info: { ...form.location_info, country: e.target.value } })}
              />
            </div>
            <div>
              <label className={fieldLabel}>{tx('state')}</label>
              <input
                className={inputClass}
                value={form.location_info.state}
                onChange={(e) => set({ location_info: { ...form.location_info, state: e.target.value } })}
              />
            </div>
            <div>
              <label className={fieldLabel}>{tx('city')}</label>
              <input
                className={inputClass}
                value={form.location_info.city}
                onChange={(e) => set({ location_info: { ...form.location_info, city: e.target.value } })}
              />
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
