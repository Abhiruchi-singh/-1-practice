import React from 'react';
import { Clock, Pencil, Tag } from 'lucide-react';
import { Badge } from '../ui';
import { entityName, entityStatus, formatDuration, formatPrice } from './catalogue3Utils';

export default function VariantCard({ variant, onEdit, editLabel = 'Edit' }) {
  const name = entityName(variant);
  const status = entityStatus(variant);
  const price = variant?.price ?? variant?.price_amount;
  const currency = variant?.currencyCode ?? variant?.currency_code ?? 'INR';
  const duration = variant?.durationMinutes ?? variant?.duration_minutes;
  const unit = variant?.unit ?? 'min';
  const discountLabel = variant?.discountLabel ?? variant?.discount_label;

  return (
    <div
      className={[
        'relative flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border bg-white',
        'border-[var(--color-border-light)]',
        'shadow-[0_10px_26px_-18px_rgba(15,23,42,0.35)]',
      ].join(' ')}
      style={{ fontFamily: 'var(--font-primary)' }}
      role="listitem"
    >
      <div className="flex min-h-0 flex-1 flex-col p-3">
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <div className="flex items-start gap-3">
            <div className="h-[56px] w-[56px] shrink-0 overflow-hidden rounded-full border border-[var(--color-border-light)] bg-[var(--color-app-bg)] flex items-center justify-center text-[var(--color-brand-dark)]">
              <Clock size={22} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="break-words text-[13px] font-extrabold leading-snug text-[var(--color-text-primary)]">
                {name}
              </div>
              {variant?.description ? (
                <div className="mt-1 text-[11px] font-semibold text-[var(--color-text-muted)] line-clamp-2">
                  {variant.description}
                </div>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
            <Badge variant={status === 'ACTIVE' ? 'success' : 'neutral'} size="md" dot>
              {status}
            </Badge>
            <span className="font-extrabold text-[var(--color-text-primary)] tabular-nums">
              {formatPrice(price, currency)}
            </span>
            {duration ? (
              <span className="text-slate-500 flex items-center gap-1">
                <Clock size={11} />
                {formatDuration(duration, unit)}
              </span>
            ) : null}
            {discountLabel ? (
              <span className="inline-flex items-center gap-1 text-[#1d4ed8] font-bold">
                <Tag size={11} />
                {discountLabel}
              </span>
            ) : null}
          </div>
        </div>

        {onEdit ? (
          <div className="mt-auto flex w-full shrink-0 flex-col">
            <div className="h-2.5 shrink-0" aria-hidden />
            <div className="flex shrink-0 items-center justify-end border-t border-[var(--color-border-light)] pt-2.5">
              <button
                type="button"
                onClick={() => onEdit(variant)}
                className={[
                  'inline-flex h-7 items-center gap-1.5 px-4 rounded-lg border text-[11px] font-extrabold transition',
                  'border-[var(--color-brand-border)] text-[var(--color-brand-dark)] hover:bg-[var(--color-brand-soft)]',
                ].join(' ')}
              >
                <Pencil size={12} />
                {editLabel}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
