import React, { useState } from 'react';
import { Upload, ImageIcon, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, Modal } from '../ui';
import { createService, uploadImage, fileToDataUri } from './catalogue2Api';
import { useCatalogue2T } from './catalogue2I18n';

const fieldLabel = 'block text-[12px] font-medium text-slate-600 mb-1';
const inputClass =
  'w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-900 shadow-sm placeholder:text-slate-400 transition-[border,box-shadow] focus:border-[#93c5fd] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/20';
const textareaClass =
  'w-full min-h-[72px] resize-y rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-900 shadow-sm placeholder:text-slate-400 transition-[border,box-shadow] focus:border-[#93c5fd] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/20';

export default function AddServiceModal({ open = true, onClose, onSaved }) {
  const tx = useCatalogue2T();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState('');

  const [form, setForm] = useState({
    serviceName: '',
    description: '',
    icon: '',
  });

  const set = (patch) => setForm((p) => ({ ...p, ...patch }));

  const handleFile = async (file) => {
    if (!file) return;
    const okTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!okTypes.includes(file.type)) {
      toast.error(tx('invalidImageType', 'Only JPG, PNG, WebP, GIF allowed'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error(tx('maxFileSize', 'Max file size 5 MB'));
      return;
    }

    setUploading(true);
    try {
      const dataUri = await fileToDataUri(file);
      const url = await uploadImage(dataUri);
      set({ icon: url });
      setPreview(url);
      toast.success(tx('imageUploaded', 'Image uploaded'));
    } catch (e) {
      toast.error(e.message || tx('uploadFailed', 'Upload failed'));
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    if (!String(form.serviceName || '').trim()) {
      toast.error(tx('serviceNameRequired', 'Service name is required'));
      return;
    }
    setSaving(true);
    try {
      await createService(form);
      toast.success(tx('serviceCreated', 'Service created successfully'));
      onSaved?.();
    } catch (e) {
      toast.error(e.message || tx('saveServiceFailed', 'Failed to save service'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={tx('addServiceTitle', 'Add Service')}
      subtitle={tx('addServiceSubtitle', 'Create a new service for your catalogue.')}
      size="2xl"
      headerAccent
      zIndexClass="z-[1200]"
      footer={
        <>
          <Button variant="secondary" size="sm" type="button" onClick={onClose} disabled={saving || uploading}>
            {tx('cancel', 'Cancel')}
          </Button>
          <Button variant="primary" size="sm" type="button" onClick={submit} disabled={saving || uploading} loading={saving}>
            {tx('saveService', 'Save Service')}
          </Button>
        </>
      }
    >
      <div className="space-y-4 bg-[#fafbfc]/80 px-4 py-4">
        <div>
          <label className={fieldLabel}>
            {tx('serviceName', 'Service Name')} <span className="font-bold text-red-500 normal-case tracking-normal">*</span>
          </label>
          <input
            className={inputClass}
            value={form.serviceName}
            onChange={(e) => set({ serviceName: e.target.value })}
            placeholder={tx('serviceNamePlaceholder', 'e.g. Astrology Consultancy')}
            autoComplete="off"
          />
        </div>

        <div>
          <label className={fieldLabel}>{tx('description', 'Description')}</label>
          <textarea
            className={textareaClass}
            value={form.description}
            onChange={(e) => set({ description: e.target.value })}
            rows={3}
            placeholder={tx('descriptionPlaceholder', 'Brief description of this service (optional)')}
          />
        </div>

        <div>
          <label className={fieldLabel}>{tx('serviceIcon', 'Service Icon')}</label>
          <div className="rounded-xl border border-slate-200/90 bg-white p-3 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                {preview || form.icon ? (
                  <img className="h-full w-full object-cover" src={preview || form.icon} alt="" />
                ) : (
                  <ImageIcon className="text-slate-300" size={28} strokeWidth={1.5} />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-[12px] font-semibold text-slate-800">{tx('uploadIcon', 'Upload an icon')}</p>
                <p className="text-[11px] leading-snug text-slate-500">{tx('iconHint', 'JPG, PNG, WebP, GIF — Max 5 MB')}</p>
                <label
                  className={[
                    'inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-slate-700 shadow-sm transition-all hover:border-[#93c5fd] hover:bg-[#eff6ff] hover:text-[#1d4ed8]',
                    uploading ? 'pointer-events-none opacity-60' : '',
                  ].join(' ')}
                >
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin text-[#1d4ed8]" /> : <Upload className="h-4 w-4 text-[#1d4ed8]" />}
                  {uploading ? tx('uploading', 'Uploading…') : tx('chooseFile', 'Choose File')}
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
      </div>
    </Modal>
  );
}
