import React from 'react';
import { AlignCenter, AlignLeft, AlignRight } from 'lucide-react';
import { useLanguage } from '../../../i18n';

export const inspectorInputClass =
  'w-full rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-2 text-[12px] text-[#111b21] outline-none transition-colors focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#bfdbfe]/60';

export function InspectorField({ label, hint, children }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[11px] font-semibold text-[#374151]">{label}</span>
      {children}
      {hint ? <span className="text-[10px] leading-snug text-[#8696a0]">{hint}</span> : null}
    </label>
  );
}

export function InspectorSection({ title, children }) {
  return (
    <section className="space-y-3">
      {title ? (
        <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">{title}</h3>
      ) : null}
      <div className="space-y-3">{children}</div>
    </section>
  );
}

export function AlignSegmented({ value, onChange }) {
  const { t } = useLanguage();
  const options = [
    { id: 'left', icon: AlignLeft, label: t('email.advancedBuilder.align_left') },
    { id: 'center', icon: AlignCenter, label: t('email.advancedBuilder.align_center') },
    { id: 'right', icon: AlignRight, label: t('email.advancedBuilder.align_right') },
  ];

  return (
    <div className="flex gap-1 rounded-lg bg-[#f3f4f6] p-1" role="group" aria-label={t('email.advancedBuilder.fieldAlign')}>
      {options.map(({ id, icon: Icon, label }) => {
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            title={label}
            aria-pressed={active}
            onClick={() => onChange(id)}
            className={`flex flex-1 items-center justify-center rounded-md py-2 transition-colors ${
              active
                ? 'bg-white text-[#1d4ed8] shadow-sm ring-1 ring-[#bfdbfe]'
                : 'text-[#6b7280] hover:text-[#111b21]'
            }`}
          >
            <Icon size={16} strokeWidth={2} />
          </button>
        );
      })}
    </div>
  );
}

function normalizeHexColor(input) {
  const raw = String(input ?? '').trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(raw)) return raw.toLowerCase();
  if (/^#[0-9A-Fa-f]{3}$/.test(raw)) {
    const h = raw.slice(1);
    return `#${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`.toLowerCase();
  }
  if (/^[0-9A-Fa-f]{6}$/.test(raw)) return `#${raw.toLowerCase()}`;
  return null;
}

export function ColorControl({ value, onChange }) {
  const safe = normalizeHexColor(value) || '#000000';

  const applyHexText = (text) => {
    const next = normalizeHexColor(text);
    if (next) onChange(next);
  };

  return (
    <div className="flex items-stretch gap-2.5 rounded-lg border border-[#e5e7eb] bg-[#fafbfc] p-2">
      <label
        className="relative h-11 w-12 shrink-0 cursor-pointer overflow-hidden rounded-md border border-[#d1d5db] shadow-inner"
        style={{ backgroundColor: safe }}
        title={safe}
      >
        <span className="sr-only">Pick color</span>
        <input
          type="color"
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          value={safe}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
        <span className="text-[9px] font-bold uppercase tracking-wide text-[#94a3b8]">
          Hex
        </span>
        <div className="flex items-center rounded-lg border border-[#e5e7eb] bg-white focus-within:border-[#1d4ed8] focus-within:ring-2 focus-within:ring-[#bfdbfe]/50">
          <span className="pl-2.5 text-[11px] font-semibold text-[#94a3b8]">#</span>
          <input
            type="text"
            className="min-w-0 flex-1 border-0 bg-transparent py-2 pr-2.5 font-mono text-[11px] uppercase text-[#111b21] outline-none"
            value={safe.replace(/^#/, '')}
            maxLength={6}
            spellCheck={false}
            onChange={(e) => applyHexText(`#${e.target.value.replace(/[^0-9A-Fa-f]/g, '')}`)}
            onBlur={(e) => applyHexText(`#${e.target.value}`)}
          />
        </div>
      </div>
    </div>
  );
}
