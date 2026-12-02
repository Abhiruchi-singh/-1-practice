import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Button, Modal } from '../ui';
import { upsertPricing } from './catalogue2Api';
import { formatCatalogue2Duration, useCatalogue2T } from './catalogue2I18n';

const fieldLabel = 'block text-[12px] font-medium text-slate-600 mb-1';
const inputClass =
  'w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-900 shadow-sm placeholder:text-slate-400 transition-[border,box-shadow] focus:border-[#93c5fd] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/20';

export default function SetPricingModal({ open = true, serviceId, duration, existingPrice, onClose, onSaved }) {
  const tx = useCatalogue2T();
  const [saving, setSaving] = useState(false);
  const [price, setPrice] = useState(existingPrice ? String(existingPrice) : '');
  const [currency, setCurrency] = useState('INR');

  const submit = async () => {
    const numPrice = Number(price);
    if (!numPrice || numPrice <= 0) {
      toast.error(tx('invalidPrice', 'Enter a valid price'));
      return;
    }
    setSaving(true);
    try {
      await upsertPricing({
        serviceId,
        durationId: duration.id,
        price: numPrice,
        currencyCode: currency,
      });
      toast.success(tx('pricingSaved', 'Pricing saved successfully'));
      onSaved?.();
    } catch (e) {
      toast.error(e.message || tx('savePricingFailed', 'Failed to save pricing'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={tx('setPricingTitle', 'Set Pricing')}
      subtitle={tx('setPricingSubtitle', 'Set price for {duration} duration', {
        duration: formatCatalogue2Duration(duration?.duration_minutes, tx),
      })}
      size="md"
      headerAccent
      zIndexClass="z-[1200]"
      footer={
        <>
          <Button variant="secondary" size="sm" type="button" onClick={onClose} disabled={saving}>
            {tx('cancel', 'Cancel')}
          </Button>
          <Button variant="primary" size="sm" type="button" onClick={submit} disabled={saving} loading={saving}>
            {tx('savePrice', 'Save Price')}
          </Button>
        </>
      }
    >
      <div className="space-y-4 bg-[#fafbfc]/80 px-4 py-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={fieldLabel}>
              {tx('price', 'Price')} <span className="font-bold text-red-500 normal-case tracking-normal">*</span>
            </label>
            <input
              className={inputClass}
              type="number"
              min={0}
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder={tx('pricePlaceholder', 'e.g. 999.00')}
              autoComplete="off"
            />
          </div>
          <div>
            <label className={fieldLabel}>{tx('currency', 'Currency')}</label>
            <select
              className={inputClass}
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>
        </div>
      </div>
    </Modal>
  );
}
