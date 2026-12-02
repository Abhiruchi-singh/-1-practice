import React, { useMemo } from 'react';
import {
  CheckCircle,
  Megaphone,
  MessageSquare,
  Send,
  TrendingUp,
  Wallet,
  XCircle,
} from 'lucide-react';
import { REPORT_TYPES } from '../constants.js';
import { useCampaignAnalyticsPair } from '../hooks/useCampaignAnalytics.js';
import { useAnalyticsContext } from '../context/AnalyticsContext.jsx';
import {
  CampaignsRunChart,
  DailyActivityChart,
  DailyCostChart,
  DailyRatesChart,
  PipelineStageChart,
} from '../charts/OverviewCharts.jsx';
import AnalyticsPageShell from '../components/AnalyticsPageShell.jsx';
import AnalyticsSection from '../components/AnalyticsSection.jsx';
import AnalyticsMetricCard from '../components/AnalyticsMetricCard.jsx';
import {
  AnalyticsEmpty,
  AnalyticsError,
  AnalyticsLoading,
} from '../components/AnalyticsStates.jsx';
import {
  formatAnalyticsDate,
  formatCost,
  formatCount,
  formatPercent,
} from '../utils/analyticsNormalize.js';

export default function OverviewTab() {
  const { tx, language, triggerRefresh } = useAnalyticsContext();
  const { dataA: summary, dataB: trend, loading, error, asOf } = useCampaignAnalyticsPair(
    REPORT_TYPES.SUMMARY,
    REPORT_TYPES.DAILY_TREND,
  );

  const hasTrend = useMemo(
    () => Array.isArray(trend) && trend.length > 0,
    [trend],
  );

  if (loading) {
    return (
      <AnalyticsPageShell>
        <AnalyticsLoading label={tx('loading', 'Loading analytics…')} />
      </AnalyticsPageShell>
    );
  }

  if (error) {
    return (
      <AnalyticsPageShell>
        <AnalyticsError
          title={tx('errorTitle', 'Unable to load analytics')}
          message={error}
          onRetry={triggerRefresh}
          retryLabel={tx('retry', 'Retry')}
        />
      </AnalyticsPageShell>
    );
  }

  if (!summary) {
    return (
      <AnalyticsPageShell>
        <AnalyticsEmpty message={tx('empty', 'No message data for this selection.')} />
      </AnalyticsPageShell>
    );
  }

  const kpis = [
    { icon: Megaphone, label: tx('statTotalCampaigns'), value: formatCount(summary.total_campaigns), accent: 'brand' },
    { icon: Send, label: tx('statSubmitted'), value: formatCount(summary.total_submitted), accent: 'violet' },
    { icon: CheckCircle, label: tx('statDelivered'), value: formatCount(summary.total_delivered), accent: 'blue' },
    { icon: MessageSquare, label: tx('statRead'), value: formatCount(summary.total_read), accent: 'sky' },
    { icon: XCircle, label: tx('statFailed'), value: formatCount(summary.total_failed), accent: 'danger' },
    { icon: TrendingUp, label: tx('statDeliveryRate'), value: formatPercent(summary.delivery_rate_pct), accent: 'teal' },
  ];

  const secondaryKpis = [
    { label: tx('statReadRate'), value: formatPercent(summary.read_rate_pct), accent: 'sky' },
    { label: tx('statAcceptanceRate'), value: formatPercent(summary.acceptance_rate_pct), accent: 'violet' },
    { label: tx('totalSpent'), value: formatCost(summary.total_estimated_cost), icon: Wallet, accent: 'amber' },
    {
      label: tx('avgCampaignSize'),
      value: formatCount(summary.avg_campaign_size),
      hint: `${tx('campaignDateRange')}: ${formatAnalyticsDate(summary.earliest_campaign, language)} – ${formatAnalyticsDate(summary.latest_campaign, language)}`,
      accent: 'blue',
    },
  ];

  return (
    <AnalyticsPageShell>
      <AnalyticsSection title={tx('sectionKpis', 'Key metrics')}>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          {kpis.map((k) => (
            <AnalyticsMetricCard key={k.label} icon={k.icon} label={k.label} value={k.value} accent={k.accent} />
          ))}
        </div>
      </AnalyticsSection>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {secondaryKpis.map((k) => (
          <AnalyticsMetricCard
            key={k.label}
            icon={k.icon}
            label={k.label}
            value={k.value}
            hint={k.hint}
            accent={k.accent}
          />
        ))}
      </div>

      {hasTrend ? (
        <>
          <AnalyticsSection
            title={tx('sectionTrends', 'Trends over time')}
            description={tx('sectionTrendsDesc', 'Daily activity, rates, and spend')}
          >
            <DailyActivityChart rows={trend} tx={tx} language={language} asOf={asOf} />
            <div className="mt-4 grid gap-4 xl:grid-cols-2">
              <DailyRatesChart rows={trend} tx={tx} language={language} asOf={asOf} />
              <DailyCostChart rows={trend} tx={tx} language={language} asOf={asOf} />
            </div>
          </AnalyticsSection>

          <AnalyticsSection
            title={tx('sectionPipeline', 'Pipeline & volume')}
            description={tx('sectionPipelineDesc', 'Stage totals and campaign activity')}
          >
            <div className="grid gap-4 xl:grid-cols-2">
              <PipelineStageChart summary={summary} tx={tx} />
              <CampaignsRunChart rows={trend} tx={tx} language={language} asOf={asOf} />
            </div>
          </AnalyticsSection>
        </>
      ) : (
        <>
          <AnalyticsEmpty message={tx('emptyTrend', 'No trend data for this period.')} />
          <PipelineStageChart summary={summary} tx={tx} />
        </>
      )}
    </AnalyticsPageShell>
  );
}
