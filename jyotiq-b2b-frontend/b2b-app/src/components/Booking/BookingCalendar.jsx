import React, { useState, useEffect, useMemo } from 'react';
import PageWrapper, { ActionBtn } from '../Layout/PageWrapper';
import {
  ChevronLeft,
  ChevronRight,
  Video,
  Clock,
  CalendarDays,
  Loader2,
  Link2,
  Calendar as CalendarIcon,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import bookingService from '../../services/bookingService';
import { useLanguage } from '../../i18n';

/* ─── Palette & helpers ──────────────────────────────────────────────────── */
const AVATAR_PALETTE = [
  'bg-[#e8f4fb] text-[#1565c0]',
  'bg-[#f3e8ff] text-[#7c3aed]',
  'bg-[#dbeafe] text-[#1e40af]',
  'bg-orange-50 text-orange-600',
  'bg-pink-50 text-pink-600',
  'bg-sky-50 text-sky-700',
  'bg-[#fef3c7] text-[#b45309]',
  'bg-[#e0f2fe] text-[#0369a1]',
];
const avatarColor = (id) =>
  AVATAR_PALETTE[(String(id).charCodeAt(0) || 0) % AVATAR_PALETTE.length];

const getBookingStatus = (booking) => {
  if (booking.paid_status === null && !booking.donation)
    return { key: 'incomplete', label: 'Incomplete', textCls: 'text-[#e53935]', bgCls: 'bg-[#fdecea]', borderCls: 'border-l-[#e53935]' };
  if (booking.is_completed === 'completed')
    return { key: 'completed', label: 'Completed', textCls: 'text-[#1565c0]', bgCls: 'bg-[#e8f4fb]', borderCls: 'border-l-[#53bdeb]' };
  return { key: 'active', label: 'Active', textCls: 'text-[#1e40af]', bgCls: 'bg-[#dbeafe]', borderCls: 'border-l-[#1e40af]' };
};

const to12H = (timeStr) => {
  if (!timeStr) return '—';
  const [h24, min] = timeStr.trim().split(':');
  let h = parseInt(h24);
  const m = min || '00';
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m} ${ampm}`;
};

const TIMES = [
  '09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
  '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM',
  '05:00 PM', '06:00 PM',
];
const ROW_H = 72;

/* ─── Mini Calendar ──────────────────────────────────────────────────────── */
const MiniCalendar = ({ focusDate, webBookings, onDateSelect }) => {
  const [viewYear, setViewYear] = useState(focusDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(focusDate.getMonth());

  useEffect(() => {
    setViewYear(focusDate.getFullYear());
    setViewMonth(focusDate.getMonth());
  }, [focusDate.getFullYear(), focusDate.getMonth()]);

  const firstDay = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const today = new Date();

  const hasBooking = (date) =>
    webBookings.some((b) => {
      const bd = new Date(b.scheduled_date);
      return bd.getDate() === date && bd.getMonth() === viewMonth && bd.getFullYear() === viewYear;
    });

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let i = 1; i <= daysInMonth; i++) cells.push(i);

  const monthLabel = new Date(viewYear, viewMonth).toLocaleDateString('en-US', {
    month: 'long', year: 'numeric',
  });

  const prevMonth = () => {
    if (viewMonth === 0) { setViewYear((y) => y - 1); setViewMonth(11); }
    else setViewMonth((m) => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewYear((y) => y + 1); setViewMonth(0); }
    else setViewMonth((m) => m + 1);
  };

  return (
    <div className="p-4 border-b border-[#e9edef]">
      {/* Month navigation */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-[12px] font-semibold text-[#111b21]">{monthLabel}</span>
        <div className="flex gap-1">
          <button
            onClick={prevMonth}
            className="w-6 h-6 flex items-center justify-center hover:bg-[#dbeafe] rounded-md text-[#8696a0] hover:text-[#1e40af] transition-colors"
          >
            <ChevronLeft size={12} />
          </button>
          <button
            onClick={nextMonth}
            className="w-6 h-6 flex items-center justify-center hover:bg-[#dbeafe] rounded-md text-[#8696a0] hover:text-[#1e40af] transition-colors"
          >
            <ChevronRight size={12} />
          </button>
        </div>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 text-center mb-1">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <span key={i} className="text-[9px] font-black text-[#8696a0] uppercase tracking-wide">
            {d}
          </span>
        ))}
      </div>

      {/* Day cells */}
      <div className="grid grid-cols-7 gap-y-0.5">
        {cells.map((date, i) => {
          if (!date) return <div key={`b-${i}`} />;
          const isFocus =
            date === focusDate.getDate() &&
            viewMonth === focusDate.getMonth() &&
            viewYear === focusDate.getFullYear();
          const isToday =
            date === today.getDate() &&
            viewMonth === today.getMonth() &&
            viewYear === today.getFullYear();
          const booked = hasBooking(date);

          return (
            <div key={i} className="flex flex-col items-center py-0.5">
              <button
                onClick={() => onDateSelect(new Date(viewYear, viewMonth, date))}
                className={`w-7 h-7 flex items-center justify-center rounded-full text-[11px] font-medium transition-all ${
                  isFocus
                    ? 'bg-[#1e40af] text-white shadow-sm'
                    : isToday
                    ? 'bg-[#dbeafe] text-[#1e40af] font-bold'
                    : 'text-[#3b4a54] hover:bg-[#f0f2f5]'
                }`}
              >
                {date}
              </button>
              {booked && (
                <div
                  className={`w-1 h-1 rounded-full mt-px ${isFocus ? 'bg-white/70' : 'bg-[#1e40af]'}`}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ─── Session List Item (left panel) ─────────────────────────────────────── */
const SessionItem = ({ booking, isSelected, onClick }) => {
  const status = getBookingStatus(booking);
  return (
    <div
      onClick={onClick}
      className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors border-b border-[#e9edef] last:border-0 ${
        isSelected ? 'bg-[#f0f2f5]' : 'hover:bg-[#f7f8fa]'
      }`}
    >
      <div
        className={`w-10 h-10 rounded-full flex items-center justify-center text-[12px] font-bold shrink-0 ${avatarColor(
          booking.booking_id
        )}`}
      >
        {booking.name?.charAt(0)?.toUpperCase() || '?'}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-1 mb-0.5">
          <p className="text-[13px] font-semibold text-[#111b21] truncate leading-tight">
            {booking.name}
          </p>
          <span className="text-[10px] text-[#8696a0] shrink-0 tabular-nums">
            {booking.scheduled_time ? to12H(booking.scheduled_time) : '—'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-1">
          <p className="text-[11px] text-[#667781] truncate leading-tight">
            {booking.service_name}
          </p>
          <span
            className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ${status.bgCls} ${status.textCls}`}
          >
            {status.label}
          </span>
        </div>
      </div>
    </div>
  );
};

/* ─── Main Component ─────────────────────────────────────────────────────── */
const BookingCalendar = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [bookingsData, setBookingsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  /* ── week math ── */
  const getWeekMonday = (date) => {
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(date);
    monday.setDate(diff);
    monday.setHours(0, 0, 0, 0);
    return monday;
  };

  const handlePrevWeek = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() - 7);
    setCurrentDate(d);
  };
  const handleNextWeek = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() + 7);
    setCurrentDate(d);
  };
  const handleToday = () => setCurrentDate(new Date());

  /* ── fetch ── */
  useEffect(() => {
    const fetchBookings = async () => {
      try {
        setLoading(true);
        const monday = getWeekMonday(currentDate);
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);
        const data = await bookingService.fetchAppointments({
          start_date: monday.toISOString().split('T')[0],
          end_date: sunday.toISOString().split('T')[0],
        });
        if (data.status === 0) setBookingsData(data.data);
        else setError(data.message || 'Failed to fetch bookings');
      } catch {
        setError('An error occurred while fetching bookings');
      } finally {
        setLoading(false);
      }
    };
    fetchBookings();
  }, [currentDate, refreshKey]);

  /* ── derive week days + header string ── */
  const { days, dateRangeStr } = useMemo(() => {
    const monday = getWeekMonday(currentDate);
    const daysList = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return {
        name: d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase().slice(0, 3),
        date: d.getDate().toString().padStart(2, '0'),
        isToday: d.toDateString() === new Date().toDateString(),
        isFocus: d.toDateString() === currentDate.toDateString(),
        fullDate: d,
      };
    });
    const sunday = daysList[6].fullDate;
    const rangeStr =
      monday.getMonth() === sunday.getMonth()
        ? `${monday.toLocaleDateString('en-US', { month: 'long' })} ${monday.getDate()} – ${sunday.getDate()}, ${monday.getFullYear()}`
        : `${monday.toLocaleDateString('en-US', { month: 'short' })} ${monday.getDate()} – ${sunday.toLocaleDateString('en-US', { month: 'short' })} ${sunday.getDate()}, ${monday.getFullYear()}`;
    return { days: daysList, dateRangeStr: rangeStr };
  }, [currentDate]);

  const webBookings = bookingsData?.bookings?.web_consultation_bookings || [];

  /* ── build calendar events ── */
  const events = useMemo(() => {
    const occupancy = {};
    days.forEach((d) => { occupancy[d.name] = []; });

    return webBookings.flatMap((b) => {
      const bookingDate = new Date(b.scheduled_date);
      const dayMatch = days.find((d) => d.fullDate.toDateString() === bookingDate.toDateString());
      if (!dayMatch) return [];

      const col = dayMatch.name;
      let startHour = 9;
      if (b.scheduled_time?.trim()) {
        const parts = b.scheduled_time.split(/[-:]/);
        startHour = parseInt(parts[0]) || 9;
      }

      // find next free slot
      let found = false;
      let h = startHour;
      while (h <= 17) { if (!occupancy[col].includes(h)) { found = true; break; } h++; }
      if (!found) {
        h = 9;
        while (h < startHour) { if (!occupancy[col].includes(h)) { found = true; break; } h++; }
      }
      if (!found) return [];

      occupancy[col].push(h);
      return [{ day: col, startHour: h, title: b.service_name, subtitle: b.name, meetLink: b.meet_link, status: getBookingStatus(b), originalData: b }];
    });
  }, [webBookings, days]);

  /* ── filtered session list ── */
  const filteredSessions = useMemo(() => {
    if (!searchQuery.trim()) return webBookings;
    const q = searchQuery.toLowerCase();
    return webBookings.filter(
      (b) => b.name?.toLowerCase().includes(q) || b.service_name?.toLowerCase().includes(q)
    );
  }, [webBookings, searchQuery]);

  const astrologerName = bookingsData?.astrologer_info?.name;

  /* ──────────────────────────────────────────────────────────────────────── */
  return (
    <PageWrapper
      title={astrologerName ? `${astrologerName} · ${t('booking.calendarTitle')}` : t('booking.calendarTitle')}
      subtitle={t('booking.calendarSubtitle')}
      icon={CalendarDays}
      searchQuery={searchQuery}
      onSearchChange={(v) => setSearchQuery(v)}
      searchPlaceholder={t('booking.searchPlaceholder')}
      headerRight={
        <>
          <span className="hidden lg:inline-flex items-center h-[36px] px-3 rounded-lg bg-[rgba(11,20,26,0.06)] text-[12px] font-semibold text-[#3b4a54] shrink-0 whitespace-nowrap">
            {dateRangeStr}
          </span>

          <div className="flex items-center gap-0.5 shrink-0">
            <ActionBtn onClick={handlePrevWeek} title="Previous week">
              <ChevronLeft size={17} />
            </ActionBtn>
            <button
              onClick={handleToday}
              className="h-9 px-3 rounded-full text-[12px] font-semibold text-[#54656f] hover:bg-[rgba(11,20,26,0.06)] active:bg-[rgba(11,20,26,0.12)] transition-colors shrink-0"
              title="Jump to today"
            >
              Today
            </button>
            <ActionBtn onClick={handleNextWeek} title="Next week">
              <ChevronRight size={17} />
            </ActionBtn>
          </div>
        </>
      }
    >
      <div className="flex flex-1 overflow-hidden" style={{ background: '#f0f2f5' }}>
      {/* ══ LEFT PANEL ══════════════════════════════════════════════════════ */}
      <div className="w-[300px] bg-white border-r border-[#e9edef] flex flex-col shrink-0 z-10 shadow-[1px_0_4px_rgba(0,0,0,0.06)]">

        {/* Mini calendar */}
        <MiniCalendar
          focusDate={currentDate}
          webBookings={webBookings}
          onDateSelect={(date) => setCurrentDate(date)}
        />

        {/* Session list */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-2">
              <Loader2 size={20} className="animate-spin text-[#1e40af]" />
              <p className="text-[10px] font-medium text-[#8696a0]">Loading…</p>
            </div>
          ) : filteredSessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center gap-2">
              <CalendarIcon size={32} className="text-[#e9edef]" strokeWidth={1} />
              <p className="text-[10px] font-bold text-[#8696a0] uppercase tracking-widest">No sessions</p>
              <p className="text-[9px] text-[#8696a0] font-medium">
                {searchQuery ? 'Try a different search' : 'This week is clear'}
              </p>
            </div>
          ) : (
            filteredSessions.map((booking) => (
              <SessionItem
                key={booking.booking_id}
                booking={booking}
                isSelected={selectedBooking?.booking_id === booking.booking_id}
                onClick={() => {
                  setSelectedBooking(booking);
                  navigate('/dashboard/details', { state: { booking } });
                }}
              />
            ))
          )}
        </div>
      </div>

      {/* ══ MAIN CALENDAR AREA ══════════════════════════════════════════════ */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* ── Calendar day-name header ── */}
        <div className="shrink-0 bg-white border-b border-[#e9edef]">
          <div className="flex">
            <div className="w-16 shrink-0 border-r border-[#e9edef] bg-[#f7f8fa]/40" />
            {days.map((day) => (
              <div
                key={day.name}
                onClick={() => setCurrentDate(day.fullDate)}
                className={`flex-1 py-2.5 border-r border-[#e9edef] last:border-0 flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
                  day.isToday ? 'bg-[#dbeafe]/40 hover:bg-[#dbeafe]/60' : 'hover:bg-[#f7f8fa]'
                }`}
              >
                <span
                  className={`text-[9px] font-black tracking-widest uppercase ${
                    day.isToday ? 'text-[#1e40af]' : 'text-[#8696a0]'
                  }`}
                >
                  {day.name}
                </span>
                <div
                  className={`w-7 h-7 flex items-center justify-center rounded-full text-[13px] font-bold transition-all ${
                    day.isToday
                      ? 'bg-[#1e40af] text-white shadow-sm'
                      : day.isFocus
                      ? 'bg-[#f0f2f5] text-[#111b21]'
                      : 'text-[#111b21] hover:bg-[#f0f2f5]'
                  }`}
                >
                  {day.date}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Calendar body ── */}
        <div
          className="flex-1 overflow-y-auto custom-scrollbar"
          style={{ background: '#f0f2f5' }}
        >
          {loading ? (
            <div className="flex flex-col items-center justify-center h-full gap-3">
              <div className="w-12 h-12 bg-white/70 rounded-2xl flex items-center justify-center shadow-sm border border-white/60">
                <Loader2 size={22} className="animate-spin text-[#1e40af]" />
              </div>
              <p className="text-[11px] font-semibold text-[#667781]">Loading sessions…</p>
            </div>
          ) : error ? (
            <div className="flex items-center justify-center h-full">
              <div className="bg-white/60 rounded-2xl px-6 py-4 border border-[#e9edef] shadow-sm">
                <p className="text-[12px] text-[#e53935] font-medium">{error}</p>
              </div>
            </div>
          ) : (
            <div className="flex" style={{ minHeight: `${TIMES.length * ROW_H}px` }}>

              {/* Time axis */}
              <div className="w-16 shrink-0 border-r border-[#e9edef]/50 bg-white/20">
                {TIMES.map((time) => (
                  <div
                    key={time}
                    className="flex items-start justify-center pt-1.5 text-[9px] font-bold text-[#8696a0]"
                    style={{ height: `${ROW_H}px` }}
                  >
                    {time}
                  </div>
                ))}
              </div>

              {/* Day columns */}
              {days.map((day) => {
                const dayEvents = events.filter((e) => e.day === day.name);
                return (
                  <div
                    key={day.name}
                    className="flex-1 border-r border-slate-200/40 last:border-0 relative min-w-0"
                  >
                    {/* Hour row dividers */}
                    {TIMES.map((_, i) => (
                      <div
                        key={i}
                        className={`border-b border-slate-200/30 transition-colors ${
                          day.isToday ? 'bg-[#dbeafe]/8' : 'bg-white/12'
                        }`}
                        style={{ height: `${ROW_H}px` }}
                      />
                    ))}

                    {/* Empty state */}
                    {dayEvents.length === 0 && (
                      <div className="absolute inset-0 pointer-events-none">
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,rgba(255,255,255,0.32)_0%,rgba(255,255,255,0.08)_52%,transparent_100%)]" />
                        <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 rounded-2xl border border-white/65 bg-white/40 backdrop-blur-[2px] px-3 py-2.5 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.45)] flex items-center justify-center gap-2">
                          <span className="h-1.5 w-1.5 rounded-full bg-blue-400/90 shadow-[0_0_0_3px_rgba(59,130,246,0.2)]" />
                          <span className="text-[9px] font-medium tracking-[0.12em] text-slate-500 uppercase">
                            {day.fullDate < new Date(new Date().setHours(0, 0, 0, 0))
                              ? 'No Session'
                              : 'Available Slot'}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Event cards */}
                    {dayEvents.map((event, idx) => {
                      const top = (event.startHour - 9) * ROW_H;
                      return (
                        <div
                          key={idx}
                          onClick={() =>
                            navigate('/dashboard/details', { state: { booking: event.originalData } })
                          }
                          className="absolute cursor-pointer group"
                          style={{
                            top: `${top + 3}px`,
                            height: `${ROW_H - 6}px`,
                            left: '5px',
                            right: '5px',
                          }}
                        >
                          <div
                            className={`h-full rounded-xl border-l-[3px] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.10)] group-hover:shadow-[0_6px_18px_rgba(0,0,0,0.16)] group-hover:scale-[1.015] transition-all duration-200 overflow-hidden ${event.status.borderCls}`}
                          >
                            <div className="h-full flex flex-col justify-between px-2.5 py-2">
                              {/* Title + client name */}
                              <div>
                                <p className="text-[10.5px] font-bold text-[#111b21] leading-tight line-clamp-2">
                                  {event.title}
                                </p>
                                <p className="text-[9.5px] text-[#667781] font-medium mt-0.5 truncate">
                                  {event.subtitle}
                                </p>
                              </div>

                              {/* Footer row */}
                              <div className="flex items-center justify-between">
                                <div
                                  className={`flex items-center gap-1 ${event.status.textCls}`}
                                >
                                  <Video size={9} />
                                  <span className="text-[8px] font-black uppercase tracking-wider">
                                    Online
                                  </span>
                                </div>
                                {event.meetLink && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      navigator.clipboard.writeText(event.meetLink);
                                    }}
                                    title="Copy meeting link"
                                    className="p-1 rounded-md hover:bg-[#f0f2f5] text-[#8696a0] hover:text-[#3b4a54] transition-colors"
                                  >
                                    <Link2 size={10} />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      </div>
    </PageWrapper>
  );
};

export default BookingCalendar;
