import React, { useState } from 'react';
import { ImageIcon } from 'lucide-react';
import { Badge } from '../ui';
import { catalogue2StatusLabel, useCatalogue2T } from './catalogue2I18n';

export default function ServiceCard({ service, onDetails }) {
  const tx = useCatalogue2T();
  const [imgOk, setImgOk] = useState(true);

  const name = service?.service_name || '—';
  const description = String(service?.description || '').trim();
  const status = service?.status || 'ACTIVE';

  return (
    <div
      className={[
        'relative flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border bg-white',
        'border-[var(--color-border-light)]',
        'shadow-[0_10px_26px_-18px_rgba(15,23,42,0.35)]',
        'transition hover:shadow-[0_14px_34px_-20px_rgba(15,23,42,0.45)]',
        'focus-within:ring-2 focus-within:ring-[var(--color-brand-ring)] focus-within:ring-offset-2 focus-within:ring-offset-[var(--color-app-bg)]',
      ].join(' ')}
      style={{ fontFamily: 'var(--font-primary)' }}
      role="listitem"
    >
      <div className="flex min-h-0 flex-1 flex-col p-3">
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <div className="flex items-start gap-3">
            <div className="h-[56px] w-[56px] shrink-0 overflow-hidden rounded-full border border-[var(--color-border-light)] bg-[var(--color-app-bg)]">
              {service?.icon && imgOk ? (
                <img
                  src={service.icon}
                  alt={name}
                  className="h-full w-full object-cover"
                  onError={() => setImgOk(false)}
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-[var(--color-brand-dark)]">
                  <ImageIcon size={18} />
                  <span className="text-[9px] font-extrabold tracking-wide uppercase">
                    {name.slice(0, 2)}
                  </span>
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="break-words text-[13px] font-extrabold leading-snug text-[var(--color-text-primary)]">
                {name}
              </div>
              {description ? (
                <div className="mt-1 text-[11px] font-semibold leading-snug text-[var(--color-text-muted)] [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:3] overflow-hidden">
                  {description}
                </div>
              ) : null}
            </div>
          </div>

        </div>

        <div className="mt-auto flex w-full shrink-0 flex-col">
          <div className="h-2.5 shrink-0" aria-hidden />
          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--color-border-light)] pt-2.5">
            <Badge variant={status === 'ACTIVE' ? 'success' : 'neutral'} size="md" dot>
              {catalogue2StatusLabel(status, tx)}
            </Badge>
            <button
              type="button"
              onClick={() => onDetails?.(service)}
              className={[
                'h-7 shrink-0 px-4 rounded-lg border text-[11px] font-extrabold transition',
                'border-[var(--color-brand-border)] text-[var(--color-brand-dark)] hover:bg-[var(--color-brand-soft)]',
              ].join(' ')}
            >
              {tx('details', 'Details')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
