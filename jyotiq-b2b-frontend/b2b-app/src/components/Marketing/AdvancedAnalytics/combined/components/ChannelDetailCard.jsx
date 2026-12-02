import React from 'react';
import { FaWhatsapp, FaCommentSms, FaEnvelope } from 'react-icons/fa6';
import { Send, CheckCircle2, Eye, Reply, AlertTriangle, MousePointerClick } from 'lucide-react';
import { useAnalyticsContext } from '../../context/AnalyticsContext.jsx';
import { formatCount } from '../../utils/analyticsNormalize.js';

const CHANNEL_META = {
  whatsapp: { icon: FaWhatsapp, color: 'text-emerald-600', bg: 'bg-emerald-50', accent: 'from-emerald-500 to-teal-400' },
  sms: { icon: FaCommentSms, color: 'text-blue-600', bg: 'bg-blue-50', accent: 'from-blue-500 to-cyan-400' },
  email: { icon: FaEnvelope, color: 'text-violet-600', bg: 'bg-violet-50', accent: 'from-violet-500 to-fuchsia-400' },
};

const COUNT_META = [
  ['audienceSize', 'funnelAudienceSize', 'Audience Size', Send, 'bg-blue-50 text-blue-600'],
  ['delivered', 'statDelivered', 'Delivered', CheckCircle2, 'bg-emerald-50 text-emerald-600'],
  ['read', 'statRead', 'Read', Eye, 'bg-sky-50 text-sky-600'],
  ['responded', 'statResponded', 'Responded', Reply, 'bg-orange-50 text-orange-600'],
  ['clicked', 'statClicked', 'Clicked', MousePointerClick, 'bg-violet-50 text-violet-600'],
  ['failed', 'statFailed', 'Failed', AlertTriangle, 'bg-red-50 text-red-600'],
];

const RATE_META = [
  ['deliveryRate', 'deliveryRate', 'Delivery rate', 'bg-emerald-500'],
  ['readRate', 'readRate', 'Read rate', 'bg-sky-500'],
  ['responseRate', 'responseRate', 'Response rate', 'bg-orange-500'],
  ['clickRate', 'clickRate', 'Click rate', 'bg-violet-500'],
  ['failureRate', 'failureRate', 'Failure rate', 'bg-red-500'],
];

export default function ChannelDetailCard({ channel: ch }) {
  const { tx } = useAnalyticsContext();
  const meta = CHANNEL_META[ch.channelKey] || CHANNEL_META.whatsapp;
  const Icon = meta.icon;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className={`h-1 bg-gradient-to-r ${meta.accent}`} />
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-4">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${meta.bg}`}>
          <Icon className={`h-5 w-5 ${meta.color}`} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h4 className="text-[15px] font-bold text-slate-900">{ch.channel}</h4>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-semibold text-slate-500">
              {tx('selectedChannel', 'Selected channel')}
            </span>
          </div>
          <p className="mt-0.5 text-[10px] text-slate-400">
            {ch.totalCampaigns} {tx('campaignsLabel', 'campaigns')} · {tx('selectedPeriod', 'selected period')}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 divide-x divide-y divide-slate-100 sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
        {COUNT_META.map(([key, labelKey, fallback, StatIcon, iconClass]) => {
          const available = key === 'audienceSize' || ch.availability?.[key] !== false;
          return (
            <div key={key} className="flex min-w-0 items-center gap-2.5 px-4 py-4">
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconClass}`}>
                {React.createElement(StatIcon, { className: 'h-4 w-4' })}
              </span>
              <div className="min-w-0">
                <div className="text-[17px] font-bold leading-none tabular-nums text-slate-900">
                  {available ? formatCount(ch[key]) : '—'}
                </div>
                <div className="mt-1 truncate text-[9px] font-medium text-slate-500">{tx(labelKey, fallback)}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-3 sm:grid-cols-2 lg:grid-cols-5">
        {RATE_META.map(([key, labelKey, fallback, color]) => {
          const value = ch[key];
          return (
            <div key={key}>
              <div className="flex items-center justify-between gap-2 text-[9px]">
                <span className="font-medium text-slate-500">{tx(labelKey, fallback)}</span>
                <span className="font-bold tabular-nums text-slate-700">{value == null ? '—' : `${value}%`}</span>
              </div>
              <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-slate-200">
                <div className={`h-full rounded-full ${color}`} style={{ width: `${value == null ? 0 : Math.min(value, 100)}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
