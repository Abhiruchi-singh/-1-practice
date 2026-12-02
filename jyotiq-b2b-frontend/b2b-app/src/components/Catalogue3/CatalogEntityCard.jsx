import React, { useState } from 'react';
import { ImageIcon, Pencil, Trash2 } from 'lucide-react';
import { Badge, Button } from '../ui';
import { entityDescription, entityIcon, entityName, entityStatus } from './catalogue3Utils';
import { useCatalogue3T } from './catalogue3I18n';

export default function CatalogEntityCard({
  item,
  actionLabel,
  onAction,
  onCardClick,
  onDelete,
  onEdit,
  showDelete = false,
  showEdit = false,
  meta,
  modeBadge,
}) {
  const tx = useCatalogue3T();
  const [imgOk, setImgOk] = useState(true);
  const name = entityName(item);
  const description = entityDescription(item);
  const status = entityStatus(item);
  const icon = entityIcon(item);
  const isCardClickable = Boolean(onCardClick);
  const resolvedActionLabel = actionLabel || tx('actionDetails', 'Open');

  const handleCardActivate = () => {
    onCardClick?.(item);
  };

  const handleCardKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleCardActivate();
    }
  };

  return (
    <div
      className={[
        'relative flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border bg-white',
        'border-[var(--color-border-light)]',
        'shadow-[0_10px_26px_-18px_rgba(15,23,42,0.35)]',
        'transition hover:shadow-[0_14px_34px_-20px_rgba(15,23,42,0.45)]',
        'focus-within:ring-2 focus-within:ring-[var(--color-brand-ring)] focus-within:ring-offset-2 focus-within:ring-offset-[var(--color-app-bg)]',
        isCardClickable ? 'cursor-pointer' : '',
      ].join(' ')}
      style={{ fontFamily: 'var(--font-primary)' }}
      role={isCardClickable ? 'button' : 'listitem'}
      tabIndex={isCardClickable ? 0 : undefined}
      onClick={isCardClickable ? handleCardActivate : undefined}
      onKeyDown={isCardClickable ? handleCardKeyDown : undefined}
    >
      {showDelete && onDelete ? (
        <Button
          variant="icon"
          className="absolute top-2 right-2 z-[2] shrink-0 text-[var(--color-text-tertiary)] hover:text-red-600 hover:bg-red-50 rounded-xl bg-white/90 backdrop-blur-sm"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(item);
          }}
          title={tx('delete', 'Delete')}
        >
          <Trash2 size={14} />
        </Button>
      ) : null}
      {showEdit && onEdit ? (
        <Button
          variant="icon"
          className={[
            'absolute top-2 z-[2] shrink-0 text-[var(--color-text-tertiary)] hover:text-[#1d4ed8] hover:bg-[#eff6ff] rounded-xl bg-white/90 backdrop-blur-sm',
            showDelete && onDelete ? 'right-10' : 'right-2',
          ].join(' ')}
          onClick={(e) => {
            e.stopPropagation();
            onEdit(item);
          }}
          title={tx('actionEdit', 'Edit')}
        >
          <Pencil size={14} />
        </Button>
      ) : null}

      <div className="flex min-h-0 flex-1 flex-col p-3">
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <div className="flex items-start gap-3">
            <div className="h-[56px] w-[56px] shrink-0 overflow-hidden rounded-full border border-[var(--color-border-light)] bg-[var(--color-app-bg)]">
              {icon && imgOk ? (
                <img
                  src={icon}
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

            <div className={`min-w-0 flex-1 ${showDelete || showEdit ? 'pr-6' : ''}`}>
              <div className="break-words text-[13px] font-extrabold leading-snug text-[var(--color-text-primary)]">
                {name}
              </div>
              {description ? (
                <div className="mt-1 text-[11px] font-semibold leading-snug text-[var(--color-text-muted)] [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:3] overflow-hidden">
                  {description}
                </div>
              ) : null}
              {meta ? (
                <div className="mt-1.5 text-[10px] font-semibold text-slate-500">{meta}</div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="mt-auto flex w-full shrink-0 flex-col">
          <div className="h-2.5 shrink-0" aria-hidden />
          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--color-border-light)] pt-2.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <Badge variant={status === 'ACTIVE' ? 'success' : 'neutral'} size="md" dot>
                {String(status || '').toUpperCase() === 'ACTIVE'
                  ? tx('statusActive', 'ACTIVE')
                  : String(status || '').toUpperCase() === 'INACTIVE'
                    ? tx('statusInactive', 'INACTIVE')
                    : status}
              </Badge>
              {modeBadge ? (
                <span
                  className={[
                    'shrink-0 inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide border',
                    modeBadge === 'SOLO'
                      ? 'bg-violet-50 text-violet-700 border-violet-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200',
                  ].join(' ')}
                >
                  {modeBadge}
                </span>
              ) : null}
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAction?.(item);
              }}
              className={[
                'h-7 shrink-0 px-4 rounded-lg border text-[11px] font-extrabold transition',
                'border-[var(--color-brand-border)] text-[var(--color-brand-dark)] hover:bg-[var(--color-brand-soft)]',
              ].join(' ')}
            >
              {resolvedActionLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

