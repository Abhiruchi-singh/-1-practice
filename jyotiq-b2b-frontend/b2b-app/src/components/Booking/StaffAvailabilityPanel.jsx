import React from 'react';
import { Clock, Loader2, Undo2, UserRound, CalendarX, Sun } from 'lucide-react';

const DEFAULT_STAFF_COLOR = '#4F98A3';

export function hasEffectiveHoursForDay(effectiveSchedule, tenantSessions) {
  if (!effectiveSchedule) return false;
  if (Array.isArray(effectiveSchedule)) return effectiveSchedule.length > 0;
  return tenantSessions.some(
    (session) => effectiveSchedule[session] || effectiveSchedule[session.toLowerCase()],
  );
}

export function resolveAvailabilityEmptyVariant({
  selectedResourceId,
  loading,
  totalDaySlots,
  currentSlotsLength,
  hasAbsentOverride,
  hasEffectiveHours,
}) {
  if (!selectedResourceId) return 'no_staff';
  if (loading && totalDaySlots === 0) return 'loading';
  if (totalDaySlots === 0 && hasAbsentOverride) return 'all_day_off';
  if (totalDaySlots === 0 && !hasEffectiveHours) return 'no_working_hours';
  if (totalDaySlots === 0) return 'closed_day';
  if (currentSlotsLength === 0) return 'no_period_slots';
  return null;
}

function resolveSlotStatus({ slot, bookable, isPending, t }) {
  if (isPending) {
    return {
      label: bookable ? t('booking.slotStatusPendingBookable') : t('booking.slotStatusPendingBlocked'),
      tone: 'pending',
    };
  }
  if (bookable) {
    return { label: t('booking.bookable'), tone: 'bookable' };
  }
  const reason = String(slot.block_reason || '').toUpperCase();
  if (reason === 'ABSENT') {
    return { label: t('booking.slotStatusDayOff'), tone: 'day_off' };
  }
  if (reason === 'BUSY') {
    return { label: t('booking.slotStatusBlocked'), tone: 'blocked' };
  }
  return { label: t('booking.notAvailable'), tone: 'unavailable' };
}

const STATUS_TONE_CLASS = {
  bookable: 'text-[#1d4ed8] bg-[#eff6ff] border-[#bfdbfe]',
  blocked: 'text-[#b45309] bg-[#fffbeb] border-[#fde68a]',
  day_off: 'text-[#be123c] bg-[#fff1f2] border-[#fecdd3]',
  unavailable: 'text-[#64748b] bg-[#f1f5f9] border-[#e2e8f0]',
  pending: 'text-[#b45309] bg-[#fffbeb] border-[#fde68a]',
};

export function StaffAvailabilityHeader({ staff, dateLabel, durationMinutes, t }) {
  const color = staff?.color || DEFAULT_STAFF_COLOR;
  const initial = String(staff?.name || '?').charAt(0).toUpperCase();

  return (
    <div className="shrink-0 px-3 py-2.5 border-b border-[#e9edef] bg-gradient-to-r from-[#f8fafc] to-white">
      <div className="flex items-start gap-2.5">
        <span
          className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center text-white text-[13px] font-bold shadow-sm"
          style={{ backgroundColor: color }}
        >
          {initial}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
            {t('booking.tabStaffTimeOff')}
          </p>
          <p className="text-[14px] font-bold text-[#111b21] truncate leading-tight mt-0.5">
            {staff?.name || t('booking.staffMember')}
          </p>
          <p className="text-[11px] text-[#667781] mt-0.5">
            {dateLabel}
            <span className="text-[#8696a0] mx-1">·</span>
            {durationMinutes} min
          </p>
          <p className="text-[10px] text-[#54656f] mt-1 leading-snug">{t('booking.staffTimeOffManageHint')}</p>
        </div>
      </div>
    </div>
  );
}

export function SlotListRow({ slot, selectedDuration, bookable, isPending, onChoose, t, compact = false }) {
  const range = `${slot.formatted_start_time} – ${slot.formatted_end_time}`;
  const status = resolveSlotStatus({ slot, bookable, isPending, t });
  const statusClass = STATUS_TONE_CLASS[status.tone] || STATUS_TONE_CLASS.unavailable;

  return (
    <div
      className={`flex items-center gap-2.5 border-b border-[#e9edef] last:border-0 transition-colors ${
        compact ? 'px-3 py-2' : 'px-4 py-3 gap-3'
      } ${isPending ? 'bg-[#fffbeb]' : 'hover:bg-[#f7f8fa]'}`}
    >
      {!compact ? (
        <div className="w-10 h-10 rounded-full bg-[#dbeafe] flex items-center justify-center shrink-0 text-[#1e40af]">
          <Clock size={16} strokeWidth={2.2} />
        </div>
      ) : null}
      <div className="min-w-0 flex-1">
        <p className={`font-semibold text-[#111b21] truncate ${compact ? 'text-[12px]' : 'text-[13px]'}`}>
          {range}
        </p>
        {!compact ? (
          <p className="text-[11px] text-[#667781] truncate mt-0.5">{selectedDuration} min</p>
        ) : null}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span
          className={`hidden sm:inline-flex items-center rounded-full border px-1.5 py-0.5 text-[9px] font-semibold ${statusClass}`}
        >
          {status.label}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={bookable}
          title={bookable ? t('booking.slotSwitchOffTitle') : t('booking.slotSwitchOnTitle')}
          aria-label={bookable ? t('booking.slotSwitchOffTitle') : t('booking.slotSwitchOnTitle')}
          onClick={() => onChoose(slot, !bookable)}
          className={`
            relative h-8 w-[52px] shrink-0 rounded-full transition-colors duration-200 ease-out
            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] focus-visible:ring-offset-2
            ${bookable ? 'bg-[#1d4ed8] shadow-[inset_0_1px_2px_rgba(0,0,0,0.12)]' : 'bg-[#cbd5e1] shadow-[inset_0_1px_2px_rgba(0,0,0,0.06)]'}
          `}
        >
          <span
            aria-hidden
            className={`
              pointer-events-none absolute top-1 left-1 h-6 w-6 rounded-full bg-white
              shadow-[0_1px_3px_rgba(0,0,0,0.18),0_0_0_1px_rgba(0,0,0,0.04)]
              transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)]
              ${bookable ? 'translate-x-5' : 'translate-x-0'}
            `}
          />
        </button>
      </div>
    </div>
  );
}

export function AvailabilityEmptyState({ variant, t, onManageStaff }) {
  const configs = {
    no_staff: {
      icon: UserRound,
      title: t('booking.emptyNoStaffTitle'),
      action: onManageStaff ? (
        <button
          type="button"
          onClick={onManageStaff}
          className="mt-2 text-[11px] font-semibold text-[#1d4ed8] hover:underline"
        >
          {t('booking.navStaffManagement')} →
        </button>
      ) : null,
    },
    loading: {
      icon: Loader2,
      title: t('booking.loadingSlots'),
      spin: true,
    },
    no_working_hours: {
      icon: Clock,
      title: t('booking.emptyNoWorkingHoursTitle'),
    },
    all_day_off: {
      icon: CalendarX,
      title: t('booking.staffNotWorkingToday'),
    },
    closed_day: {
      icon: CalendarX,
      title: t('booking.emptyClosedDayTitle'),
    },
    no_period_slots: {
      icon: Sun,
      title: t('booking.emptyNoPeriodSlotsTitle'),
    },
  };

  const config = configs[variant] || configs.no_working_hours;
  const Icon = config.icon;

  return (
    <div className="flex flex-col items-center justify-center flex-1 py-8 px-4 text-center gap-1">
      <Icon
        size={24}
        className={`text-[#cbd5e1] ${config.spin ? 'animate-spin text-[#1e40af]' : ''}`}
        strokeWidth={1}
      />
      <p className="text-[12px] font-semibold text-[#667781]">{config.title}</p>
      {config.action}
    </div>
  );
}

export function AvailabilitySaveBar({ saveAction, loading, disabled, onSave, t, compact = false }) {
  return (
    <div className={`shrink-0 bg-[#f0f2f5] border-t border-[#e9edef] ${compact ? 'px-2 py-1.5' : 'px-3 py-2.5'}`}>
      <button
        type="button"
        onClick={onSave}
        disabled={disabled}
        className={`w-full rounded-lg font-bold transition-all flex items-center justify-center gap-2 ${saveAction.className} disabled:opacity-55 disabled:cursor-not-allowed ${
          compact ? 'h-9 text-[12px]' : 'h-11 text-[13px] shadow-sm'
        }`}
      >
        {loading ? <Loader2 size={compact ? 14 : 16} className="animate-spin" /> : null}
        <span>{saveAction.title}</span>
      </button>
    </div>
  );
}

export function UnsavedChangesBanner({ changesCount, onDiscard, t }) {
  return (
    <div className="shrink-0 flex items-center justify-between gap-2 px-3 py-1.5 bg-[#eff6ff] border-b border-[#bfdbfe]">
      <span className="text-[10px] font-semibold text-[#1e40af]">
        {changesCount} {t('booking.unsaved')}
      </span>
      <button
        type="button"
        onClick={onDiscard}
        className="text-[11px] font-bold text-[#1e40af] hover:underline flex items-center gap-1 shrink-0"
      >
        <Undo2 size={12} /> {t('booking.discard')}
      </button>
    </div>
  );
}
