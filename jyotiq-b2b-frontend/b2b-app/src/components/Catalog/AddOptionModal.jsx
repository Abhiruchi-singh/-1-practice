import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Button, Modal } from '../ui';
import { getCatalogConfig } from './catalogConfig';
import { catalogRequest } from './catalogApi';
import { formatCatalogueString, useCatalogueCopy } from './catalogueI18n';

const fieldLabel = 'block text-[12px] font-medium text-slate-600 mb-1';
const inputClass =
  'w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-900 shadow-sm placeholder:text-slate-400 transition-[border,box-shadow] focus:border-[#93c5fd] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/20 disabled:bg-slate-50 disabled:text-slate-500';

export default function AddOptionModal({
  open = true,
  userID,
  providerType,
  itemId,
  /** Service / item name — shown in subtitle for context (from table row). */
  itemName,
  onClose,
  onSaved,
}) {
  const cfg = useMemo(() => getCatalogConfig(providerType), [providerType]);
  const { labels, tx, tf, t } = useCatalogueCopy(providerType);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    label: '',
    price: '',
    duration_minutes: '',
    is_voluntary: 0,
    sku: '',
    stock_qty: '',
    sort_order: 1,
  });

  const set = (patch) => setForm((p) => ({ ...p, ...patch }));

  const submit = async () => {
    if (!String(form.label || '').trim()) {
      toast.error(tx('labelRequired'));
      return;
    }
    if (!Number(form.is_voluntary) && String(form.price).trim() === '') {
      toast.error(tx('priceRequiredVoluntary'));
      return;
    }

    const duration = cfg.showDuration && String(form.duration_minutes).trim() !== '' ? parseInt(form.duration_minutes, 10) : null;
    const stock = cfg.showStock && String(form.stock_qty).trim() !== '' ? parseInt(form.stock_qty, 10) : null;
    const sku = cfg.showSku && String(form.sku).trim() !== '' ? String(form.sku).trim() : null;

    const payload = {
      label: form.label,
      price: Number(form.is_voluntary) ? 0 : Number(form.price || 0),
      duration_minutes: duration,
      is_voluntary: Number(form.is_voluntary) ? 1 : 0,
      sku,
      stock_qty: stock,
      sort_order: form.sort_order === '' ? 1 : Number(form.sort_order),
      userid: userID,
      item_id: itemId,
    };

    setSaving(true);
    try {
      await catalogRequest('addItemOption', payload);
      toast.success(formatCatalogueString(tx('added'), { label: labels.optionLabel }));
      onSaved?.();
    } catch (e) {
      toast.error(e.message || tx('saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  const serviceLine = itemName?.trim()
    ? tf(
        'addOptionSubtitleFor',
        { name: itemName.trim() },
        `For “${itemName.trim()}”. Required fields are marked.`,
      )
    : tf(
        'addOptionSubtitleGeneric',
        { item: labels.itemLabel.toLowerCase() },
        `Configure pricing for this ${labels.itemLabel.toLowerCase()}. Required fields are marked.`,
      );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={tf('addEntityTitle', { label: labels.optionLabel }, `Add ${labels.optionLabel}`)}
      subtitle={serviceLine}
      size="md"
      headerAccent
      zIndexClass="z-[1200]"
      footer={
        <>
          <Button variant="secondary" size="sm" type="button" onClick={onClose} disabled={saving}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" size="sm" type="button" onClick={submit} disabled={saving} loading={saving}>
            {labels.saveOptionText}
          </Button>
        </>
      }
    >
      <div className="space-y-3 bg-[#fafbfc]/80 px-4 py-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={fieldLabel}>
              {tx('formLabel')} <span className="font-bold text-red-500 normal-case tracking-normal">*</span>
            </label>
            <input
              className={inputClass}
              value={form.label}
              onChange={(e) => set({ label: e.target.value })}
              placeholder={labels.optionLabelPlaceholder}
              autoComplete="off"
            />
          </div>
          <div>
            <label className={fieldLabel}>
              {labels.optionPriceLabel}{' '}
              {Number(form.is_voluntary) ? (
                <span className="font-normal normal-case text-slate-400">({tx('optionalShort')})</span>
              ) : (
                <span className="font-bold text-red-500 normal-case tracking-normal">*</span>
              )}
            </label>
            <input
              className={inputClass}
              type="number"
              value={form.price}
              onChange={(e) => set({ price: e.target.value })}
              disabled={Number(form.is_voluntary) === 1}
              placeholder="₹"
            />
          </div>
        </div>

        {cfg.showDuration && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={fieldLabel}>{tx('durationMins')}</label>
              <input
                className={inputClass}
                type="number"
                value={form.duration_minutes}
                onChange={(e) => set({ duration_minutes: e.target.value })}
                placeholder="—"
              />
            </div>
            <div>
              <label className={fieldLabel}>{tx('sortOrder')}</label>
              <input
                className={inputClass}
                type="number"
                value={form.sort_order}
                onChange={(e) => set({ sort_order: e.target.value })}
                placeholder="1"
              />
            </div>
          </div>
        )}

        {!cfg.showDuration && (
          <div>
            <label className={fieldLabel}>{tx('sortOrder')}</label>
            <input
              className={inputClass}
              type="number"
              value={form.sort_order}
              onChange={(e) => set({ sort_order: e.target.value })}
              placeholder="1"
            />
          </div>
        )}

        {(cfg.showSku || cfg.showStock) && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {cfg.showSku && (
              <div>
                <label className={fieldLabel}>{tx('sku')}</label>
                <input className={inputClass} value={form.sku} onChange={(e) => set({ sku: e.target.value })} placeholder="—" />
              </div>
            )}
            {cfg.showStock && (
              <div>
                <label className={fieldLabel}>{tx('stockQty')}</label>
                <input
                  className={inputClass}
                  type="number"
                  value={form.stock_qty}
                  onChange={(e) => set({ stock_qty: e.target.value })}
                  placeholder="—"
                />
              </div>
            )}
          </div>
        )}

        {cfg.showVoluntary && (
          <div className="rounded-xl border border-slate-200 bg-white px-3 py-3 shadow-sm">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[12px] font-semibold text-slate-900">{tx('voluntaryContribution')}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{tx('voluntaryHint')}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Number(form.is_voluntary) === 1}
                className={[
                  'relative h-9 w-14 shrink-0 rounded-full p-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8]/40',
                  Number(form.is_voluntary) ? 'bg-[#1d4ed8]' : 'bg-slate-200',
                ].join(' ')}
                onClick={() => set({ is_voluntary: Number(form.is_voluntary) ? 0 : 1 })}
              >
                <span
                  className={[
                    'block h-7 w-7 rounded-full bg-white shadow-md transition-transform duration-200 ease-out',
                    Number(form.is_voluntary) ? 'translate-x-5' : 'translate-x-0',
                  ].join(' ')}
                />
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
