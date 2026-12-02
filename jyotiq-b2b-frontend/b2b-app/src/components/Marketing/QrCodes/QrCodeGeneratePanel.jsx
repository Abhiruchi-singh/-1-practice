import React from 'react';
import { ArrowRight, ChevronDown, Loader2, Plus, QrCode, Smartphone } from 'lucide-react';
import OfferDatePicker from '../../Catalogue3/OfferDatePicker';
import { useLanguage } from '../../../i18n';
import { getQrTypeConfig, normalizeWhatsappNumber } from './qrCodeUi';

const QR_TYPE_VALUES = ['CATALOG', 'WHATSAPP'];
const LOCALE_BY_LANG = { en: 'en-US', hi: 'hi-IN', pt: 'pt-BR', es: 'es-ES' };

const LABEL_CLASS = 'mb-1 block text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]';
const INPUT_CLASS =
  'h-9 w-full rounded-lg border border-[#e9edef] bg-white text-[12px] font-medium text-[#111b21] outline-none transition-colors focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/15 disabled:cursor-not-allowed disabled:opacity-60';

function FormField({ id, label, children, className = '' }) {
  return (
    <div className={className}>
      {id ? (
        <label htmlFor={id} className={LABEL_CLASS}>
          {label}
        </label>
      ) : (
        <span className={LABEL_CLASS}>{label}</span>
      )}
      {children}
    </div>
  );
}

function IconField({ icon: Icon, children }) {
  return (
    <div className="relative">
      <Icon
        size={14}
        className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8696a0]"
      />
      {children}
    </div>
  );
}

function QrTypeSelector({ value, onChange, t }) {
  return (
    <div
      className="inline-flex w-full rounded-lg border border-[#e9edef] bg-[#f8fafc] p-0.5"
      role="group"
      aria-label={t('whatsappQrCodes.fieldQrType')}
    >
      {QR_TYPE_VALUES.map((typeValue) => {
        const active = value === typeValue;
        const cfg = getQrTypeConfig(typeValue);
        const TypeIcon = cfg.icon;

        return (
          <button
            key={typeValue}
            type="button"
            title={t(
              typeValue === 'CATALOG'
                ? 'whatsappQrCodes.typeCatalogDesc'
                : 'whatsappQrCodes.typeWhatsappDesc',
            )}
            onClick={() => onChange(typeValue)}
            aria-pressed={active}
            className={`flex h-8 flex-1 items-center justify-center gap-1 rounded-md px-2 text-[11px] font-semibold transition-all ${
              active
                ? 'bg-white text-[#1d4ed8] shadow-sm ring-1 ring-[#93c5fd]/40'
                : 'text-[#667781] hover:text-[#111b21]'
            }`}
          >
            <TypeIcon size={13} className="shrink-0" />
            <span className="truncate">{cfg.labelKey ? t(cfg.labelKey) : typeValue}</span>
          </button>
        );
      })}
    </div>
  );
}

function WhatsappNumberSelect({ id, value, onChange, numbers, t }) {
  return (
    <div className="relative">
      <IconField icon={Smartphone}>
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`${INPUT_CLASS} appearance-none pl-8 pr-8`}
        >
          {numbers.length === 0 ? (
            <option value="">{t('whatsappQrCodes.noWhatsappNumbers')}</option>
          ) : (
            numbers.map((num) => {
              const optionValue = normalizeWhatsappNumber(num.phone_no || num.display_phone_number);
              const label = num.display_phone_number || num.phone_no || optionValue;
              return (
                <option key={num.phone_no_id || optionValue} value={optionValue}>
                  {label}
                </option>
              );
            })
          )}
        </select>
      </IconField>
      <ChevronDown
        size={14}
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8696a0]"
      />
    </div>
  );
}

function DatePickerField({
  label,
  value,
  minDate,
  onChange,
  placeholder,
  ariaLabel,
  chooseDateLabel,
  prevMonthLabel,
  nextMonthLabel,
  dateLocale,
  panelId,
}) {
  return (
    <FormField label={label}>
      <OfferDatePicker
        value={value}
        onChange={onChange}
        minDate={minDate}
        placeholder={placeholder}
        ariaLabel={ariaLabel}
        chooseDateLabel={chooseDateLabel}
        prevMonthLabel={prevMonthLabel}
        nextMonthLabel={nextMonthLabel}
        dateLocale={dateLocale}
        panelId={panelId}
      />
    </FormField>
  );
}

const QrCodeGeneratePanel = ({
  selectedQrType,
  onQrTypeChange,
  selectedWhatsappNumber,
  onWhatsappNumberChange,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  whatsappNumbers,
  creating,
  onGenerate,
}) => {
  const { t, language } = useLanguage();
  const dateLocale = LOCALE_BY_LANG[language] || 'en-US';
  const canGenerate = Boolean(selectedWhatsappNumber && startDate && endDate);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!creating && canGenerate) onGenerate();
  };

  const datePickerLabels = {
    chooseDateLabel: t('whatsappQrCodes.chooseDate'),
    prevMonthLabel: t('whatsappQrCodes.prevMonth'),
    nextMonthLabel: t('whatsappQrCodes.nextMonth'),
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-sm">
      <div className="border-b border-[#e9edef] bg-gradient-to-r from-[#f8fafc] to-[#eff6ff] px-3.5 py-2.5 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#dbeafe] text-[#1d4ed8]">
            <QrCode size={16} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-[13px] font-semibold text-[#111b21] sm:text-[14px]">
              {t('whatsappQrCodes.generatePanelTitle')}
            </h2>
            <p className="truncate text-[11px] text-[#667781] sm:whitespace-normal">
              {t('whatsappQrCodes.generatePanelDesc')}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="px-3.5 py-3 sm:px-4">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1.15fr)_minmax(0,0.95fr)_minmax(0,0.95fr)] xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1.15fr)_minmax(0,0.95fr)_minmax(0,0.95fr)_auto]">
          <FormField label={t('whatsappQrCodes.fieldQrType')}>
            <QrTypeSelector value={selectedQrType} onChange={onQrTypeChange} t={t} />
          </FormField>

          <FormField id="qr-generate-whatsapp-number" label={t('whatsappQrCodes.fieldWhatsappNumber')}>
            <WhatsappNumberSelect
              id="qr-generate-whatsapp-number"
              value={selectedWhatsappNumber}
              onChange={onWhatsappNumberChange}
              numbers={whatsappNumbers}
              t={t}
            />
          </FormField>

          <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-1.5 sm:col-span-2 lg:col-span-2 xl:col-span-2">
            <DatePickerField
              label={t('whatsappQrCodes.fieldStartDate')}
              value={startDate}
              onChange={onStartDateChange}
              placeholder={t('whatsappQrCodes.pickStartDate')}
              ariaLabel={t('whatsappQrCodes.fieldStartDate')}
              dateLocale={dateLocale}
              panelId="qr-generate-start-date-picker"
              {...datePickerLabels}
            />
            <div className="mb-2 flex h-9 items-center justify-center text-[#cbd5e1]" aria-hidden="true">
              <ArrowRight size={14} />
            </div>
            <DatePickerField
              label={t('whatsappQrCodes.fieldEndDate')}
              value={endDate}
              minDate={startDate || undefined}
              onChange={onEndDateChange}
              placeholder={t('whatsappQrCodes.pickEndDate')}
              ariaLabel={t('whatsappQrCodes.fieldEndDate')}
              dateLocale={dateLocale}
              panelId="qr-generate-end-date-picker"
              {...datePickerLabels}
            />
          </div>

          <div className="flex items-end justify-start sm:col-span-2 lg:col-span-4 lg:justify-end xl:col-span-1 xl:justify-start">
            <button
              type="submit"
              disabled={creating || !canGenerate}
              className="inline-flex h-9 w-auto shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#1d4ed8] px-4 text-[12px] font-semibold text-white transition-colors hover:bg-[#1e40af] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {creating ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Plus size={14} strokeWidth={2.5} />
              )}
              <span>{creating ? t('whatsappQrCodes.generating') : t('whatsappQrCodes.generate')}</span>
            </button>
          </div>
        </div>

        <p className="mt-2 text-[10px] leading-tight text-[#8696a0]">
          {t('whatsappQrCodes.fieldValidityHint')}
        </p>
      </form>
    </section>
  );
};

export default QrCodeGeneratePanel;
