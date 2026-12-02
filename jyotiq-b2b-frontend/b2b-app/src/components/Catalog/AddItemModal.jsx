import React, { useMemo, useState } from 'react';
import { Upload, ImageIcon, Loader2, LayoutGrid, Banknote } from 'lucide-react';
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

function SectionTitle({ icon: Icon, children }) {
  return (
    <div className="mb-2 flex items-center gap-1.5">
      {Icon ? (
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#eff6ff] text-[#1d4ed8] ring-1 ring-[#bfdbfe]/80">
          <Icon size={14} strokeWidth={2.2} />
        </span>
      ) : null}
      <h3 className="text-[12px] font-semibold text-slate-600">{children}</h3>
    </div>
  );
}

export default function AddItemModal({ open = true, userID, providerType, providerId, onClose, onSaved }) {
  const cfg = useMemo(() => getCatalogConfig(providerType), [providerType]);
  const { labels, tx, tf, t } = useCatalogueCopy(providerType);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState({
    name: '',
    description: '',
    icon: '',
    category: '',
    base_price: '',
    is_session_based: cfg.showSessionBased ? 1 : 0,
    sort_order: 1,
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
      const name = safeUploadName('item_icon', file.name);
      const url = await uploadImageBase64({ base64, name });
      set({ icon: url });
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

    const payload = {
      name: form.name,
      description: form.description,
      icon: form.icon,
      category: form.category,
      base_price: form.base_price === '' ? 0 : Number(form.base_price),
      is_session_based: Number(form.is_session_based) ? 1 : 0,
      sort_order: form.sort_order === '' ? 1 : Number(form.sort_order),
      metadata: {},
      userid: userID,
      provider_id: providerId,
    };

    setSaving(true);
    try {
      await catalogRequest('addItem', payload);
      toast.success(formatCatalogueString(tx('added'), { label: labels.itemLabel }));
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
      title={tf('addEntityTitle', { label: labels.itemLabel }, `Add ${labels.itemLabel}`)}
      subtitle={tf('addModalSubtitle', { label: labels.itemLabel.toLowerCase() }, `Create a new ${labels.itemLabel.toLowerCase()} for your catalogue. Required fields are marked.`)}
      size="2xl"
      headerAccent
      zIndexClass="z-[1200]"
      footer={
        <>
          <Button variant="secondary" size="sm" type="button" onClick={onClose} disabled={saving || uploading}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" size="sm" type="button" onClick={submit} disabled={saving || uploading} loading={saving}>
            {labels.saveItemText}
          </Button>
        </>
      }
    >
      <div className="space-y-4 bg-[#fafbfc]/80 px-4 py-4">
        <section>
          <SectionTitle icon={LayoutGrid}>{tx('basicInformation')}</SectionTitle>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={fieldLabel}>
                {tx('name')} <span className="font-bold text-red-500 normal-case tracking-normal">*</span>
              </label>
              <input
                className={inputClass}
                value={form.name}
                onChange={(e) => set({ name: e.target.value })}
                placeholder={labels.itemNamePlaceholder}
                autoComplete="off"
              />
            </div>
            <div>
              <label className={fieldLabel}>{tx('category')}</label>
              <input
                className={inputClass}
                value={form.category}
                onChange={(e) => set({ category: e.target.value })}
                placeholder={labels.itemCategoryPlaceholder}
                autoComplete="off"
              />
            </div>
          </div>
          <div className="mt-3">
            <label className={fieldLabel}>{tx('description')}</label>
            <textarea
              className={textareaClass}
              value={form.description}
              onChange={(e) => set({ description: e.target.value })}
              rows={3}
              placeholder={tx('itemDescriptionPlaceholder')}
            />
          </div>
        </section>

        <section>
          <SectionTitle icon={ImageIcon}>{labels.itemImageLabel}</SectionTitle>
          <div className="rounded-xl border border-slate-200/90 bg-white p-3 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                {form.icon ? (
                  <img className="h-full w-full object-cover" src={form.icon} alt="" />
                ) : (
                  <ImageIcon className="text-slate-300" size={28} strokeWidth={1.5} />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-[12px] font-semibold text-slate-800">{tx('serviceImageOrIcon')}</p>
                <p className="text-[11px] leading-snug text-slate-500">{tx('serviceImageHint')}</p>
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
        </section>

        <section>
          <SectionTitle icon={Banknote}>{tx('pricingDisplay')}</SectionTitle>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {cfg.showBasePrice ? (
              <div>
                <label className={fieldLabel}>{tx('basePriceInr')}</label>
                <input
                  className={inputClass}
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.base_price}
                  onChange={(e) => set({ base_price: e.target.value })}
                  placeholder="0.00"
                />
              </div>
            ) : null}
            <div>
              <label className={fieldLabel}>{tx('sortOrder')}</label>
              <input
                className={inputClass}
                type="number"
                min="0"
                value={form.sort_order}
                onChange={(e) => set({ sort_order: e.target.value })}
                placeholder="1"
              />
              <p className="mt-1 text-[10px] text-slate-500">{tx('sortOrderHint')}</p>
            </div>
          </div>

          {cfg.showSessionBased ? (
            <div className="mt-3 rounded-xl border border-slate-200 bg-white px-3 py-3 shadow-sm">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[12px] font-semibold text-slate-900">{tx('sessionBasedService')}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{tx('sessionBasedHint')}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Number(form.is_session_based) === 1}
                  className={[
                    'relative h-9 w-14 shrink-0 rounded-full p-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8]/40',
                    Number(form.is_session_based) ? 'bg-[#1d4ed8]' : 'bg-slate-200',
                  ].join(' ')}
                  onClick={() => set({ is_session_based: Number(form.is_session_based) ? 0 : 1 })}
                >
                  <span
                    className={[
                      'block h-7 w-7 rounded-full bg-white shadow-md transition-transform duration-200 ease-out',
                      Number(form.is_session_based) ? 'translate-x-5' : 'translate-x-0',
                    ].join(' ')}
                  />
                </button>
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </Modal>
  );
}
