import React from 'react';
import { Calendar as CalendarIcon, Filter } from 'lucide-react';
import { StatCard } from '../../ui';
import BookingCard from '../components/BookingCard';
import { useLanguage } from '../../../i18n';

const BookingsTab = ({
    filteredBookings,
    stats,
    bookingStatusFilter,
    setBookingStatusFilter,
    navigate,
    handleMarkComplete,
}) => {
    const { t } = useLanguage();
    const filterOptions = [
        { id: 'all', label: t('booking.filterAll') },
        { id: 'pending', label: t('booking.badgePending') },
        { id: 'completed', label: t('booking.filterCompleted') },
        { id: 'incomplete', label: t('booking.filterIncomplete') },
    ];

    return (
    <div className="h-full overflow-y-auto px-4 py-4 md:px-5 md:py-5 custom-scrollbar animate-in slide-in-from-bottom-2 duration-500 bg-[#f0f2f5]">
        <div className="space-y-4 max-w-[1600px] mx-auto">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-sm font-semibold text-[#111b21] tracking-tight">{t('clientChat.bookingOverview')}</h2>
                    <p className="text-[11px] text-[#667781] mt-0.5">{t('clientChat.bookingOverviewHint')}</p>
                </div>
                <span className="text-[11px] font-semibold text-[#667781] bg-white border border-[#e9edef] rounded-lg px-3 py-1.5">
                    {t('clientChat.recordsCount').replace('{count}', String(filteredBookings.length))}
                </span>
            </div>
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                {stats.map((s, i) => (
                    <StatCard key={i} icon={s.icon} label={s.label} value={s.value} accent={s.accent} />
                ))}
            </div>
            <div className="bg-white border border-[#e9edef] rounded-xl p-2 flex items-center gap-2 w-full sm:w-fit shadow-sm">
                <div className="inline-flex items-center gap-1.5 px-2.5 text-[11px] font-semibold text-[#667781]">
                    <Filter size={13} /> {t('clientChat.filterLabel')}
                </div>
                {filterOptions.map((option) => (
                    <button
                        key={option.id}
                        onClick={() => setBookingStatusFilter(option.id)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-medium transition-all ${
                            bookingStatusFilter === option.id
                                ? 'bg-[#1d4ed8] text-white'
                                : 'text-[#3b4a54] hover:bg-[#f0f2f5]'
                        }`}
                    >
                        {option.label}
                    </button>
                ))}
            </div>
            {filteredBookings.length > 0 ? (
                <div className="space-y-2.5">
                    {filteredBookings.map((booking) => (
                        <BookingCard
                            key={booking.booking_id}
                            booking={booking}
                            onMeetingLink={(b) => { navigate('/dashboard/details', { state: { booking: b } }); }}
                            onMarkComplete={handleMarkComplete}
                            onDetails={(b) => navigate('/dashboard/details', { state: { booking: b } })}
                        />
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center py-32">
                    <CalendarIcon className="text-[#e9edef] mb-4" size={80} strokeWidth={0.5} />
                    <h3 className="text-xs font-bold text-[#111b21] uppercase tracking-widest">{t('booking.noBookingsFound')}</h3>
                    <p className="text-[9px] text-[#8696a0] font-bold uppercase tracking-widest mt-2">{t('booking.adjustFilters')}</p>
                </div>
            )}
        </div>
    </div>
    );
};

export default BookingsTab;
