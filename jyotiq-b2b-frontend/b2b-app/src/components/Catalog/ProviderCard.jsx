import React, { useState } from 'react';
import { MapPin, Star, User2 } from 'lucide-react';
import { formatCatalogueString, useCatalogueCopy } from './catalogueI18n';

function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NA';
  const a = parts[0][0] || '';
  const b = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (a + b).toUpperCase().slice(0, 2) || 'NA';
}

function safeNumber(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function toTitleCase(str) {
  const s = String(str || '').trim();
  if (!s) return '';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function formatExp(experience, tx, tf) {
  const raw = String(experience || '').trim();
  if (!raw) return '';
  const n = Number(raw);
  if (Number.isFinite(n)) return tf('experienceYears', { n }, `Exp: ${n} Years`);
  if (/exp/i.test(raw)) return raw;
  return `${tx('experiencePrefix')} ${raw}`;
}

function Stars({ value, ratingLabel, size = 14 }) {
  const v = Math.max(0, Math.min(5, Number(value) || 0));
  const full = Math.floor(v);
  const hasHalf = v - full >= 0.5;
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={ratingLabel}>
      {Array.from({ length: 5 }).map((_, i) => {
        const fill = i < full ? 'text-amber-500' : hasHalf && i === full ? 'text-amber-400' : 'text-slate-300';
        return <Star key={i} size={size} className={fill} fill="currentColor" />;
      })}
    </div>
  );
}

export default function ProviderCard({ provider, providerType, isSelected, onSelect, onDelete }) {
  const { labels, tx, tf } = useCatalogueCopy(providerType);
  const [imgOk, setImgOk] = useState(true);

  const city = provider?.location_info?.city || '—';
  const state = provider?.location_info?.state || '';
  const country = provider?.location_info?.country || '—';
  const locationLine = `${city}${state ? `, ${state}` : ''}${country ? `, ${country}` : ''}`.trim();

  const specs =
    Array.isArray(provider?.specializations) && provider.specializations.length > 0
      ? provider.specializations
      : [];
  const specLine = specs.slice(0, 3).join(', ');

  const langs =
    Array.isArray(provider?.languages) && provider.languages.length > 0
      ? provider.languages
      : [];
  const langLine = langs.slice(0, 3).join(', ');

  const rating = safeNumber(provider?.rating ?? 0);
  const experience = String(provider?.experience_info || '').trim();
  const typeLabel = toTitleCase(provider?.provider_type || providerType);
  const description = String(provider?.description || '').trim();
  const line1 = specLine || typeLabel || '—';
  const line2 = langLine || locationLine || '—';
  const expLine = formatExp(experience, tx, tf);
  const ratingAria = formatCatalogueString(tx('ratingOutOf5'), { value: rating.toFixed(1) });

  return (
    <div
      className={[
        'relative flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border bg-white',
        'border-[var(--color-border-light)]',
        'shadow-[0_10px_26px_-18px_rgba(15,23,42,0.35)]',
        'transition hover:shadow-[0_14px_34px_-20px_rgba(15,23,42,0.45)]',
        'focus-within:ring-2 focus-within:ring-[var(--color-brand-ring)] focus-within:ring-offset-2 focus-within:ring-offset-[var(--color-app-bg)]',
        isSelected ? 'ring-2 ring-[var(--color-brand-ring)]' : '',
      ].join(' ')}
      style={{ fontFamily: 'var(--font-primary)' }}
      role="listitem"
    >
      <div className="flex min-h-0 flex-1 flex-col p-3">
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <div className="flex items-start gap-3">
            <div className="h-[56px] w-[56px] shrink-0 overflow-hidden rounded-full border border-[var(--color-border-light)] bg-[var(--color-app-bg)]">
              {provider?.profile_image && imgOk ? (
                <img
                  src={provider.profile_image}
                  alt={provider?.name || labels.providerLabel}
                  className="h-full w-full object-cover"
                  onError={() => setImgOk(false)}
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-[var(--color-brand-dark)]">
                  <User2 size={18} />
                  <span className="text-xs font-extrabold tracking-wide">{initials(provider?.name)}</span>
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="break-words text-[13px] font-extrabold leading-snug text-[var(--color-text-primary)]">
                {provider?.name || '—'}
              </div>
              {description ? (
                <div className="mt-1 text-[11px] font-semibold leading-snug text-[var(--color-text-muted)] [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:3] overflow-hidden">
                  {description}
                </div>
              ) : null}
            </div>
          </div>

          <div className="min-w-0 text-[11px] font-semibold text-[var(--color-text-tertiary)]">
            <div className="truncate">{line1 || '—'}</div>
            <div className="mt-0.5 truncate">{line2 || '—'}</div>
            {expLine ? <div className="mt-0.5 truncate">{expLine}</div> : null}
            <div className="mt-0.5 text-[10px] font-semibold text-[var(--color-text-muted)]">
              {provider?.id ? `${provider.id} ${tx('idSuffix')}` : '—'}
            </div>
          </div>

          <div className="flex min-w-0 items-center gap-2 text-[10px] font-semibold text-[var(--color-text-muted)]">
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin size={12} className="shrink-0 text-[var(--color-text-muted)]" />
              <span className="truncate">{locationLine}</span>
            </span>
            {provider?.slot_duration_mins ? (
              <>
                <span className="shrink-0 text-slate-300">•</span>
                <span className="truncate">
                  {provider.slot_duration_mins} {tx('minsSuffix')}
                </span>
              </>
            ) : null}
          </div>
        </div>

        <div className="mt-auto flex w-full shrink-0 flex-col">
          <div className="h-2.5 shrink-0" aria-hidden />
          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--color-border-light)] pt-2.5">
            <Stars value={rating} ratingLabel={ratingAria} size={12} />
            <button
              type="button"
              onClick={onSelect}
              className={[
                'h-7 shrink-0 px-4 rounded-lg border text-[11px] font-extrabold transition',
                'border-[var(--color-brand-border)] text-[var(--color-brand-dark)] hover:bg-[var(--color-brand-soft)]',
              ].join(' ')}
            >
              {tx('details')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
