import React, { useEffect, useMemo, useState } from 'react';
import PageWrapper from '../Layout/PageWrapper';
import { SpinnerPage, EmptyState } from '../ui';
import { CalendarDays, Calendar as CalendarIcon, Clock, History, Video } from 'lucide-react';
import bookingService from '../../services/bookingService';
import RescheduleModal from './RescheduleModal';
import { useRescheduleFlow } from './useRescheduleFlow';
import { useLanguage } from '../../i18n';

const getStatus = (booking) => {
  if (booking.paid_status === null && !booking.donation) return 'incomplete';
  if (booking.is_completed === 'completed') return 'completed';
  return 'pending';
};

const ReschedulePage = () => {
  const { t } = useLanguage();
  const [bookingsData, setBookingsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const data = await bookingService.fetchAppointments();
      if (data.status === 0) setBookingsData(data.data);
      else setError(data.message || 'Failed to fetch bookings');
    } catch {
      setError('An error occurred while fetching bookings');
    } finally {
      setLoading(false);
    }
  };

  const { openReschedule, rescheduleModalProps } = useRescheduleFlow(fetchBookings, {
    advisorName: bookingsData?.astrologer_info?.name || '',
  });

  useEffect(() => {
    fetchBookings();
  }, []);

  const todayStr = new Date().toISOString().split('T')[0];
  const webBookings = bookingsData?.bookings?.web_consultation_bookings || [];

  const eligible = useMemo(
    () =>
      webBookings.filter((b) => {
        const incomplete = b.paid_status === null && !b.donation;
        const completed = getStatus(b) === 'completed';
        if (incomplete || completed) return false;
        return (b.scheduled_date || '') >= todayStr;
      }),
    [webBookings, todayStr]
  );

  const astrologerName = bookingsData?.astrologer_info?.name;
  const astrologerImg = bookingsData?.astrologer_info?.image_url;

  return (
    <PageWrapper
      title={astrologerName ? `${t('booking.rescheduleTitle')} — ${astrologerName}` : t('booking.rescheduleTitle')}
      subtitle={t('reviews.requestFlowSubtitle')}
      icon={History}
      iconSrc={astrologerImg}
      contentClass="min-h-0"
    >
      <div className="flex-1 overflow-y-auto px-4 py-4 md:px-5 bg-[#f0f2f5] custom-scrollbar">
        {loading ? (
          <SpinnerPage label={t('booking.loadingSessions')} />
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-24 gap-2">
            <p className="text-[13px] font-medium text-red-600">{error}</p>
          </div>
        ) : eligible.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No upcoming sessions"
            description="Only active, paid bookings on or after today can be rescheduled."
          />
        ) : (
          <div className="max-w-3xl mx-auto space-y-2">
            {eligible.map((booking) => (
              <div
                key={booking.booking_id}
                className="bg-white border border-[#e9edef] rounded-xl px-4 py-3 flex flex-wrap items-center gap-3 justify-between shadow-sm"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#dbeafe] flex items-center justify-center text-[#1e40af] font-bold text-[11px] shrink-0">
                    {booking.name?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-[#111b21] truncate">{booking.name}</p>
                    {booking.booking_user_email && (
                      <p className="text-[11px] text-[#8696a0] truncate">{booking.booking_user_email}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] text-[#667781]">
                      <span className="inline-flex items-center gap-1">
                        <Video size={11} className="text-[#1e40af]" />
                        {booking.service_name}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CalendarIcon size={11} />
                        {booking.scheduled_date}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={11} />
                        {booking.scheduled_time || 'TBD'}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openReschedule(booking)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[12px] font-bold bg-[#1d4ed8] text-white hover:bg-[#1e40af] transition-colors shadow-sm shrink-0"
                >
                  <History size={14} />
                  Reschedule
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      <RescheduleModal {...rescheduleModalProps} />
    </PageWrapper>
  );
};

export default ReschedulePage;
