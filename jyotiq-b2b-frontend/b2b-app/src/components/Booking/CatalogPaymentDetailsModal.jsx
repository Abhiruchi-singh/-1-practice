import React, { useEffect, useMemo, useState } from 'react';
import { Banknote } from 'lucide-react';
import { Modal, Button } from '../ui';
import { useLanguage } from '../../i18n';
import {
  CATALOG_PAYMENT_METHODS,
  CATALOG_PAYMENT_STAGES,
  CATALOG_PAYMENT_STATUSES,
  formatCatalogPaymentCompletedAt,
  normalizeCatalogPaymentCompletedAt,
  normalizeCatalogPaymentMethod,
  normalizeCatalogPaymentStage,
  normalizeCatalogPaymentStatus,
  suggestCatalogPaymentStage,
  toCatalogPaymentCompletedAtInput,
} from '../../services/bookingService';

const STATUS_LABEL_KEYS = {
  PENDING: 'catalogPaymentStatusPending',
  PARTIAL: 'catalogPaymentStatusPartial',
  PAID: 'catalogPaymentStatusPaid',
  FAILED: 'catalogPaymentStatusFailed',
  REFUNDED: 'catalogPaymentStatusRefunded',
};

const STAGE_LABEL_KEYS = {
  UNPAID: 'catalogPaymentStageUnpaid',
  ADVANCE_PAID: 'catalogPaymentStageAdvancePaid',
  FULLY_PAID: 'catalogPaymentStageFullyPaid',
  PARTIALLY_REFUNDED: 'catalogPaymentStagePartiallyRefunded',
  REFUNDED: 'catalogPaymentStageRefunded',
};

const METHOD_LABEL_KEYS = {
  CASH: 'catalogPaymentMethodCash',
  QR: 'catalogPaymentMethodQr',
  ONLINE: 'catalogPaymentMethodOnline',
  PAYMENT_GATEWAY: 'catalogPaymentMethodGateway',
  CREDIT_CARD: 'catalogPaymentMethodCreditCard',
  DEBIT_CARD: 'catalogPaymentMethodDebitCard',
};

const fieldClass =
  'mt-1.5 w-full h-10 px-3 rounded-xl border border-[#e2e8f0] bg-white text-[13px] font-medium text-[#111b21] shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/12 disabled:opacity-50 disabled:bg-[#f8fafc]';

/** Current local time as a `datetime-local` input value. */
function nowInputValue() {
  return formatCatalogPaymentCompletedAt().replace(' ', 'T');
}

function getInitialForm(booking) {
  const paymentStatus = normalizeCatalogPaymentStatus(
    booking?.catalog_payment_status ?? booking?.payment_status,
  );
  const paymentStage =
    normalizeCatalogPaymentStage(booking?.payment_stage) ||
    suggestCatalogPaymentStage(paymentStatus);
  const paymentMethod =
    normalizeCatalogPaymentMethod(
      booking?.payment_method || booking?.payment_type || booking?.mode,
    ) || 'QR';

  const needsCompletedAt = paymentStatus === 'PAID' || paymentStatus === 'REFUNDED';
  return {
    payment_status: paymentStatus,
    payment_stage: paymentStage,
    payment_method: paymentMethod,
    completed_payment_at: needsCompletedAt
      ? toCatalogPaymentCompletedAtInput(booking?.completed_payment_at) || nowInputValue()
      : '',
  };
}

const CatalogPaymentDetailsModal = ({
  isOpen,
  booking,
  onClose,
  onSubmit,
  isSubmitting,
}) => {
  const { t } = useLanguage();
  const [form, setForm] = useState(() => getInitialForm(booking));
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && booking) {
      setForm(getInitialForm(booking));
      setError('');
    }
  }, [isOpen, booking]);

  const needsCompletedAt = useMemo(
    () => form.payment_status === 'PAID' || form.payment_status === 'REFUNDED',
    [form.payment_status],
  );

  const name = booking?.name || booking?.booking_user_email || t('booking.clientFallback');
  const bookingRef = booking?.order_id ?? booking?.booking_id;
  const subtitle = bookingRef != null ? `#${bookingRef} · ${name}` : name;

  const handleStatusChange = (e) => {
    const payment_status = e.target.value;
    setForm((prev) => {
      const next = {
        ...prev,
        payment_status,
        payment_stage: suggestCatalogPaymentStage(payment_status),
      };
      if (payment_status === 'PAID' || payment_status === 'REFUNDED') {
        next.completed_payment_at = prev.completed_payment_at || nowInputValue();
      } else {
        next.completed_payment_at = '';
      }
      return next;
    });
    if (error) setError('');
  };

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (!form.payment_status || !form.payment_stage || !form.payment_method) {
      setError(t('booking.catalogPaymentFieldsRequired'));
      return;
    }
    const completedAt = needsCompletedAt
      ? normalizeCatalogPaymentCompletedAt(form.completed_payment_at)
      : '';
    if (needsCompletedAt && !completedAt) {
      setError(t('booking.catalogPaymentCompletedAtRequired'));
      return;
    }

    await onSubmit(
      {
        payment_status: form.payment_status,
        payment_stage: form.payment_stage,
        payment_method: form.payment_method,
        completed_payment_at: completedAt || null,
      },
      booking,
    );
  };

  return (
    <Modal
      open={Boolean(isOpen && booking)}
      onClose={() => {
        if (!isSubmitting) onClose?.();
      }}
      size="sm"
      headerAccent
      closeOnBackdrop={!isSubmitting}
      zIndexClass="z-[120]"
      title={t('booking.catalogPaymentModalTitle')}
      subtitle={subtitle}
      bodyClassName="px-4 py-4"
      footer={(
        <>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onClose}
            disabled={isSubmitting}
          >
            {t('common.cancel')}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleSubmit}
            disabled={isSubmitting}
            loading={isSubmitting}
          >
            {t('booking.catalogPaymentModalSave')}
          </Button>
        </>
      )}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white px-3.5 py-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <Banknote size={16} strokeWidth={2.2} />
          </span>
          <p className="pt-0.5 text-[12px] leading-relaxed text-[#334155]">
            {t('booking.catalogPaymentModalDesc')}
          </p>
        </div>

        <label className="block">
          <span className="block text-[12px] font-medium text-[#374151]">
            {t('booking.catalogPaymentStatusLabel')}
          </span>
          <select
            value={form.payment_status}
            onChange={handleStatusChange}
            disabled={isSubmitting}
            className={fieldClass}
          >
            {CATALOG_PAYMENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {t(`booking.${STATUS_LABEL_KEYS[status]}`)}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="block text-[12px] font-medium text-[#374151]">
            {t('booking.catalogPaymentStageLabel')}
          </span>
          <select
            value={form.payment_stage}
            onChange={handleChange('payment_stage')}
            disabled={isSubmitting}
            className={fieldClass}
          >
            {CATALOG_PAYMENT_STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {t(`booking.${STAGE_LABEL_KEYS[stage]}`)}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="block text-[12px] font-medium text-[#374151]">
            {t('booking.catalogPaymentMethodLabel')}
          </span>
          <select
            value={form.payment_method}
            onChange={handleChange('payment_method')}
            disabled={isSubmitting}
            className={fieldClass}
          >
            {CATALOG_PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>
                {t(`booking.${METHOD_LABEL_KEYS[method]}`)}
              </option>
            ))}
          </select>
        </label>

        {needsCompletedAt ? (
          <label className="block">
            <span className="block text-[12px] font-medium text-[#374151]">
              {t('booking.catalogPaymentCompletedAtLabel')}
            </span>
            <input
              type="datetime-local"
              step="1"
              value={form.completed_payment_at}
              onChange={handleChange('completed_payment_at')}
              disabled={isSubmitting}
              className={fieldClass}
            />
            <span className="mt-1.5 block text-[11px] font-medium text-[#667781]">
              {t('booking.catalogPaymentCompletedAtHint')}
            </span>
          </label>
        ) : null}

        {error ? (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] font-semibold text-rose-700">
            {error}
          </p>
        ) : null}

        <button type="submit" className="sr-only" tabIndex={-1} aria-hidden>
          {t('booking.catalogPaymentModalSave')}
        </button>
      </form>
    </Modal>
  );
};

export default CatalogPaymentDetailsModal;
