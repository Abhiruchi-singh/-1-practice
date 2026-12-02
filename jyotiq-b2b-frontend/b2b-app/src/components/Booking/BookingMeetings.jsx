import React, { useState, useEffect } from 'react';
import {
    MoreHorizontal,
    Calendar as CalendarIcon,
    Video,
    CheckCircle2,
    Clock,
    ChevronRight,
    CreditCard,
    Loader2,
    Copy,
    Share2,
    Check,
    X,
    ExternalLink,
    Link2,
    User,
    Phone,
    Mail,
    MapPin,
    Banknote
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import bookingService from '../../services/bookingService';
import PageWrapper from '../Layout/PageWrapper';
import { StatCard } from '../ui';
import { useLanguage } from '../../i18n';

// ── Meeting Link Modal ────────────────────────────────────────────────────────
const MeetingLinkModal = ({ isOpen, onClose, meetLink, clientName }) => {
    const [copied, setCopied] = useState(false);

    if (!isOpen) return null;

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(meetLink);
        } catch {
            const el = document.createElement('textarea');
            el.value = meetLink;
            document.body.appendChild(el);
            el.select();
            document.execCommand('copy');
            document.body.removeChild(el);
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleShare = async () => {
        if (navigator.share) {
            try {
                await navigator.share({
                    title: `Meeting link for ${clientName}`,
                    text: 'Join the consultation session',
                    url: meetLink,
                });
            } catch { }
        } else {
            handleCopy();
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
            onClick={(e) => e.target === e.currentTarget && onClose()}
        >
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 z-10 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all"
                >
                    <X size={18} />
                </button>

                <div className="bg-gradient-to-br from-[#dbeafe] to-[#bfdbfe] px-8 pt-10 pb-8 text-center border-b border-[#93c5fd]">
                    <div className="w-16 h-16 bg-[#1d4ed8] rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg shadow-[#1d4ed8]/20">
                        <CheckCircle2 size={32} className="text-white" strokeWidth={2.5} />
                    </div>
                    <h3 className="text-xl font-extrabold text-[#111b21] mb-1">Meeting Link Ready!</h3>
                    <p className="text-sm text-[#667781]">
                        Session link for <span className="font-bold text-[#3b4a54]">{clientName}</span> is ready to share.
                    </p>
                </div>

                <div className="px-8 py-6">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Meeting Link</p>
                    <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3">
                        <div className="w-8 h-8 rounded-lg bg-[#e8f4fb] text-[#1565c0] flex items-center justify-center shrink-0">
                            <Video size={16} />
                        </div>
                        <a
                            href={meetLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-semibold text-[#1e40af] hover:text-[#1e3a8a] truncate flex-1 transition-colors"
                        >
                            {meetLink}
                        </a>
                        <a
                            href={meetLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-slate-400 hover:text-slate-700 transition-colors shrink-0"
                        >
                            <ExternalLink size={15} />
                        </a>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mt-4">
                        <button
                            onClick={handleCopy}
                            className={`flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all ${
                                copied
                                    ? 'bg-[#1d4ed8] text-white shadow-lg shadow-[#1d4ed8]/20'
                                    : 'bg-[#f0f2f5] text-[#3b4a54] hover:bg-[#e9edef]'
                            }`}
                        >
                            {copied ? <><Check size={16} strokeWidth={3} /> Copied!</> : <><Copy size={16} /> Copy Link</>}
                        </button>
                        <button
                            onClick={handleShare}
                            className="flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm bg-[#1d4ed8] text-white hover:bg-[#1e40af] shadow-lg shadow-[#1d4ed8]/20 transition-all"
                        >
                            <Share2 size={16} /> Share
                        </button>
                    </div>

                    <div className="border-t border-slate-100 mt-6 pt-5">
                        <button
                            onClick={onClose}
                            className="w-full py-3 rounded-xl font-bold text-sm text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-all"
                        >
                            Done
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// ── Booking Card ──────────────────────────────────────────────────────────────
const BookingCard = ({ booking, onMeetingLink, onMarkComplete, onDetails }) => {
    const isIncomplete = booking.paid_status === null && !booking.donation;
    const isPending    = booking.is_completed === 'pending' && !isIncomplete;

    const statusConfig = isIncomplete
        ? { label: 'Incomplete', bg: 'bg-[#fdecea]',  text: 'text-[#e53935]',  dot: 'bg-[#e53935]',  bar: 'bg-[#e53935]'  }
        : isPending
            ? { label: 'Pending',    bg: 'bg-[#e8f4fb]', text: 'text-[#1565c0]', dot: 'bg-[#53bdeb]',  bar: 'bg-[#53bdeb]'  }
            : { label: 'Completed',  bg: 'bg-[#dbeafe]', text: 'text-[#1e40af]', dot: 'bg-[#1d4ed8]',  bar: 'bg-[#1d4ed8]'  };

    return (
        // relative here so the absolute status badge is anchored to the card
        // NO overflow-hidden — that's what was clipping the badge
        <div className="relative bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all duration-200">

            {/* Top color bar — rounded top corners set directly */}
            <div className={`h-1 w-full rounded-t-2xl ${statusConfig.bar}`} />

            {/* ── Status badge — absolute, top-right, sits above the card border ── */}
            <div className={`absolute top-4 right-4 flex items-center gap-1.5 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider z-10 ${statusConfig.bg} ${statusConfig.text} border border-current/10 shadow-sm`}>
                <span className={`w-1.5 h-1.5 rounded-full ${statusConfig.dot}`} />
                {statusConfig.label}
            </div>

            <div className="p-5">
                {/* Row 1: Avatar + Name — no status badge here anymore */}
                <div className="flex items-center gap-3 mb-4 pr-24">
                    {/* pr-24 reserves space so long names don't collide with the absolute badge */}
                    <div className="w-11 h-11 rounded-full bg-[#dbeafe] border border-[#93c5fd] flex items-center justify-center text-[#1e40af] font-extrabold text-base shrink-0">
                        {booking.name ? booking.name.charAt(0).toUpperCase() : '?'}
                    </div>
                    <div className="min-w-0">
                        <p className="text-sm font-extrabold text-[#111b21] leading-tight truncate">{booking.name}</p>
                        <p className="text-[11px] text-[#8696a0] mt-0.5 truncate">{booking.booking_user_email}</p>
                    </div>
                    <button className="ml-auto p-1.5 text-[#8696a0] hover:text-[#3b4a54] transition-colors rounded-lg hover:bg-[#f0f2f5] shrink-0">
                        <MoreHorizontal size={16} />
                    </button>
                </div>

                {/* Service badge */}
                <div className="mb-4">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#1e40af] bg-[#dbeafe] px-3 py-1.5 rounded-lg">
                        <Video size={12} strokeWidth={2.5} />
                        {booking.service_name}
                    </span>
                </div>

                {/* Meta grid */}
                <div className="grid grid-cols-2 gap-2 mb-4">
                    <div className="flex items-center gap-2 bg-[#f0f2f5] rounded-xl px-3 py-2">
                        <CalendarIcon size={13} className="text-slate-400 shrink-0" />
                        <div>
                            <p className="text-[10px] text-[#8696a0] font-semibold uppercase tracking-wide leading-none mb-0.5">Date</p>
                            <p className="text-[12px] font-bold text-[#111b21] leading-tight">{booking.scheduled_date}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 bg-[#f0f2f5] rounded-xl px-3 py-2">
                        <Clock size={13} className="text-slate-400 shrink-0" />
                        <div>
                            <p className="text-[10px] text-[#8696a0] font-semibold uppercase tracking-wide leading-none mb-0.5">Time</p>
                            <p className="text-[12px] font-bold text-[#111b21] leading-tight">{booking.scheduled_time || 'TBD'}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 bg-[#f0f2f5] rounded-xl px-3 py-2">
                        <Clock size={13} className="text-slate-400 shrink-0" />
                        <div>
                            <p className="text-[10px] text-[#8696a0] font-semibold uppercase tracking-wide leading-none mb-0.5">Duration</p>
                            <p className="text-[12px] font-bold text-[#111b21] leading-tight">{booking.duration} min</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 bg-[#f0f2f5] rounded-xl px-3 py-2">
                        <Banknote size={13} className="text-slate-400 shrink-0" />
                        <div>
                            <p className="text-[10px] text-[#8696a0] font-semibold uppercase tracking-wide leading-none mb-0.5">Amount</p>
                            <p className="text-[12px] font-bold text-[#111b21] leading-tight">
                                ₹{parseFloat(booking.price).toLocaleString('en-IN')}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Birth info */}
                {booking.birth_city && (
                    <div className="flex items-center gap-1.5 text-[11px] text-[#8696a0] font-medium mb-4 flex-wrap">
                        <MapPin size={11} className="shrink-0" />
                        <span>{booking.birth_city}, {booking.birth_country}</span>
                        <span className="text-slate-300">·</span>
                        <span>{booking.birth_date}</span>
                        {booking.birth_time && (
                            <><span className="text-slate-300">·</span><span>{booking.birth_time}</span></>
                        )}
                    </div>
                )}

                {/* Action Buttons */}
                <div className="border-t border-[#f0f2f5] pt-4">
                    {isPending ? (
                        <div className="flex gap-2 flex-wrap">
                            <button
                                onClick={() => {
                                    if (booking.meet_link) window.open(booking.meet_link, '_blank');
                                    else alert('Meeting link not available');
                                }}
                                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-bold bg-[#1d4ed8] text-white hover:bg-[#1e40af] shadow-sm shadow-[#1d4ed8]/20 transition-all"
                            >
                                <Video size={12} strokeWidth={2.5} />
                                Start Session
                            </button>
                            <button
                                onClick={() => onMeetingLink(booking)}
                                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-bold bg-[#e8f4fb] text-[#1565c0] border border-[#d7ecf7] hover:bg-[#d7ecf7] transition-all"
                            >
                                <Link2 size={12} strokeWidth={2.5} />
                                Meeting Link
                            </button>
                            <button
                                onClick={() => onMarkComplete(booking)}
                                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-bold bg-[#dbeafe] text-[#1e40af] border border-[#93c5fd] hover:bg-[#bfdbfe] transition-all"
                            >
                                <CheckCircle2 size={12} strokeWidth={2.5} />
                                Complete
                            </button>
                        </div>
                    ) : (
                        <button
                            onClick={() => onDetails(booking)}
                            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-[12px] font-bold bg-[#f0f2f5] text-[#3b4a54] border border-[#e9edef] hover:border-[#93c5fd] hover:text-[#1e40af] hover:bg-[#dbeafe] transition-all"
                        >
                            View Details <ChevronRight size={14} />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

// StatCard is imported from shared ui

// ── Main Component ────────────────────────────────────────────────────────────
const BookingMeetings = () => {
    const { t } = useLanguage();
    const navigate = useNavigate();
    const [bookingsData, setBookingsData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [modalOpen, setModalOpen] = useState(false);
    const [activeMeetLink, setActiveMeetLink] = useState('');
    const [activeClientName, setActiveClientName] = useState('');

    useEffect(() => { fetchBookings(); }, []);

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

    const handleMarkComplete = async (booking) => {
        try {
            const payload = {
                order_id: booking.topup_order_id,
                user_id: booking.user_id,
                service_type: 'consultancy',
                service_id: booking.service_id,
                astrologer_id: 167,
                status: 'done',
                mode: 'online',
                duration: 90,
            };
            const result = await bookingService.updateBookingStatus(payload);
            if (result.status === 0) { alert('Session marked as completed!'); fetchBookings(); }
            else alert(result.message || 'Failed to update status');
        } catch { alert('Error updating status'); }
    };

    const handleCreateMeetingLink = (booking) => {
        setActiveMeetLink(booking.meet_link || '');
        setActiveClientName(booking.name || 'Client');
        setModalOpen(true);
    };

    const webBookings = bookingsData?.bookings?.web_consultation_bookings || [];

    const totalRevenue = webBookings.reduce((sum, b) => {
        if (b.paid_status === null && !b.donation) return sum;
        return sum + (parseFloat(b.price) || 0);
    }, 0);

    const stats = [
        { label: 'Total Bookings',     value: bookingsData?.summary?.total_bookings || '0',           icon: CalendarIcon, accent: 'blue'   },
        { label: 'Web Consultations',  value: bookingsData?.summary?.total_web_consultations || '0',  icon: Clock,        accent: 'violet' },
        { label: 'Completed Sessions', value: webBookings.filter(b => b.is_completed === 'completed').length.toString(), icon: CheckCircle2, accent: 'brand' },
        { label: 'Total Revenue',      value: `₹${totalRevenue.toLocaleString('en-IN')}`,             icon: CreditCard,   accent: 'amber'  },
    ];

    return (
        <PageWrapper
            title={t('booking.meetingsTitle')}
            subtitle={t('booking.meetingsSubtitle')}
            icon={CalendarIcon}
            contentClass="min-h-0"
        >
        <div className="h-full min-h-0 overflow-y-auto bg-[#f0f2f5] px-4 py-4">
        <div className="max-w-[1400px] mx-auto space-y-4">

            {/* Stats Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {stats.map((s, i) => <StatCard key={i} icon={s.icon} label={s.label} value={s.value} accent={s.accent} />)}
            </div>

            {/* Section Label */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-sm font-bold text-[#111b21]">Recent Schedule</h2>
                    <p className="text-xs text-[#8696a0] mt-0.5">
                        {loading ? '...' : `${webBookings.length} of ${bookingsData?.summary?.total_bookings || 0} bookings`}
                    </p>
                </div>
                {loading && (
                    <div className="flex items-center gap-2 text-xs text-[#8696a0] font-medium">
                        <Loader2 className="animate-spin text-[#1d4ed8]" size={14} /> Refreshing...
                    </div>
                )}
            </div>

            {/* Cards Grid */}
            {loading ? (
                <div className="py-20 flex flex-col items-center gap-3 text-[#8696a0]">
                    <Loader2 className="animate-spin text-[#1d4ed8]" size={36} />
                    <p className="text-sm font-medium">Loading bookings...</p>
                </div>
            ) : error ? (
                <div className="py-16 text-center bg-[#fdecea] rounded-2xl border border-[#f9dddb] text-[#e53935] text-sm font-medium">
                    {error}
                </div>
            ) : webBookings.length === 0 ? (
                <div className="py-20 text-center bg-white rounded-2xl border-2 border-dashed border-[#e9edef]">
                    <CalendarIcon size={36} className="mx-auto mb-3 text-[#8696a0]" />
                    <p className="text-sm font-medium text-[#8696a0]">No bookings found.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {webBookings.map((booking) => (
                        <BookingCard
                            key={booking.booking_id}
                            booking={booking}
                            onMeetingLink={handleCreateMeetingLink}
                            onMarkComplete={handleMarkComplete}
                            onDetails={(b) => navigate('/dashboard/details', { state: { booking: b } })}
                        />
                    ))}
                </div>
            )}

            {/* Meeting Link Modal */}
            <MeetingLinkModal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                meetLink={activeMeetLink}
                clientName={activeClientName}
            />
        </div>
        </div>
        </PageWrapper>
    );
};

export default BookingMeetings;