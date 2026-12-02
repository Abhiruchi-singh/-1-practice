import React, { useEffect, useState } from 'react';
import { ChevronDown, ImageIcon, Layers, Loader2, Upload, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, Modal } from '../ui';
import { createService, updateService } from './catalogue3Api';
import { fileToDataUri, uploadImage } from '../Catalogue2/catalogue2Api';
import { fieldLabel, inputClass, selectClass, textareaClass } from './formStyles';
import { useCatalogue3T } from './catalogue3I18n';
import {
  entityDescription,
  entityIcon,
  entityId,
  entityName,
  entityStatus,
  fromApiDiscountType,
  getServiceMode,
  toApiDiscountType,
} from './catalogue3Utils';

const CATALOG_TYPES = ['BOOKING', 'PRODUCT'];
const DISCOUNT_TYPES = ['PERCENTAGE', 'FIXED'];
const STATUS_OPTIONS = ['ACTIVE', 'INACTIVE'];

const EMPTY_FORM = {
  externalId: '',
  name: '',
  description: '',
  icon: '',
  catalogType: 'BOOKING',
  mode: 'SOLO',
  sortOrder: 1,
  discountType: 'PERCENTAGE',
  discountValue: 0,
  discountLabel: '',
  status: 'ACTIVE',
};

function buildExternalId(name, isSubService) {
  const prefix = isSubService ? 'SSVC' : 'SVC';
  const slug = String(name || '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9-]/g, '')
    .slice(0, 24);
  const tail = Date.now().toString(36).slice(-5).toUpperCase();
  return slug ? `${prefix}-${slug}-${tail}` : `${prefix}-${tail}`;
}

function ModeCard({ value, label, hint, selected, onSelect, icon: Icon }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(value)}
      className={[
        'flex flex-1 min-w-0 flex-col items-start gap-1 rounded-xl border p-3 text-left transition',
        selected
          ? 'border-[#1d4ed8] bg-[#eff6ff] ring-1 ring-[#1d4ed8]/25'
          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50',
      ].join(' ')}
    >
      <div className="flex w-full items-center gap-2">
        <span
          className={[
            'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
            selected ? 'bg-[#1d4ed8] text-white' : 'bg-slate-100 text-slate-500',
          ].join(' ')}
        >
          <Icon size={16} />
        </span>
        <span className="text-[13px] font-extrabold text-slate-900">{label}</span>
      </div>
      <p className="text-[11px] font-medium leading-snug text-slate-500 pl-10">{hint}</p>
    </button>
  );
}

export default function AddServiceModal({
  open = true,
  onClose,
  onSaved,
  parentId = null,
  initialItem = null,
  title,
  subtitle,
}) {
  const tx = useCatalogue3T();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState('');
  const [showMore, setShowMore] = useState(false);

  const [form, setForm] = useState(EMPTY_FORM);

  const set = (patch) => setForm((p) => ({ ...p, ...patch }));
  const isSubService = parentId != null;
  const isEdit = initialItem != null;

  useEffect(() => {
    if (!open) return;
    if (initialItem) {
      setForm({
        externalId: initialItem.externalId ?? initialItem.external_id ?? '',
        name: entityName(initialItem),
        description: entityDescription(initialItem),
        icon: entityIcon(initialItem),
        catalogType: initialItem.catalogType ?? initialItem.catalog_type ?? 'BOOKING',
        mode: getServiceMode(initialItem) || 'SOLO',
        sortOrder: initialItem.sortOrder ?? initialItem.sort_order ?? 1,
        discountType: fromApiDiscountType(initialItem.discountType ?? initialItem.discount_type),
        discountValue: initialItem.discountValue ?? initialItem.discount_value ?? 0,
        discountLabel: initialItem.discountLabel ?? initialItem.discount_label ?? '',
        status: entityStatus(initialItem),
      });
      setPreview(entityIcon(initialItem));
      setShowMore(true);
    } else {
      setForm(EMPTY_FORM);
      setPreview('');
      setShowMore(false);
    }
  }, [open, initialItem]);

  const handleFile = async (file) => {
    if (!file) return;
    const okTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!okTypes.includes(file.type)) {
      toast.error(tx('toastInvalidImageType'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error(tx('toastMaxFileSize'));
      return;
    }

    setUploading(true);
    try {
      const dataUri = await fileToDataUri(file);
      const url = await uploadImage(dataUri);
      set({ icon: url });
      setPreview(url);
      toast.success(tx('toastImageUploaded'));
    } catch (e) {
      toast.error(e.message || tx('toastUploadFailed'));
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    const name = String(form.name || '').trim();
    if (!name) {
      toast.error(tx('toastNameRequired'));
      return;
    }

    const externalId = String(form.externalId || '').trim() || buildExternalId(name, isSubService);

    setSaving(true);
    try {
      if (isEdit) {
        const serviceId = entityId(initialItem);
        const payload = {
          name,
          description: form.description.trim() || null,
          icon: form.icon || null,
          sortOrder: Number(form.sortOrder) || 1,
          discountType: toApiDiscountType(form.discountType),
          discountValue: Number(form.discountValue) || 0,
          discountLabel: form.discountLabel.trim() || null,
          status: form.status || 'ACTIVE',
        };
        const res = await updateService(serviceId, payload);
        toast.success(isSubService ? tx('subServiceUpdated') : tx('serviceUpdated'));
        onSaved?.(res?.data ?? { ...initialItem, ...payload });
        return;
      }

      // Sub-service payload matches backend contract (POST /services, parentId set, mode SOLO)
      const payload = isSubService
        ? {
            parentId: String(parentId),
            externalId,
            name,
            description: form.description.trim() || null,
            icon: form.icon || null,
            catalogType: 'BOOKING',
            mode: 'SOLO',
            sortOrder: Number(form.sortOrder) || 1,
            discountType: null,
            discountValue: 0,
            discountLabel: null,
          }
        : {
            parentId: null,
            externalId,
            name,
            description: form.description.trim() || null,
            icon: form.icon || null,
            catalogType: form.catalogType,
            mode: form.mode,
            sortOrder: Number(form.sortOrder) || 1,
            discountType: form.discountType || null,
            discountValue: Number(form.discountValue) || 0,
            discountLabel: form.discountLabel || null,
          };
      const res = await createService(payload);
      toast.success(isSubService ? tx('subServiceCreated') : tx('serviceCreated'));
      onSaved?.(res?.data ?? null);
    } catch (e) {
      toast.error(e.message || tx('failedSave'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        title
        || (isEdit
          ? (isSubService ? tx('modalEditSubServiceTitle') : tx('modalEditServiceTitle'))
          : (isSubService ? tx('modalAddSubServiceTitle') : tx('modalAddServiceTitle')))
      }
      subtitle={
        subtitle
        || (isEdit
          ? (isSubService ? tx('modalEditSubServiceSubtitle') : tx('modalEditServiceSubtitle'))
          : (isSubService
            ? tx('modalAddSubServiceSubtitle')
            : tx('modalAddServiceSubtitle')))
      }
      size="lg"
      headerAccent
      zIndexClass="z-[1200]"
      footer={
        <>
          <Button variant="secondary" size="sm" type="button" onClick={onClose} disabled={saving || uploading}>
            {tx('cancel')}
          </Button>
          <Button variant="primary" size="sm" type="button" onClick={submit} disabled={saving || uploading} loading={saving}>
            {isEdit ? tx('saveChanges') : (isSubService ? tx('createSubService') : tx('createService'))}
          </Button>
        </>
      }
    >
      <div className="space-y-5 bg-[#fafbfc]/80 px-4 py-5 max-h-[75vh] overflow-y-auto">
        {/* Name — primary field */}
        <div>
          <label className={fieldLabel}>
            {isSubService ? tx('fieldSubServiceName') : tx('fieldServiceName')}{' '}
            <span className="text-red-500">*</span>
          </label>
          <input
            className={inputClass}
            value={form.name}
            onChange={(e) => set({ name: e.target.value })}
            placeholder={isSubService ? tx('placeholderSubServiceName') : tx('placeholderServiceName')}
            autoComplete="off"
            autoFocus
          />
        </div>

        {/* Description */}
        <div>
          <label className={fieldLabel}>{tx('fieldDescription')}</label>
          <textarea
            className={textareaClass}
            value={form.description}
            onChange={(e) => set({ description: e.target.value })}
            rows={2}
            placeholder={tx('fieldDescriptionOptional')}
          />
        </div>

        {/* Icon */}
        <div>
          <label className={fieldLabel}>{tx('fieldImage')}</label>
          <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              {preview || form.icon ? (
                <img className="h-full w-full object-cover" src={preview || form.icon} alt="" />
              ) : (
                <ImageIcon className="text-slate-300" size={24} />
              )}
            </div>
            <div>
              <p className="text-[12px] font-semibold text-slate-700">{tx('fieldServiceImage')}</p>
              <p className="text-[11px] text-slate-500 mb-2">{tx('fieldImageFormats')}</p>
              <label
                className={[
                  'inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-[#93c5fd] hover:text-[#1d4ed8]',
                  uploading ? 'pointer-events-none opacity-60' : '',
                ].join(' ')}
              >
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                {uploading ? tx('fieldUploading') : tx('fieldUploadImage')}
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

        {/* Mode — service only, create flow */}
        {!isSubService && !isEdit ? (
          <div>
            <label className={fieldLabel}>{tx('modeQuestion')}</label>
            <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
              <ModeCard
                value="SOLO"
                label={tx('modeSolo')}
                hint={tx('modeSoloHint')}
                selected={form.mode === 'SOLO'}
                onSelect={(v) => set({ mode: v })}
                icon={Layers}
              />
              <ModeCard
                value="ORG"
                label={tx('modeOrg')}
                hint={tx('modeOrgHint')}
                selected={form.mode === 'ORG'}
                onSelect={(v) => set({ mode: v })}
                icon={User}
              />
            </div>
          </div>
        ) : null}

        {/* Collapsible advanced */}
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={fieldLabel}>{tx('fieldCatalogType')}</label>
                  <select
                    className={selectClass}
                    value={form.catalogType}
                    onChange={(e) => set({ catalogType: e.target.value })}
                    disabled={isEdit}
                  >
                    {CATALOG_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={fieldLabel}>{tx('fieldDisplayOrder')}</label>
                  <input
                    type="number"
                    className={inputClass}
                    value={form.sortOrder}
                    onChange={(e) => set({ sortOrder: e.target.value })}
                    min={0}
                  />
                </div>
              </div>

              {isEdit ? (
                <div>
                  <label className={fieldLabel}>{tx('fieldStatus')}</label>
                  <select className={selectClass} value={form.status} onChange={(e) => set({ status: e.target.value })}>
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              ) : null}

              {(!isSubService || isEdit) ? (
                <div className="space-y-3">
                  <p className="text-[12px] font-semibold text-slate-700">{tx('fieldDiscountOptional')}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className={fieldLabel}>{tx('fieldDiscountType')}</label>
                      <select className={selectClass} value={form.discountType} onChange={(e) => set({ discountType: e.target.value })}>
                        {DISCOUNT_TYPES.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={fieldLabel}>{tx('fieldDiscountValue')}</label>
                      <input
                        type="number"
                        className={inputClass}
                        value={form.discountValue}
                        onChange={(e) => set({ discountValue: e.target.value })}
                        min={0}
                      />
                    </div>
                    <div>
                      <label className={fieldLabel}>{tx('fieldDiscountLabel')}</label>
                      <input
                        className={inputClass}
                        value={form.discountLabel}
                        onChange={(e) => set({ discountLabel: e.target.value })}
                        placeholder={tx('placeholderDiscountLabel')}
                      />
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
