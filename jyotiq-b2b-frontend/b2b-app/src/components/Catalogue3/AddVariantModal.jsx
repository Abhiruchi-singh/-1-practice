import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, Modal } from '../ui';
import { createVariant, updateVariant } from './catalogue3Api';
import { fieldLabel, inputClass, selectClass, textareaClass } from './formStyles';
import { useCatalogue3T } from './catalogue3I18n';
import {
  entityDescription,
  entityId,
  entityName,
  entityStatus,
} from './catalogue3Utils';

const STATUS_OPTIONS = ['ACTIVE', 'INACTIVE'];
const UNIT_OPTIONS = ['min', 'kg', 'piece', 'sqft', 'unit'];

const EMPTY_FORM = {
  externalId: '',
  name: '',
  description: '',
  durationMinutes: 30,
  quantity: '',
  unit: 'min',
  price: 500,
  currencyCode: 'INR',
  sortOrder: 1,
  status: 'ACTIVE',
};

function buildVariantExternalId(name) {
  const slug = String(name || '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9-]/g, '')
    .slice(0, 24);
  const tail = Date.now().toString(36).slice(-5).toUpperCase();
  return slug ? `VAR-${slug}-${tail}` : `VAR-${tail}`;
}

export default function AddVariantModal({
  open = true,
  onClose,
  onSaved,
  serviceId,
  providerId,
  initialVariant = null,
}) {
  const tx = useCatalogue3T();
  const [saving, setSaving] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const set = (patch) => setForm((p) => ({ ...p, ...patch }));
  const isEdit = initialVariant != null;

  const unitOptions = useMemo(() => {
    const current = String(form.unit || 'min');
    if (UNIT_OPTIONS.includes(current)) return UNIT_OPTIONS;
    return [current, ...UNIT_OPTIONS];
  }, [form.unit]);

  useEffect(() => {
    if (!open) return;
    if (initialVariant) {
      const quantity = initialVariant.quantity;
      setForm({
        externalId: initialVariant.externalId ?? initialVariant.external_id ?? '',
        name: entityName(initialVariant),
        description: entityDescription(initialVariant),
        durationMinutes: initialVariant.durationMinutes ?? initialVariant.duration_minutes ?? 30,
        quantity: quantity == null ? '' : quantity,
        unit: initialVariant.unit ?? 'min',
        price: initialVariant.price ?? initialVariant.price_amount ?? 0,
        currencyCode: initialVariant.currencyCode ?? initialVariant.currency_code ?? 'INR',
        sortOrder: initialVariant.sortOrder ?? initialVariant.sort_order ?? 1,
        status: entityStatus(initialVariant),
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [open, initialVariant]);

  const submit = async () => {
    if (!String(form.name || '').trim()) {
      toast.error(tx('toastVariantNameRequired'));
      return;
    }
    const name = form.name.trim();
    const externalId = String(form.externalId || '').trim() || buildVariantExternalId(name);

    setSaving(true);
    try {
      const payload = {
        name,
        description: form.description.trim() || null,
        durationMinutes: Number(form.durationMinutes) || null,
        quantity: form.quantity === '' ? null : Number(form.quantity),
        unit: form.unit || null,
        price: Number(form.price) || 0,
        discountType: null,
        discountValue: 0,
        discountLabel: null,
        sortOrder: Number(form.sortOrder) || 1,
        status: form.status || 'ACTIVE',
      };

      if (isEdit) {
        const variantId = entityId(initialVariant);
        const res = await updateVariant(variantId, payload);
        toast.success(tx('variantUpdated'));
        onSaved?.(res?.data ?? { ...initialVariant, ...payload });
        return;
      }

      await createVariant(serviceId, {
        providerId: providerId != null ? String(providerId) : null,
        externalId,
        name: payload.name,
        description: payload.description,
        durationMinutes: payload.durationMinutes,
        quantity: payload.quantity,
        unit: payload.unit,
        price: payload.price,
        currencyCode: form.currencyCode || 'INR',
        discountType: payload.discountType,
        discountValue: payload.discountValue,
        discountLabel: payload.discountLabel,
        sortOrder: 1,
      });
      toast.success(tx('variantCreated'));
      onSaved?.();
    } catch (e) {
      toast.error(e.message || tx('failedCreateVariant'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? tx('modalEditVariantTitle') : tx('modalAddVariantTitle')}
      subtitle={isEdit ? tx('modalEditVariantSubtitle') : tx('modalAddVariantSubtitle')}
      size="2xl"
      headerAccent
      zIndexClass="z-[1200]"
      footer={
        <>
          <Button variant="secondary" size="sm" type="button" onClick={onClose} disabled={saving}>
            {tx('cancel')}
          </Button>
          <Button variant="primary" size="sm" type="button" onClick={submit} disabled={saving} loading={saving}>
            {isEdit ? tx('saveChanges') : tx('saveVariant')}
          </Button>
        </>
      }
    >
      <div className="space-y-4 bg-[#fafbfc]/80 px-4 py-4 max-h-[70vh] overflow-y-auto">
        <div>
          <label className={fieldLabel}>
            {tx('fieldVariantName')} <span className="text-red-500">*</span>
          </label>
          <input
            className={inputClass}
            value={form.name}
            onChange={(e) => set({ name: e.target.value })}
            placeholder={tx('placeholderVariantName')}
            autoFocus
          />
        </div>

        <div>
          <label className={fieldLabel}>{tx('fieldDescription')}</label>
          <textarea className={textareaClass} value={form.description} onChange={(e) => set({ description: e.target.value })} rows={2} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className={fieldLabel}>{tx('fieldDurationMin')}</label>
            <input type="number" className={inputClass} value={form.durationMinutes} onChange={(e) => set({ durationMinutes: e.target.value })} min={0} />
          </div>
          <div>
            <label className={fieldLabel}>{tx('fieldQuantity')}</label>
            <input type="number" className={inputClass} value={form.quantity} onChange={(e) => set({ quantity: e.target.value })} placeholder={tx('placeholderQuantity')} />
          </div>
          <div>
            <label className={fieldLabel}>{tx('fieldUnit')}</label>
            <select className={selectClass} value={form.unit} onChange={(e) => set({ unit: e.target.value })}>
              {unitOptions.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={fieldLabel}>{tx('fieldPrice')}</label>
            <input type="number" className={inputClass} value={form.price} onChange={(e) => set({ price: e.target.value })} min={0} />
          </div>
          {!isEdit ? (
            <div>
              <label className={fieldLabel}>{tx('fieldCurrency')}</label>
              <input className={inputClass} value={form.currencyCode} onChange={(e) => set({ currencyCode: e.target.value })} placeholder={tx('placeholderCurrency')} />
            </div>
          ) : (
            <div>
              <label className={fieldLabel}>{tx('fieldDisplayOrder')}</label>
              <input type="number" className={inputClass} value={form.sortOrder} onChange={(e) => set({ sortOrder: e.target.value })} min={0} />
            </div>
          )}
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

        {!isEdit ? (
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
        ) : null}
      </div>
    </Modal>
  );
}
