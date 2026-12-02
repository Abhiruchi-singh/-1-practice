import React from 'react';
import MessageLogDateRangePicker from '../Marketing/MessageLogDateRangePicker';

export const FILTER_MODES = ['today', 'weekly', 'monthly', 'custom'];

function toISODateLocal(d) {
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${mo}-${day}`;
}

/** Default dashboard filter — monthly (matches API default). */
export const DEFAULT_FILTER_MODE = 'monthly';

export function getDefaultDashboardDateRange() {
  return getDateRangeForFilterMode('monthly');
}

/** Date bounds per preset — monthly uses rolling last 30 days (same window that worked on 30D). */
export function getDateRangeForFilterMode(mode) {
  const to = toISODateLocal(new Date());
  if (mode === 'today') return { from: to, to };
  if (mode === 'weekly') {
    const from = new Date();
    from.setDate(from.getDate() - 6);
    return { from: toISODateLocal(from), to };
  }
  if (mode === 'monthly') {
    const from = new Date();
    from.setDate(from.getDate() - 29);
    return { from: toISODateLocal(from), to };
  }
  const from = new Date();
  from.setDate(from.getDate() - 29);
  return { from: toISODateLocal(from), to };
}

/** Top-clients API params — monthly uses custom + 30-day bounds (same as prior 30D tab). */
export function buildTopClientsParams(filterMode, customRange) {
  const range = filterMode === 'custom'
    ? customRange
    : getDateRangeForFilterMode(filterMode);

  const useCustomType = filterMode === 'custom' || filterMode === 'monthly';

  return {
    top_n: 10,
    filter_type: useCustomType ? 'custom' : filterMode,
    start_date: range.from,
    end_date: range.to,
  };
}

/**
 * Header filter — Today / Weekly / Monthly / Custom.
 * Custom reveals the calendar picker; presets use API filter_type values.
 */
export default function DashboardDateRangeToolbar({
  filterMode,
  onFilterModeChange,
  customRange,
  onCustomRangeChange,
  dateLocale,
  presetLabels,
  ariaLabel,
  labelTabFrom,
  labelTabTo,
  labelPrevMonth,
  labelNextMonth,
  disabled = false,
}) {
  const handlePreset = (mode) => {
    if (disabled || mode === filterMode) return;
    onFilterModeChange(mode);
  };

  const handleCustomRangeChange = (range) => {
    onCustomRangeChange(range);
    if (filterMode !== 'custom') onFilterModeChange('custom');
  };

  return (
    <div
      className="flex flex-wrap items-center gap-1.5"
      role="group"
      aria-label={ariaLabel}
    >
      <div className="flex items-center gap-0.5 rounded-full border border-[#e9edef]/80 bg-white/50 p-0.5">
        {FILTER_MODES.map((mode) => {
          const isActive = filterMode === mode;
          return (
            <button
              key={mode}
              type="button"
              disabled={disabled}
              onClick={() => handlePreset(mode)}
              className={`
                h-7 rounded-full px-3 text-[12px] font-normal tracking-normal transition-colors duration-150
                focus:outline-none focus-visible:ring-2 focus-visible:ring-[#bfdbfe]
                disabled:cursor-not-allowed disabled:opacity-50
                ${isActive
                  ? 'bg-white text-[#3b4a54] font-medium'
                  : 'text-[#8696a0] hover:bg-white/70 hover:text-[#54656f]'
                }
              `}
            >
              {presetLabels[mode]}
            </button>
          );
        })}
      </div>

      {filterMode === 'custom' && (
        <MessageLogDateRangePicker
          from={customRange.from}
          to={customRange.to}
          onRangeChange={handleCustomRangeChange}
          dateLocale={dateLocale}
          ariaLabel={ariaLabel}
          labelTabFrom={labelTabFrom}
          labelTabTo={labelTabTo}
          labelPrevMonth={labelPrevMonth}
          labelNextMonth={labelNextMonth}
          variant="soft"
        />
      )}
    </div>
  );
}
