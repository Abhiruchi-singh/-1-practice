import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Send,
  CheckCircle2,
  Eye,
  Reply,
  AlertTriangle,
  Clock,
  Download,
  TrendingUp,
  Lightbulb,
  FileText,
  ArrowRight,
  Mail,
  MessageCircle,
  RefreshCw,
  BarChart3,
  Loader2,
  Info,
  ChevronRight,
  MousePointerClick,
} from 'lucide-react';
import { FaWhatsapp, FaCommentSms, FaEnvelope } from 'react-icons/fa6';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useAnalyticsContext } from '../context/AnalyticsContext.jsx';
import { getDateRangeForFilterMode } from '../../../Analytics/DashboardDateRangeToolbar.jsx';
import { formatCount, formatAsOfTimestamp } from '../utils/analyticsNormalize.js';
import { useCombinedAnalyticsData } from './hooks/useCombinedAnalyticsData.js';
import { useCombinedFilters } from './context/CombinedFilterContext.jsx';
import CombinedAnalyticsFilters from './components/CombinedAnalyticsFilters.jsx';
import CombinedDateRangeControl from './components/CombinedDateRangeControl.jsx';
import ChannelSelector from './components/ChannelSelector.jsx';
import ChannelDetailCard from './components/ChannelDetailCard.jsx';
import { downloadCombinedAnalyticsReport } from './utils/combinedExportReport.js';
import { useToast } from '../../../shared/Toast.jsx';
import PageWrapper, { ActionBtn } from '../../../Layout/PageWrapper.jsx';
import { SubPageWrapper, Spinner } from '../../../ui/index.js';
import { AnalyticsLoading } from '../components/AnalyticsStates.jsx';
import { CHANNEL_OPTIONS } from '../constants.js';
import {
  mapActivityLog,
  mapChannelBreakdown,
  mapDateRangeLabel,
  mapFunnelSegments,
  mapQuickInsights,
  mapResponseRateSeries,
  mapStatsCards,
  mapStatusPie,
  mapTemplateRows,
  mapTimeSeries,
  mapTopCampaigns,
} from './utils/combinedAnalyticsMappers.js';

const STAT_ICONS = {
  send: Send,
  delivered: CheckCircle2,
  read: Eye,
  responded: Reply,
  clicked: MousePointerClick,
  failed: AlertTriangle,
  pending: Clock,
};

const INSIGHT_ICONS = {
  trending: TrendingUp,
  lightbulb: Lightbulb,
  template: FileText,
};

function ChartPlaceholder({ message }) {
  return (
    <div className="flex h-full min-h-[150px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-5 text-center">
      <span className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-slate-300 shadow-sm">
        <BarChart3 className="h-4 w-4" />
      </span>
      <p className="text-[11px] font-medium text-slate-500">{message}</p>
      <p className="mt-1 text-[9px] text-slate-400">Try another channel, filter, or reporting period.</p>
    </div>
  );
}

function AnalyticsEmptyState({ channelLabel, dateRangeLabel, tx }) {
  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
      <div className="flex flex-col items-center px-6 py-10 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-500">
          <BarChart3 className="h-6 w-6" />
        </span>
        <h2 className="mt-4 text-[16px] font-bold text-slate-800">
          {tx('emptyAnalyticsTitle', `No ${channelLabel} analytics for this selection`)}
        </h2>
        <p className="mt-1.5 max-w-lg text-[11px] leading-relaxed text-slate-500">
          {tx('emptyAnalyticsHelp', `There is no campaign activity for ${dateRangeLabel}. Adjust the filters or choose a period with completed campaigns.`)}
        </p>
      </div>
      <div className="grid border-t border-slate-100 bg-slate-50/60 sm:grid-cols-3">
        {[
          [<Send key="campaign" className="h-4 w-4" />, tx('emptyAnalyticsCampaigns', 'Campaign activity'), tx('emptyAnalyticsCampaignsHelp', 'Sent campaigns will populate your delivery metrics.')],
          [<TrendingUp key="trends" className="h-4 w-4" />, tx('emptyAnalyticsTrends', 'Performance trends'), tx('emptyAnalyticsTrendsHelp', 'Daily results will appear as provider events arrive.')],
          [<Lightbulb key="insights" className="h-4 w-4" />, tx('emptyAnalyticsInsights', 'Useful insights'), tx('emptyAnalyticsInsightsHelp', 'Recommendations appear only when enough real data exists.')],
        ].map(([icon, title, description]) => (
          <div key={title} className="flex gap-3 border-b border-slate-100 p-4 last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-slate-400 shadow-sm">
              {icon}
            </span>
            <div>
              <p className="text-[11px] font-semibold text-slate-700">{title}</p>
              <p className="mt-0.5 text-[9px] leading-relaxed text-slate-400">{description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function StatCardInfoIcon({ infoText }) {
  const { tx } = useAnalyticsContext();
  const [open, setOpen] = useState(false);
  const iconRef = useRef(null);
  const [coords, setCoords] = useState({ top: 0, left: 0 });

  useLayoutEffect(() => {
    if (!open || !iconRef.current) return undefined;
    const rect = iconRef.current.getBoundingClientRect();
    const TOOLTIP_WIDTH = 200;
    const GAP = 8;
    const viewportWidth = window.innerWidth;
    // Default: center the tooltip under the icon
    let left = rect.left + rect.width / 2 - TOOLTIP_WIDTH / 2;
    // If tooltip would overflow the right edge, shift it left
    if (left + TOOLTIP_WIDTH > viewportWidth - 8) {
      left = viewportWidth - TOOLTIP_WIDTH - 8;
    }
    // If tooltip would overflow the left edge (sidebar), shift it right
    if (left < 8) {
      left = 8;
    }
    setCoords({ top: rect.bottom + GAP, left });
    return undefined;
  }, [open]);

  if (!infoText) return null;
  return (
    <div
      className="relative shrink-0"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        ref={iconRef}
        type="button"
        className="text-slate-300 transition-colors hover:text-slate-500 focus:outline-none focus:text-slate-500"
        aria-label={tx('infoTooltipAria', 'More info')}
        onClick={() => setOpen((v) => !v)}
      >
        <Info className="h-3.5 w-3.5" />
      </button>
      {open && typeof document !== 'undefined'
        ? createPortal(
            <div
              style={{ position: 'fixed', top: coords.top, left: coords.left, width: 200, zIndex: 9999 }}
              className="rounded-lg border border-slate-200 bg-white p-2.5 text-[11px] leading-relaxed text-slate-600 shadow-lg"
              role="tooltip"
            >
              {infoText}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

function ScopeDetailCard({ campaign, template, tx }) {
  const detail = campaign || template;
  if (!detail) return null;
  const isCampaign = Boolean(campaign);
  const title = isCampaign ? detail.campaignName : detail.templateId;
  const items = isCampaign
    ? [
        [tx('filterChannel', 'Channel'), detail.channel],
        [tx('filterTemplate', 'Template'), detail.templateId],
        [tx('funnelAudienceSize', 'Audience Size'), formatCount(detail.audienceSize)],
      ]
    : [
        [tx('filterChannel', 'Channel'), detail.channel],
        [tx('templateCategory', 'Category'), detail.templateCategory],
        [tx('campaignsLabel', 'Campaigns'), detail.campaignsRun],
      ];

  return (
    <section className="mt-4 overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50/80 via-white to-violet-50/60 shadow-sm">
      <div className="flex flex-col gap-4 px-5 py-4 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-200">
            {isCampaign ? <Send className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
          </span>
          <div className="min-w-0">
            <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-blue-600">
              {isCampaign ? tx('campaignDetail', 'Campaign detail') : tx('templateDetail', 'Template detail')}
            </p>
            <h2 className="mt-0.5 truncate text-[15px] font-bold text-slate-900" title={title}>{title || '—'}</h2>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
          {items.map(([label, value]) => (
            <div key={label} className="min-w-[90px]">
              <p className="text-[9px] text-slate-400">{label}</p>
              <p className="mt-0.5 max-w-[150px] truncate text-[11px] font-semibold text-slate-700" title={String(value ?? '—')}>{value ?? '—'}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function SectionHeader({ title, subtitle, action }) {
  return (
    <div className="mb-3.5 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-[14px] font-bold tracking-tight text-slate-800">{title}</h2>
        {subtitle ? <p className="mt-0.5 text-[10px] text-slate-400">{subtitle}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export default function CombinedAnalyticsDashboard() {
  const [exporting, setExporting] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const scrollRef = useRef(null);
  const toast = useToast();
  const {
    filterMode,
    customRange,
    channel: overviewChannel,
    setChannel: setOverviewChannel,
    language,
    triggerRefresh,
    tx,
  } = useAnalyticsContext();
  const {
    setCampaignId,
    setTemplateFilterId,
  } = useCombinedFilters();

  const {
    summary,
    dailyTrend,
    campaignList,
    templatePerf,
    funnel,
    channels: overviewChannels,
    campaignDetail,
    templateDetail,
    loading,
    error,
    asOf,
  } = useCombinedAnalyticsData();

  const effectiveRange = useMemo(() => {
    if (filterMode === 'custom') return customRange;
    return getDateRangeForFilterMode(filterMode);
  }, [filterMode, customRange]);

  const visibleOverviewChannels = overviewChannels;

  const dateRangeMeta = useMemo(
    () => mapDateRangeLabel(effectiveRange, filterMode, language),
    [effectiveRange, filterMode, language],
  );
  const dateRangeLabel = useMemo(() => {
    if (!dateRangeMeta) return tx('periodSelected');
    if (dateRangeMeta.type === 'text') return dateRangeMeta.text;
    return tx(dateRangeMeta.key, dateRangeMeta.key);
  }, [dateRangeMeta, tx]);
  const selectedChannelLabel = useMemo(() => {
    const option = CHANNEL_OPTIONS.find((item) => item.value === overviewChannel);
    return option?.labelKey ? tx(option.labelKey, option.label) : tx('filterAllChannels', 'all-channel');
  }, [overviewChannel, tx]);
  const stats = useMemo(() => mapStatsCards(summary), [summary]);
  const statusPie = useMemo(() => mapStatusPie(summary), [summary]);
  const timeData = useMemo(() => mapTimeSeries(dailyTrend, language), [dailyTrend, language]);
  const channelBreakdown = useMemo(() => mapChannelBreakdown(overviewChannels), [overviewChannels]);
  const funnelSegments = useMemo(() => mapFunnelSegments(funnel), [funnel]);
  const topCampaigns = useMemo(
    () => mapTopCampaigns(campaignList, funnel, language),
    [campaignList, funnel, language],
  );
  const templateRows = useMemo(() => mapTemplateRows(templatePerf), [templatePerf]);
  const responseRateData = useMemo(
    () => mapResponseRateSeries(dailyTrend, language),
    [dailyTrend, language],
  );
  const quickInsights = useMemo(
    () => mapQuickInsights(summary, templatePerf, campaignList),
    [summary, templatePerf, campaignList],
  );
  const activityLog = useMemo(() => mapActivityLog(dailyTrend, language), [dailyTrend, language]);

  const fillTx = (key, vars = {}, fallback) => {
    let text = tx(key, fallback || key);
    Object.entries(vars).forEach(([name, value]) => {
      text = text.replace(new RegExp(`\\{${name}\\}`, 'g'), String(value ?? ''));
    });
    return text;
  };

  const translateStatusLabel = (keyOrName) => {
    const map = {
      Delivered: 'statDelivered',
      Read: 'statRead',
      Responded: 'statResponded',
      Clicked: 'statClicked',
      Failed: 'statFailed',
      Pending: 'statusPending',
      Submitted: 'funnelSubmitted',
      Accepted: 'funnelAccepted',
      Sent: 'funnelSent',
    };
    const key = map[keyOrName] || keyOrName;
    return tx(key, keyOrName);
  };

  const hasData = useMemo(
    () => Boolean(
      (summary && [summary.total_submitted, summary.total_delivered, summary.total_read, summary.total_clicked, summary.total_failed]
        .some((value) => Number(value) > 0))
      || (Array.isArray(campaignList) && campaignList.length > 0)
      || (Array.isArray(templatePerf) && templatePerf.length > 0),
    ),
    [summary, campaignList, templatePerf],
  );

  const loadingLabel = tx('loading', 'Loading analytics…');

  const responseRateMax = useMemo(() => {
    const peak = responseRateData.reduce((m, r) => Math.max(m, r.value), 0);
    return Math.max(10, Math.ceil(peak / 10) * 10);
  }, [responseRateData]);

  const handleExport = () => {
    if (loading) return;
    if (!summary && !dailyTrend?.length && !campaignList?.length) {
      toast.error(tx('exportNoData', 'No data to export for the current selection.'));
      return;
    }
    setExporting(true);
    try {
      downloadCombinedAnalyticsReport({
        summary,
        dailyTrend,
        campaignList,
        templatePerf,
        funnel,
        activityLog,
        dateRangeLabel,
      });
      toast.success(tx('exportSuccess', 'Report exported successfully.'));
    } catch {
      toast.error(tx('exportFailed', 'Export failed. Please try again.'));
    } finally {
      setExporting(false);
    }
  };

  const handleNotify = (message, type = 'success') => {
    if (type === 'error') toast.error(message);
    else toast.success(message);
  };

  const handleChannelChange = (nextChannel) => {
    setCampaignId('');
    setTemplateFilterId('');
    setOverviewChannel(nextChannel);
  };

  const bodyToolbar = (
    <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-3">
        <span className="mr-1 shrink-0 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
          {tx('refineResults', 'Refine results')}
        </span>
        <CombinedAnalyticsFilters
          disabled={loading}
          onNotify={handleNotify}
          campaigns={campaignList}
          templates={templatePerf}
          include={['campaign', 'template', 'contact']}
        />
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <CombinedDateRangeControl disabled={loading} />
          <button
            type="button"
            onClick={handleExport}
            disabled={loading || exporting}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 text-[12px] font-semibold text-blue-700 transition-all hover:border-blue-300 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {exporting ? (
              <Loader2 size={14} className="animate-spin" aria-hidden />
            ) : (
              <Download size={14} aria-hidden />
            )}
            {exporting ? tx('exportingReport', 'Exporting…') : tx('exportReport', 'Export Report')}
          </button>
        </div>
      </div>
      <ChannelSelector
        value={overviewChannel}
        onChange={handleChannelChange}
        disabled={loading}
      />
    </section>
  );

  const headerRight = (
    <ActionBtn
      onClick={triggerRefresh}
      title={tx('refreshDataTitle', 'Refresh analytics')}
    >
      {loading ? <Spinner size={16} /> : <RefreshCw size={16} />}
    </ActionBtn>
  );

  if (error) {
    return (
      <PageWrapper
        title={tx('pageTitle', 'Advanced Analytics')}
        subtitle={tx('pageSubtitle', 'Deep performance insights across your marketing campaigns')}
        icon={BarChart3}
        headerRight={headerRight}
        contentClass="flex min-h-0 flex-1 flex-col overflow-hidden"
      >
        <SubPageWrapper>
          <div className="flex min-h-[40vh] items-center justify-center">
            <div className="max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center">
              <p className="text-sm font-semibold text-slate-900">
                {tx('errorTitle', 'Unable to load analytics')}
              </p>
              <p className="mt-2 text-xs text-slate-500">{error}</p>
              <button
                type="button"
                onClick={triggerRefresh}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white"
              >
                <RefreshCw className="h-4 w-4" />
                {tx('retry', 'Retry')}
              </button>
            </div>
          </div>
        </SubPageWrapper>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper
      title={tx('pageTitle', 'Advanced Analytics')}
      subtitle={tx('pageSubtitle', 'Deep performance insights across your marketing campaigns')}
      icon={BarChart3}
      headerRight={headerRight}
      contentClass="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <SubPageWrapper innerClassName="relative font-sans text-slate-900">
        {bodyToolbar}
        <ScopeDetailCard campaign={campaignDetail} template={templateDetail} tx={tx} />
        {loading && !hasData ? (
          <AnalyticsLoading label={loadingLabel} />
        ) : !hasData ? (
          <AnalyticsEmptyState
            channelLabel={selectedChannelLabel}
            dateRangeLabel={dateRangeLabel}
            tx={tx}
          />
        ) : (
        <div ref={scrollRef} className="relative">
      {loading && hasData ? (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#f0f2f5]/75 backdrop-blur-[2px]">
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#e9edef] bg-white px-8 py-6 shadow-[0_8px_30px_rgba(11,20,26,0.08)]">
            <Spinner size={32} />
            <p className="text-[12px] font-medium text-[#667781]">{loadingLabel}</p>
          </div>
        </div>
      ) : null}

      {/* ─── TIER 1: Headline KPIs ─────────────────────────────────── */}
      <div id="section-overview" className="scroll-mt-6 mt-6">
        <SectionHeader
          title={tx('sectionKpis', 'Key Metrics')}
          subtitle={tx('sectionKpisSubtitle', 'Your campaign performance at a glance')}
        />
        {stats.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {stats.map((s) => {
            const Icon = STAT_ICONS[s.iconKey] || Send;
            const label = tx(s.labelKey, s.label || s.labelKey);
            const infoText = tx(`${s.labelKey}Info`, '');
            const delta = s.deltaKey
              ? fillTx(s.deltaKey, { count: s.deltaCount }, `${s.deltaCount} campaigns`)
              : s.delta;
            return (
              <div key={s.labelKey} className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm">
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${s.iconBg}`}>
                  <Icon className={`h-5 w-5 ${s.iconColor}`} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[20px] font-bold leading-none tracking-tight text-slate-900">{s.value}</span>
                    {delta && delta !== '—' ? (
                      <span className={`shrink-0 text-[10px] font-semibold ${s.deltaColor}`}>{delta}</span>
                    ) : null}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between">
                    <span className="truncate text-[10px] font-medium text-slate-500">{label}</span>
                    <StatCardInfoIcon infoText={infoText} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        ) : (
          <ChartPlaceholder message={tx('emptySummaryData', 'Summary metrics are not available for this selection')} />
        )}
      </div>

      {/* ─── Channel Overview (WhatsApp / SMS / Email) ──────────────── */}
      <div id="section-channels" className="scroll-mt-6 mt-6">
        <SectionHeader
          title={tx('channelOverview', 'Channel Overview')}
          subtitle={tx('channelOverviewSubtitle', 'Performance breakdown by messaging channel')}
        />
        {loading && !visibleOverviewChannels.length ? (
          <div className="flex items-center justify-center py-8 text-slate-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            <span className="text-xs">{tx('loadingChannels', 'Loading channel data…')}</span>
          </div>
        ) : !visibleOverviewChannels.length ? (
          <ChartPlaceholder message={tx('emptyChannelOverview', 'No channel data for this period')} />
        ) : overviewChannel ? (
          <ChannelDetailCard channel={visibleOverviewChannels[0]} />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {visibleOverviewChannels.map((ch) => {
              const channelIcon = ch.channelKey === 'whatsapp' ? FaWhatsapp
                : ch.channelKey === 'sms' ? FaCommentSms
                : FaEnvelope;
              const ChannelIcon = channelIcon;
              const channelColor = ch.channelKey === 'whatsapp' ? 'text-green-600 bg-green-50'
                : ch.channelKey === 'sms' ? 'text-blue-600 bg-blue-50'
                : 'text-purple-600 bg-purple-50';
              const accentBar = ch.channelKey === 'whatsapp' ? 'bg-green-500'
                : ch.channelKey === 'sms' ? 'bg-blue-500'
                : 'bg-purple-500';
              const metrics = [
                { label: tx('funnelAudienceSize', 'Audience Size'), value: ch.audienceSize, available: true },
                { label: tx('colDelivered', 'Delivered'), value: ch.delivered, available: ch.availability.delivered !== false },
                { label: tx('colRead', 'Read'), value: ch.read, available: ch.availability.read !== false },
                { label: tx('colResponded', 'Responded'), value: ch.responded, available: ch.availability.responded !== false },
                { label: tx('statClicked', 'Clicked'), value: ch.clicked, available: ch.availability.clicked !== false },
                { label: tx('colFailed', 'Failed'), value: ch.failed, available: ch.availability.failed !== false },
              ];
              return (
                <div key={ch.channelKey} className="relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                  <div className={`absolute inset-x-0 top-0 h-1 ${accentBar}`} />
                  <div className="flex items-center gap-2.5 px-4 pb-3 pt-4">
                    <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${channelColor}`}>
                      <ChannelIcon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-[13px] font-semibold text-slate-800">{ch.channel}</h4>
                      <p className="text-[9px] text-slate-400">
                        {ch.totalCampaigns} {tx('campaignsLabel', 'campaigns')} · {tx('selectedPeriod', 'selected period')}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 border-y border-slate-100 bg-slate-50/50">
                    {metrics.map((m) => (
                      <div key={m.label} className="border-r border-slate-100 px-3 py-3 text-center last:border-r-0">
                        <div className="text-[15px] font-bold tabular-nums text-slate-800">
                          {m.available ? formatCount(m.value) : '—'}
                        </div>
                        <div className="mt-0.5 truncate text-[9px] font-medium text-slate-500" title={m.label}>{m.label}</div>
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 divide-x divide-slate-100 px-4 py-2.5">
                    <div>
                      <span className="text-[9px] text-slate-400">{tx('deliveryRate', 'Delivery rate')}</span>
                      <span className="ml-2 text-[11px] font-semibold text-slate-700">
                        {ch.deliveryRate != null ? `${ch.deliveryRate}%` : '—'}
                      </span>
                    </div>
                    <div className="pl-4">
                      <span className="text-[9px] text-slate-400">{tx('readRate', 'Read rate')}</span>
                      <span className="ml-2 text-[11px] font-semibold text-slate-700">
                        {ch.readRate != null ? `${ch.readRate}%` : '—'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ─── TIER 2: Performance Trends ────────────────────────────── */}
      <div id="section-trends" className="scroll-mt-6 mt-6">
        <SectionHeader
          title={tx('sectionTrendsTitle', 'Performance Trends')}
          subtitle={tx('sectionTrendsSubtitle', 'See how your campaigns are doing over time')}
        />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
          {/* Message Status Over Time — 60% width */}
          <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm lg:col-span-3">
            <div className="shrink-0 border-b border-slate-100 pb-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">{tx('messageStatusOverTime', 'Message Status Over Time')}</h3>
                  <p className="mt-0.5 text-[11px] text-slate-400">{tx('messageFlowTrendSubtitle', 'Daily audience, delivery, engagement, and failure volume')}</p>
                </div>
                {asOf ? (
                  <span className="shrink-0 rounded-md bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-500 border border-slate-200/60">
                    {formatAsOfTimestamp(asOf, language)}
                  </span>
                ) : null}
              </div>
            </div>
            <div className="mt-3 flex min-h-[220px] flex-1 flex-col">
              {timeData.length ? (
                <>
                  <div className="flex-1 min-h-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={timeData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                        <CartesianGrid stroke="#f1f5f9" vertical={false} />
                        <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickMargin={8} />
                        <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickMargin={4} width={48} tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(v >= 10000 ? 0 : 1)}K` : v} />
                        <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8, border: '1px solid #e2e8f0' }} />
                        <Line type="monotone" dataKey="Audience" name={tx('funnelAudienceSize', 'Audience Size')} stroke="#2563eb" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                        <Line type="monotone" dataKey="Delivered" name={tx('statDelivered', 'Delivered')} stroke="#10b981" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                        <Line type="monotone" dataKey="Read" name={tx('statRead', 'Read')} stroke="#0ea5e9" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                        <Line type="monotone" dataKey="Responded" name={tx('statResponded', 'Responded')} stroke="#f97316" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                        <Line type="monotone" dataKey="Clicked" name={tx('statClicked', 'Clicked')} stroke="#8b5cf6" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                        <Line type="monotone" dataKey="Failed" name={tx('statFailed', 'Failed')} stroke="#ef4444" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  {/* Custom legend — wraps cleanly, no overlap */}
                  <div className="mt-2 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-slate-100 pt-2.5">
                    {[
                      { key: 'Audience', color: '#2563eb', label: tx('funnelAudienceSize', 'Audience Size') },
                      { key: 'Delivered', color: '#10b981', label: tx('statDelivered', 'Delivered') },
                      { key: 'Read', color: '#0ea5e9', label: tx('statRead', 'Read') },
                      { key: 'Responded', color: '#f97316', label: tx('statResponded', 'Responded') },
                      { key: 'Clicked', color: '#8b5cf6', label: tx('statClicked', 'Clicked') },
                      { key: 'Failed', color: '#ef4444', label: tx('statFailed', 'Failed') },
                    ].map((item) => (
                      <span key={item.key} className="inline-flex items-center gap-1.5 text-[10px] text-slate-600">
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: item.color }} />
                        {item.label}
                      </span>
                    ))}
                  </div>
                </>
              ) : (
                <ChartPlaceholder message={tx('emptyTrendPeriod', 'No trend data for this period')} />
              )}
            </div>
          </div>

          {/* Response Rate Over Time — 40% width */}
          <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm lg:col-span-2">
            <div className="shrink-0 border-b border-slate-100 pb-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">{tx('readRateOverTime', 'Read Rate Over Time')}</h3>
                  <p className="mt-0.5 text-[11px] text-slate-400">{tx('readRateOverTimeSubtitle', 'Percentage of delivered messages read each day')}</p>
                </div>
                {asOf ? (
                  <span className="shrink-0 rounded-md bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-500 border border-slate-200/60">
                    {formatAsOfTimestamp(asOf, language)}
                  </span>
                ) : null}
              </div>
            </div>
            <div className="mt-3 flex min-h-[220px] flex-1 flex-col">
              {responseRateData.length ? (
                <>
                  <div className="flex-1 min-h-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={responseRateData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                        <CartesianGrid stroke="#f1f5f9" vertical={false} />
                        <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickMargin={8} />
                        <YAxis
                          tick={{ fontSize: 10, fill: '#94a3b8' }}
                          axisLine={false}
                          tickLine={false}
                          tickMargin={4}
                          width={40}
                          tickFormatter={(v) => `${v}%`}
                          domain={[0, responseRateMax]}
                        />
                        <Tooltip formatter={(v) => [`${v}%`, tx('readRate', 'Read rate')]} contentStyle={{ fontSize: 11, borderRadius: 8, border: '1px solid #e2e8f0' }} />
                        <Line type="monotone" dataKey="value" stroke="#2563eb" strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  {/* Custom legend */}
                  <div className="mt-2 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-slate-100 pt-2.5">
                    <span className="inline-flex items-center gap-1.5 text-[10px] text-slate-600">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: '#2563eb' }} />
                      {tx('readRate', 'Read rate')}
                    </span>
                  </div>
                </>
              ) : (
                <ChartPlaceholder message={tx('emptyResponseTrend', 'No response trend data')} />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ─── TIER 3: Detailed Breakdown ────────────────────────────── */}
      <div id="section-breakdown" className="scroll-mt-6 mt-6">
        <SectionHeader
          title={tx('sectionBreakdownTitle', 'Detailed Breakdown')}
          subtitle={tx('sectionBreakdownSubtitle', 'Drill into specific metrics and segments')}
        />

        {/* Row 1: Three pie charts — 30% / 30% / 40% */}
        <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${overviewChannel ? 'lg:grid-cols-2' : 'lg:grid-cols-10'}`}>
          {/* Message Status Overview — 30% */}
          <div className={`flex flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm ${overviewChannel ? '' : 'lg:col-span-3'}`}>
            <div className="shrink-0 border-b border-slate-100 pb-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">{tx('messageStatusOverview', 'Delivery Progress')}</h3>
                  <p className="mt-0.5 text-[11px] text-slate-400">{tx('messageStatusOverviewSubtitle', 'Progress against the selected audience')}</p>
                </div>
                <span className="text-right text-[15px] font-bold tabular-nums text-slate-800">{formatCount(statusPie.total)}</span>
              </div>
            </div>
            {statusPie.legend.length ? (
              <div className="mt-3 space-y-3">
                {statusPie.legend.map(([n, count, percentage, color]) => (
                  <div key={n}>
                    <div className="flex items-center gap-2 text-[10px]">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />
                      <span className="min-w-0 flex-1 truncate font-medium text-slate-600">{translateStatusLabel(n)}</span>
                      <span className="shrink-0 tabular-nums text-slate-400">{percentage}</span>
                      <span className="w-12 shrink-0 text-right font-semibold tabular-nums text-slate-700">{count}</span>
                    </div>
                    <div className="ml-4 mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full" style={{ width: percentage, background: color }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <ChartPlaceholder message={tx('emptyStatusData', 'No status data')} />
            )}
          </div>

          {/* Performance by Channel — 30% */}
          {!overviewChannel ? (
          <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm lg:col-span-3">
            <div className="shrink-0 border-b border-slate-100 pb-3">
              <h3 className="text-sm font-semibold text-slate-800">{tx('performanceByChannel', 'Performance by Channel')}</h3>
              <p className="mt-0.5 text-[11px] text-slate-400">{tx('performanceByChannelSubtitle', 'Messages sent through each channel')}</p>
            </div>
            <div className="flex items-center gap-3 pt-3">
              <div className="relative h-[150px] w-[150px] shrink-0">
                {channelBreakdown.slices.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={channelBreakdown.slices} dataKey="value" innerRadius={45} outerRadius={68} paddingAngle={1}>
                        {channelBreakdown.slices.map((e, i) => <Cell key={i} fill={e.color} />)}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <ChartPlaceholder message={tx('emptyChannelData', 'No channel data')} />
                )}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-base font-bold text-slate-800">{formatCount(channelBreakdown.total)}</span>
                  <span className="text-[9px] text-slate-500">{tx('statTotalSent', 'Audience Size')}</span>
                </div>
              </div>
              <div className="flex flex-1 flex-col justify-center gap-2.5 text-[11px]">
                {channelBreakdown.legend.length ? channelBreakdown.legend.map(([n, count, , c]) => (
                  <div key={n} className="flex items-center gap-2">
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full" style={{ background: `${c}20` }}>
                      <MessageCircle className="h-2.5 w-2.5" style={{ color: c }} />
                    </div>
                    <span className="truncate text-slate-600">{n}</span>
                    <span className="ml-auto shrink-0 font-medium text-slate-700">{count}</span>
                  </div>
                )) : null}
              </div>
            </div>
          </div>
          ) : null}

          {/* Funnel Stages — 40% */}
          <div id="section-conversions" className={`flex flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm ${overviewChannel ? '' : 'sm:col-span-2 lg:col-span-4'}`}>
            <div className="shrink-0 border-b border-slate-100 pb-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">{tx('analyticsFlowTitle', 'Engagement Flow')}</h3>
                  <p className="mt-0.5 text-[11px] text-slate-400">{tx('analyticsFlowSubtitle', 'Audience Size → Delivered → Read → Responded → Clicked → Failed')}</p>
                </div>
                <span className="text-right text-[15px] font-bold tabular-nums text-slate-800">{formatCount(funnelSegments.total)}</span>
              </div>
            </div>
            {funnelSegments.slices.length ? (
              <div className="mt-3 space-y-3">
                {funnelSegments.slices.map((segment) => {
                  const rawPercentage = segment.available && funnelSegments.total > 0
                    ? (segment.value / funnelSegments.total) * 100
                    : null;
                  const percentage = rawPercentage != null && rawPercentage <= 100 ? rawPercentage : null;
                  return (
                    <div key={segment.nameKey || segment.name}>
                      <div className="flex items-center gap-2 text-[10px]">
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: segment.color }} />
                        <span className="min-w-0 flex-1 truncate font-medium text-slate-600">
                          {translateStatusLabel(segment.nameKey || segment.name)}
                        </span>
                        <span className="shrink-0 tabular-nums text-slate-400">{percentage == null ? '—' : `${percentage.toFixed(1)}%`}</span>
                        <span className="w-12 shrink-0 text-right font-semibold tabular-nums text-slate-700">{segment.available ? formatCount(segment.value) : '—'}</span>
                      </div>
                      <div className="ml-4 mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full" style={{ width: `${percentage ?? 0}%`, background: segment.color }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <ChartPlaceholder message={tx('emptyFunnelData', 'No funnel data')} />
            )}
          </div>
        </div>

        {/* Row 2: Top 5 Campaigns (full width) */}
        <div id="section-audience" className={`mt-4 flex flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm ${campaignDetail ? 'hidden' : ''}`}>
          <div className="shrink-0 border-b border-slate-100 pb-3">
            <h3 className="text-sm font-semibold text-slate-800">{tx('topCampaignsPerformance', 'Top 5 Campaigns')}</h3>
            <p className="mt-0.5 text-[11px] text-slate-400">{tx('topCampaignsSubtitle', 'Best performing campaigns by messages sent')}</p>
          </div>
          <div className="mt-3 overflow-x-auto custom-scrollbar">
            <table className="w-full min-w-[640px] text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-left text-[10px] uppercase tracking-wide text-slate-400">
                  <th className="w-6 pb-2.5 font-semibold">#</th>
                  <th className="pb-2.5 font-semibold">{tx('colCampaign', 'Campaign')}</th>
                  <th className="pb-2.5 text-right font-semibold">{tx('colSent', 'Audience Size')}</th>
                  <th className="pb-2.5 text-right font-semibold">{tx('colDelivered', 'Delivered')}</th>
                  <th className="pb-2.5 text-right font-semibold">{tx('colRead', 'Read')}</th>
                  <th className="pb-2.5 text-right font-semibold">{tx('colResponded', 'Responded')}</th>
                  <th className="pb-2.5 text-right font-semibold">{tx('statClicked', 'Clicked')}</th>
                  <th className="pb-2.5 text-right font-semibold">{tx('colFailed', 'Failed')}</th>
                </tr>
              </thead>
              <tbody>
                {topCampaigns.length ? topCampaigns.map((c, idx) => (
                  <tr key={c.i} className={`border-b border-slate-50 transition-colors hover:bg-blue-50/50 ${idx % 2 === 1 ? 'bg-slate-50/40' : ''}`}>
                    <td className="py-2.5 text-slate-300">{c.i}</td>
                    <td className="py-2.5 pr-2">
                      <div className="truncate font-medium text-slate-800" title={c.name}>{c.name}</div>
                      <div className="text-[10px] text-slate-400">{c.date}</div>
                    </td>
                    <td className="py-2.5 pr-2 text-right font-semibold tabular-nums text-slate-700">{c.sent}</td>
                    <td className="py-2.5 pr-2 text-right tabular-nums text-slate-600">{c.delivered}</td>
                    <td className="py-2.5 pr-2 text-right tabular-nums text-slate-600">{c.read}</td>
                    <td className="py-2.5 pr-2 text-right tabular-nums text-slate-600">{c.resp}</td>
                    <td className="py-2.5 pr-2 text-right tabular-nums text-violet-600">{c.clicked}</td>
                    <td className="py-2.5 text-right tabular-nums text-red-600">{c.failed}</td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-slate-400">
                      {tx('emptyCampaignsSelection', 'No campaigns for this selection')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Row 3: Template Performance + Quick Insights side by side */}
        <div id="section-engagement" className="mt-4 grid grid-cols-1 items-stretch gap-4 lg:grid-cols-3">
          {/* Template Performance — takes 2 columns */}
          <div className={`flex flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm lg:col-span-2 ${(campaignDetail || templateDetail) ? 'hidden' : ''}`}>
            <div className="shrink-0 border-b border-slate-100 pb-3">
              <h3 className="text-sm font-semibold text-slate-800">{tx('templatePerformance', 'Template Performance')}</h3>
              <p className="mt-0.5 text-[11px] text-slate-400">{tx('templatePerformanceSubtitle', 'How each message template is performing')}</p>
            </div>
            <div className="mt-3 overflow-x-auto custom-scrollbar">
              <table className="w-full min-w-[480px] text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-[10px] uppercase tracking-wide text-slate-400">
                    <th className="pb-2.5 font-semibold">{tx('colTemplate', 'Template')}</th>
                    <th className="pb-2.5 text-right font-semibold">{tx('colSent', 'Audience Size')}</th>
                    <th className="pb-2.5 text-right font-semibold">{tx('colDelivered', 'Delivered')}</th>
                    <th className="pb-2.5 text-right font-semibold">{tx('colRead', 'Read')}</th>
                    <th className="pb-2.5 text-right font-semibold">{tx('colResponded', 'Responded')}</th>
                    <th className="pb-2.5 text-right font-semibold">{tx('statClicked', 'Clicked')}</th>
                    <th className="pb-2.5 text-right font-semibold">{tx('colFailed', 'Failed')}</th>
                  </tr>
                </thead>
                <tbody>
                  {templateRows.length ? templateRows.map((row, idx) => (
                    <tr key={row.id} className={`border-b border-slate-50 transition-colors hover:bg-blue-50/50 ${idx % 2 === 1 ? 'bg-slate-50/40' : ''}`}>
                      <td className="max-w-[180px] py-2.5 pr-2">
                        <span className="truncate font-medium text-slate-800" title={row.name}>{row.name}</span>
                      </td>
                      <td className="py-2.5 pr-2 text-right font-semibold tabular-nums text-slate-700">{row.sent}</td>
                      <td className="py-2.5 pr-2 text-right tabular-nums text-slate-600">{row.delivered}</td>
                      <td className="py-2.5 pr-2 text-right tabular-nums text-slate-600">{row.read}</td>
                      <td className="py-2.5 pr-2 text-right tabular-nums text-slate-600">{row.responded}</td>
                      <td className="py-2.5 pr-2 text-right tabular-nums text-violet-600">{row.clicked}</td>
                      <td className="py-2.5 text-right tabular-nums text-red-600">{row.failed}</td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-slate-400">
                        {tx('emptyTemplatesSelection', 'No template data for this selection')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Quick Insights — takes 1 column */}
          <div className={`flex flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm ${(campaignDetail || templateDetail) ? 'lg:col-span-3' : ''}`}>
            <div className="shrink-0 border-b border-slate-100 pb-3">
              <h3 className="text-sm font-semibold text-slate-800">{tx('quickInsights', 'Quick Insights')}</h3>
              <p className="mt-0.5 text-[11px] text-slate-400">{tx('quickInsightsSubtitle', 'Key takeaways at a glance')}</p>
            </div>
            <div className="mt-3 flex flex-1 flex-col gap-2">
              {quickInsights.length ? quickInsights.map((insight) => {
                const Icon = INSIGHT_ICONS[insight.iconKey] || TrendingUp;
                const titleVars = { ...(insight.titleVars || {}) };
                if (titleVars.nameFallbackKey) {
                  if (!titleVars.name) {
                    titleVars.name = tx(titleVars.nameFallbackKey, titleVars.nameFallbackKey);
                  }
                  delete titleVars.nameFallbackKey;
                }
                const title = insight.titleKey
                  ? fillTx(insight.titleKey, titleVars, insight.titleKey)
                  : insight.title;
                const subtitle = insight.subtitleKey
                  ? fillTx(insight.subtitleKey, insight.subtitleVars || {}, insight.subtitleKey)
                  : insight.subtitle;
                return (
                  <div key={insight.titleKey || title} className="flex flex-1 items-center gap-2.5 rounded-lg bg-slate-50/60 px-2.5 py-2">
                    <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${insight.iconBg}`}>
                      <Icon className={`h-3.5 w-3.5 ${insight.iconColor}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[11px] font-medium text-slate-800" title={title}>{title}</div>
                      <div className="truncate text-[10px] leading-snug text-slate-500" title={subtitle}>{subtitle}</div>
                    </div>
                  </div>
                );
              }) : (
                <ChartPlaceholder message={tx('emptyInsights', 'Insights will appear once data loads')} />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ─── TIER 4: Activity Log (Reference) ──────────────────────── */}
      <div id="section-activity" className="scroll-mt-6 mt-6 pb-6">
        <SectionHeader
          title={tx('activityLog', 'Activity Log')}
          subtitle={tx('sectionActivitySubtitle', 'Day-by-day breakdown of all campaign activity')}
          action={(
            <button
              type="button"
              onClick={() => setActivityOpen((open) => !open)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50"
            >
              {activityOpen ? tx('collapse', 'Hide activity') : tx('expand', 'View activity')}
              <ChevronRight className={`h-3.5 w-3.5 transition-transform ${activityOpen ? 'rotate-90' : ''}`} />
            </button>
          )}
        />
        {activityOpen ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full min-w-[560px] text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-left text-[10px] uppercase tracking-wide text-slate-400">
                  <th className="pb-2.5 font-semibold">{tx('colDate', 'Date')}</th>
                  <th className="pb-2.5 text-right font-semibold">{tx('colCampaignsUsed', 'Campaigns')}</th>
                  <th className="pb-2.5 text-right font-semibold">{tx('colSent', 'Audience Size')}</th>
                  <th className="pb-2.5 text-right font-semibold">{tx('colDelivered', 'Delivered')}</th>
                  <th className="pb-2.5 text-right font-semibold">{tx('colRead', 'Read')}</th>
                  <th className="pb-2.5 text-right font-semibold">{tx('colResponded', 'Responded')}</th>
                  <th className="pb-2.5 text-right font-semibold">{tx('statClicked', 'Clicked')}</th>
                  <th className="pb-2.5 text-right font-semibold">{tx('colFailed', 'Failed')}</th>
                </tr>
              </thead>
              <tbody>
                {activityLog.length ? activityLog.map((row, idx) => (
                  <tr key={row.id} className={`border-b border-slate-50 transition-colors hover:bg-blue-50/50 ${idx % 2 === 1 ? 'bg-slate-50/40' : ''}`}>
                    <td className="py-2.5 pr-2 font-medium text-slate-800">{row.date}</td>
                    <td className="py-2.5 pr-2 text-right tabular-nums text-slate-500">{row.campaignsRun}</td>
                    <td className="py-2.5 pr-2 text-right font-semibold tabular-nums text-slate-700">{row.submitted}</td>
                    <td className="py-2.5 pr-2 text-right tabular-nums text-slate-600">{row.delivered}</td>
                    <td className="py-2.5 pr-2 text-right tabular-nums text-slate-600">{row.read}</td>
                    <td className="py-2.5 pr-2 text-right tabular-nums text-slate-600">{row.responded}</td>
                    <td className="py-2.5 pr-2 text-right tabular-nums text-violet-600">{row.clicked}</td>
                    <td className="py-2.5 text-right tabular-nums text-red-600">{row.failed}</td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-slate-400">
                      {tx('emptyActivityPeriod', 'No activity for this period')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        ) : null}
      </div>
        </div>
        )}

      </SubPageWrapper>
    </PageWrapper>
  );
}
