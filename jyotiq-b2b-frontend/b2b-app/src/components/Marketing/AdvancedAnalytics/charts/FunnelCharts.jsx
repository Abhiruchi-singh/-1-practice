import React, { useMemo } from 'react';
import {
  CheckCircle2,
  MessageSquare,
  Send,
  TrendingDown,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  Tooltip,
} from 'recharts';
import ChartCard from './ChartCard.jsx';
import AnalyticsTooltip from './AnalyticsTooltip.jsx';
import AnalyticsMetricCard from '../components/AnalyticsMetricCard.jsx';
import { ChartGrid, ChartLegend, ChartXAxis, ChartYAxis } from './chartPrimitives.jsx';
import {
  ACCENT_STYLES,
  CARD_SHELL,
  CHART_COLORS,
  CHART_HEIGHT_SM,
  CHART_MARGIN_HBAR,
  CHART_MARGIN_LEFT,
  PERCENT_DOMAIN,
  rateBarColor,
} from './chartTheme.js';
import {
  buildFunnelViewModel,
  formatCount,
  formatPercent,
  parseAnalyticsNumber,
} from '../utils/analyticsNormalize.js';

function retentionTone(pct) {
  if (pct >= 70) return 'text-emerald-700 bg-emerald-50 ring-emerald-100';
  if (pct >= 40) return 'text-amber-700 bg-amber-50 ring-amber-100';
  return 'text-rose-700 bg-rose-50 ring-rose-100';
}

/** Primary conversion funnel — left-aligned bars on a full-width track. */
export function FunnelHero({ row, tx, subtitle }) {
  const model = useMemo(() => buildFunnelViewModel(row, tx), [row, tx]);
  if (!model) return null;

  const { stages, submitted } = model;
  const gradient = ACCENT_STYLES.indigo;

  return (
    <div className={CARD_SHELL}>
      <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-4">
        <div
          className={`mt-1 h-9 w-1 shrink-0 rounded-full bg-gradient-to-b ${gradient}`}
          aria-hidden
        />
        <div className="min-w-0 flex-1">
          <h3 className="text-[14px] font-semibold leading-snug text-slate-900">
            {tx('funnelChartTitle', 'Conversion funnel')}
          </h3>
          {subtitle ? (
            <p className="mt-1 text-[12px] leading-relaxed text-slate-500">{subtitle}</p>
          ) : null}
        </div>
      </div>

      <div className="px-5 pb-5 pt-4">
        <div className="grid grid-cols-[minmax(96px,120px)_1fr_72px] items-end gap-x-4 border-b border-slate-100 pb-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          <span>{tx('funnelStageCol', 'Stage')}</span>
          <span>{tx('funnelVolumeCol', 'Volume')}</span>
          <span className="text-right">{tx('funnelCountCol', 'Count')}</span>
        </div>

        <div className="divide-y divide-slate-50">
          {stages.map((stage, idx) => (
            <React.Fragment key={stage.key}>
              {idx > 0 ? (
                <div className="grid grid-cols-[minmax(96px,120px)_1fr_72px] gap-x-4 py-2">
                  <span />
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-semibold ring-1 ${retentionTone(stage.stepRetention)}`}
                    >
                      ↓ {formatPercent(stage.stepRetention)} {tx('funnelStepConversion', 'retained')}
                    </span>
                    {stage.drop > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-600 ring-1 ring-rose-100">
                        −{formatCount(stage.drop)} {tx('funnelLost', 'lost')}
                      </span>
                    ) : null}
                  </div>
                  <span />
                </div>
              ) : null}

              <div className="grid grid-cols-[minmax(96px,120px)_1fr_72px] items-center gap-x-4 py-3.5">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full shadow-sm"
                    style={{ backgroundColor: stage.color }}
                    aria-hidden
                  />
                  <span className="text-[12px] font-semibold leading-tight text-slate-700">
                    {stage.label}
                  </span>
                </div>

                <div className="relative h-11 w-full overflow-hidden rounded-xl bg-slate-100/80 ring-1 ring-slate-100">
                  <div className="pointer-events-none absolute inset-y-0 left-1/4 w-px bg-slate-200/60" />
                  <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-slate-200/60" />
                  <div className="pointer-events-none absolute inset-y-0 left-3/4 w-px bg-slate-200/60" />
                  <div
                    className="absolute left-0 top-0 flex h-full items-center rounded-xl pl-3 pr-2 shadow-sm transition-all duration-500"
                    style={{
                      width: `${Math.max(stage.pctOfSubmitted, stage.value > 0 ? 2 : 0)}%`,
                      minWidth: stage.value > 0 ? 52 : 0,
                      background: `linear-gradient(90deg, ${stage.color} 0%, ${stage.color}bb 100%)`,
                    }}
                  >
                    <span className="truncate text-[11px] font-semibold text-white">
                      {formatPercent(stage.pctOfSubmitted)}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-[17px] font-bold leading-none tabular-nums text-slate-900">
                    {formatCount(stage.value)}
                  </p>
                  <p className="mt-0.5 text-[10px] tabular-nums text-slate-400">
                    {formatPercent(stage.pctOfSubmitted)}
                  </p>
                </div>
              </div>
            </React.Fragment>
          ))}
        </div>

        {submitted > 0 ? (
          <p className="mt-4 border-t border-slate-100 pt-3 text-[11px] text-slate-400">
            {tx('funnelBaseline', 'Baseline')}:{' '}
            <span className="font-semibold text-slate-600">{formatCount(submitted)}</span>{' '}
            {tx('funnelSubmitted', 'Submitted')} · {tx('funnelBarScale', 'Bar width = % of submitted')}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function FunnelKpiStrip({ row, tx }) {
  const model = useMemo(() => buildFunnelViewModel(row, tx), [row, tx]);
  if (!model) return null;

  const items = [
    { icon: Send, label: tx('funnelSubmitted', 'Submitted'), value: formatCount(model.submitted), accent: 'violet' },
    { icon: CheckCircle2, label: tx('funnelDelivered', 'Delivered'), value: formatCount(model.delivered), hint: formatPercent(model.deliveredPct), accent: 'blue' },
    { icon: MessageSquare, label: tx('funnelRead', 'Read'), value: formatCount(model.read), hint: formatPercent(model.readPct), accent: 'sky' },
    {
      icon: TrendingDown,
      label: tx('colBiggestDrop', 'Biggest drop-off'),
      value: model.biggestDrop ? formatCount(model.biggestDrop.drop) : '—',
      hint: model.biggestDrop?.label,
      accent: 'danger',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((item) => (
        <AnalyticsMetricCard
          key={item.label}
          icon={item.icon}
          label={item.label}
          value={item.value}
          hint={item.hint}
          accent={item.accent}
        />
      ))}
    </div>
  );
}

export function FunnelStepConversionChart({ row, tx }) {
  const model = useMemo(() => buildFunnelViewModel(row, tx), [row, tx]);
  if (!model?.conversions?.length) return null;

  const data = model.conversions.map((c) => ({
    name: c.label.length > 24 ? `${c.label.slice(0, 22)}…` : c.label,
    fullName: c.label,
    rate: c.value,
  }));

  return (
    <ChartCard
      accent="blue"
      title={tx('funnelConversionTitle', 'Step conversion rates')}
      subtitle={tx('funnelConversionSubtitle', 'Pass-through rate at each funnel transition')}
      height={CHART_HEIGHT_SM}
    >
      <BarChart data={data} layout="vertical" margin={CHART_MARGIN_HBAR}>
        <ChartGrid horizontal={false} vertical />
        <ChartXAxis type="number" domain={PERCENT_DOMAIN} unit="%" />
        <ChartYAxis type="category" dataKey="name" width={120} />
        <Tooltip
          content={
            <AnalyticsTooltip
              labelFormatter={(_, p) => p?.[0]?.payload?.fullName}
              valueFormatter={(v) => formatPercent(v)}
            />
          }
        />
        <Bar dataKey="rate" name={tx('statDeliveryRate', 'Rate')} radius={[0, 8, 8, 0]} maxBarSize={18}>
          {data.map((entry) => (
            <Cell key={entry.fullName} fill={rateBarColor(entry.rate)} />
          ))}
        </Bar>
      </BarChart>
    </ChartCard>
  );
}

export function FunnelDropoffChart({ row, tx }) {
  const model = useMemo(() => buildFunnelViewModel(row, tx), [row, tx]);
  if (!model?.drops?.length) return null;

  const data = [...model.drops].sort((a, b) => b.drop - a.drop);

  return (
    <ChartCard
      accent="rose"
      title={tx('chartFunnelDropoffTitle', 'Stage drop-offs')}
      subtitle={tx('chartFunnelDropoffSubtitle', 'Users lost between each funnel stage')}
    >
      <BarChart data={data} layout="vertical" margin={CHART_MARGIN_HBAR}>
        <ChartGrid horizontal={false} vertical />
        <ChartXAxis type="number" allowDecimals={false} />
        <ChartYAxis type="category" dataKey="label" width={132} />
        <Tooltip content={<AnalyticsTooltip valueFormatter={(v) => formatCount(v)} />} />
        <Bar dataKey="drop" name={tx('funnelLost', 'Lost')} fill={CHART_COLORS.failed} radius={[0, 8, 8, 0]} maxBarSize={20} />
      </BarChart>
    </ChartCard>
  );
}

export function FunnelStageVolumeChart({ row, tx }) {
  const model = useMemo(() => buildFunnelViewModel(row, tx), [row, tx]);
  if (!model?.stages?.length) return null;

  const data = model.stages.map((s) => ({
    stage: s.label.length > 20 ? `${s.label.slice(0, 18)}…` : s.label,
    fullStage: s.label,
    count: s.value,
    fill: s.color,
  }));

  return (
    <ChartCard
      accent="violet"
      title={tx('chartFunnelVolumeTitle', 'Stage volumes')}
      subtitle={tx('chartFunnelVolumeSubtitle', 'Absolute counts at each funnel stage')}
      height={CHART_HEIGHT_SM}
    >
      <BarChart data={data} layout="vertical" margin={CHART_MARGIN_HBAR}>
        <ChartGrid horizontal={false} vertical />
        <ChartXAxis type="number" allowDecimals={false} />
        <ChartYAxis type="category" dataKey="stage" width={108} />
        <Tooltip
          content={
            <AnalyticsTooltip
              labelFormatter={(_, p) => p?.[0]?.payload?.fullStage}
              valueFormatter={(v) => formatCount(v)}
            />
          }
        />
        <Bar dataKey="count" name={tx('funnelSubmitted', 'Count')} radius={[0, 8, 8, 0]} maxBarSize={22}>
          {data.map((entry) => (
            <Cell key={entry.fullStage} fill={entry.fill} />
          ))}
        </Bar>
      </BarChart>
    </ChartCard>
  );
}

export function FunnelInsightsPanel({ row, tx }) {
  const model = useMemo(() => buildFunnelViewModel(row, tx), [row, tx]);
  if (!model) return null;

  return (
    <div className="space-y-4">
      <div className={`${CARD_SHELL} bg-gradient-to-br from-slate-50 to-blue-50/40 p-5`}>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {tx('funnelOverallTitle', 'Overall funnel efficiency')}
        </p>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {[
            { label: tx('funnelDelivered', 'Delivered'), pct: model.deliveredPct, color: CHART_COLORS.delivered },
            { label: tx('funnelRead', 'Read'), pct: model.readPct, color: CHART_COLORS.read },
            { label: tx('funnelResponded', 'Responded'), pct: model.respondedPct, color: CHART_COLORS.responded },
          ].map((item) => (
            <div key={item.label} className="text-center">
              <div className="relative mx-auto mb-2 h-[72px] w-[72px]">
                <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                  <circle cx="18" cy="18" r="15.5" fill="none" stroke="#e2e8f0" strokeWidth="3" />
                  <circle
                    cx="18"
                    cy="18"
                    r="15.5"
                    fill="none"
                    stroke={item.color}
                    strokeWidth="3"
                    strokeDasharray={`${item.pct} 100`}
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-[13px] font-bold tabular-nums text-slate-800">
                  {Number.isFinite(item.pct) ? `${item.pct.toFixed(0)}%` : '—'}
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-600">{item.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className={`${CARD_SHELL} p-5`}>
        <p className="mb-3 text-[13px] font-semibold text-slate-800">
          {tx('funnelConversionTitle', 'Step conversion rates')}
        </p>
        <ul className="space-y-3">
          {model.conversions.map((c) => (
            <li key={c.key}>
              <div className="mb-1.5 flex justify-between gap-2 text-[11px]">
                <span className="text-slate-500">{c.label}</span>
                <span className="shrink-0 font-semibold tabular-nums text-blue-600">
                  {formatPercent(c.value)}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(c.value, 100)}%`,
                    backgroundColor: rateBarColor(c.value),
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function FunnelCampaignComparison({ rows, tx, limit = 8 }) {
  const data = useMemo(() => {
    if (!Array.isArray(rows)) return [];
    return [...rows]
      .sort((a, b) => parseAnalyticsNumber(b.stage1_submitted) - parseAnalyticsNumber(a.stage1_submitted))
      .slice(0, limit)
      .map((row) => {
        const submitted = parseAnalyticsNumber(row.stage1_submitted);
        const delivered = parseAnalyticsNumber(row.stage4_delivered);
        const read = parseAnalyticsNumber(row.stage5_read);
        return {
          name: row.campaign_name?.length > 14
            ? `${row.campaign_name.slice(0, 12)}…`
            : row.campaign_name || `#${row.campaign_id}`,
          fullName: row.campaign_name,
          submitted,
          delivered,
          read,
          deliveryRate: submitted > 0 ? (delivered / submitted) * 100 : 0,
        };
      });
  }, [rows, limit]);

  if (!data.length) return null;

  return (
    <ChartCard
      accent="indigo"
      title={tx('chartFunnelCompareTitle', 'Campaign funnel comparison')}
      subtitle={tx('chartFunnelCompareSubtitle', 'Submitted vs delivered vs read by campaign')}
    >
      <ComposedChart data={data} margin={CHART_MARGIN_LEFT}>
        <ChartGrid />
        <ChartXAxis dataKey="name" interval={0} />
        <ChartYAxis yAxisId="count" width={44} allowDecimals={false} />
        <ChartYAxis yAxisId="rate" orientation="right" width={40} domain={PERCENT_DOMAIN} unit="%" />
        <Tooltip
          content={
            <AnalyticsTooltip
              labelFormatter={(_, p) => p?.[0]?.payload?.fullName}
              valueFormatter={(v, entry) =>
                entry?.dataKey === 'deliveryRate' ? formatPercent(v) : formatCount(v)
              }
            />
          }
        />
        <ChartLegend />
        <ReferenceLine yAxisId="rate" y={50} stroke="#cbd5e1" strokeDasharray="4 4" />
        <Bar yAxisId="count" dataKey="submitted" name={tx('funnelSubmitted', 'Submitted')} fill={CHART_COLORS.submitted} barSize={10} radius={[4, 4, 0, 0]} />
        <Bar yAxisId="count" dataKey="delivered" name={tx('funnelDelivered', 'Delivered')} fill={CHART_COLORS.delivered} barSize={10} radius={[4, 4, 0, 0]} />
        <Bar yAxisId="count" dataKey="read" name={tx('funnelRead', 'Read')} fill={CHART_COLORS.read} barSize={10} radius={[4, 4, 0, 0]} />
        <Line
          yAxisId="rate"
          type="monotone"
          dataKey="deliveryRate"
          name={tx('statDeliveryRate', 'Delivery rate')}
          stroke={CHART_COLORS.cost}
          strokeWidth={2.5}
          dot={{ r: 3, strokeWidth: 0, fill: CHART_COLORS.cost }}
        />
      </ComposedChart>
    </ChartCard>
  );
}
