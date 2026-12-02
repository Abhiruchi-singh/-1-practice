import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { PackagePlus } from 'lucide-react';
import { Modal, Button } from '../ui';
import { useLanguage } from '../../i18n';
import { formatBookingPrice } from './bookingLocale';

const fieldClass =
  'w-full h-11 px-3.5 rounded-xl border border-[#e2e8f0] bg-white text-[13px] text-[#111827] placeholder:text-[#94a3b8] shadow-[inset_0_1px_2px_rgba(15,23,42,0.03)] focus:outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/15 transition-all';

function getCurrencySymbol(currencyCode, lang) {
  const formatted = formatBookingPrice(0, currencyCode, lang);
  return formatted.replace(/[\d.,\s\u00a0]/g, '').trim() || (currencyCode || 'INR').toUpperCase();
}

/**
 * Modal to add an ad-hoc extra purchase (drinks, snacks, etc.) for manual booking.
 */
const ManualBookingOtherItemsModal = ({
  isOpen,
  onClose,
  onAdd,
  currencyCode,
}) => {
  const { t, language } = useLanguage();
  const nameId = useId();
  const priceId = useId();
  const nameRef = useRef(null);

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [nameError, setNameError] = useState('');
  const [priceError, setPriceError] = useState('');

  const currencySymbol = useMemo(
    () => getCurrencySymbol(currencyCode, language),
    [currencyCode, language],
  );

  useEffect(() => {
    if (!isOpen) return undefined;
    setName('');
    setPrice('');
    setNameError('');
    setPriceError('');
    const timer = window.setTimeout(() => nameRef.current?.focus(), 40);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  const handleSubmit = (e) => {
    e?.preventDefault?.();
    const trimmedName = name.trim();
    const priceRaw = String(price).trim();
    const priceNum = Number(priceRaw);
    let valid = true;

    if (!trimmedName) {
      setNameError(t('booking.manualOtherItemNameRequired'));
      valid = false;
    } else {
      setNameError('');
    }

    if (!priceRaw || !Number.isFinite(priceNum) || priceNum < 0) {
      setPriceError(t('booking.manualOtherItemPriceInvalid'));
      valid = false;
    } else {
      setPriceError('');
    }

    if (!valid) return;

    onAdd?.({ name: trimmedName, price: priceNum });
    onClose?.();
  };

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      size="sm"
      headerAccent
      title={t('booking.manualOtherItemModalTitle')}
      subtitle={t('booking.manualOtherItemModalSubtitle')}
      bodyClassName="px-4 py-4"
      footer={(
        <>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleSubmit}
            disabled={!name.trim() || !String(price).trim()}
          >
            <PackagePlus size={14} strokeWidth={2.2} />
            {t('booking.manualOtherItemModalConfirm')}
          </Button>
        </>
      )}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-[#dbeafe] bg-gradient-to-br from-[#eff6ff] to-white px-3.5 py-3">
          <span className="w-9 h-9 rounded-xl bg-[#1d4ed8] text-white flex items-center justify-center shrink-0 shadow-sm">
            <PackagePlus size={16} strokeWidth={2.2} />
          </span>
          <p className="text-[12px] leading-relaxed text-[#334155] pt-0.5">
            {t('booking.manualOtherItemModalHint')}
          </p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor={nameId} className="block text-[12px] font-medium text-[#374151]">
            {t('booking.manualOtherItemNameLabel')}
          </label>
          <input
            ref={nameRef}
            id={nameId}
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (nameError) setNameError('');
            }}
            placeholder={t('booking.manualOtherItemNamePlaceholder')}
            className={[
              fieldClass,
              nameError ? 'border-[#f87171] focus:border-[#ef4444] focus:ring-[#ef4444]/15' : '',
            ].join(' ')}
            autoComplete="off"
          />
          {nameError ? (
            <p className="text-[11px] text-[#dc2626]">{nameError}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label htmlFor={priceId} className="block text-[12px] font-medium text-[#374151]">
            {t('booking.manualOtherItemPriceLabel')}
            {currencyCode ? (
              <span className="ml-1 font-normal text-[#94a3b8]">
                ({currencySymbol || currencyCode})
              </span>
            ) : null}
          </label>
          <div className="relative">
            {currencySymbol ? (
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] font-medium text-[#64748b]">
                {currencySymbol}
              </span>
            ) : null}
            <input
              id={priceId}
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={price}
              onChange={(e) => {
                setPrice(e.target.value);
                if (priceError) setPriceError('');
              }}
              placeholder={t('booking.manualOtherItemPricePlaceholder')}
              className={[
                fieldClass,
                'tabular-nums',
                currencySymbol ? 'pl-9' : '',
                priceError ? 'border-[#f87171] focus:border-[#ef4444] focus:ring-[#ef4444]/15' : '',
              ].join(' ')}
            />
          </div>
          {priceError ? (
            <p className="text-[11px] text-[#dc2626]">{priceError}</p>
          ) : null}
        </div>
      </form>
    </Modal>
  );
};

export default ManualBookingOtherItemsModal;
