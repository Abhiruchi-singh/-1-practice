import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Trash2,
} from 'lucide-react';
import { useLanguage } from '../../i18n';
import { useFeedbackPopup } from '../shared/feedbackPopup';
import HolidaysSelectionFloatingBar from './HolidaysSelectionFloatingBar';
import { formatBookingDateLabel, formatBookingMonthLabel } from './bookingLocale';
import slotManagementService, {
  DEFAULT_TENANT_TIMEZONE,
  SCHEDULE_OVERRIDE_TYPES,
  formatTime12,
  isoWeekdayFromCalendarColumn,
  isWeeklyOffDate,
  monthDateRange,
  overrideLocalDate,
  scheduleOverrideNeedsTimes,
  tenantDayOfWeekFromDate,
  toTenantApiTime,
} from '../../services/slotManagementService';

const OVERRIDE_TYPE_OPTIONS = [
  { value: SCHEDULE_OVERRIDE_TYPES.FULL_DAY_CLOSED, labelKey: 'booking.scheduleOverrideFullDayClosed' },
  { value: SCHEDULE_OVERRIDE_TYPES.HALF_DAY_CLOSED, labelKey: 'booking.scheduleOverrideHalfDayClosed' },
  { value: SCHEDULE_OVERRIDE_TYPES.CUSTOM_HOURS, labelKey: 'booking.scheduleOverrideCustomHours' },
];

const TYPE_BADGE_CLASS = {
  [SCHEDULE_OVERRIDE_TYPES.FULL_DAY_CLOSED]: 'bg-rose-50 text-rose-700 border-rose-200',
  [SCHEDULE_OVERRIDE_TYPES.HALF_DAY_CLOSED]: 'bg-amber-50 text-amber-800 border-amber-200',
  [SCHEDULE_OVERRIDE_TYPES.CUSTOM_HOURS]: 'bg-sky-50 text-sky-800 border-sky-200',
};

const WEEKDAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

const WEEKLY_OFF_ZEBRA_CLASS =
  'bg-[repeating-linear-gradient(-45deg,#f8fafc_0,#f8fafc_4px,#e2e8f0_4px,#e2e8f0_8px)]';

/** Distinct calendar cell states — only mark exceptions, not every open day. */
const CELL_STATE = {
  PAST: 'past',
  PAST_WEEKLY_OFF: 'past_weekly_off',
  SPECIAL_OFF: 'special_off',
  SELECTED: 'selected',
  TODAY_OPEN: 'today_open',
  TODAY_WEEKLY_OFF: 'today_weekly_off',
  HIGHLIGHTED: 'highlighted',
  WEEKLY_OFF: 'weekly_off',
  OPEN: 'open',
};

function resolveCalendarCellState({
  dateYmd,
  todayYmd,
  isPast,
  existing,
  isWeeklyOff,
  isSelected,
  isHighlighted,
}) {
  if (existing) return CELL_STATE.SPECIAL_OFF;
  if (isSelected) return CELL_STATE.SELECTED;
  if (isPast && isWeeklyOff) return CELL_STATE.PAST_WEEKLY_OFF;
  if (isPast) return CELL_STATE.PAST;
  if (isWeeklyOff && dateYmd === todayYmd) return CELL_STATE.TODAY_WEEKLY_OFF;
  if (dateYmd === todayYmd) return CELL_STATE.TODAY_OPEN;
  if (isHighlighted) return CELL_STATE.HIGHLIGHTED;
  if (isWeeklyOff) return CELL_STATE.WEEKLY_OFF;
  return CELL_STATE.OPEN;
}

function cellStateClasses(state) {
  const zebra = WEEKLY_OFF_ZEBRA_CLASS;
  switch (state) {
    case CELL_STATE.SPECIAL_OFF:
      return 'border-[#fecdd3] bg-rose-50/90 text-rose-800 cursor-pointer hover:bg-rose-50';
    case CELL_STATE.SELECTED:
      return 'border-[#1d4ed8] bg-[#dbeafe] text-[#1e40af] ring-2 ring-[#93c5fd]';
    case CELL_STATE.PAST_WEEKLY_OFF:
      return `border-transparent text-[#94a3b8] cursor-not-allowed ${zebra} opacity-70`;
    case CELL_STATE.PAST:
      return 'border-transparent bg-[#f8fafc] text-[#cbd5e1] cursor-not-allowed';
    case CELL_STATE.TODAY_WEEKLY_OFF:
      return `border-[#93c5fd] text-slate-600 cursor-not-allowed ring-2 ring-[#93c5fd]/70 ${zebra}`;
    case CELL_STATE.TODAY_OPEN:
      return 'border-[#93c5fd] bg-[#eff6ff] text-[#1e40af] hover:bg-[#dbeafe] ring-1 ring-[#93c5fd]/40';
    case CELL_STATE.HIGHLIGHTED:
      return 'border-[#f59e0b] bg-amber-50 text-[#92400e]';
    case CELL_STATE.WEEKLY_OFF:
      return `border-slate-200/80 text-slate-500 cursor-not-allowed ${zebra}`;
    case CELL_STATE.OPEN:
    default:
      return 'border-[#e9edef] bg-white text-[#3b4a54] hover:border-[#bfdbfe] hover:bg-[#f8fafc]';
  }
}

function toYMD(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function parseYMD(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function addMonths(year, month, delta) {
  const d = new Date(year, month + delta, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}

function upcomingRangeEnd() {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return toYMD(d);
}

function OverrideTypeBadge({ type, t }) {
  const option = OVERRIDE_TYPE_OPTIONS.find((o) => o.value === type);
  const label = option ? t(option.labelKey) : type;
  const className = TYPE_BADGE_CLASS[type] || 'bg-[#f1f5f9] text-[#475569] border-[#e2e8f0]';
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${className}`}>
      {label}
    </span>
  );
}

export default function HolidaysCalendarPanel({
  timezone,
  weeklySchedule = [],
  weeklyOffDayValues = [],
  schedulesLoading = false,
  onChanged,
}) {
  const { t, language } = useLanguage();
  const popup = useFeedbackPopup();
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);
  const todayYmd = useMemo(() => toYMD(today), [today]);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [monthOverrides, setMonthOverrides] = useState([]);
  const [upcomingOverrides, setUpcomingOverrides] = useState([]);
  const [monthLoading, setMonthLoading] = useState(true);
  const [upcomingLoading, setUpcomingLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [selectedDates, setSelectedDates] = useState([]);
  const [highlightedDate, setHighlightedDate] = useState(null);

  const [overrideType, setOverrideType] = useState(SCHEDULE_OVERRIDE_TYPES.FULL_DAY_CLOSED);
  const [label, setLabel] = useState('');
  const [reason, setReason] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('13:00');

  const monthAnchor = useMemo(
    () => `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-01`,
    [viewYear, viewMonth],
  );
  const monthRange = useMemo(() => monthDateRange(monthAnchor), [monthAnchor]);
  const needsTimes = scheduleOverrideNeedsTimes(overrideType);

  const overrideByDate = useMemo(() => {
    const map = {};
    for (const row of monthOverrides) {
      const d = overrideLocalDate(row);
      if (d) map[d] = row;
    }
    return map;
  }, [monthOverrides]);

  const monthLabel = useMemo(
    () => formatBookingMonthLabel(viewYear, viewMonth, language),
    [viewYear, viewMonth, language],
  );

  const formatDateLabel = useCallback(
    (dateYmd) => formatBookingDateLabel(dateYmd, language),
    [language],
  );

  const loadMonthOverrides = useCallback(async () => {
    try {
      setMonthLoading(true);
      const rows = await slotManagementService.fetchScheduleOverrides({
        from: monthRange.from,
        to: monthRange.to,
      });
      setMonthOverrides(rows);
    } catch (e) {
      console.error('Failed to load month overrides', e);
      setMonthOverrides([]);
      popup.error(e.message || t('booking.scheduleOverrideLoadError'));
    } finally {
      setMonthLoading(false);
    }
  }, [monthRange.from, monthRange.to, popup, t]);

  const loadUpcomingOverrides = useCallback(async () => {
    try {
      setUpcomingLoading(true);
      const rows = await slotManagementService.fetchScheduleOverrides({
        from: todayYmd,
        to: upcomingRangeEnd(),
      });
      const sorted = [...rows].sort((a, b) =>
        overrideLocalDate(a).localeCompare(overrideLocalDate(b)),
      );
      setUpcomingOverrides(sorted);
    } catch (e) {
      console.error('Failed to load upcoming overrides', e);
      setUpcomingOverrides([]);
    } finally {
      setUpcomingLoading(false);
    }
  }, [todayYmd]);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadMonthOverrides(), loadUpcomingOverrides()]);
    onChanged?.();
  }, [loadMonthOverrides, loadUpcomingOverrides, onChanged]);

  useEffect(() => {
    loadMonthOverrides();
  }, [loadMonthOverrides]);

  useEffect(() => {
    loadUpcomingOverrides();
  }, [loadUpcomingOverrides]);

  const calendarCells = useMemo(() => {
    const firstDay = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(viewYear, viewMonth, day);
      cells.push({ day, dateYmd: toYMD(date) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const goToToday = () => {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
  };

  const goPrevMonth = () => {
    const next = addMonths(viewYear, viewMonth, -1);
    setViewYear(next.year);
    setViewMonth(next.month);
  };

  const goNextMonth = () => {
    const next = addMonths(viewYear, viewMonth, 1);
    setViewYear(next.year);
    setViewMonth(next.month);
  };

  const isPastDate = (dateYmd) => dateYmd < todayYmd;

  const toggleDate = (dateYmd) => {
    if (isPastDate(dateYmd) || overrideByDate[dateYmd] || isWeeklyOffDate(dateYmd, weeklyOffDayValues)) {
      return;
    }
    setSelectedDates((prev) =>
      prev.includes(dateYmd) ? prev.filter((d) => d !== dateYmd) : [...prev, dateYmd].sort(),
    );
  };

  const clearSelection = () => setSelectedDates([]);

  const focusUpcomingDate = (row) => {
    const dateYmd = overrideLocalDate(row);
    setHighlightedDate(dateYmd);
    const d = parseYMD(dateYmd);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (selectedDates.length === 0) {
      popup.error(t('booking.holidaysSelectDates'));
      return;
    }
    if (!label.trim()) {
      popup.error(t('booking.scheduleOverrideLabelRequired'));
      return;
    }

    const basePayload = {
      override_type: overrideType,
      label: label.trim(),
      reason: reason.trim() || label.trim(),
      timezone: timezone || DEFAULT_TENANT_TIMEZONE,
    };

    if (needsTimes) {
      if (!startTime || !endTime) {
        popup.error(t('booking.scheduleOverrideTimesRequired'));
        return;
      }
      basePayload.start_time = toTenantApiTime(startTime);
      basePayload.end_time = toTenantApiTime(endTime);
    }

    try {
      setSaving(true);
      if (selectedDates.length === 1) {
        await slotManagementService.createScheduleOverride({
          ...basePayload,
          override_date: selectedDates[0],
        });
      } else {
        await slotManagementService.createBulkScheduleOverrides({
          ...basePayload,
          dates: selectedDates,
        });
      }
      popup.success(
        selectedDates.length === 1
          ? t('booking.scheduleOverrideSaved')
          : `${t('booking.scheduleOverrideBulkSaved')} (${selectedDates.length})`,
      );
      setSelectedDates([]);
      setLabel('');
      setReason('');
      await refreshAll();
    } catch (err) {
      console.error('Failed to save holiday', err);
      popup.error(err.message || t('booking.scheduleOverrideSaveError'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row) => {
    if (!row?.id) return;
    try {
      setDeletingId(row.id);
      await slotManagementService.deleteScheduleOverride(row.id);
      popup.success(t('booking.scheduleOverrideDeleted'));
      setSelectedDates((prev) => prev.filter((d) => d !== overrideLocalDate(row)));
      await refreshAll();
    } catch (err) {
      console.error('Failed to delete holiday', err);
      popup.error(err.message || t('booking.scheduleOverrideDeleteError'));
    } finally {
      setDeletingId(null);
    }
  };

  const weeklyOffDaySet = useMemo(() => new Set(weeklyOffDayValues), [weeklyOffDayValues]);

  const weekdayNameByIso = useMemo(() => {
    const map = {};
    weeklySchedule.forEach((day) => {
      map[day.value] = t(day.labelKey);
    });
    return map;
  }, [weeklySchedule, t]);

  const hasSelection = selectedDates.length > 0;

  return (
    <div className="flex flex-col lg:flex-row gap-3 min-h-0 flex-1">
      {/* Left: calendar + hint */}
      <div className={`flex-1 min-w-0 flex flex-col gap-3 ${hasSelection ? 'pb-14' : ''}`}>
        <div className="rounded-xl border border-[#e9edef] bg-white overflow-hidden shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
          <div className="px-3 py-2.5 border-b border-[#e9edef] bg-[#f8fafc] flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={goPrevMonth}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#eff6ff] text-[#64748b] hover:text-[#1d4ed8]"
                aria-label={t('booking.calPrevMonth')}
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-[13px] font-bold text-[#111b21] min-w-[140px] text-center">
                {monthLabel}
              </span>
              <button
                type="button"
                onClick={goNextMonth}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#eff6ff] text-[#64748b] hover:text-[#1d4ed8]"
                aria-label={t('booking.calNextMonth')}
              >
                <ChevronRight size={16} />
              </button>
            </div>
            <button
              type="button"
              onClick={goToToday}
              className="h-8 px-2.5 rounded-lg text-[11px] font-bold text-[#1d4ed8] bg-[#eff6ff] border border-[#bfdbfe] hover:bg-[#dbeafe]"
            >
              {t('booking.today')}
            </button>
          </div>

          <div className="p-3 relative">
            {monthLoading || schedulesLoading ? (
              <div className="absolute inset-0 bg-white/60 flex items-center justify-center z-10 rounded-b-xl">
                <Loader2 size={22} className="animate-spin text-[#1d4ed8]" />
              </div>
            ) : null}

            <div className="grid grid-cols-7 gap-1 mb-1">
              {WEEKDAY_KEYS.map((key, colIdx) => {
                const isoDay = isoWeekdayFromCalendarColumn(colIdx);
                const isOffColumn = weeklyOffDaySet.has(isoDay);
                return (
                  <div
                    key={key}
                    className={`text-center py-1 rounded-md ${
                      isOffColumn
                        ? `border border-slate-200/70 ${WEEKLY_OFF_ZEBRA_CLASS}`
                        : ''
                    }`}
                  >
                    <span
                      className={`block text-[10px] font-bold ${
                        isOffColumn ? 'text-slate-500' : 'text-[#8696a0]'
                      }`}
                    >
                      {t(`booking.calWeekday${key}`)}
                    </span>
                    {isOffColumn ? (
                      <span className="block text-[8px] font-semibold text-slate-400 leading-tight mt-0.5">
                        {t('booking.holidaysColumnWeeklyOff')}
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarCells.map((cell, idx) => {
                if (!cell) {
                  return <div key={`blank-${idx}`} className="aspect-square" />;
                }

                const { day, dateYmd } = cell;
                const isoDay = tenantDayOfWeekFromDate(dateYmd);
                const isPast = isPastDate(dateYmd);
                const isToday = dateYmd === todayYmd;
                const existing = overrideByDate[dateYmd];
                const isWeeklyOff = isWeeklyOffDate(dateYmd, weeklyOffDayValues);
                const isSelected = selectedDates.includes(dateYmd);
                const isHighlighted = highlightedDate === dateYmd;
                const canSelect = !isPast && !existing && !isWeeklyOff;

                const cellState = resolveCalendarCellState({
                  dateYmd,
                  todayYmd,
                  isPast,
                  existing,
                  isWeeklyOff,
                  isSelected,
                  isHighlighted,
                });

                const weekdayName = weekdayNameByIso[isoDay] || '';
                const cellHolidayText = existing
                  ? (existing.reason?.trim() || existing.label?.trim() || '')
                  : '';
                const cellTitle = existing
                  ? `${cellHolidayText || t('booking.holidaysAlreadyMarked')} · ${formatDateLabel(dateYmd)}`
                  : isWeeklyOff
                    ? t('booking.holidaysWeeklyOffTooltip').replace('{day}', weekdayName)
                    : isPast
                      ? t('booking.holidaysPastDate')
                      : t('booking.holidaysOpenDayTooltip').replace('{day}', weekdayName);

                const showWeeklyOffLabel = isWeeklyOff && !existing && cellState !== CELL_STATE.SELECTED;
                const showSpecialOffDot = Boolean(existing);
                const showCheckbox = canSelect;

                return (
                  <button
                    key={dateYmd}
                    type="button"
                    disabled={!canSelect && !existing}
                    onClick={() => {
                      if (existing) {
                        focusUpcomingDate(existing);
                        return;
                      }
                      toggleDate(dateYmd);
                    }}
                    className={`relative aspect-square rounded-lg border flex flex-col items-center justify-center gap-0.5 p-0.5 transition-all text-left overflow-hidden ${cellStateClasses(cellState)}`}
                    title={cellTitle}
                    aria-label={cellTitle}
                  >
                    <span
                      className={`relative text-[12px] font-bold leading-none ${
                        isToday ? 'text-[#1d4ed8]' : ''
                      }`}
                    >
                      {day}
                    </span>

                    {showCheckbox ? (
                      <span
                        className={`relative w-3.5 h-3.5 rounded border flex items-center justify-center ${
                          isSelected
                            ? 'bg-[#1d4ed8] border-[#1d4ed8]'
                            : 'bg-white border-[#cbd5e1]'
                        }`}
                        aria-hidden
                      >
                        {isSelected ? (
                          <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                            <path
                              d="M1 4L3.5 6.5L9 1"
                              stroke="white"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        ) : null}
                      </span>
                    ) : showSpecialOffDot ? (
                      <span
                        className="relative w-full text-[7px] font-semibold text-rose-600 leading-tight text-center line-clamp-2 px-0.5 break-words"
                        title={cellHolidayText || undefined}
                      >
                        {cellHolidayText || '•'}
                      </span>
                    ) : showWeeklyOffLabel ? (
                      <span className="relative text-[7px] font-bold text-slate-500 leading-tight text-center px-0.5">
                        {t('booking.holidaysWeeklyOffShort')}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 mt-3 pt-2 border-t border-[#e9edef] text-[10px] text-[#667781]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded border-2 border-[#93c5fd] bg-[#eff6ff]" />
                {t('booking.holidaysLegendToday')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#dbeafe] border border-[#1d4ed8]" />
                {t('booking.holidaysLegendSelected')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-rose-50 border border-[#fecdd3]" />
                {t('booking.holidaysLegendMarked')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={`w-3 h-3 rounded border border-slate-200 relative overflow-hidden ${WEEKLY_OFF_ZEBRA_CLASS}`}
                />
                {t('booking.holidaysLegendWeeklyOff')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-white border border-[#e9edef]" />
                {t('booking.holidaysLegendOpen')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#f8fafc] text-[#cbd5e1]" />
                {t('booking.holidaysLegendPast')}
              </span>
            </div>
          </div>
        </div>

        {!hasSelection ? (
          <div className="rounded-xl border border-dashed border-[#cbd5e1] bg-white/80 px-3 py-3 shadow-[0_1px_4px_rgba(0,0,0,0.02)]">
            <p className="text-[11px] text-[#8696a0]">{t('booking.holidaysSelectHint')}</p>
          </div>
        ) : null}
      </div>

      {/* Right: upcoming closures */}
      <aside className="w-full lg:w-[300px] shrink-0 flex flex-col min-h-0">
        <div className="rounded-xl border border-[#e9edef] bg-white flex flex-col min-h-0 flex-1 overflow-hidden shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
          <div className="px-3 py-2.5 border-b border-[#e9edef] bg-[#f8fafc]">
            <p className="text-[13px] font-bold text-[#111b21]">{t('booking.holidaysUpcomingTitle')}</p>
            <p className="text-[10px] text-[#667781] mt-0.5">{t('booking.holidaysUpcomingSubtitle')}</p>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar p-2 min-h-[200px] lg:min-h-0">
            {upcomingLoading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-[#667781]">
                <Loader2 size={18} className="animate-spin text-[#1d4ed8]" />
                <span className="text-[12px]">{t('booking.scheduleOverrideLoading')}</span>
              </div>
            ) : upcomingOverrides.length === 0 ? (
              <p className="text-[11px] text-[#8696a0] text-center py-8 px-2">
                {t('booking.holidaysUpcomingEmpty')}
              </p>
            ) : (
              <ul className="space-y-1.5">
                {upcomingOverrides.map((row) => {
                  const dateYmd = overrideLocalDate(row);
                  const start = row.start_time ? String(row.start_time).slice(0, 5) : '';
                  const end = row.end_time ? String(row.end_time).slice(0, 5) : '';
                  const isToday = dateYmd === todayYmd;
                  const active = highlightedDate === dateYmd;

                  return (
                    <li key={row.id}>
                      <div
                        className={`rounded-lg border px-2.5 py-2 transition-colors ${
                          active
                            ? 'border-[#93c5fd] bg-[#eff6ff]'
                            : 'border-[#e9edef] bg-[#fafbfc] hover:border-[#cbd5e1]'
                        }`}
                      >
                        <div className="flex items-start gap-1">
                          <button
                            type="button"
                            onClick={() => focusUpcomingDate(row)}
                            className="flex-1 min-w-0 text-left"
                          >
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="text-[12px] font-semibold text-[#111b21] truncate">
                                {row.label || dateYmd}
                              </p>
                              {isToday ? (
                                <span className="text-[9px] font-bold uppercase text-[#1d4ed8] bg-[#dbeafe] px-1.5 py-0.5 rounded">
                                  {t('booking.today')}
                                </span>
                              ) : null}
                              <OverrideTypeBadge type={row.override_type} t={t} />
                            </div>
                            <p className="text-[10px] text-[#667781] mt-0.5">
                              {formatDateLabel(dateYmd)}
                              {start && end ? ` · ${formatTime12(start)}–${formatTime12(end)}` : ''}
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(row)}
                            disabled={deletingId === row.id}
                            title={t('booking.scheduleOverrideDelete')}
                            aria-label={t('booking.scheduleOverrideDelete')}
                            className="shrink-0 w-7 h-7 rounded-md flex items-center justify-center text-[#94a3b8] hover:text-rose-600 hover:bg-rose-50 disabled:opacity-50 transition-colors"
                          >
                            {deletingId === row.id ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : (
                              <Trash2 size={12} strokeWidth={2.2} />
                            )}
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </aside>

      <HolidaysSelectionFloatingBar
        visible={hasSelection}
        selectedDates={selectedDates}
        formatDateLabel={formatDateLabel}
        overrideType={overrideType}
        onOverrideTypeChange={setOverrideType}
        label={label}
        onLabelChange={setLabel}
        reason={reason}
        onReasonChange={setReason}
        startTime={startTime}
        onStartTimeChange={setStartTime}
        endTime={endTime}
        onEndTimeChange={setEndTime}
        needsTimes={needsTimes}
        saving={saving}
        onSubmit={handleSave}
        onClearSelection={clearSelection}
      />
    </div>
  );
}
