import React, { useId } from 'react';
import { Area, Bar, Cell, ComposedChart, BarChart, Line, LineChart, Tooltip } from 'recharts';
import ChartCard from './ChartCard.jsx';
import AnalyticsTooltip from './AnalyticsTooltip.jsx';
import { ChartGrid, ChartLegend, ChartXAxis, ChartYAxis } from './chartPrimitives.jsx';
import {
  CHART_COLORS,
  CHART_MARGIN,
  CHART_MARGIN_HBAR,
  CHART_MARGIN_LEFT,
  CHART_HEIGHT_SM,
  PERCENT_DOMAIN,
  rateBarColor,
} from './chartTheme.js';
import { formatCost, formatPercent, normalizeDailyTrend, summaryToPipeline } from '../utils/analyticsNormalize.js';

const fmt = (v) => Number(v).toLocaleString();
const fmtPct = (v) => formatPercent(v);

export function DailyActivityChart({ rows, tx, language, asOf }) {
  const data = normalizeDailyTrend(rows, language);
  const gradId = useId().replace(/:/g, '');
  if (!data.length) return null;

  return (
    <ChartCard
      accent="indigo"
      title={tx('chartDailyActivityTitle', 'Daily message activity')}
      subtitle={tx('chartDailyActivitySubtitle', 'Submitted, delivered, read, and failed volumes by day')}
      asOf={asOf}
      language={language}
    >
      <ComposedChart data={data} margin={CHART_MARGIN_LEFT} barGap={2}>
        <ChartGrid />
        <ChartXAxis dataKey="date" interval="preserveStartEnd" />
        <ChartYAxis width={44} allowDecimals={false} />
        <Tooltip content={<AnalyticsTooltip valueFormatter={fmt} />} />
        <ChartLegend />
        <Bar dataKey="failed" name={tx('statFailed', 'Failed')} fill={CHART_COLORS.failed} fillOpacity={0.45} radius={[4, 4, 0, 0]} barSize={12} />
        <Area type="monotone" dataKey="delivered" name={tx('statDelivered', 'Delivered')} stroke={CHART_COLORS.delivered} fill={`url(#g-${gradId})`} strokeWidth={2.5} />
        <Line type="monotone" dataKey="submitted" name={tx('statSubmitted', 'Submitted')} stroke={CHART_COLORS.submitted} strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey="read" name={tx('statRead', 'Read')} stroke={CHART_COLORS.read} strokeWidth={2} dot={false} />
        <defs>
          <linearGradient id={`g-${gradId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={CHART_COLORS.delivered} stopOpacity={0.35} />
            <stop offset="100%" stopColor={CHART_COLORS.delivered} stopOpacity={0.02} />
          </linearGradient>
        </defs>
      </ComposedChart>
    </ChartCard>
  );
}

export function DailyRatesChart({ rows, tx, language, asOf }) {
  const data = normalizeDailyTrend(rows, language);
  if (!data.length) return null;

  return (
    <ChartCard
      accent="blue"
      title={tx('trendLegend', 'Engagement rate trend')}
      subtitle={tx('chartDailyRatesSubtitle', 'Daily delivery and read rates (% of submitted)')}
      asOf={asOf}
      language={language}
    >
      <LineChart data={data} margin={CHART_MARGIN_LEFT}>
        <ChartGrid />
        <ChartXAxis dataKey="date" interval="preserveStartEnd" />
        <ChartYAxis width={44} domain={PERCENT_DOMAIN} unit="%" />
        <Tooltip content={<AnalyticsTooltip valueFormatter={fmtPct} />} />
        <ChartLegend />
        <Line type="monotone" dataKey="deliveryRate" name={tx('statDeliveryRate', 'Delivery rate')} stroke={CHART_COLORS.delivered} strokeWidth={2.5} dot={{ r: 3, strokeWidth: 0, fill: CHART_COLORS.delivered }} activeDot={{ r: 5 }} />
        <Line type="monotone" dataKey="readRate" name={tx('statReadRate', 'Read rate')} stroke={CHART_COLORS.read} strokeWidth={2.5} dot={{ r: 3, strokeWidth: 0, fill: CHART_COLORS.read }} activeDot={{ r: 5 }} />
      </LineChart>
    </ChartCard>
  );
}

export function DailyCostChart({ rows, tx, language, asOf }) {
  const data = normalizeDailyTrend(rows, language);
  if (!data.length) return null;

  return (
    <ChartCard
      accent="amber"
      title={tx('chartDailyCostTitle', 'Daily spend')}
      subtitle={tx('chartDailyCostSubtitle', 'Estimated campaign cost by day')}
      asOf={asOf}
      language={language}
    >
      <BarChart data={data} margin={CHART_MARGIN_LEFT}>
        <ChartGrid />
        <ChartXAxis dataKey="date" interval="preserveStartEnd" />
        <ChartYAxis width={48} tickFormatter={(v) => `₹${v}`} />
        <Tooltip content={<AnalyticsTooltip valueFormatter={(v) => formatCost(v)} />} />
        <Bar dataKey="dailyCost" name={tx('totalSpent', 'Total spent')} fill={CHART_COLORS.cost} radius={[6, 6, 0, 0]} maxBarSize={32} />
      </BarChart>
    </ChartCard>
  );
}

export function PipelineStageChart({ summary, tx }) {
  const pipeline = summaryToPipeline(summary, tx);
  if (!pipeline.length) return null;

  return (
    <ChartCard accent="violet" title={tx('chartPipelineTitle', 'Message pipeline')} subtitle={tx('chartPipelineSubtitle', 'Total volume at each delivery stage')}>
      <BarChart data={pipeline} layout="vertical" margin={CHART_MARGIN_HBAR}>
        <ChartGrid horizontal={false} vertical />
        <ChartXAxis type="number" allowDecimals={false} />
        <ChartYAxis type="category" dataKey="stage" width={96} />
        <Tooltip content={<AnalyticsTooltip valueFormatter={fmt} />} />
        <Bar dataKey="value" radius={[0, 8, 8, 0]} maxBarSize={24}>
          {pipeline.map((e) => <Cell key={e.stage} fill={e.color} />)}
        </Bar>
      </BarChart>
    </ChartCard>
  );
}

export function CampaignsRunChart({ rows, tx, language, asOf }) {
  const data = normalizeDailyTrend(rows, language);
  if (!data.length) return null;

  return (
    <ChartCard
      accent="slate"
      height={CHART_HEIGHT_SM}
      title={tx('chartCampaignsRunTitle', 'Campaigns per day')}
      subtitle={tx('chartCampaignsRunSubtitle', 'Number of campaigns executed each day')}
      asOf={asOf}
      language={language}
    >
      <BarChart data={data} margin={CHART_MARGIN}>
        <ChartGrid />
        <ChartXAxis dataKey="date" interval="preserveStartEnd" />
        <ChartYAxis width={36} allowDecimals={false} />
        <Tooltip content={<AnalyticsTooltip valueFormatter={fmt} />} />
        <Bar dataKey="campaignsRun" name={tx('statTotalCampaigns', 'Campaigns')} fill={CHART_COLORS.campaignsRun} radius={[5, 5, 0, 0]} maxBarSize={24} />
      </BarChart>
    </ChartCard>
  );
}

export { rateBarColor };
