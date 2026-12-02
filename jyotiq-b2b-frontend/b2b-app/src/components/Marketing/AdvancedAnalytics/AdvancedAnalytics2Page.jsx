import React, { useMemo } from 'react';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Download,
  Eye,
  Lightbulb,
  MessageCircle,
  Phone,
  RefreshCw,
  Send,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { FaCommentSms, FaEnvelope, FaWhatsapp } from 'react-icons/fa6';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import PageWrapper, { ActionBtn } from '../../Layout/PageWrapper.jsx';
import { SubPageWrapper, Spinner } from '../../ui/index.js';
import { AnalyticsProvider, useAnalyticsContext } from './context/AnalyticsContext.jsx';
import { CombinedFilterProvider } from './combined/context/CombinedFilterContext.jsx';
import CombinedDateRangeControl from './combined/components/CombinedDateRangeControl.jsx';
import { useCombinedAnalyticsData } from './combined/hooks/useCombinedAnalyticsData.js';
import { useAnalyticsOverview } from './combined/hooks/useAnalyticsOverview.js';
import { buildAnalyticsDateParams } from './utils/analyticsPayload.js';
import { formatCount, formatPercent, formatAsOfTimestamp } from './utils/analyticsNormalize.js';
import {
  mapFunnelSegments,
  mapResponseRateSeries,
  mapTimeSeries,
  mapTopCampaigns,
} from './combined/utils/combinedAnalyticsMappers.js';
const CHANNELS = [
  { value: '', label: 'All channels', icon: BarChart3, tone: 'slate' },
  { value: 'Whatsapp', label: 'WhatsApp', icon: FaWhatsapp, tone: 'green' },
  { value: 'SMS', label: 'SMS', icon: FaCommentSms, tone: 'blue' },
  { value: 'Email', label: 'Email', icon: FaEnvelope, tone: 'purple' },
  { value: 'AI Calling', label: 'AI Calling', icon: Phone, tone: 'orange' },
];

const TONE_STYLES = {
  slate: { icon: 'bg-slate-100 text-slate-600', bar: 'bg-slate-500' },
  green: { icon: 'bg-emerald-50 text-emerald-600', bar: 'bg-emerald-500' },
  blue: { icon: 'bg-blue-50 text-blue-600', bar: 'bg-blue-500' },
  purple: { icon: 'bg-violet-50 text-violet-600', bar: 'bg-violet-500' },
  orange: { icon: 'bg-orange-50 text-orange-600', bar: 'bg-orange-500' },
};

function MetricCard({ icon: Icon, label, value, helper, tone = 'blue' }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
      <div className={`absolute inset-x-0 top-0 h-0.5 ${TONE_STYLES[tone].bar}`} />
      <div className="flex items-start justify-between gap-2">
        <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${TONE_STYLES[tone].icon}`}>
          {React.createElement(Icon, { size: 17 })}
        </div>
        {helper ? <span className="text-[10px] font-semibold text-emerald-600">{helper}</span> : null}
      </div>
      <p className="mt-4 text-[11px] font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-[23px] font-bold tracking-tight text-slate-900">{value}</p>
    </div>
  );
}

function Panel({ title, description, action, asOf, language = 'en', children, className = '' }) {
  return (
    <section className={`rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm ${className}`}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[14px] font-bold tracking-tight text-slate-800">{title}</h2>
          {description ? <p className="mt-1 text-[11px] text-slate-400">{description}</p> : null}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {asOf ? (
            <span className="rounded-md bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-500 border border-slate-200/60">
              {formatAsOfTimestamp(asOf, language)}
            </span>
          ) : null}
          {action ? <button type="button" className="shrink-0 text-[11px] font-semibold text-indigo-600">{action} <ArrowRight className="ml-0.5 inline" size={13} /></button> : null}
        </div>
      </div>
      {children}
    </section>
  );
}

function ChannelTabs({ value, onChange, disabled }) {
  return (
    <div className="overflow-x-auto border-b border-slate-200">
      <div className="flex min-w-max gap-1" role="tablist" aria-label="Analytics channel">
        {CHANNELS.map(({ value: channel, label, icon: Icon, tone }) => {
          const active = value === channel;
          return (
            <button
              key={channel || 'all'}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={disabled}
              onClick={() => onChange(channel)}
              className={`relative flex items-center gap-2 rounded-t-xl px-4 py-3 text-[11px] font-semibold transition-colors ${active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'}`}
            >
              {React.createElement(Icon, { size: 15, className: active ? TONE_STYLES[tone].icon.split(' ')[1] : 'text-slate-400' })}
              {label}
              {active ? <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-indigo-600" /> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TrendPanel({ dailyTrend, language, asOf }) {
  const data = useMemo(() => mapTimeSeries(dailyTrend, language), [dailyTrend, language]);
  const responseData = useMemo(() => mapResponseRateSeries(dailyTrend, language), [dailyTrend, language]);
  return (
    <Panel
      title="Engagement over time"
      description="Compare message volume and response quality"
      action="View details"
      asOf={asOf}
      language={language}
    >
      {data.length ? (
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 12, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="#eef1f5" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={(value) => formatCount(value)} />
              <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 11 }} />
              <Line type="monotone" dataKey="Sent" stroke="#6475e8" strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="Delivered" stroke="#25b979" strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="Responded" stroke="#e58b4a" strokeWidth={2.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : <div className="flex h-[260px] items-center justify-center text-xs text-slate-400">No trend data for this period.</div>}
      <div className="mt-3 flex flex-wrap gap-4 border-t border-slate-100 pt-3 text-[10px] text-slate-500">
        <span><i className="mr-1.5 inline-block h-2 w-2 rounded-full bg-indigo-500" />Sent</span>
        <span><i className="mr-1.5 inline-block h-2 w-2 rounded-full bg-emerald-500" />Delivered</span>
        <span><i className="mr-1.5 inline-block h-2 w-2 rounded-full bg-orange-400" />Responded</span>
        {responseData.length ? <span className="ml-auto font-semibold text-indigo-600">Latest response rate: {responseData.at(-1).value}%</span> : null}
      </div>
    </Panel>
  );
}

function FunnelPanel({ funnel }) {
  const segments = mapFunnelSegments(funnel);
  const max = segments.slices[0]?.value || 1;
  return (
    <Panel title="Conversion journey" description="How audiences move from reach to response" action="Full funnel">
      <div className="space-y-4">
        {segments.slices.length ? segments.slices.map((segment, index) => (
          <div key={segment.name}>
            <div className="mb-1.5 flex items-center justify-between text-[11px]"><span className="font-medium text-slate-600">{segment.name}</span><strong className="text-slate-800">{formatCount(segment.value)}</strong></div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${Math.max(8, (segment.value / max) * 100)}%`, backgroundColor: segment.color }} /></div>
            {index > 0 ? <p className="mt-1 text-[9px] text-slate-400">{((segment.value / max) * 100).toFixed(1)}% of audience</p> : null}
          </div>
        )) : <p className="py-8 text-center text-xs text-slate-400">No conversion data for this period.</p>}
      </div>
    </Panel>
  );
}

function CampaignTable({ campaigns }) {
  return (
    <Panel title="Top campaigns" description="Campaigns creating the most engagement and value" action="View all">
      <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-[11px]"><thead className="text-[9px] uppercase tracking-wide text-slate-400"><tr><th className="pb-3 pr-3">Campaign</th><th className="pb-3 pr-3">Date</th><th className="pb-3 pr-3">Sent</th><th className="pb-3 pr-3">Delivered</th><th className="pb-3 pr-3">Responses</th><th className="pb-3">Read rate</th></tr></thead><tbody>{campaigns.length ? campaigns.map((campaign) => <tr key={`${campaign.name}-${campaign.i}`} className="border-t border-slate-100"><td className="py-3 pr-3 font-semibold text-slate-800">{campaign.name}</td><td className="py-3 pr-3 text-slate-500">{campaign.date}</td><td className="py-3 pr-3 text-slate-600">{campaign.sent}</td><td className="py-3 pr-3 text-slate-600">{campaign.delivered}</td><td className="py-3 pr-3 text-slate-600">{campaign.resp}</td><td className="py-3 font-semibold text-indigo-600">{campaign.ctr}</td></tr>) : <tr><td colSpan="6" className="py-10 text-center text-slate-400">No campaigns found for this channel.</td></tr>}</tbody></table></div>
    </Panel>
  );
}

function Analytics2Content() {
  const { filterMode, customRange, channel, setChannel, language, loading: contextLoading, triggerRefresh } = useAnalyticsContext();
  const { summary, dailyTrend, campaignList, funnel, loading, error, asOf } = useCombinedAnalyticsData();
  const dateParams = useMemo(() => buildAnalyticsDateParams(filterMode, customRange), [filterMode, customRange]);
  const { channels: overviewChannels } = useAnalyticsOverview(dateParams);
  const selected = CHANNELS.find((item) => item.value === channel) || CHANNELS[0];
  const stats = [
    { icon: Send, label: 'Messages sent', value: formatCount(summary?.total_submitted), helper: formatPercent(summary?.acceptance_rate_pct), tone: 'blue' },
    { icon: CheckCircle2, label: 'Delivered', value: formatCount(summary?.total_delivered), helper: formatPercent(summary?.delivery_rate_pct), tone: 'green' },
    { icon: Eye, label: 'Read', value: formatCount(summary?.total_read), helper: formatPercent(summary?.read_rate_pct), tone: 'slate' },
    { icon: MessageCircle, label: 'Responded', value: formatCount(summary?.total_responded), helper: formatPercent(summary?.response_rate_pct), tone: 'purple' },
    { icon: Users, label: 'Audience reached', value: formatCount(summary?.total_submitted), helper: `${summary?.total_campaigns || 0} campaigns`, tone: 'orange' },
    { icon: TrendingUp, label: 'Failed messages', value: formatCount(summary?.total_failed), helper: 'Monitor', tone: 'orange' },
  ];
  const campaigns = useMemo(() => mapTopCampaigns(campaignList, funnel, language), [campaignList, funnel, language]);
  const visibleOverview = channel ? overviewChannels.filter((item) => item.channelKey === selected.value.toLowerCase()) : overviewChannels;

  return (
    <PageWrapper title="Advanced Analytics 2" subtitle="Make every campaign decision measurable" icon={BarChart3} headerToolbar={<CombinedDateRangeControl disabled={loading} />} headerRight={<ActionBtn onClick={triggerRefresh} title="Refresh analytics"><RefreshCw size={16} className={loading ? 'animate-spin' : ''} /></ActionBtn>} contentClass="min-h-0 flex-1 overflow-hidden">
      <SubPageWrapper innerClassName="min-h-full bg-[radial-gradient(circle_at_85%_0%,#eeecff_0,transparent_28%),linear-gradient(135deg,#fbfcff_0%,#f6f8fc_65%,#f4f2ff_100%)] font-sans text-slate-900">
        <div className="mx-auto max-w-[1500px] p-5 sm:p-7 lg:p-9">
          <div className="mb-6 flex items-end justify-between gap-4"><div><p className="mb-2 text-[10px] font-bold uppercase tracking-[.15em] text-indigo-600">Marketing intelligence</p><h1 className="text-2xl font-bold tracking-[-.04em] text-slate-900 sm:text-[29px]">{selected.label} performance.</h1><p className="mt-2 text-xs text-slate-500">{channel ? `Showing metrics and activity exclusively for ${selected.label}.` : 'See what is working across your channels and where to focus next.'}</p></div><button type="button" className="hidden h-9 items-center gap-2 rounded-lg bg-indigo-600 px-3.5 text-[11px] font-semibold text-white shadow-sm transition hover:bg-indigo-700 sm:flex"><Download size={14} /> Export report</button></div>
          <section className="mb-5 rounded-2xl border border-slate-200/80 bg-white px-4 pt-4 shadow-sm"><div className="mb-3 flex items-center justify-between"><div><h2 className="text-[13px] font-bold text-slate-800">Channel workspace <span className="font-extrabold text-indigo-600">· {selected.label}</span></h2><p className="mt-1 text-[10px] text-slate-400">Choose a channel to focus every metric on the conversation that matters.</p></div><span className="hidden text-[10px] text-slate-400 sm:block">{contextLoading ? 'Updating…' : 'Live data'}</span></div><ChannelTabs value={channel} onChange={setChannel} disabled={loading} /></section>
          {error ? <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-700">Unable to load analytics. <button type="button" onClick={triggerRefresh} className="font-semibold underline">Try again</button></div> : <>{loading && !summary ? <div className="flex min-h-[300px] items-center justify-center"><Spinner size={28} /></div> : <><div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">{stats.map((stat) => <MetricCard key={stat.label} {...stat} />)}</div><div className="mb-5 grid gap-5 xl:grid-cols-[1.5fr_.85fr]"><TrendPanel dailyTrend={dailyTrend} language={language} asOf={asOf} /><Panel title="Channel snapshot" description={channel ? `${selected.label} response and delivery health` : 'Response rate by channel'} action="Details"><div className="space-y-3">{visibleOverview.length ? visibleOverview.map((item) => { const channelMeta = CHANNELS.find((entry) => entry.value.toLowerCase() === item.channelKey) || CHANNELS[0]; const Icon = channelMeta.icon; return <div key={item.channelKey} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"><div className={`flex h-9 w-9 items-center justify-center rounded-lg ${TONE_STYLES[channelMeta.tone].icon}`}><Icon size={16} /></div><div className="min-w-0 flex-1"><p className="text-[11px] font-semibold text-slate-800">{item.channel}</p><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${TONE_STYLES[channelMeta.tone].bar}`} style={{ width: `${Math.min(100, Number(item.deliveryRate) || 0)}%` }} /></div></div><div className="text-right"><p className="text-sm font-bold text-slate-800">{formatCount(item.responded)}</p><p className="text-[9px] text-emerald-600">{item.deliveryRate}% delivered</p></div></div>; }) : <p className="py-8 text-center text-xs text-slate-400">No channel data for this period.</p>}</div></Panel></div><div className="mb-5 grid gap-5 xl:grid-cols-[1.15fr_.85fr]"><FunnelPanel funnel={funnel} /><Panel title="Audience quality" description="Engagement composition"><div className="flex items-center gap-5"><div className="relative h-28 w-28 shrink-0 rounded-full bg-[conic-gradient(#5968e8_0_58%,#78caa5_58%_83%,#f2b16f_83%_94%,#edf0f5_94%_100%)] after:absolute after:inset-4 after:rounded-full after:bg-white"><span className="absolute inset-0 z-10 grid place-items-center text-xl font-bold text-slate-800">{summary?.delivery_rate_pct ? `${Math.round(summary.delivery_rate_pct)}%` : '—'}</span></div><div className="min-w-0 flex-1 space-y-2 text-[10px] text-slate-500"><div className="flex justify-between"><span>Delivered</span><b className="text-slate-800">{formatPercent(summary?.delivery_rate_pct)}</b></div><div className="flex justify-between"><span>Read</span><b className="text-slate-800">{formatPercent(summary?.read_rate_pct)}</b></div><div className="flex justify-between"><span>Responded</span><b className="text-slate-800">{formatPercent(summary?.response_rate_pct)}</b></div><div className="flex justify-between"><span>Failed</span><b className="text-slate-800">{formatCount(summary?.total_failed)}</b></div></div></div></Panel></div><CampaignTable campaigns={campaigns} /><div className="mt-5 flex items-center gap-3 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 to-violet-50 p-4 text-[11px] text-indigo-900"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600 shadow-sm"><Lightbulb size={17} /></div><p className="flex-1"><strong>AI insight:</strong> {channel ? `${selected.label} is currently selected. Use the trend and funnel sections above to identify the next optimization opportunity.` : 'Select a channel above to isolate performance and uncover the strongest optimization opportunity.'}</p><Sparkles size={16} className="hidden text-indigo-500 sm:block" /></div></>}</>}
        </div>
      </SubPageWrapper>
    </PageWrapper>
  );
}

export default function AdvancedAnalytics2Page() {
  return <AnalyticsProvider><CombinedFilterProvider><Analytics2Content /></CombinedFilterProvider></AnalyticsProvider>;
}
