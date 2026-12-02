import React, { useState } from 'react';
import { ChevronDown, ImageIcon, Loader2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, Modal } from '../ui';
import { assignProviderToService, createProvider } from './catalogue3Api';
import { fileToDataUri, uploadImage } from '../Catalogue2/catalogue2Api';
import { fieldLabel, inputClass, textareaClass } from './formStyles';
import { useCatalogue3T } from './catalogue3I18n';

function buildProviderExternalId(name) {
  const slug = String(name || '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9-]/g, '')
    .slice(0, 24);
  const tail = Date.now().toString(36).slice(-5).toUpperCase();
  return slug ? `PROV-${slug}-${tail}` : `PROV-${tail}`;
}

export default function AddProviderModal({
  open = true,
  onClose,
  onSaved,
  subServiceId,
  serviceId,
  assignAfterCreate = true,
  isSubService = true,
}) {
  const tx = useCatalogue3T();
  const assignTargetId = subServiceId ?? serviceId;
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [preview, setPreview] = useState('');
  const [specializations, setSpecializations] = useState('');
  const [languages, setLanguages] = useState('');

  const [form, setForm] = useState({
    externalId: '',
    name: '',
    description: '',
    profileImage: '',
    rating: 4.5,
  });

  const set = (patch) => setForm((p) => ({ ...p, ...patch }));

  const handleFile = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const dataUri = await fileToDataUri(file);
      const url = await uploadImage(dataUri);
      set({ profileImage: url });
      setPreview(url);
      toast.success(tx('toastImageUploaded'));
    } catch (e) {
      toast.error(e.message || tx('toastUploadFailed'));
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    if (!String(form.name || '').trim()) {
      toast.error(tx('toastProviderNameRequired'));
      return;
    }
    const name = form.name.trim();
    const externalId = String(form.externalId || '').trim() || buildProviderExternalId(name);

    setSaving(true);
    try {
      const specs = specializations.split(',').map((s) => s.trim()).filter(Boolean);
      const langs = languages.split(',').map((s) => s.trim()).filter(Boolean);

      const res = await createProvider({
        userId: null,
        externalId,
        name,
        description: form.description.trim() || null,
        profileImage: form.profileImage || null,
        meta: {
          specializations: specs,
          languages: langs,
          rating: Number(form.rating) || 0,
        },
      });

      const created = res?.data ?? null;
      const providerId = created?.id ?? created?.providerId;
      if (assignAfterCreate && assignTargetId && providerId) {
        const assignRes = await assignProviderToService(assignTargetId, {
          providerId,
          sortOrder: 1,
        });
        const assignedPid =
          assignRes?.data?.provider_id ?? assignRes?.data?.providerId ?? providerId;
        onSaved?.(created ?? { id: assignedPid, providerId: assignedPid, name: form.name.trim() });
      } else {
        onSaved?.(created ?? { id: providerId, providerId, name: form.name.trim() });
      }

      toast.success(tx('providerCreated'));
    } catch (e) {
      toast.error(e.message || tx('failedSaveProvider'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={tx('modalAddProviderTitle')}
      subtitle={isSubService ? tx('modalAddProviderSubtitleSubService') : tx('modalAddProviderSubtitle')}
      size="2xl"
      headerAccent
      zIndexClass="z-[1200]"
      footer={
        <>
          <Button variant="secondary" size="sm" type="button" onClick={onClose} disabled={saving || uploading}>
            {tx('cancel')}
          </Button>
          <Button variant="primary" size="sm" type="button" onClick={submit} disabled={saving || uploading} loading={saving}>
            {tx('saveProvider')}
          </Button>
        </>
      }
    >
      <div className="space-y-4 bg-[#fafbfc]/80 px-4 py-4">
        <div>
          <label className={fieldLabel}>
            {tx('fieldProviderName')} <span className="text-red-500">*</span>
          </label>
          <input
            className={inputClass}
            value={form.name}
            onChange={(e) => set({ name: e.target.value })}
            placeholder={tx('placeholderProviderName')}
            autoFocus
          />
        </div>

        <div>
          <label className={fieldLabel}>{tx('fieldDescription')}</label>
          <textarea className={textareaClass} value={form.description} onChange={(e) => set({ description: e.target.value })} rows={2} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={fieldLabel}>{tx('fieldSpecializations')}</label>
            <input className={inputClass} value={specializations} onChange={(e) => setSpecializations(e.target.value)} placeholder={tx('placeholderSpecializations')} />
          </div>
          <div>
            <label className={fieldLabel}>{tx('fieldLanguages')}</label>
            <input className={inputClass} value={languages} onChange={(e) => setLanguages(e.target.value)} placeholder={tx('placeholderLanguages')} />
          </div>
        </div>

        <div>
          <label className={fieldLabel}>{tx('fieldRating')}</label>
          <input
            type="number"
            step="0.1"
            className={inputClass}
            value={form.rating}
            onChange={(e) => set({ rating: e.target.value })}
            min={0}
            max={5}
          />
        </div>

        <div>
          <label className={fieldLabel}>{tx('fieldProfileImage')}</label>
          <div className="rounded-xl border border-slate-200/90 bg-white p-3 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                {preview || form.profileImage ? (
                  <img className="h-full w-full object-cover" src={preview || form.profileImage} alt="" />
                ) : (
                  <ImageIcon className="text-slate-300" size={28} />
                )}
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold">
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                {tx('fieldChooseFile')}
                <input type="file" accept="image/*" className="sr-only" disabled={uploading} onChange={(e) => handleFile(e.target.files?.[0])} />
              </label>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200/80 pt-1">
          <button
            type="button"
            onClick={() => setShowMore((v) => !v)}
            className="flex w-full items-center justify-between py-2 text-[12px] font-semibold text-slate-600 hover:text-slate-900"
          >
            <span>{tx('fieldMoreOptions')}</span>
            <ChevronDown
              size={16}
              className={`shrink-0 transition-transform ${showMore ? 'rotate-180' : ''}`}
            />
          </button>

          {showMore ? (
            <div className="mt-2 space-y-4 rounded-xl border border-slate-200/80 bg-white p-4">
              <div>
                <label className={fieldLabel}>{tx('fieldExternalId')}</label>
                <input
                  className={inputClass}
                  value={form.externalId}
                  onChange={(e) => set({ externalId: e.target.value })}
                  placeholder={tx('placeholderExternalIdAuto')}
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  {tx('fieldExternalIdHint')}
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
