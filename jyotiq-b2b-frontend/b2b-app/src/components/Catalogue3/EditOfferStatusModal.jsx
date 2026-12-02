import React, { useEffect, useState } from 'react';
import { Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, Modal } from '../ui';
import { updateOfferStatus } from './catalogue3Api';
import { fieldLabel, selectClass } from './formStyles';
import OfferDatePicker, { toISODateLocal } from './OfferDatePicker';
import { useCatalogueOffersCopy } from './useCatalogueOffersCopy';

function toOfferDateInput(value) {
  if (!value) return '';
  const raw = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return '';
  return toISODateLocal(date);
}

function offerDisplayName(offer, untitled) {
  return offer?.name || offer?.offerName || untitled;
}

function offerRowId(offer) {
  return offer?.id ?? offer?.offerId ?? offer?.offer_id ?? '';
}

function normalizeOfferStatus(offer) {
  const value = String(offer?.STATUS ?? offer?.status ?? 'ACTIVE').trim().toUpperCase();
  if (value === 'INACTIVE' || value === 'EXPIRED') return value;
  return 'ACTIVE';
}

export default function EditOfferStatusModal({ open = true, offer, onClose, onSaved }) {
  const { tx, tf, tc, dateLocale } = useCatalogueOffersCopy();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    validFrom: '',
    validUntil: '',
    status: 'ACTIVE',
  });

  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }));

  useEffect(() => {
    if (!open || !offer) return;
    setForm({
      validFrom: toOfferDateInput(offer.validFrom ?? offer.valid_from),
      validUntil: toOfferDateInput(offer.validUntil ?? offer.valid_until),
      status: normalizeOfferStatus(offer),
    });
  }, [open, offer]);

  const formatPickerDate = (isoDate) => {
    if (!isoDate) return '';
    return new Date(`${isoDate}T12:00:00`).toLocaleDateString(dateLocale, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const submit = async () => {
    const id = offerRowId(offer);
    if (!id) {
      toast.error(tx('toastOfferIdMissing'));
      return;
    }
    if (!form.validFrom || !form.validUntil) {
      toast.error(tx('toastDatesRequired'));
      return;
    }
    if (form.validUntil < form.validFrom) {
      toast.error(tx('toastDateRangeInvalid'));
      return;
    }

    setSaving(true);
    try {
      await updateOfferStatus(id, {
        validFrom: form.validFrom,
        validUntil: form.validUntil,
        status: form.status,
      });
      toast.success(tx('toastStatusUpdated'));
      onSaved?.();
    } catch (e) {
      toast.error(e.message || tx('toastStatusUpdateFailed'));
    } finally {
      setSaving(false);
    }
  };

  const untitled = tx('untitled');
  const name = offerDisplayName(offer, untitled);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={tx('editModalTitle')}
      subtitle={tf('editModalSubtitle', { name })}
      size="md"
      headerAccent
      zIndexClass="z-[1200]"
      footer={
        <>
          <Button variant="secondary" size="sm" type="button" onClick={onClose} disabled={saving}>
            {tc('cancel')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            type="button"
            onClick={submit}
            disabled={saving}
            loading={saving}
          >
            {tx('saveChanges')}
          </Button>
        </>
      }
    >
      <div className="space-y-4 bg-[#fafbfc]/80 px-4 py-4">
        <div>
          <label className={fieldLabel}>
            {tx('colStatus')} <span className="text-red-500">*</span>
          </label>
          <select
            className={selectClass}
            value={form.status}
            onChange={(e) => set({ status: e.target.value })}
          >
            <option value="ACTIVE">{tx('statusActive')}</option>
            <option value="INACTIVE">{tx('statusInactive')}</option>
            {form.status === 'EXPIRED' ? (
              <option value="EXPIRED">{tx('statusExpired')}</option>
            ) : null}
          </select>
        </div>

        <div className="rounded-xl border border-[#e9edef] bg-[#f7f8fa] p-4 space-y-4">
          <p className="text-[11px] font-semibold text-[#111b21] flex items-center gap-2">
            <Calendar size={14} className="text-[#1d4ed8]" />
            {tx('validityPeriod')}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={fieldLabel}>
                {tx('validFrom')} <span className="text-red-500">*</span>
              </label>
              <OfferDatePicker
                value={form.validFrom}
                onChange={(validFrom) => {
                  setForm((prev) => {
                    const next = { ...prev, validFrom };
                    if (next.validUntil && validFrom > next.validUntil) {
                      next.validUntil = validFrom;
                    }
                    return next;
                  });
                }}
                placeholder={tx('pickStartDate')}
                ariaLabel={tx('validFrom')}
                chooseDateLabel={tx('chooseDate')}
                prevMonthLabel={tx('prevMonth')}
                nextMonthLabel={tx('nextMonth')}
                dateLocale={dateLocale}
                panelId="edit-offer-valid-from-picker"
              />
            </div>
            <div>
              <label className={fieldLabel}>
                {tx('validUntil')} <span className="text-red-500">*</span>
              </label>
              <OfferDatePicker
                value={form.validUntil}
                onChange={(validUntil) => set({ validUntil })}
                placeholder={tx('pickEndDate')}
                minDate={form.validFrom || undefined}
                ariaLabel={tx('validUntil')}
                chooseDateLabel={tx('chooseDate')}
                prevMonthLabel={tx('prevMonth')}
                nextMonthLabel={tx('nextMonth')}
                dateLocale={dateLocale}
                panelId="edit-offer-valid-until-picker"
              />
            </div>
          </div>
          {form.validFrom && form.validUntil ? (
            <div className="flex items-center gap-2 rounded-lg border border-[#93c5fd] bg-[#dbeafe] p-3">
              <Calendar size={13} className="text-[#1e40af] shrink-0" />
              <p className="text-[11px] font-semibold text-[#1e40af] tabular-nums">
                {tf('validitySummary', {
                  from: formatPickerDate(form.validFrom),
                  to: formatPickerDate(form.validUntil),
                })}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
