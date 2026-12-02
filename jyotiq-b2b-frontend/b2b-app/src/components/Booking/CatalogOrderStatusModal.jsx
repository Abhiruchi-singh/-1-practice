import React, { useEffect, useState } from 'react';
import { Loader2, SlidersHorizontal, X } from 'lucide-react';
import { useLanguage } from '../../i18n';
import { CATALOG_ORDER_STATUSES } from '../../services/bookingService';

const STATUS_LABEL_KEYS = {
  PENDING: 'catalogBookingStatusPending',
  CONFIRMED: 'catalogBookingStatusConfirmed',
  IN_PROGRESS: 'catalogBookingStatusInProgress',
  COMPLETED: 'catalogBookingStatusCompleted',
  CANCELLED: 'catalogBookingStatusCancelled',
  NO_SHOW: 'catalogBookingStatusNoShow',
};

function getBookingOrderStatus(booking) {
  return String(
    booking?.catalog_status ||
      booking?.order_status ||
      booking?.booking_status ||
      'PENDING',
  ).toUpperCase();
}

const CatalogOrderStatusModal = ({
  isOpen,
  booking,
  onClose,
  onSubmit,
  isSubmitting,
}) => {
  const { t } = useLanguage();
  const currentStatus = getBookingOrderStatus(booking);
  const [selectedStatus, setSelectedStatus] = useState(currentStatus);

  useEffect(() => {
    if (isOpen && booking) setSelectedStatus(getBookingOrderStatus(booking));
  }, [isOpen, booking]);

  if (!isOpen || !booking) return null;

  const name = booking?.name || booking?.booking_user_email || t('booking.clientFallback');
  const bookingRef = booking?.order_id ?? booking?.booking_id;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (selectedStatus === currentStatus) {
      onClose();
      return;
    }
    await onSubmit(selectedStatus, booking);
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100">
        <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-b from-[#f8fafc] to-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#dbeafe] border border-[#bfdbfe] flex items-center justify-center shrink-0">
              <SlidersHorizontal size={16} className="text-[#1e40af]" />
            </div>
            <div className="min-w-0">
              <p className="text-[14px] font-black text-slate-900 tracking-tight truncate">
                {t('booking.catalogStatusModalTitle')}
              </p>
              <p className="text-[11px] font-semibold text-slate-500 truncate mt-0.5">
                {bookingRef != null ? `#${bookingRef} · ${name}` : name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-2xl flex items-center justify-center hover:bg-slate-100 transition-colors shrink-0"
            aria-label={t('booking.closeAria')}
            disabled={isSubmitting}
          >
            <X size={16} className="text-slate-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-4">
            <p className="text-[12px] font-semibold text-slate-700 leading-relaxed">
              {t('booking.catalogStatusModalDesc')}
            </p>
            <label className="block">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {t('booking.catalogStatusModalLabel')}
              </span>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                disabled={isSubmitting}
                className="mt-2 w-full h-11 rounded-2xl border border-slate-200 bg-white px-3 text-[13px] font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#bfdbfe] focus:border-[#93c5fd] disabled:opacity-50"
              >
                {CATALOG_ORDER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {t(`booking.${STATUS_LABEL_KEYS[status]}`)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="px-6 py-4 border-t border-slate-100 bg-gradient-to-b from-white to-[#f8fafc] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-10 px-5 rounded-2xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-all text-[12px] font-bold disabled:opacity-50"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-10 px-6 rounded-2xl bg-[#1e40af] text-white hover:bg-[#1e3a8a] transition-all text-[12px] font-black shadow-[0_16px_34px_-20px_rgba(30,64,175,0.55)] disabled:opacity-50 inline-flex items-center gap-2"
            >
              {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : null}
              {t('booking.catalogStatusModalSave')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CatalogOrderStatusModal;
