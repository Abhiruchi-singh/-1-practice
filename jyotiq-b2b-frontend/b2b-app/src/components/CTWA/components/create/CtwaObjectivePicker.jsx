import React from 'react';
import { FaWhatsapp } from 'react-icons/fa';
import { ArrowRight, Check, ExternalLink, Megaphone } from 'lucide-react';
import { CAMPAIGN_OBJECTIVES } from '../../ctwaUtils';

const OBJECTIVE_CARDS = {
  OUTCOME_TRAFFIC: {
    title: 'Click to WhatsApp',
    badge: 'CTWA',
    description: 'People tap your ad and land directly in a WhatsApp chat with your business.',
    flow: ['See your ad', 'Tap the button', 'Chat on WhatsApp'],
    recommended: true,
    accent: 'whatsapp',
  },
  LINK_CLICKS: {
    title: 'Website visits',
    badge: 'Link',
    description: 'People tap your ad and open a website or landing page you choose.',
    flow: ['See your ad', 'Tap the button', 'Visit your link'],
    recommended: false,
    accent: 'meta',
  },
};

function FlowSteps({ steps, accent }) {
  const dotClass =
    accent === 'whatsapp'
      ? 'bg-[#25D366] text-white'
      : 'bg-[#1d4ed8] text-white';

  return (
    <div className="mt-3 flex flex-wrap items-center gap-1">
      {steps.map((step, idx) => (
        <React.Fragment key={step}>
          <span className="inline-flex items-center gap-1 rounded-md bg-[#f8fafc] px-1.5 py-0.5 text-[9px] font-semibold text-[#54656f]">
            <span className={`flex h-3.5 w-3.5 items-center justify-center rounded-full text-[7px] font-bold ${dotClass}`}>
              {idx + 1}
            </span>
            {step}
          </span>
          {idx < steps.length - 1 && (
            <ArrowRight size={10} className="shrink-0 text-[#cbd5e1]" />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

function CtwaCard({ selected, onSelect }) {
  const meta = OBJECTIVE_CARDS.OUTCOME_TRAFFIC;

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group relative w-full rounded-2xl border-2 p-4 text-left transition-all duration-200 ${
        selected
          ? 'border-[#25D366] bg-gradient-to-br from-[#f0fdf4] via-white to-[#ecfdf5] shadow-[0_4px_20px_rgba(37,211,102,0.15)]'
          : 'border-[#e9edef] bg-white hover:border-[#86efac] hover:shadow-sm'
      }`}
    >
      {selected && (
        <div className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-[#25D366] text-white shadow-sm">
          <Check size={12} strokeWidth={3} />
        </div>
      )}

      <div className="flex items-start gap-3">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl shadow-sm transition-transform group-hover:scale-105 ${
            selected ? 'bg-[#25D366]' : 'bg-[#dcfce7]'
          }`}
        >
          <FaWhatsapp
            size={26}
            className={selected ? 'text-white' : 'text-[#25D366]'}
          />
        </div>

        <div className="min-w-0 flex-1 pr-6">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className={`text-[14px] font-bold leading-tight ${selected ? 'text-[#15803d]' : 'text-[#111b21]'}`}>
              {meta.title}
            </p>
            <span className="rounded bg-[#25D366]/10 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-[#16a34a]">
              {meta.badge}
            </span>
            {meta.recommended && (
              <span className="rounded-full bg-[#dcfce7] px-2 py-0.5 text-[8px] font-bold uppercase tracking-wide text-[#16a34a]">
                Recommended
              </span>
            )}
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[#667781]">{meta.description}</p>
        </div>
      </div>

      <FlowSteps steps={meta.flow} accent="whatsapp" />

      <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#bbf7d0] bg-[#f0fdf4]/80 px-2.5 py-2">
        <Megaphone size={11} className="shrink-0 text-[#16a34a]" />
        <p className="text-[9px] leading-snug text-[#166534]">
          Best for leads, bookings, and conversations on WhatsApp — the core CTWA experience.
        </p>
      </div>
    </button>
  );
}

function LinkClicksCard({ selected, onSelect }) {
  const meta = OBJECTIVE_CARDS.LINK_CLICKS;

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group relative w-full rounded-2xl border-2 p-4 text-left transition-all duration-200 ${
        selected
          ? 'border-[#1d4ed8] bg-gradient-to-br from-[#eff6ff] via-white to-[#f8fafc] shadow-[0_4px_20px_rgba(29,78,216,0.12)]'
          : 'border-[#e9edef] bg-white hover:border-[#93c5fd] hover:shadow-sm'
      }`}
    >
      {selected && (
        <div className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-[#1d4ed8] text-white shadow-sm">
          <Check size={12} strokeWidth={3} />
        </div>
      )}

      <div className="flex items-start gap-3">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl shadow-sm transition-transform group-hover:scale-105 ${
            selected ? 'bg-[#1d4ed8]' : 'bg-[#eff6ff]'
          }`}
        >
          <ExternalLink
            size={22}
            strokeWidth={2.25}
            className={selected ? 'text-white' : 'text-[#1d4ed8]'}
          />
        </div>

        <div className="min-w-0 flex-1 pr-6">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className={`text-[14px] font-bold leading-tight ${selected ? 'text-[#1d4ed8]' : 'text-[#111b21]'}`}>
              {meta.title}
            </p>
            <span className="rounded bg-[#dbeafe] px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-[#1e40af]">
              {meta.badge}
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[#667781]">{meta.description}</p>
        </div>
      </div>

      <FlowSteps steps={meta.flow} accent="meta" />
    </button>
  );
}

export default function CtwaObjectivePicker({ value, onChange }) {
  return (
    <div className="space-y-2.5">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#667781]">
          What should people do?
        </p>
        <p className="mt-0.5 text-[10px] text-[#8696a0]">
          Pick the action when someone sees your ad on Facebook or Instagram.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {CAMPAIGN_OBJECTIVES.map((opt) =>
          opt.value === 'OUTCOME_TRAFFIC' ? (
            <CtwaCard
              key={opt.value}
              selected={value === opt.value}
              onSelect={() => onChange(opt.value)}
            />
          ) : (
            <LinkClicksCard
              key={opt.value}
              selected={value === opt.value}
              onSelect={() => onChange(opt.value)}
            />
          ),
        )}
      </div>
    </div>
  );
}
