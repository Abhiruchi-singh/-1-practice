import React from 'react';
import {
    Calendar as CalendarIcon, Video, CheckCircle2, Clock, ChevronRight,
    ExternalLink, Banknote,
} from 'lucide-react';
import { avatarColor } from '../utils/displayHelpers';
import { useLanguage } from '../../../i18n';

// ── Booking Card ──────────────────────────────────────────────────────────────
const BookingCard = ({ booking, onMeetingLink, onMarkComplete, onDetails }) => {
    const { t } = useLanguage();
    const isIncomplete = booking.paid_status === null && !booking.donation;
    const isPending = booking.is_completed === 'pending' && !isIncomplete;
    const email = booking.booking_user_email || '';
    const shouldHideMaskedEmail = email.includes('*');
    const statusConfig = isIncomplete
        ? { label: t('booking.badgeIncomplete'), bg: 'bg-[#fdecea]', text: 'text-[#e53935]', dot: 'bg-[#e53935]' }
        : isPending ? { label: t('booking.badgePending'), bg: 'bg-[#e8f4fb]', text: 'text-[#1565c0]', dot: 'bg-[#53bdeb]' }
        : { label: t('booking.badgeCompleted'), bg: 'bg-[#dbeafe]', text: 'text-[#1e40af]', dot: 'bg-[#1d4ed8]' };

    return (
        <div
            onClick={() => onDetails(booking)}
            className="bg-white border border-[#e9edef] rounded-xl px-3.5 py-3 hover:border-[#93c5fd] hover:shadow-[0_4px_16px_rgba(29,78,216,0.12)] transition-all cursor-pointer"
        >
            <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-[11px] shrink-0 ring-1 ring-inset ring-white shadow-sm ${avatarColor(booking.booking_id)}`}>
                    {booking.name?.charAt(0) || '?'}
                </div>
                <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3 min-h-[22px]">
                        <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                                <p className="text-[13px] font-semibold text-[#111b21] truncate leading-tight">{booking.name}</p>
                                <div className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-full leading-none shrink-0 ${statusConfig.bg} ${statusConfig.text}`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${statusConfig.dot}`} /> {statusConfig.label}
                                </div>
                            </div>
                            {!shouldHideMaskedEmail && (
                                <p className="text-[11px] text-[#667781] truncate leading-tight">{email}</p>
                            )}
                        </div>
                        <div className="shrink-0 min-w-[24px]" />
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[#3b4a54]">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-[#f0f2f5] px-2 py-1"><Video size={12} className="text-[#8696a0]" /> {booking.service_name}</span>
                        <span className="inline-flex items-center gap-1.5"><CalendarIcon size={12} className="text-[#8696a0]" /> {booking.scheduled_date}</span>
                        <span className="inline-flex items-center gap-1.5"><Clock size={12} className="text-[#8696a0]" /> {booking.scheduled_time || t('clientChat.tbd')}</span>
                        <span className="inline-flex items-center gap-1.5"><Banknote size={12} className="text-[#8696a0]" /> ₹{parseFloat(booking.price)}</span>
                    </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 pl-2">
                    {isPending ? (
                        <button
                            onClick={(e) => { e.stopPropagation(); onMeetingLink(booking); }}
                            className="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[#1d4ed8] text-white hover:bg-[#1e40af] transition-all inline-flex items-center gap-1.5"
                        >
                            <ExternalLink size={12} /> {t('clientChat.connect')}
                        </button>
                    ) : (
                        <button
                            onClick={(e) => { e.stopPropagation(); onDetails(booking); }}
                            className="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[#f0f2f5] text-[#3b4a54] border border-[#e9edef] hover:bg-[#e9edef] transition-all inline-flex items-center gap-1.5"
                        >
                            {t('clientChat.details')} <ChevronRight size={12} />
                        </button>
                    )}
                    <button
                        onClick={(e) => { e.stopPropagation(); onMarkComplete(booking); }}
                        className="px-2.5 py-1.5 rounded-lg text-[#667781] hover:text-[#1e40af] hover:bg-[#dbeafe] border border-[#e9edef] hover:border-[#93c5fd] transition-all"
                        title={t('booking.markBookingCompleted')}
                    >
                        <CheckCircle2 size={14} strokeWidth={2.5} />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default BookingCard;
