import React, { useMemo } from 'react';
import { Bar, BarChart, Tooltip } from 'recharts';
import ChartCard from './ChartCard.jsx';
import AnalyticsTooltip from './AnalyticsTooltip.jsx';
import { ChartGrid, ChartLegend, ChartXAxis, ChartYAxis } from './chartPrimitives.jsx';
import {
  CHART_COLORS,
  CHART_HEIGHT_SM,
  CHART_MARGIN_HBAR,
  PERCENT_DOMAIN,
} from './chartTheme.js';
import { formatCost, formatPercent, topTemplatesForCharts } from '../utils/analyticsNormalize.js';

const fmt = (v) => Number(v).toLocaleString();
const fmtPct = (v) => formatPercent(v);
const fullName = (_, p) => p?.[0]?.payload?.fullName;

export function TemplateDeliveryChart({ rows, tx }) {
  const data = useMemo(() => topTemplatesForCharts(rows, 8), [rows]);
  if (!data.length) return null;

  return (
    <ChartCard accent="indigo" title={tx('chartTemplateVolumeTitle', 'Template volume breakdown')} subtitle={tx('chartTemplateVolumeSubtitle', 'Delivered, read, and failed messages per template')}>
      <BarChart data={data} layout="vertical" margin={CHART_MARGIN_HBAR}>
        <ChartGrid horizontal={false} vertical />
        <ChartXAxis type="number" allowDecimals={false} />
        <ChartYAxis type="category" dataKey="name" width={104} />
        <Tooltip content={<AnalyticsTooltip labelFormatter={fullName} valueFormatter={fmt} />} />
        <ChartLegend />
        <Bar dataKey="delivered" stackId="v" name={tx('statDelivered', 'Delivered')} fill={CHART_COLORS.delivered} />
        <Bar dataKey="read" stackId="v" name={tx('statRead', 'Read')} fill={CHART_COLORS.read} />
        <Bar dataKey="failed" stackId="v" name={tx('statFailed', 'Failed')} fill={CHART_COLORS.failed} radius={[0, 8, 8, 0]} />
      </BarChart>
    </ChartCard>
  );
}

export function TemplateRatesChart({ rows, tx }) {
  const data = useMemo(() => topTemplatesForCharts(rows, 8), [rows]);
  if (!data.length) return null;

  return (
    <ChartCard accent="blue" title={tx('chartTemplateRatesTitle', 'Template delivery & read rates')} subtitle={tx('chartTemplateRatesSubtitle', 'Engagement rates compared across templates')}>
      <BarChart data={data} layout="vertical" margin={CHART_MARGIN_HBAR}>
        <ChartGrid horizontal={false} vertical />
        <ChartXAxis type="number" domain={PERCENT_DOMAIN} unit="%" />
        <ChartYAxis type="category" dataKey="name" width={104} />
        <Tooltip content={<AnalyticsTooltip labelFormatter={fullName} valueFormatter={fmtPct} />} />
        <ChartLegend />
        <Bar dataKey="deliveryRate" name={tx('statDeliveryRate', 'Delivery rate')} fill={CHART_COLORS.delivered} radius={[0, 6, 6, 0]} barSize={10} />
        <Bar dataKey="readRate" name={tx('statReadRate', 'Read rate')} fill={CHART_COLORS.read} radius={[0, 6, 6, 0]} barSize={10} />
      </BarChart>
    </ChartCard>
  );
}

export function TemplateTopDeliveredChart({ rows, tx }) {
  const data = useMemo(() => topTemplatesForCharts(rows, 8), [rows]);
  if (!data.length) return null;

  return (
    <ChartCard accent="emerald" title={tx('templateChartTitle', 'Top templates by deliveries')} subtitle={tx('templateChartSubtitle', 'Highest performing templates in this period')}>
      <BarChart data={data} layout="vertical" margin={CHART_MARGIN_HBAR}>
        <ChartGrid horizontal={false} vertical />
        <ChartXAxis type="number" allowDecimals={false} />
        <ChartYAxis type="category" dataKey="name" width={104} />
        <Tooltip content={<AnalyticsTooltip labelFormatter={fullName} valueFormatter={fmt} />} />
        <Bar dataKey="delivered" name={tx('statDelivered', 'Delivered')} fill={CHART_COLORS.delivered} radius={[0, 8, 8, 0]} maxBarSize={20} />
      </BarChart>
    </ChartCard>
  );
}

export function TemplateCostChart({ rows, tx }) {
  const data = useMemo(
    () => topTemplatesForCharts(rows, 8).filter((t) => t.costPerDelivered > 0),
    [rows],
  );
  if (!data.length) return null;

  return (
    <ChartCard accent="amber" height={CHART_HEIGHT_SM} title={tx('chartTemplateCostTitle', 'Cost per delivered')} subtitle={tx('chartTemplateCostSubtitle', 'Efficiency by template (lower is better)')}>
      <BarChart data={data} layout="vertical" margin={CHART_MARGIN_HBAR}>
        <ChartGrid horizontal={false} vertical />
        <ChartXAxis type="number" tickFormatter={(v) => `₹${v}`} />
        <ChartYAxis type="category" dataKey="name" width={104} />
        <Tooltip content={<AnalyticsTooltip labelFormatter={fullName} valueFormatter={(v) => formatCost(v)} />} />
        <Bar dataKey="costPerDelivered" name={tx('costPerDeliveredShort', 'CPD')} fill={CHART_COLORS.cost} radius={[0, 8, 8, 0]} maxBarSize={18} />
      </BarChart>
    </ChartCard>
  );
}
