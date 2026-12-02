import React from 'react';
import { Bar, BarChart, Cell, Legend, Pie, PieChart, Tooltip } from 'recharts';
import ChartCard from './ChartCard.jsx';
import AnalyticsTooltip from './AnalyticsTooltip.jsx';
import { ChartGrid, ChartLegend, ChartXAxis, ChartYAxis } from './chartPrimitives.jsx';
import {
  CHART_COLORS,
  CHART_HEIGHT_SM,
  CHART_MARGIN_HBAR,
  CHART_MARGIN_LEFT,
  PERCENT_DOMAIN,
} from './chartTheme.js';
import { campaignHealthDistribution, formatPercent, topCampaignsByDelivered } from '../utils/analyticsNormalize.js';

const fmt = (v) => Number(v).toLocaleString();
const fmtPct = (v) => formatPercent(v);
const fullName = (_, p) => p?.[0]?.payload?.fullName;

export function CampaignVolumeChart({ rows, tx }) {
  const data = topCampaignsByDelivered(rows, 8);
  if (!data.length) return null;

  return (
    <ChartCard accent="blue" title={tx('chartCampaignTopTitle', 'Top campaigns by deliveries')} subtitle={tx('chartCampaignTopSubtitle', 'Highest delivery volume in this period')}>
      <BarChart data={data} layout="vertical" margin={CHART_MARGIN_HBAR}>
        <ChartGrid horizontal={false} vertical />
        <ChartXAxis type="number" allowDecimals={false} />
        <ChartYAxis type="category" dataKey="name" width={112} />
        <Tooltip content={<AnalyticsTooltip labelFormatter={fullName} valueFormatter={fmt} />} />
        <Bar dataKey="delivered" name={tx('statDelivered', 'Delivered')} fill={CHART_COLORS.delivered} radius={[0, 8, 8, 0]} maxBarSize={20} />
      </BarChart>
    </ChartCard>
  );
}

export function CampaignEngagementChart({ rows, tx }) {
  const data = topCampaignsByDelivered(rows, 6);
  if (!data.length) return null;

  return (
    <ChartCard accent="indigo" title={tx('chartCampaignRatesTitle', 'Engagement rates by campaign')} subtitle={tx('chartCampaignRatesSubtitle', 'Delivery and read rates for top campaigns')}>
      <BarChart data={data} layout="vertical" margin={CHART_MARGIN_HBAR}>
        <ChartGrid horizontal={false} vertical />
        <ChartXAxis type="number" domain={PERCENT_DOMAIN} unit="%" />
        <ChartYAxis type="category" dataKey="name" width={112} />
        <Tooltip content={<AnalyticsTooltip labelFormatter={fullName} valueFormatter={fmtPct} />} />
        <ChartLegend />
        <Bar dataKey="deliveryRate" name={tx('statDeliveryRate', 'Delivery rate')} fill={CHART_COLORS.delivered} radius={[0, 6, 6, 0]} barSize={10} />
        <Bar dataKey="readRate" name={tx('statReadRate', 'Read rate')} fill={CHART_COLORS.read} radius={[0, 6, 6, 0]} barSize={10} />
      </BarChart>
    </ChartCard>
  );
}

export function CampaignVolumeBreakdownChart({ rows, tx }) {
  const data = topCampaignsByDelivered(rows, 6);
  if (!data.length) return null;

  return (
    <ChartCard accent="violet" title={tx('chartCampaignBreakdownTitle', 'Delivery breakdown')} subtitle={tx('chartCampaignBreakdownSubtitle', 'Delivered, read, and failed for top campaigns')}>
      <BarChart data={data} layout="vertical" margin={CHART_MARGIN_HBAR}>
        <ChartGrid horizontal={false} vertical />
        <ChartXAxis type="number" allowDecimals={false} />
        <ChartYAxis type="category" dataKey="name" width={112} />
        <Tooltip content={<AnalyticsTooltip labelFormatter={fullName} valueFormatter={fmt} />} />
        <ChartLegend />
        <Bar dataKey="delivered" stackId="s" name={tx('statDelivered', 'Delivered')} fill={CHART_COLORS.delivered} />
        <Bar dataKey="read" stackId="s" name={tx('statRead', 'Read')} fill={CHART_COLORS.read} />
        <Bar dataKey="failed" stackId="s" name={tx('statFailed', 'Failed')} fill={CHART_COLORS.failed} radius={[0, 8, 8, 0]} />
      </BarChart>
    </ChartCard>
  );
}

export function CampaignHealthChart({ rows, tx }) {
  const data = campaignHealthDistribution(rows);
  if (!data.length) return null;

  const colored = data.map((d) => ({
    ...d,
    name: tx(`health${d.status}`, d.status),
    fill: CHART_COLORS.health[d.status] || CHART_COLORS.health.MODERATE,
  }));
  const total = colored.reduce((s, d) => s + d.value, 0);

  return (
    <ChartCard accent="amber" height={CHART_HEIGHT_SM} title={tx('chartHealthTitle', 'Campaign health')} subtitle={tx('chartHealthSubtitle', 'Distribution by health status')}>
      <PieChart>
        <Pie data={colored} dataKey="value" nameKey="name" cx="50%" cy="46%" innerRadius={56} outerRadius={82} paddingAngle={4} stroke="#fff" strokeWidth={3}>
          {colored.map((e) => <Cell key={e.status} fill={e.fill} />)}
        </Pie>
        <text x="50%" y="46%" textAnchor="middle" dominantBaseline="middle" className="fill-slate-900 text-[18px] font-bold">{total}</text>
        <text x="50%" y="58%" textAnchor="middle" className="fill-slate-400 text-[10px]">{tx('colCampaign', 'Campaigns')}</text>
        <Tooltip content={<AnalyticsTooltip valueFormatter={(v) => `${v} (${total ? ((Number(v) / total) * 100).toFixed(1) : 0}%)`} />} />
        <Legend verticalAlign="bottom" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
      </PieChart>
    </ChartCard>
  );
}
