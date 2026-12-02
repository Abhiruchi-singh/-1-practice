import React, { useEffect, useState } from 'react';
import { UserRound } from 'lucide-react';
import { Modal, Button } from '../ui';
import { useLanguage } from '../../i18n';

const fieldClass =
  'mt-1.5 w-full h-10 px-3 rounded-xl border border-[#e2e8f0] bg-white text-[13px] font-medium text-[#111b21] shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/12 disabled:opacity-50 disabled:bg-[#f8fafc]';

function getInitialForm(booking) {
  return {
    client_name: String(
      booking?.client_name || booking?.name || '',
    ).trim(),
    client_mobile: String(
      booking?.client_mobile || booking?.booking_user_mobile_no || booking?.phone || '',
    ).trim(),
    client_email: String(
      booking?.client_email || booking?.booking_user_email || '',
    ).trim(),
    notes: String(booking?.notes || '').trim(),
  };
}

const CatalogCustomerDetailsModal = ({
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

  const name = booking?.name || booking?.booking_user_email || t('booking.clientFallback');
  const bookingRef = booking?.order_id ?? booking?.booking_id;
  const subtitle = bookingRef != null ? `#${bookingRef} · ${name}` : name;

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    const clientName = form.client_name.trim();
    if (!clientName) {
      setError(t('booking.catalogCustomerNameRequired'));
      return;
    }
    const clientEmail = form.client_email.trim();
    if (clientEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clientEmail)) {
      setError(t('booking.catalogCustomerEmailInvalid'));
      return;
    }
    await onSubmit(
      {
        client_name: clientName,
        client_mobile: form.client_mobile.trim(),
        client_email: clientEmail,
        notes: form.notes.trim(),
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
      title={t('booking.catalogCustomerModalTitle')}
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
            {t('booking.catalogCustomerModalSave')}
          </Button>
        </>
      )}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-[#dbeafe] bg-gradient-to-br from-[#eff6ff] to-white px-3.5 py-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1d4ed8] text-white shadow-sm">
            <UserRound size={16} strokeWidth={2.2} />
          </span>
          <p className="pt-0.5 text-[12px] leading-relaxed text-[#334155]">
            {t('booking.catalogCustomerModalDesc')}
          </p>
        </div>

        <label className="block">
          <span className="block text-[12px] font-medium text-[#374151]">
            {t('booking.catalogCustomerNameLabel')}
          </span>
          <input
            type="text"
            value={form.client_name}
            onChange={handleChange('client_name')}
            disabled={isSubmitting}
            className={fieldClass}
            autoComplete="name"
          />
        </label>

        <label className="block">
          <span className="block text-[12px] font-medium text-[#374151]">
            {t('booking.catalogCustomerMobileLabel')}
          </span>
          <input
            type="tel"
            value={form.client_mobile}
            onChange={handleChange('client_mobile')}
            disabled={isSubmitting}
            className={fieldClass}
            autoComplete="tel"
          />
        </label>

        <label className="block">
          <span className="block text-[12px] font-medium text-[#374151]">
            {t('booking.catalogCustomerEmailLabel')}
          </span>
          <input
            type="email"
            value={form.client_email}
            onChange={handleChange('client_email')}
            disabled={isSubmitting}
            className={fieldClass}
            autoComplete="email"
          />
        </label>

        <label className="block">
          <span className="block text-[12px] font-medium text-[#374151]">
            {t('booking.catalogCustomerNotesLabel')}
          </span>
          <textarea
            value={form.notes}
            onChange={handleChange('notes')}
            disabled={isSubmitting}
            rows={3}
            className={`${fieldClass} h-auto min-h-[5.5rem] py-2.5 resize-none`}
          />
        </label>

        {error ? (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] font-semibold text-rose-700">
            {error}
          </p>
        ) : null}

        {/* Keep a hidden submit for Enter key in inputs */}
        <button type="submit" className="sr-only" tabIndex={-1} aria-hidden>
          {t('booking.catalogCustomerModalSave')}
        </button>
      </form>
    </Modal>
  );
};

export default CatalogCustomerDetailsModal;
