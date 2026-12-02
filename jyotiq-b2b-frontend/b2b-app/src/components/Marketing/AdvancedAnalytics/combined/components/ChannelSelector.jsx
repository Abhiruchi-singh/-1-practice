import React from 'react';
import { LayoutGrid } from 'lucide-react';
import { FaWhatsapp, FaCommentSms, FaEnvelope } from 'react-icons/fa6';
import { CHANNEL_OPTIONS } from '../../constants.js';
import { useAnalyticsContext } from '../../context/AnalyticsContext.jsx';

// Per-channel accent color + proper brand icon. WhatsApp/SMS/Email use
// react-icons/fa6 so the WhatsApp tab shows the real WhatsApp glyph instead
// of a generic chat bubble.
const CHANNEL_ACCENT = {
  '': { icon: LayoutGrid, color: 'text-slate-600' },
  whatsapp: { icon: FaWhatsapp, color: 'text-green-600' },
  sms: { icon: FaCommentSms, color: 'text-blue-600' },
  email: { icon: FaEnvelope, color: 'text-purple-600' },
};

/**
 * Segmented tab control for switching the marketing channel shown in the
 * Channel Overview section.
 *
 * Controlled component — the parent connects it to AnalyticsContext so a
 * selection scopes both analytics requests and the client-side channel overview.
 * The channel summaries are built only from the overview API data provided.
 *
 * Design: a clean underline tab bar with restrained channel accents and compact
 * labels. It keeps the selected scope obvious without repeating metrics or
 * competing visually with the analytics content below.
 *
 * Props:
 *   value    — currently selected channel value ("" = All)
 *   onChange — callback invoked with the new channel value
 *   disabled — greys out the control
 */
export default function ChannelSelector({ value = '', onChange, disabled = false }) {
  const { tx } = useAnalyticsContext();

  return (
    <div className="overflow-x-auto" role="tablist" aria-label={tx('channelSelectorLabel', 'Channel')}>
      <div className="flex min-w-[460px] items-stretch px-3">
        {CHANNEL_OPTIONS.map((opt) => {
          const active = (value || '') === opt.value;
          const accent = CHANNEL_ACCENT[opt.channelKey] || CHANNEL_ACCENT[''];
          const Icon = accent.icon;
          const label = opt.labelKey ? tx(opt.labelKey, opt.label) : opt.label;
          return (
            <button
              key={opt.value || 'all'}
              type="button"
              role="tab"
              disabled={disabled}
              aria-selected={active}
              onClick={() => onChange && onChange(opt.value)}
              className={`group relative flex min-w-0 flex-1 items-center justify-center gap-2 px-4 py-3 text-center transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${
                active ? 'text-slate-900' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? accent.color : 'text-slate-400'}`} />
              <span className="truncate text-[12px] font-semibold">{label}</span>
              <span className={`absolute inset-x-5 bottom-0 h-0.5 rounded-full transition-colors ${
                active ? 'bg-blue-600' : 'bg-transparent'
              }`} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
