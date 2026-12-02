import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, CalendarOff, ChevronLeft, ChevronRight, Loader2, Moon, Sun, Sunset, Trash2 } from 'lucide-react';
import { Modal, Button, TimePicker } from '../ui';
import { useLanguage } from '../../i18n';
import { useFeedbackPopup } from '../shared/feedbackPopup';
import slotManagementService, {
  overrideLocalDate,
  TENANT_SESSIONS,
  groupAbsentOverridesByDate,
  buildFullDayAbsentOverridePayload,
  buildSessionBusyOverridePayload,
  resolveSessionWindow,
  isStaffUnavailabilityOverride,
  getOverrideSession,
  isAbsentOverride,
  formatTime12,
  parseTimeToMinutes,
  DEFAULT_SLOT_CONFIG,
} from '../../services/slotManagementService';
import { formatBookingDateLabel, formatBookingMonthLabel } from './bookingLocale';

const DEFAULT_STAFF_COLOR = '#4F98A3';
const WEEKDAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const UNAVAILABILITY_MODES = {
  FULL_DAY: 'full_day',
  SHIFT: 'shift',
};

const SHIFT_META = {
  MORNING: { labelKey: 'booking.morning', icon: Sun },
  AFTERNOON: { labelKey: 'booking.afternoon', icon: Sunset },
  EVENING: { labelKey: 'booking.evening', icon: Moon },
};

const SHIFT_TIME_FIELD_CLASS =
  'h-9 w-full pl-2 pr-1.5 rounded-lg border border-[#e2e8f0] bg-white text-[11px] font-semibold leading-none text-[#111b21] shadow-[inset_0_1px_2px_rgba(15,23,42,0.03)] hover:border-[#cbd5e1] focus:outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/10 disabled:opacity-50';

function buildDefaultShiftDrafts() {
  return {
    MORNING: {
      enabled: false,
      start: DEFAULT_SLOT_CONFIG.morning_start,
      end: DEFAULT_SLOT_CONFIG.morning_end,
    },
    AFTERNOON: {
      enabled: false,
      start: DEFAULT_SLOT_CONFIG.afternoon_start,
      end: DEFAULT_SLOT_CONFIG.afternoon_end,
    },
    EVENING: {
      enabled: false,
      start: DEFAULT_SLOT_CONFIG.evening_start,
      end: DEFAULT_SLOT_CONFIG.evening_end,
    },
  };
}

function getEnabledShifts(shiftDrafts) {
  return TENANT_SESSIONS.filter((session) => shiftDrafts[session]?.enabled);
}

function validateShiftDraft(draft, label, t) {
  if (!draft?.enabled) return '';
  if (!draft.start || !draft.end) {
    return t('booking.workingHoursInvalidTimes').replace('{label}', label);
  }
  const startM = parseTimeToMinutes(draft.start);
  const endM = parseTimeToMinutes(draft.end);
  if (Number.isNaN(startM) || Number.isNaN(endM)) {
    return t('booking.workingHoursInvalidTimes').replace('{label}', label);
  }
  if (endM <= startM) {
    return t('booking.workingHoursStartBeforeEnd').replace('{label}', label);
  }
  return '';
}

function toYMD(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function addMonths(year, month, delta) {
  const d = new Date(year, month + delta, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}

function getAbsentOverrides(overrides) {
  return (overrides || []).filter((row) => isStaffUnavailabilityOverride(row));
}

function shiftLabel(session, t) {
  const key = SHIFT_META[session]?.labelKey;
  return key ? t(key) : session;
}

function formatOverrideListLabel(row, formatDateLabel, t) {
  const dateYmd = overrideLocalDate(row);
  const dateLabel = formatDateLabel(dateYmd);
  const session = getOverrideSession(row);
  const startRaw = row?.local_start || row?.start_time;
  const endRaw = row?.local_end || row?.end_time;
  if (session) {
    const shift = shiftLabel(session, t);
    if (startRaw && endRaw) {
      return `${dateLabel} · ${shift} · ${formatTime12(startRaw)} – ${formatTime12(endRaw)}`;
    }
    return `${dateLabel} · ${t('booking.staffCustomShiftOffLabel').replace('{shift}', shift)}`;
  }
  return `${dateLabel} · ${t('booking.staffCustomFullDayOff')}`;
}

function ToggleSwitch({ checked, onChange, ariaLabel }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={onChange}
      className={`relative shrink-0 h-6 w-10 rounded-full transition-colors ${
        checked ? 'bg-rose-500' : 'bg-[#cbd5e1]'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-4' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

function ShiftOffEditorPanel({ shiftDrafts, onToggle, onUpdateTimes, showTimes, t }) {
  return (
    <div className="space-y-2">
      {TENANT_SESSIONS.map((session) => {
        const meta = SHIFT_META[session];
        const Icon = meta.icon;
        const label = t(meta.labelKey);
        const draft = shiftDrafts[session] || { enabled: false, start: '', end: '' };
        const enabled = draft.enabled;

        return (
          <div
            key={session}
            className={`rounded-xl border transition-all ${
              enabled
                ? 'border-rose-200 bg-gradient-to-br from-rose-50/80 to-white shadow-[0_1px_3px_rgba(244,63,94,0.08)]'
                : 'border-[#e9edef] bg-[#fafbfc]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 px-2.5 pt-2.5 pb-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`flex items-center justify-center w-8 h-8 rounded-lg shrink-0 ${
                    enabled ? 'bg-rose-100 text-rose-700' : 'bg-[#f1f5f9] text-[#94a3b8]'
                  }`}
                >
                  <Icon size={15} strokeWidth={2.2} />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-[#111b21] truncate">{label}</p>
                  <p className="text-[9px] text-[#8696a0] mt-0.5">
                    {enabled ? t('booking.staffCustomShiftMarkedOff') : t('booking.staffCustomShiftAvailable')}
                  </p>
                </div>
              </div>
              <ToggleSwitch
                checked={enabled}
                onChange={() => onToggle(session)}
                ariaLabel={`${label} ${enabled ? t('booking.staffTodayUnavailable') : t('booking.staffTodayAvailable')}`}
              />
            </div>

            {showTimes && enabled ? (
              <div className="px-2.5 pb-2.5 pt-0">
                <p className="text-[9px] font-semibold text-[#667781] mb-1.5">{t('booking.staffCustomShiftTimes')}</p>
                <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-1">
                  <div>
                    <label className="block text-[9px] font-semibold text-[#8696a0] mb-1">
                      {t('booking.startTime')}
                    </label>
                    <TimePicker
                      value={draft.start}
                      onChange={(value) => onUpdateTimes(session, { start: value })}
                      className={SHIFT_TIME_FIELD_CLASS}
                      iconVariant="embedded"
                      compact
                      placeholder={t('booking.selectTime')}
                      aria-label={`${label} ${t('booking.startTime')}`}
                    />
                  </div>
                  <ArrowRight size={12} className="text-[#94a3b8] mb-2 shrink-0" aria-hidden />
                  <div>
                    <label className="block text-[9px] font-semibold text-[#8696a0] mb-1">
                      {t('booking.endTime')}
                    </label>
                    <TimePicker
                      value={draft.end}
                      onChange={(value) => onUpdateTimes(session, { end: value })}
                      className={SHIFT_TIME_FIELD_CLASS}
                      iconVariant="embedded"
                      compact
                      placeholder={t('booking.selectTime')}
                      aria-label={`${label} ${t('booking.endTime')}`}
                    />
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function ActionToggle({ value, onChange, t }) {
  return (
    <div className="flex rounded-xl border border-[#e9edef] bg-[#f8fafc] p-1 gap-1">
      <button
        type="button"
        onClick={() => onChange('unavailable')}
        className={`flex-1 h-9 rounded-lg text-[11px] font-semibold transition-all ${
          value === 'unavailable'
            ? 'bg-white text-rose-700 shadow-sm border border-rose-100'
            : 'text-[#667781] hover:text-[#111b21]'
        }`}
      >
        {t('booking.staffTodayUnavailable')}
      </button>
      <button
        type="button"
        onClick={() => onChange('available')}
        className={`flex-1 h-9 rounded-lg text-[11px] font-semibold transition-all ${
          value === 'available'
            ? 'bg-white text-[#1e40af] shadow-sm border border-[#bfdbfe]'
            : 'text-[#667781] hover:text-[#111b21]'
        }`}
      >
        {t('booking.staffTodayAvailable')}
      </button>
    </div>
  );
}

function ModeToggle({ value, onChange, t }) {
  return (
    <div className="flex rounded-xl border border-[#e9edef] bg-[#f8fafc] p-1 gap-1">
      <button
        type="button"
        onClick={() => onChange(UNAVAILABILITY_MODES.FULL_DAY)}
        className={`flex-1 h-9 rounded-lg text-[10px] font-semibold transition-all ${
          value === UNAVAILABILITY_MODES.FULL_DAY
            ? 'bg-white text-[#1e40af] shadow-sm border border-[#bfdbfe]'
            : 'text-[#667781] hover:text-[#111b21]'
        }`}
      >
        {t('booking.staffCustomFullDay')}
      </button>
      <button
        type="button"
        onClick={() => onChange(UNAVAILABILITY_MODES.SHIFT)}
        className={`flex-1 h-9 rounded-lg text-[10px] font-semibold transition-all ${
          value === UNAVAILABILITY_MODES.SHIFT
            ? 'bg-white text-[#1e40af] shadow-sm border border-[#bfdbfe]'
            : 'text-[#667781] hover:text-[#111b21]'
        }`}
      >
        {t('booking.staffCustomShiftWise')}
      </button>
    </div>
  );
}

function CalendarLegend({ t }) {
  const items = [
    { className: 'border-[#e9edef] bg-white', label: t('booking.staffCustomLegendOpen') },
    { className: 'border-[#fed7aa] bg-amber-50', label: t('booking.staffCustomLegendPartial') },
    { className: 'border-[#fecdd3] bg-rose-50', label: t('booking.staffCustomLegendOff') },
    { className: 'border-[#1d4ed8] bg-[#dbeafe] ring-1 ring-[#93c5fd]', label: t('booking.staffCustomLegendSelected') },
  ];

  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1.5 pt-2">
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5 text-[10px] text-[#667781]">
          <span className={`w-3 h-3 rounded border ${item.className}`} />
          {item.label}
        </span>
      ))}
    </div>
  );
}

export default function StaffCustomAvailabilityModal({ open, resource, onClose, onSaved }) {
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
  const [overrides, setOverrides] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [selectedDates, setSelectedDates] = useState([]);
  const [action, setAction] = useState('unavailable');
  const [unavailabilityMode, setUnavailabilityMode] = useState(UNAVAILABILITY_MODES.FULL_DAY);
  const [shiftDrafts, setShiftDrafts] = useState(buildDefaultShiftDrafts);

  const staffColor = resource?.color || DEFAULT_STAFF_COLOR;
  const staffInitial = String(resource?.name || '?').charAt(0).toUpperCase();

  const absentByDate = useMemo(() => groupAbsentOverridesByDate(overrides), [overrides]);

  const upcomingAbsent = useMemo(
    () =>
      getAbsentOverrides(overrides)
        .filter((row) => overrideLocalDate(row) >= todayYmd)
        .sort((a, b) => {
          const dateCmp = overrideLocalDate(a).localeCompare(overrideLocalDate(b));
          if (dateCmp !== 0) return dateCmp;
          const sessionA = getOverrideSession(a) || '';
          const sessionB = getOverrideSession(b) || '';
          return sessionA.localeCompare(sessionB);
        }),
    [overrides, todayYmd],
  );

  const loadOverrides = useCallback(async () => {
    if (!resource?.id) return;
    try {
      setLoading(true);
      const rows = await slotManagementService.fetchOverrides(resource.id);
      setOverrides(rows);
    } catch (e) {
      console.error('Failed to load staff overrides', e);
      setOverrides([]);
      popup.error(e.message || t('booking.scheduleLoadError'));
    } finally {
      setLoading(false);
    }
  }, [resource?.id, popup, t]);

  useEffect(() => {
    if (!open || !resource?.id) return;
    setSelectedDates([]);
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setAction('unavailable');
    setUnavailabilityMode(UNAVAILABILITY_MODES.FULL_DAY);
    setShiftDrafts(buildDefaultShiftDrafts());
    loadOverrides();
  }, [open, resource?.id, loadOverrides, today]);

  useEffect(() => {
    if (!open || !resource?.id || selectedDates.length === 0) return undefined;
    if (unavailabilityMode !== UNAVAILABILITY_MODES.SHIFT) return undefined;

    let cancelled = false;
    (async () => {
      try {
        const schedules = await slotManagementService.fetchSchedules(resource.id);
        const dateYmd = selectedDates[0];
        let effective = null;
        try {
          effective = await slotManagementService.fetchEffectiveTenantSchedule(resource.id, {
            date: dateYmd,
          });
        } catch {
          effective = null;
        }
        if (cancelled) return;

        setShiftDrafts((prev) => {
          const next = { ...prev };
          for (const session of TENANT_SESSIONS) {
            const window = resolveSessionWindow({
              effectivePreview: effective,
              schedules,
              dateYmd,
              session,
            });
            if (window.start && window.end) {
              next[session] = {
                ...next[session],
                start: window.start,
                end: window.end,
              };
            }
          }
          return next;
        });
      } catch {
        /* keep defaults */
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, resource?.id, selectedDates, unavailabilityMode]);

  const calendarCells = useMemo(() => {
    const firstDay = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({ day, dateYmd: toYMD(new Date(viewYear, viewMonth, day)) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const monthLabel = useMemo(
    () => formatBookingMonthLabel(viewYear, viewMonth, language),
    [viewYear, viewMonth, language],
  );

  const formatDateLabel = useCallback(
    (dateYmd) => formatBookingDateLabel(dateYmd, language),
    [language],
  );

  const isPastDate = (dateYmd) => dateYmd < todayYmd;

  const toggleDate = (dateYmd) => {
    if (isPastDate(dateYmd)) return;
    setSelectedDates((prev) =>
      prev.includes(dateYmd) ? prev.filter((d) => d !== dateYmd) : [...prev, dateYmd].sort(),
    );
  };

  const toggleShift = (session) => {
    setShiftDrafts((prev) => ({
      ...prev,
      [session]: { ...prev[session], enabled: !prev[session]?.enabled },
    }));
  };

  const updateShiftTimes = (session, patch) => {
    setShiftDrafts((prev) => ({
      ...prev,
      [session]: { ...prev[session], ...patch },
    }));
  };

  const enabledShifts = useMemo(() => getEnabledShifts(shiftDrafts), [shiftDrafts]);

  const handleApply = async () => {
    if (!resource?.id || selectedDates.length === 0) {
      popup.error(t('booking.staffCustomSelectDates'));
      return;
    }
    if (unavailabilityMode === UNAVAILABILITY_MODES.SHIFT && enabledShifts.length === 0) {
      popup.error(t('booking.staffCustomSelectShiftsRequired'));
      return;
    }

    if (unavailabilityMode === UNAVAILABILITY_MODES.SHIFT && action === 'unavailable') {
      for (const session of enabledShifts) {
        const err = validateShiftDraft(shiftDrafts[session], shiftLabel(session, t), t);
        if (err) {
          popup.error(err);
          return;
        }
      }
    }

    try {
      setSaving(true);
      if (action === 'unavailable') {
        if (unavailabilityMode === UNAVAILABILITY_MODES.FULL_DAY) {
          for (const dateYmd of selectedDates) {
            if (absentByDate[dateYmd]?.fullDay) continue;
            await slotManagementService.createOverride(
              resource.id,
              buildFullDayAbsentOverridePayload({
                override_date: dateYmd,
                reason: t('booking.staffCustomUnavailableReason'),
              }),
            );
          }
          popup.success(t('booking.staffCustomUnavailableSaved'));
        } else {
          for (const dateYmd of selectedDates) {
            const dayEntry = absentByDate[dateYmd];
            if (dayEntry?.fullDay) continue;

            for (const session of enabledShifts) {
              const draft = shiftDrafts[session];
              const existing = dayEntry?.sessions?.[session];

              if (existing?.id && isAbsentOverride(existing) && getOverrideSession(existing)) {
                await slotManagementService.deleteOverride(resource.id, existing.id);
              } else if (existing?.id && existing.override_type === 'BUSY') {
                await slotManagementService.deleteOverride(resource.id, existing.id);
              }

              await slotManagementService.createOverride(
                resource.id,
                buildSessionBusyOverridePayload({
                  override_date: dateYmd,
                  session,
                  reason: t('booking.staffCustomShiftOffReason').replace(
                    '{shift}',
                    shiftLabel(session, t),
                  ),
                  start_time: draft.start,
                  end_time: draft.end,
                }),
              );
            }
          }
          popup.success(t('booking.staffCustomShiftOffSaved'));
        }
      } else if (unavailabilityMode === UNAVAILABILITY_MODES.FULL_DAY) {
        for (const dateYmd of selectedDates) {
          const row = absentByDate[dateYmd]?.fullDay;
          if (row?.id) {
            await slotManagementService.deleteOverride(resource.id, row.id);
          }
        }
        popup.success(t('booking.staffCustomAvailableSaved'));
      } else {
        for (const dateYmd of selectedDates) {
          const dayEntry = absentByDate[dateYmd];
          if (!dayEntry) continue;
          for (const session of enabledShifts) {
            const row = dayEntry.sessions?.[session];
            if (row?.id) {
              await slotManagementService.deleteOverride(resource.id, row.id);
            }
          }
        }
        popup.success(t('booking.staffCustomShiftRestoreSaved'));
      }
      setSelectedDates([]);
      setShiftDrafts(buildDefaultShiftDrafts());
      await loadOverrides();
      onSaved?.();
    } catch (e) {
      console.error('Failed to apply custom availability', e);
      popup.error(e.message || t('booking.overrideSaveError'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOne = async (row) => {
    if (!resource?.id || !row?.id) return;
    try {
      setDeletingId(row.id);
      await slotManagementService.deleteOverride(resource.id, row.id);
      await loadOverrides();
      onSaved?.();
    } catch (e) {
      popup.error(e.message || t('booking.overrideSaveError'));
    } finally {
      setDeletingId(null);
    }
  };

  const applyDisabled =
    selectedDates.length === 0 ||
    (unavailabilityMode === UNAVAILABILITY_MODES.SHIFT && enabledShifts.length === 0);

  const selectedSummary =
    selectedDates.length > 0
      ? selectedDates.map(formatDateLabel).join(' · ')
      : t('booking.staffCustomSelectDatesHint');

  const subtitle = t('booking.staffCustomAvailabilitySubtitle').replace('{name}', resource?.name || '');

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('booking.staffCustomAvailabilityTitle')}
      subtitle={subtitle}
      size="xl"
      headerAccent
      bodyClassName="px-4 py-4"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <p
            className={`text-[11px] min-w-0 flex-1 leading-snug ${
              selectedDates.length > 0 ? 'font-semibold text-[#1e40af]' : 'text-[#667781]'
            }`}
          >
            {selectedSummary}
          </p>
          <div className="flex shrink-0 gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleApply}
              loading={saving}
              disabled={applyDisabled}
            >
              {t('booking.staffCustomApply')}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl border border-[#e9edef] bg-gradient-to-r from-[#eff6ff] to-white px-3.5 py-3">
          <span
            className="w-11 h-11 rounded-full shrink-0 flex items-center justify-center text-white text-[15px] font-bold shadow-[0_2px_8px_rgba(29,78,216,0.18)] ring-2 ring-white"
            style={{ backgroundColor: staffColor }}
          >
            {staffInitial}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[#1d4ed8]">
              <CalendarOff size={14} strokeWidth={2.2} />
              <p className="text-[11px] font-bold uppercase tracking-wide">{t('booking.staffCustomAvailability')}</p>
            </div>
            <p className="text-[13px] font-bold text-[#111b21] truncate mt-0.5">{resource?.name}</p>
            <p className="text-[11px] text-[#667781] mt-0.5">{t('booking.staffCustomModalHint')}</p>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1 min-w-0 rounded-xl border border-[#e9edef] bg-white overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <div className="px-3.5 py-2.5 border-b border-[#e9edef] bg-gradient-to-r from-[#f8fafc] to-white flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  const n = addMonths(viewYear, viewMonth, -1);
                  setViewYear(n.year);
                  setViewMonth(n.month);
                }}
                className="w-9 h-9 flex items-center justify-center rounded-xl border border-transparent hover:border-[#bfdbfe] hover:bg-[#eff6ff] text-[#64748b] transition-colors"
                aria-label={t('booking.calPrevMonth')}
              >
                <ChevronLeft size={17} strokeWidth={2.2} />
              </button>
              <span className="text-[13px] font-bold text-[#111b21]">{monthLabel}</span>
              <button
                type="button"
                onClick={() => {
                  const n = addMonths(viewYear, viewMonth, 1);
                  setViewYear(n.year);
                  setViewMonth(n.month);
                }}
                className="w-9 h-9 flex items-center justify-center rounded-xl border border-transparent hover:border-[#bfdbfe] hover:bg-[#eff6ff] text-[#64748b] transition-colors"
                aria-label={t('booking.calNextMonth')}
              >
                <ChevronRight size={17} strokeWidth={2.2} />
              </button>
            </div>

            <div className="p-3.5 relative">
              {loading ? (
                <div className="absolute inset-0 bg-white/80 backdrop-blur-[1px] flex items-center justify-center z-10 rounded-b-xl">
                  <Loader2 size={24} className="animate-spin text-[#1d4ed8]" />
                </div>
              ) : null}

              <div className="grid grid-cols-7 gap-1 mb-1.5">
                {WEEKDAY_KEYS.map((key) => (
                  <span key={key} className="text-center text-[10px] font-bold uppercase tracking-wide text-[#8696a0] py-1">
                    {t(`booking.calWeekday${key}`)}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {calendarCells.map((cell, idx) => {
                  if (!cell) return <div key={`blank-${idx}`} className="aspect-square" />;
                  const { day, dateYmd } = cell;
                  const isPast = isPastDate(dateYmd);
                  const isToday = dateYmd === todayYmd;
                  const dayEntry = absentByDate[dateYmd];
                  const hasFullDayOff = Boolean(dayEntry?.fullDay);
                  const offSessions = dayEntry ? Object.keys(dayEntry.sessions) : [];
                  const hasPartialOff = !hasFullDayOff && offSessions.length > 0;
                  const isSelected = selectedDates.includes(dateYmd);
                  const canSelect = !isPast;

                  let cellClass =
                    'aspect-square rounded-xl border flex flex-col items-center justify-center gap-0.5 p-0.5 transition-all ';
                  if (isPast) {
                    cellClass += 'border-transparent bg-[#f8fafc] text-[#cbd5e1] cursor-not-allowed';
                  } else if (hasFullDayOff && isSelected) {
                    cellClass += 'border-[#1d4ed8] bg-[#dbeafe] text-[#1e40af] ring-2 ring-[#93c5fd]';
                  } else if (hasFullDayOff) {
                    cellClass += 'border-[#fecdd3] bg-rose-50 text-rose-800 hover:bg-rose-100/80';
                  } else if (hasPartialOff && isSelected) {
                    cellClass += 'border-[#1d4ed8] bg-[#dbeafe] text-[#1e40af] ring-2 ring-[#93c5fd]';
                  } else if (hasPartialOff) {
                    cellClass += 'border-[#fed7aa] bg-amber-50 text-amber-900 hover:bg-amber-100/80';
                  } else if (isSelected) {
                    cellClass += 'border-[#1d4ed8] bg-[#dbeafe] text-[#1e40af] ring-2 ring-[#93c5fd]';
                  } else if (isToday) {
                    cellClass += 'border-[#93c5fd] bg-[#eff6ff] text-[#1e40af] hover:bg-[#dbeafe] ring-1 ring-[#93c5fd]/40';
                  } else {
                    cellClass += 'border-[#e9edef] bg-white text-[#3b4a54] hover:border-[#bfdbfe] hover:bg-[#f8fafc]';
                  }

                  const offTitle = hasFullDayOff
                    ? t('booking.staffCustomAlreadyUnavailable')
                    : hasPartialOff
                      ? offSessions.map((s) => shiftLabel(s, t)).join(', ')
                      : undefined;

                  return (
                    <button
                      key={dateYmd}
                      type="button"
                      disabled={!canSelect}
                      onClick={() => toggleDate(dateYmd)}
                      className={cellClass}
                      title={
                        offTitle
                          ? offTitle
                          : isPast
                            ? t('booking.holidaysPastDate')
                            : undefined
                      }
                    >
                      <span className={`text-[11px] font-bold leading-none ${isToday && !isPast ? 'text-[#1d4ed8]' : ''}`}>
                        {day}
                      </span>
                      {canSelect ? (
                        <span
                          className={`w-3.5 h-3.5 rounded border flex items-center justify-center ${
                            isSelected ? 'bg-[#1d4ed8] border-[#1d4ed8]' : 'bg-white border-[#cbd5e1]'
                          }`}
                        >
                          {isSelected ? (
                            <svg width="8" height="6" viewBox="0 0 10 8" fill="none" aria-hidden>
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
                      ) : hasFullDayOff ? (
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                      ) : hasPartialOff ? (
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <CalendarLegend t={t} />
            </div>
          </div>

          <aside className="w-full lg:w-[300px] shrink-0 space-y-3">
            <div className="rounded-xl border border-[#e9edef] bg-white p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-2.5">
              <p className="text-[11px] font-bold text-[#111b21]">{t('booking.staffCustomAction')}</p>
              {selectedDates.length > 0 ? (
                <>
                  <ActionToggle
                    value={action}
                    onChange={(next) => {
                      setAction(next);
                      setShiftDrafts(buildDefaultShiftDrafts());
                    }}
                    t={t}
                  />
                  <div className="space-y-2">
                    <p className="text-[10px] font-semibold text-[#667781]">
                      {t('booking.staffCustomUnavailabilityMode')}
                    </p>
                    <ModeToggle
                      value={unavailabilityMode}
                      onChange={(mode) => {
                        setUnavailabilityMode(mode);
                        setShiftDrafts(buildDefaultShiftDrafts());
                      }}
                      t={t}
                    />
                  </div>
                  {unavailabilityMode === UNAVAILABILITY_MODES.SHIFT ? (
                    <div className="space-y-2">
                      <p className="text-[10px] font-semibold text-[#667781]">
                        {action === 'unavailable'
                          ? t('booking.staffCustomSelectShifts')
                          : t('booking.staffCustomSelectShiftsToRestore')}
                      </p>
                      <ShiftOffEditorPanel
                        shiftDrafts={shiftDrafts}
                        onToggle={toggleShift}
                        onUpdateTimes={updateShiftTimes}
                        showTimes={action === 'unavailable'}
                        t={t}
                      />
                    </div>
                  ) : null}
                  <p className="text-[10px] text-[#8696a0] leading-relaxed">
                    {action === 'unavailable'
                      ? unavailabilityMode === UNAVAILABILITY_MODES.SHIFT
                        ? t('booking.staffCustomShiftOffHint')
                        : t('booking.staffCustomUnavailableHint')
                      : unavailabilityMode === UNAVAILABILITY_MODES.SHIFT
                        ? t('booking.staffCustomShiftRestoreHint')
                        : t('booking.staffCustomAvailableHint')}
                  </p>
                </>
              ) : (
                <p className="text-[11px] text-[#8696a0] leading-relaxed rounded-lg bg-[#f8fafc] border border-dashed border-[#e9edef] px-3 py-4 text-center">
                  {t('booking.staffCustomSelectDateToEdit')}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-[#e9edef] bg-white overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
              <div className="px-3.5 py-2.5 border-b border-[#e9edef] bg-gradient-to-r from-[#f8fafc] to-white flex items-center justify-between">
                <p className="text-[11px] font-bold text-[#111b21]">{t('booking.staffCustomExistingTitle')}</p>
                <span className="text-[10px] font-bold text-[#8696a0] tabular-nums">{upcomingAbsent.length}</span>
              </div>
              <div className="p-2.5">
                {upcomingAbsent.length === 0 ? (
                  <p className="text-[11px] text-[#8696a0] text-center py-5">{t('booking.staffCustomExistingEmpty')}</p>
                ) : (
                  <ul className="space-y-1.5">
                    {upcomingAbsent.map((row) => {
                      const session = getOverrideSession(row);
                      const isPartial = Boolean(session);
                      return (
                        <li
                          key={row.id}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 ${
                            isPartial
                              ? 'border-[#fed7aa] bg-gradient-to-r from-amber-50/90 to-white'
                              : 'border-[#fecdd3] bg-gradient-to-r from-rose-50/90 to-white'
                          }`}
                        >
                          <span
                            className={`text-[11px] font-semibold ${
                              isPartial ? 'text-amber-900' : 'text-rose-800'
                            }`}
                          >
                            {formatOverrideListLabel(row, formatDateLabel, t)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteOne(row)}
                            disabled={deletingId === row.id}
                            className="w-7 h-7 flex items-center justify-center rounded-lg text-rose-400 hover:bg-rose-100 hover:text-rose-700 disabled:opacity-50 transition-colors"
                            title={t('booking.scheduleOverrideDelete')}
                          >
                            {deletingId === row.id ? (
                              <Loader2 size={13} className="animate-spin" />
                            ) : (
                              <Trash2 size={13} strokeWidth={2.2} />
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </Modal>
  );
}
