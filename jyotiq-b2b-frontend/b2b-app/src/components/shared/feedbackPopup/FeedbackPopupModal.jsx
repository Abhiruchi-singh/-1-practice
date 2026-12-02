import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import Button from '../../ui/Button';
import { DEFAULT_LABELS, TYPE_CONFIG } from './feedbackPopupConfig';

/** Slim top accent — animates down when auto-closing, static gradient otherwise. */
const TopProgressBar = ({ autoCloseMs, barClassName, gradient }) => {
  if (autoCloseMs) {
    return (
      <div
        className="h-[3px] w-full bg-[#e9edef]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Closing automatically"
      >
        <div
          key={autoCloseMs}
          className={`h-full w-full origin-left ${barClassName}`}
          style={{ animation: `feedbackPopupCountdown ${autoCloseMs}ms linear forwards` }}
        />
      </div>
    );
  }

  return <div className={`h-[3px] w-full bg-gradient-to-r ${gradient}`} aria-hidden />;
};

/**
 * Presentational branded feedback popup.
 * Used by FeedbackPopupProvider — not intended for direct page-level usage.
 */
const FeedbackPopupModal = ({
  open,
  item,
  onClose,
  onPrimary,
  onSecondary,
  isSubmitting = false,
}) => {
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef(null);

  const type = item?.type || 'info';
  const config = TYPE_CONFIG[type] || TYPE_CONFIG.info;
  const Icon = config.Icon;
  const isConfirm = type === 'confirm';
  const isLoading = type === 'loading';
  const confirmDanger = isConfirm && item?.confirmVariant === 'danger';
  const autoCloseMs = item?.autoCloseMs;
  const showFooter = !isLoading;

  useEffect(() => {
    if (!open) return undefined;

    const onKey = (event) => {
      if (event.key !== 'Escape') return;
      if (item?.persistent || isLoading) return;
      onClose?.();
    };

    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, item?.persistent, isLoading, onClose]);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus();
  }, [open, item?.id]);

  if (!open || !item) return null;

  const title = item.title ?? config.defaultTitle;
  const showClose = item.showClose ?? config.showClose;
  const closeOnBackdrop = item.closeOnBackdrop ?? (!isConfirm && !isLoading && !item.persistent);

  const primaryLabel =
    item.primaryAction?.label
    ?? (isConfirm ? (item.confirmLabel ?? DEFAULT_LABELS.confirm) : DEFAULT_LABELS.ok);

  const secondaryLabel =
    item.secondaryAction?.label
    ?? (isConfirm ? (item.cancelLabel ?? DEFAULT_LABELS.cancel) : null);

  const primaryClassName = confirmDanger
    ? (TYPE_CONFIG.confirm.dangerBtn ?? config.primaryBtn)
    : config.primaryBtn;

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-4"
      role="presentation"
    >
      <div
        className="absolute inset-0 bg-[#0f172a]/45 backdrop-blur-[2px] animate-[feedbackPopupFadeIn_160ms_ease-out]"
        aria-hidden
        onClick={closeOnBackdrop ? onClose : undefined}
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={item.message ? descId : undefined}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className={[
          'relative flex w-full max-w-[380px] flex-col overflow-hidden rounded-xl border border-[#e9edef] bg-white outline-none',
          'shadow-[0_16px_40px_-10px_rgba(11,20,26,0.2)]',
          'animate-[feedbackPopupSlideIn_200ms_cubic-bezier(0.34,1.25,0.64,1)]',
        ].join(' ')}
      >
        <TopProgressBar
          key={`${item.id}-${autoCloseMs ?? 'static'}`}
          autoCloseMs={autoCloseMs}
          barClassName={config.progressBar}
          gradient={config.gradient}
        />

        <div className="relative min-h-[88px] px-4 pb-4 pt-4">
          {showClose ? (
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              aria-label="Close"
              className="absolute right-2.5 top-2.5 z-10 flex h-7 w-7 items-center justify-center rounded-lg text-[#94a3b8] transition-colors hover:bg-[#f1f5f9] hover:text-[#475569] disabled:opacity-50"
            >
              <X size={14} />
            </button>
          ) : null}

          <div className={`flex gap-3 ${showClose ? 'pr-7' : ''}`}>
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${config.iconWrap}`}
            >
              <Icon
                size={20}
                strokeWidth={2.25}
                className={config.iconSpin ? 'animate-spin' : undefined}
                aria-hidden
              />
            </div>

            <div className="min-w-0 flex-1 text-left pt-0.5">
              <h2
                id={titleId}
                className="text-[15px] font-semibold leading-snug tracking-tight text-[#111b21]"
              >
                {title}
              </h2>

              {item.subtitle ? (
                <p className="mt-1 text-[12px] font-medium text-[#667781]">{item.subtitle}</p>
              ) : null}

              {item.message ? (
                <div
                  id={descId}
                  className="mt-1.5 text-[13px] leading-relaxed text-[#667781]"
                >
                  {typeof item.message === 'string' ? <p>{item.message}</p> : item.message}
                </div>
              ) : null}

              {item.details ? (
                <div className="mt-3 rounded-lg border border-[#e9edef] bg-[#f7f8fa] px-3 py-2">
                  {typeof item.details === 'string' ? (
                    <p className="text-[12px] leading-relaxed text-[#667781]">{item.details}</p>
                  ) : (
                    item.details
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {showFooter ? (
          <div className="flex items-center justify-end gap-2 border-t border-[#e9edef] bg-[#fafbfc] px-4 py-3">
            {secondaryLabel ? (
              <Button
                type="button"
                variant="secondary"
                size="md"
                className="h-9 rounded-lg px-4 text-[12px]"
                disabled={isSubmitting}
                onClick={onSecondary}
              >
                {secondaryLabel}
              </Button>
            ) : null}

            <button
              type="button"
              disabled={isSubmitting}
              onClick={onPrimary}
              className={[
                'inline-flex h-9 min-w-[96px] items-center justify-center rounded-lg px-5 text-[13px] font-semibold transition-colors disabled:opacity-50',
                primaryClassName,
              ].join(' ')}
            >
              {isSubmitting ? (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  {primaryLabel}
                </span>
              ) : (
                primaryLabel
              )}
            </button>
          </div>
        ) : null}
      </div>

      <style>{`
        @keyframes feedbackPopupFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes feedbackPopupSlideIn {
          from { opacity: 0; transform: translateY(6px) scale(0.99); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes feedbackPopupCountdown {
          from { transform: scaleX(1); }
          to { transform: scaleX(0); }
        }
      `}</style>
    </div>,
    document.body,
  );
};

export default FeedbackPopupModal;
