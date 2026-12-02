import React, { useEffect, useMemo, useState } from 'react';
import DashboardDateRangeToolbar from '../../Analytics/DashboardDateRangeToolbar.jsx';
import { useAnalyticsContext } from './context/AnalyticsContext.jsx';
import { CHANNEL_OPTIONS } from './constants.js';
import { fetchCampaignAnalyticsV2 } from './services/campaignAnalyticsApi.js';
import { REPORT_TYPES } from './constants.js';

const LOCALE_BY_LANG = { en: 'en-US', hi: 'hi-IN', pt: 'pt-BR', es: 'es-ES' };

export default function AnalyticsFiltersBar({ disabled = false }) {
  const {
    filterMode,
    setFilterMode,
    customRange,
    setCustomRange,
    channel,
    setChannel,
    templateId,
    setTemplateId,
    tx,
    language,
  } = useAnalyticsContext();

  const [templateOptions, setTemplateOptions] = useState([]);

  useEffect(() => {
    let cancelled = false;
    fetchCampaignAnalyticsV2({
      reportType: REPORT_TYPES.TEMPLATE_PERF,
      fromDate: null,
      toDate: null,
      templateId: null,
      channel: null,
    })
      .then((res) => {
        if (cancelled) return;
        const rows = Array.isArray(res.data) ? res.data : [];
        setTemplateOptions(
          rows.map((r) => ({
            value: r.template_id,
            label: r.template_id,
          })),
        );
      })
      .catch(() => {
        if (!cancelled) setTemplateOptions([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const presetLabels = useMemo(
    () => ({
      today: tx('presetToday', 'Today'),
      weekly: tx('presetWeekly', 'Weekly'),
      monthly: tx('presetMonthly', 'Monthly'),
      custom: tx('presetCustom', 'Custom'),
    }),
    [tx],
  );

  const dateLocale = LOCALE_BY_LANG[language] || LOCALE_BY_LANG.en;

  const selectClass =
    'h-8 rounded-lg border border-[#e9edef] bg-white px-2.5 text-[12px] text-[#3b4a54] focus:outline-none focus:ring-2 focus:ring-[#bfdbfe] disabled:opacity-50';

  return (
    <div className="flex flex-wrap items-center gap-2">
      <DashboardDateRangeToolbar
        filterMode={filterMode}
        onFilterModeChange={setFilterMode}
        customRange={customRange}
        onCustomRangeChange={setCustomRange}
        dateLocale={dateLocale}
        presetLabels={presetLabels}
        ariaLabel={tx('filterDateRange', 'Date range')}
        labelTabFrom={tx('dateFrom', 'From')}
        labelTabTo={tx('dateTo', 'To')}
        labelPrevMonth={tx('datePrevMonth', 'Previous month')}
        labelNextMonth={tx('dateNextMonth', 'Next month')}
        disabled={disabled}
      />

      <select
        className={selectClass}
        value={channel}
        onChange={(e) => setChannel(e.target.value)}
        disabled={disabled}
        aria-label={tx('filterChannel', 'Channel')}
      >
        {CHANNEL_OPTIONS.map((opt) => (
          <option key={opt.value || 'all'} value={opt.value}>
            {opt.labelKey ? tx(opt.labelKey) : opt.label}
          </option>
        ))}
      </select>

      <select
        className={`${selectClass} max-w-[180px]`}
        value={templateId}
        onChange={(e) => setTemplateId(e.target.value)}
        disabled={disabled}
        aria-label={tx('filterTemplate', 'Template')}
      >
        <option value="">{tx('filterAllTemplates', 'All templates')}</option>
        {templateOptions.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
