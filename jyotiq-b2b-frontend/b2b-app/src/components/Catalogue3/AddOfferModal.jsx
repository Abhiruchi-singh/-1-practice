import React, { useEffect, useMemo, useState } from 'react';
import { Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, Modal } from '../ui';
import { createOffer, getServices, getVariants } from './catalogue3Api';
import { entityId, entityName, isTopLevelService } from './catalogue3Utils';
import { fieldLabel, inputClass, selectClass, textareaClass } from './formStyles';
import OfferDatePicker from './OfferDatePicker';
import OfferVariantPicker from './OfferVariantPicker';
import { useCatalogueOffersCopy } from './useCatalogueOffersCopy';

function numOrNull(value) {
  if (value === '' || value == null) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

const INITIAL_FORM = {
  serviceId: '',
  offerType: 'BUY_N_GET_1_FREE',
  name: '',
  description: '',
  buyQuantity: 3,
  getQuantity: 1,
  loyaltyThreshold: '',
  firstNCount: '',
  discountValue: 0,
  minOrderAmount: 0,
  maxDiscountCap: '',
  appliesTo: 'ALL_VARIANTS',
  variantId: '',
  usageLimit: '',
  perClientLimit: '',
  validFrom: '',
  validUntil: '',
};

export default function AddOfferModal({ open = true, onClose, onSaved }) {
  const { tx, tf, tc, dateLocale } = useCatalogueOffersCopy();
  const [saving, setSaving] = useState(false);
  const [loadingServices, setLoadingServices] = useState(true);
  const [loadingVariants, setLoadingVariants] = useState(false);
  const [services, setServices] = useState([]);
  const [variants, setVariants] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);

  const set = (patch) => setForm((prev) => ({ ...prev, ...patch }));

  const isBuyNGet = form.offerType === 'BUY_N_GET_1_FREE';
  const isPercentageDiscount = form.offerType === 'PERCENTAGE_DISCOUNT';
  const isFixedDiscount = form.offerType === 'FIXED_DISCOUNT';
  const isDiscountOffer = isPercentageDiscount || isFixedDiscount;
  const showVariantId = form.appliesTo === 'SPECIFIC_VARIANT';

  const offerTypeOptions = useMemo(
    () => [
      { value: 'BUY_N_GET_1_FREE', label: tx('typeBuyNGet') },
      { value: 'PERCENTAGE_DISCOUNT', label: tx('typePercentage') },
      { value: 'FIXED_DISCOUNT', label: tx('typeFixed') },
    ],
    [tx],
  );

  const appliesToOptions = useMemo(
    () => [
      { value: 'ALL_VARIANTS', label: tx('appliesAllVariants') },
      { value: 'SPECIFIC_VARIANT', label: tx('appliesSpecificVariant') },
    ],
    [tx],
  );

  const serviceOptions = useMemo(
    () => services.filter(isTopLevelService),
    [services],
  );

  const formatPickerDate = (isoDate) => {
    if (!isoDate) return '';
    return new Date(`${isoDate}T12:00:00`).toLocaleDateString(dateLocale, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  useEffect(() => {
    if (!open) return undefined;
    let mounted = true;
    setForm(INITIAL_FORM);
    setLoadingServices(true);
    (async () => {
      try {
        const res = await getServices();
        const rows = Array.isArray(res?.data) ? res.data : [];
        if (!mounted) return;
        setServices(rows);
        const first = rows.find(isTopLevelService);
        if (first) {
          setForm((prev) => ({ ...prev, serviceId: String(entityId(first)) }));
        }
      } catch (e) {
        if (mounted) toast.error(e.message || tx('toastFailedLoadServices'));
      } finally {
        if (mounted) setLoadingServices(false);
      }
    })();
    return () => { mounted = false; };
  }, [open, tx]);

  useEffect(() => {
    if (!open || !showVariantId || !form.serviceId) {
      setVariants([]);
      return undefined;
    }
    let mounted = true;
    setLoadingVariants(true);
    (async () => {
      try {
        const res = await getVariants(form.serviceId, { status: 'ACTIVE' });
        const rows = Array.isArray(res?.data) ? res.data : [];
        if (!mounted) return;
        setVariants(rows);
        setForm((prev) => {
          const stillValid = rows.some((v) => String(entityId(v)) === String(prev.variantId));
          if (stillValid) return prev;
          const first = rows[0];
          return { ...prev, variantId: first ? String(entityId(first)) : '' };
        });
      } catch (e) {
        if (!mounted) return;
        toast.error(e.message || tx('toastFailedLoadVariants'));
        setVariants([]);
        setForm((prev) => ({ ...prev, variantId: '' }));
      } finally {
        if (mounted) setLoadingVariants(false);
      }
    })();
    return () => { mounted = false; };
  }, [open, showVariantId, form.serviceId, tx]);

  const submit = async () => {
    if (!String(form.name || '').trim()) {
      toast.error(tc('nameRequired'));
      return;
    }
    if (!String(form.serviceId || '').trim()) {
      toast.error(tx('toastServiceRequired'));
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
    if (isBuyNGet && (!numOrNull(form.buyQuantity) || !numOrNull(form.getQuantity))) {
      toast.error(tx('toastBuyGetRequired'));
      return;
    }
    if (isDiscountOffer && numOrNull(form.discountValue) == null) {
      toast.error(tx('toastDiscountRequired'));
      return;
    }
    if (showVariantId && !String(form.variantId || '').trim()) {
      toast.error(tx('toastVariantRequired'));
      return;
    }

    setSaving(true);
    try {
      const payload = {
        serviceId: String(form.serviceId),
        offerType: isDiscountOffer ? 'PERCENTAGE_DISCOUNT' : form.offerType,
        name: form.name.trim(),
        description: String(form.description || '').trim() || null,
        buyQuantity: isBuyNGet ? numOrNull(form.buyQuantity) : null,
        getQuantity: isBuyNGet ? numOrNull(form.getQuantity) : null,
        loyaltyThreshold: numOrNull(form.loyaltyThreshold),
        firstNCount: numOrNull(form.firstNCount),
        discountType: isDiscountOffer ? (isFixedDiscount ? 'FIXED' : 'PERCENTAGE') : null,
        discountValue: isDiscountOffer ? (numOrNull(form.discountValue) ?? 0) : 0,
        minOrderAmount: isDiscountOffer ? (numOrNull(form.minOrderAmount) ?? 0) : 0,
        maxDiscountCap: isPercentageDiscount ? numOrNull(form.maxDiscountCap) : null,
        appliesTo: form.appliesTo,
        variantId: showVariantId ? String(form.variantId).trim() : null,
        usageLimit: isDiscountOffer ? numOrNull(form.usageLimit) : null,
        perClientLimit: isDiscountOffer ? numOrNull(form.perClientLimit) : null,
        validFrom: form.validFrom,
        validUntil: form.validUntil,
      };
      await createOffer(payload);
      toast.success(tx('toastCreated'));
      onSaved?.();
    } catch (e) {
      toast.error(e.message || tx('toastCreateFailed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={tx('modalTitle')}
      subtitle={tx('modalSubtitle')}
      size="2xl"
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
            disabled={saving || loadingServices || (showVariantId && loadingVariants)}
            loading={saving}
          >
            {tx('saveOffer')}
          </Button>
        </>
      }
    >
      <div className="space-y-4 bg-[#fafbfc]/80 px-4 py-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={fieldLabel}>
              {tx('service')} <span className="text-red-500">*</span>
            </label>
            <select
              className={selectClass}
              value={form.serviceId}
              onChange={(e) => set({ serviceId: e.target.value, variantId: '' })}
              disabled={loadingServices}
            >
              <option value="">{loadingServices ? tx('loadingServices') : tx('selectService')}</option>
              {serviceOptions.map((service) => (
                <option key={entityId(service)} value={entityId(service)}>
                  {entityName(service)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={fieldLabel}>
              {tx('offerType')} <span className="text-red-500">*</span>
            </label>
            <select className={selectClass} value={form.offerType} onChange={(e) => set({ offerType: e.target.value })}>
              {offerTypeOptions.map((type) => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={fieldLabel}>
            {tc('name')} <span className="text-red-500">*</span>
          </label>
          <input className={inputClass} value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder={tx('namePlaceholder')} />
        </div>

        <div>
          <label className={fieldLabel}>{tc('description')}</label>
          <textarea
            className={textareaClass}
            value={form.description}
            onChange={(e) => set({ description: e.target.value })}
            rows={2}
            placeholder={tx('descriptionPlaceholder')}
          />
        </div>

        {isBuyNGet ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={fieldLabel}>
                {tx('buyQuantity')} <span className="text-red-500">*</span>
              </label>
              <input type="number" min={1} className={inputClass} value={form.buyQuantity} onChange={(e) => set({ buyQuantity: e.target.value })} />
            </div>
            <div>
              <label className={fieldLabel}>
                {tx('getQuantity')} <span className="text-red-500">*</span>
              </label>
              <input type="number" min={1} className={inputClass} value={form.getQuantity} onChange={(e) => set({ getQuantity: e.target.value })} />
            </div>
          </div>
        ) : null}

        {isDiscountOffer ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={fieldLabel}>
                  {tx('discountValue')} <span className="text-red-500">*</span>
                </label>
                <input type="number" min={0} className={inputClass} value={form.discountValue} onChange={(e) => set({ discountValue: e.target.value })} />
              </div>
              <div>
                <label className={fieldLabel}>{tx('minOrderAmount')}</label>
                <input type="number" min={0} className={inputClass} value={form.minOrderAmount} onChange={(e) => set({ minOrderAmount: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {isPercentageDiscount ? (
                <div>
                  <label className={fieldLabel}>{tx('maxDiscountCap')}</label>
                  <input type="number" min={0} className={inputClass} value={form.maxDiscountCap} onChange={(e) => set({ maxDiscountCap: e.target.value })} />
                </div>
              ) : null}
              <div>
                <label className={fieldLabel}>{tx('usageLimit')}</label>
                <input type="number" min={0} className={inputClass} value={form.usageLimit} onChange={(e) => set({ usageLimit: e.target.value })} />
              </div>
              <div>
                <label className={fieldLabel}>{tx('perClientLimit')}</label>
                <input type="number" min={0} className={inputClass} value={form.perClientLimit} onChange={(e) => set({ perClientLimit: e.target.value })} />
              </div>
            </div>
          </>
        ) : null}

        <div className={showVariantId ? 'grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4' : ''}>
          <div className={showVariantId ? 'min-w-0' : 'sm:max-w-xs'}>
            <label className={fieldLabel}>{tx('appliesTo')}</label>
            <select
              className={selectClass}
              value={form.appliesTo}
              onChange={(e) => {
                const appliesTo = e.target.value;
                set({
                  appliesTo,
                  variantId: appliesTo === 'SPECIFIC_VARIANT' ? form.variantId : '',
                });
              }}
            >
              {appliesToOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
          {showVariantId ? (
            <div className="min-w-0">
              <label className={fieldLabel}>
                {tx('variant')} <span className="text-red-500">*</span>
              </label>
              <OfferVariantPicker
                variants={variants}
                value={form.variantId}
                onChange={(variantId) => set({ variantId })}
                loading={loadingVariants}
                disabled={loadingServices}
                serviceSelected={Boolean(form.serviceId)}
                placeholder={tx('selectVariant')}
                loadingLabel={tx('loadingVariants')}
                noVariantsLabel={tx('noVariantsFound')}
                noSearchMatchLabel={tx('noVariantsSearchMatch')}
                searchPlaceholder={tx('searchVariants')}
                selectServiceLabel={tx('selectService')}
                ariaLabel={tx('variant')}
              />
            </div>
          ) : null}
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
                panelId="offer-valid-from-picker"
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
                panelId="offer-valid-until-picker"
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
