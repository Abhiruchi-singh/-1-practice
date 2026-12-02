import React, { useMemo } from 'react';
import { Armchair, Check, Clock, Loader2 } from 'lucide-react';
import { formatSlotTime12 } from './manualBookingSlots';

const EMPTY_MODEL = {
  showtimeCount: 0,
  totalSeatsAvailable: 0,
  periods: [],
};

function addMinutesToTime(timeStr, minutes) {
  const parts = String(timeStr || '00:00:00').split(':').map(Number);
  const h = parts[0] || 0;
  const m = parts[1] || 0;
  const total = h * 60 + m + (Number(minutes) || 0);
  const nh = Math.floor(total / 60) % 24;
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}:00`;
}

function buildSlotCards(periods, durationMinutes) {
  const cards = [];

  for (const period of periods) {
    for (const showtime of period.showtimes) {
      const endTime = durationMinutes
        ? addMinutesToTime(showtime.time, durationMinutes)
        : '';

      cards.push({
        periodId: period.id,
        periodLabelKey: period.labelKey,
        time: showtime.time,
        timeLabel: showtime.timeLabel,
        endTimeLabel: endTime ? formatSlotTime12(endTime) : '',
        seats: showtime.seats,
        availableCount: showtime.availableCount,
        isBooked: showtime.availableCount === 0,
      });
    }
  }

  return cards;
}

function getFirstAvailableSeat(seats) {
  return seats.find((seat) => seat.status === 'available') ?? null;
}

function buildSlotSelection(card) {
  const seat = getFirstAvailableSeat(card.seats);
  if (!seat) return null;

  return {
    time: card.time,
    timeLabel: card.timeLabel,
    seatId: seat.id,
    seatNumber: seat.number,
    seatLabel: seat.label || String(seat.number),
    resourceId: seat.resourceId,
    resourceName: seat.resourceName,
    resourceColor: seat.resourceColor,
    iso: seat.iso,
  };
}

function SeatAvailabilityIcon({ seat, showAsSelected }) {
  const isBooked = seat.status === 'booked';

  return (
    <span
      aria-hidden
      className={[
        'w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 pointer-events-none transition-colors duration-150',
        isBooked
          ? 'border-[#e2e8f0] bg-[#f1f5f9] text-[#cbd5e1]'
          : showAsSelected
            ? 'border-[#1d4ed8] bg-[#1d4ed8] text-white shadow-sm'
            : 'border-[#bbf7d0] bg-[#ecfdf5] text-[#059669]',
      ].join(' ')}
      style={
        !isBooked && !showAsSelected && seat.resourceColor
          ? { borderColor: `${seat.resourceColor}66` }
          : undefined
      }
    >
      {showAsSelected && !isBooked ? (
        <Check size={13} strokeWidth={2.5} />
      ) : (
        <Armchair size={14} strokeWidth={2.25} />
      )}
    </span>
  );
}

function SlotCard({
  card,
  selectedTime,
  selectedSeatId,
  onSelect,
  t,
}) {
  const {
    time,
    timeLabel,
    endTimeLabel,
    seats,
    isBooked,
    availableCount,
  } = card;

  const isSelected = selectedTime === time;
  const seatGridCols = seats.length > 1 ? 'grid-cols-2' : 'grid-cols-1';
  const representedSeatId = isSelected
    ? (selectedSeatId || getFirstAvailableSeat(seats)?.id)
    : null;

  const handleClick = () => {
    if (isBooked) return;
    const selection = buildSlotSelection(card);
    if (selection) onSelect(selection);
  };

  return (
    <button
      type="button"
      disabled={isBooked}
      aria-pressed={isSelected}
      aria-label={t('booking.manualSlotAriaLabel')
        .replace('{{time}}', timeLabel)
        .replace('{{end}}', endTimeLabel || timeLabel)
        .replace('{{available}}', String(availableCount))}
      onClick={handleClick}
      className={[
        'w-full min-w-0 rounded-xl border p-2 text-left transition-all duration-150 touch-manipulation',
        isBooked
          ? 'border-[#e8edf2] bg-[#f8fafc] opacity-70 cursor-not-allowed'
          : isSelected
            ? 'border-[#1d4ed8] bg-[#eff6ff] shadow-sm shadow-[#1d4ed8]/10 ring-1 ring-[#93c5fd]'
            : 'border-[#e2e8f0] bg-white hover:border-[#93c5fd] hover:bg-[#f8fbff] hover:shadow-sm active:scale-[0.98]',
      ].join(' ')}
    >
      <div className="flex items-center gap-2 min-w-0 w-full">
        <div className={`grid ${seatGridCols} gap-1 shrink-0 self-center`}>
          {seats.map((seat) => (
            <SeatAvailabilityIcon
              key={seat.id}
              seat={seat}
              showAsSelected={Boolean(
                isSelected
                && !isBooked
                && seat.status === 'available'
                && seat.id === representedSeatId,
              )}
            />
          ))}
        </div>

        <div className="flex-1 min-w-0 text-right">
          <div className="flex items-start justify-end gap-1">
            {isSelected ? (
              <Check size={13} className="text-[#1d4ed8] shrink-0 mt-0.5" strokeWidth={2.5} />
            ) : null}
            <p className={`text-[14px] font-bold tabular-nums leading-tight ${isBooked ? 'text-[#94a3b8]' : isSelected ? 'text-[#1e40af]' : 'text-[#111827]'}`}>
              {timeLabel}
            </p>
          </div>

          {endTimeLabel ? (
            <p className={`mt-0.5 text-[10px] tabular-nums leading-snug ${isBooked ? 'text-[#cbd5e1]' : 'text-[#94a3b8]'}`}>
              {t('booking.manualSlotUntil').replace('{{time}}', endTimeLabel)}
            </p>
          ) : null}

          <span
            className={[
              'mt-1 inline-flex px-1.5 py-px rounded text-[9px] font-semibold uppercase tracking-wide',
              isBooked
                ? 'bg-[#f1f5f9] text-[#94a3b8]'
                : isSelected
                  ? 'bg-[#dbeafe] text-[#1d4ed8]'
                  : 'bg-[#ecfdf5] text-[#059669]',
            ].join(' ')}
          >
            {isBooked
              ? t('booking.manualSeatBooked')
              : isSelected
                ? t('booking.manualSelected')
                : t('booking.manualSeatsAvailable')
                    .replace('{{available}}', String(availableCount))
                    .replace('{{total}}', String(seats.length))}
          </span>
        </div>
      </div>
    </button>
  );
}

function EmptyState({ icon: Icon, title, hint }) {
  return (
    <div className="py-6 text-center rounded-xl border border-dashed border-[#e2e8f0] bg-[#fafbfc]">
      <Icon size={20} className="mx-auto text-[#cbd5e1] mb-2" />
      <p className="text-[12px] text-[#64748b] font-medium">{title}</p>
      {hint ? <p className="text-[11px] text-[#94a3b8] mt-1 px-4">{hint}</p> : null}
    </div>
  );
}

const ManualBookingSeatPicker = ({
  model = EMPTY_MODEL,
  loading = false,
  selectedTime = '',
  selectedSeatId = '',
  durationMinutes = null,
  onSelect,
  t,
}) => {
  const resolvedModel = model?.periods?.length ? model : EMPTY_MODEL;
  const hasShowtimes = resolvedModel.showtimeCount > 0;

  const slotCardsByPeriod = useMemo(() => {
    const allCards = buildSlotCards(resolvedModel.periods, durationMinutes);
    const grouped = new Map();

    for (const card of allCards) {
      const key = card.periodId;
      if (!grouped.has(key)) {
        grouped.set(key, {
          id: card.periodId,
          labelKey: card.periodLabelKey,
          cards: [],
        });
      }
      grouped.get(key).cards.push(card);
    }

    return Array.from(grouped.values());
  }, [resolvedModel.periods, durationMinutes]);

  if (loading) {
    return (
      <div className="py-6 text-center rounded-xl border border-[#e9edef] bg-[#fafbfc]">
        <Loader2 size={20} className="mx-auto text-[#1d4ed8] animate-spin mb-2" />
        <p className="text-[12px] text-[#64748b] font-medium">{t('booking.manualLoadingSlots')}</p>
        <p className="text-[11px] text-[#94a3b8] mt-1">{t('booking.manualLoadingSlotsHint')}</p>
      </div>
    );
  }

  if (!hasShowtimes) {
    return (
      <EmptyState
        icon={Clock}
        title={t('booking.manualNoSlots')}
        hint={t('booking.manualNoSlotsHint')}
      />
    );
  }

  return (
    <div className="space-y-3">
      {slotCardsByPeriod.map((period) => (
        <section key={period.id}>
          <h4 className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[#94a3b8]">
            {t(period.labelKey)}
          </h4>
          <div className="grid gap-2 grid-cols-[repeat(auto-fill,minmax(min(100%,11.5rem),1fr))]">
            {period.cards.map((card) => (
              <SlotCard
                key={card.time}
                card={card}
                selectedTime={selectedTime}
                selectedSeatId={selectedSeatId}
                onSelect={onSelect}
                t={t}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};

export default ManualBookingSeatPicker;
