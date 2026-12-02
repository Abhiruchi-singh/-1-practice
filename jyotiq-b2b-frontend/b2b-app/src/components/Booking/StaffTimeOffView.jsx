import React from 'react';
import { ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import {
  SlotListRow,
  AvailabilityEmptyState,
  AvailabilitySaveBar,
  UnsavedChangesBanner,
} from './StaffAvailabilityPanel';

const CAL_BODY_GRADIENT = '#f0f2f5';

const fieldClass =
  'h-9 px-2.5 rounded-lg border border-[#e9edef] bg-white text-[12px] font-semibold text-[#111b21] focus:outline-none focus:border-[#1d4ed8] focus:ring-1 focus:ring-[#1d4ed8]/15 disabled:opacity-50';

export default function StaffTimeOffView({
  t,
  resources,
  selectedResourceId,
  resourcesLoading,
  onSelectStaff,
  onManageTeam,
  selectedDate,
  minDate,
  onDateChange,
  onGoToToday,
  selectedDuration,
  statusMessage,
  periods,
  selectedTimeOfDay,
  onTimeOfDayChange,
  tabCounts,
  loading,
  onNotWorkingToday,
  onAvailableToday,
  onMarkPeriodUnavailableForPeriod,
  hasAbsentOverride,
  allDayUnavailable,
  totalDaySlots,
  hasPeriodWindow,
  periodLabel,
  emptyVariant,
  currentSlots,
  pendingChanges,
  effectiveAvailable,
  onSlotChoose,
  changesCount,
  onDiscardPending,
  saveAction,
  onSave,
  showAdvancedSlots,
  onToggleAdvancedSlots,
}) {
  const canUseQuickActions = Boolean(selectedResourceId && totalDaySlots > 0);

  return (
    <div className="flex flex-1 flex-col min-h-0 overflow-hidden">
      <div className="shrink-0 bg-white border-b border-[#e9edef] px-3 py-2 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          {resources.length === 0 && !resourcesLoading ? (
            <button
              type="button"
              onClick={onManageTeam}
              className="text-[12px] font-bold text-[#1d4ed8] hover:underline"
            >
              {t('booking.navStaffManagement')} →
            </button>
          ) : (
            <select
              value={selectedResourceId ?? ''}
              onChange={(e) => onSelectStaff(Number(e.target.value) || null)}
              disabled={resourcesLoading || resources.length === 0}
              className={`${fieldClass} min-w-[140px] max-w-[200px] flex-1`}
              aria-label={t('booking.selectStaff')}
            >
              {resources.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          )}
          <input
            type="date"
            value={selectedDate}
            min={minDate}
            onChange={(e) => onDateChange(e.target.value)}
            className={`${fieldClass} w-[148px]`}
            aria-label={t('booking.staffTimeOffSelectDate')}
          />
          <button
            type="button"
            onClick={onGoToToday}
            className="h-9 px-2.5 rounded-lg text-[11px] font-bold text-[#1d4ed8] hover:bg-[#eff6ff]"
          >
            {t('booking.today')}
          </button>
        </div>

        {statusMessage?.text ? (
          <div
            className={`rounded-md px-2.5 py-1.5 text-[11px] font-semibold ${
              statusMessage.type === 'success'
                ? 'bg-[#eff6ff] text-[#1e40af]'
                : 'bg-rose-50 text-rose-700'
            }`}
          >
            {statusMessage.text}
          </div>
        ) : null}

        {selectedResourceId && canUseQuickActions ? (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={onNotWorkingToday}
              disabled={loading || hasAbsentOverride}
              className="h-8 px-2.5 rounded-md text-[11px] font-semibold bg-[#f1f5f9] text-[#475569] border border-[#e2e8f0] hover:bg-[#e2e8f0] disabled:opacity-40"
            >
              {t('booking.staffNotWorkingToday')}
            </button>
            {(allDayUnavailable || hasAbsentOverride) && (
              <button
                type="button"
                onClick={onAvailableToday}
                disabled={loading}
                className="h-8 px-2.5 rounded-md text-[11px] font-semibold bg-[#dbeafe] text-[#1e40af] border border-[#93c5fd] hover:bg-[#bfdbfe] disabled:opacity-40"
              >
                {t('booking.staffAvailableToday')}
              </button>
            )}
            {periods.map(({ id, labelKey }) => (
              <button
                key={`off-${id}`}
                type="button"
                onClick={() => onMarkPeriodUnavailableForPeriod(id)}
                disabled={loading || !hasPeriodWindow}
                className="h-8 px-2.5 rounded-md text-[11px] font-semibold bg-[#f1f5f9] text-[#475569] border border-[#e2e8f0] hover:bg-[#e2e8f0] disabled:opacity-40"
              >
                {t('booking.staffNotWorkingPeriod').replace('{period}', t(labelKey))}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {changesCount > 0 ? (
        <UnsavedChangesBanner changesCount={changesCount} onDiscard={onDiscardPending} t={t} />
      ) : null}

      <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col" style={{ background: CAL_BODY_GRADIENT }}>
        {emptyVariant ? (
          <AvailabilityEmptyState
            variant={emptyVariant}
            t={t}
            onManageStaff={emptyVariant === 'no_staff' ? onManageTeam : undefined}
          />
        ) : (
          <div className="p-2 sm:p-3 flex-1 max-w-3xl w-full">
            <button
              type="button"
              onClick={onToggleAdvancedSlots}
              className="w-full flex items-center justify-between gap-2 rounded-lg border border-[#e9edef] bg-white px-3 py-2 text-left hover:bg-[#fafbfc]"
            >
              <span className="text-[12px] font-semibold text-[#111b21]">{t('booking.staffTimeOffAdvanced')}</span>
              {showAdvancedSlots ? (
                <ChevronUp size={16} className="text-[#8696a0]" />
              ) : (
                <ChevronDown size={16} className="text-[#8696a0]" />
              )}
            </button>

            {showAdvancedSlots ? (
              <div className="mt-2 rounded-lg overflow-hidden border border-[#e9edef] bg-white relative">
                {loading ? (
                  <div className="absolute inset-0 bg-white/70 flex items-center justify-center z-10">
                    <Loader2 className="animate-spin text-[#1e40af]" size={20} />
                  </div>
                ) : null}
                <div className="px-2 py-1.5 border-b border-[#e9edef] bg-[#f7f8fa]">
                  <div className="flex flex-wrap gap-1">
                    {periods.map(({ id, labelKey, icon: Icon }) => {
                      const label = t(labelKey);
                      const active = selectedTimeOfDay === id;
                      const { bookable, total } = tabCounts[id] || { bookable: 0, total: 0 };
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onTimeOfDayChange(id)}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold ${
                            active
                              ? 'bg-[#dbeafe] text-[#1e40af]'
                              : 'text-[#667781] hover:bg-[#f1f5f9]'
                          }`}
                        >
                          <Icon size={12} />
                          {label}
                          {total > 0 ? ` ${bookable}/${total}` : ''}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] font-semibold text-[#667781] mt-1">
                    {periodLabel} · {currentSlots.length} {t('booking.slotsLabel')}
                  </p>
                </div>
                {currentSlots.map((slot) => (
                  <SlotListRow
                    key={slot.id}
                    slot={slot}
                    selectedDuration={selectedDuration}
                    bookable={effectiveAvailable(slot, pendingChanges)}
                    isPending={Boolean(pendingChanges[slot.id])}
                    onChoose={onSlotChoose}
                    t={t}
                    compact
                  />
                ))}
              </div>
            ) : null}
          </div>
        )}
      </div>

      {showAdvancedSlots && changesCount > 0 ? (
        <AvailabilitySaveBar
          saveAction={saveAction}
          loading={loading}
          disabled={saveAction.disabled || loading || !selectedResourceId}
          onSave={onSave}
          t={t}
          compact
        />
      ) : null}
    </div>
  );
}
