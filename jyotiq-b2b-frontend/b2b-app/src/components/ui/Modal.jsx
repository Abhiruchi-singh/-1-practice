import React, { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

const SIZE_CLASS = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  '2xl': 'max-w-3xl',
  full: 'max-w-[min(96vw,1200px)]',
};

/**
 * Global modal — portal to document.body, backdrop blur, Escape + optional backdrop close.
 * Use for consistent dialogs across the app (forms, confirmations with custom content, etc.).
 *
 * headerAccent: thin brand gradient bar under the header (enterprise dialogs).
 */
const Modal = ({
  open = false,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = 'md',
  closeOnBackdrop = true,
  showClose = true,
  headerAccent = false,
  className = '',
  bodyClassName = '',
  zIndexClass = 'z-[1050]',
}) => {
  const titleId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  const maxW = SIZE_CLASS[size] ?? SIZE_CLASS.md;

  return createPortal(
    <div
      className={`fixed inset-0 ${zIndexClass} flex items-center justify-center p-3 sm:p-4`}
      role="presentation"
    >
      <div
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-[6px]"
        aria-hidden
        onClick={closeOnBackdrop ? onClose : undefined}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        className={[
          'relative z-10 flex max-h-[min(90vh,880px)] w-full flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_20px_64px_-16px_rgba(15,23,42,0.28)]',
          maxW,
          className,
        ].join(' ')}
      >
        {(title != null && title !== '') || subtitle || showClose ? (
          <header className="flex shrink-0 items-start justify-between gap-2.5 border-b border-slate-100 bg-gradient-to-b from-slate-50/90 to-white px-4 py-3">
            <div className="min-w-0 pr-1">
              {title != null && title !== '' ? (
                <h2 id={titleId} className="normal-case text-[15px] font-semibold leading-tight tracking-tight text-[#111b21]">
                  {title}
                </h2>
              ) : null}
              {subtitle ? (
                <p className="normal-case mt-1 max-w-xl text-[12px] leading-snug text-[#667781]">{subtitle}</p>
              ) : null}
            </div>
            {showClose ? (
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-500 shadow-sm transition-all hover:border-[#bfdbfe] hover:bg-[#eff6ff] hover:text-[#1d4ed8]"
                aria-label="Close"
              >
                <X size={17} strokeWidth={2.2} />
              </button>
            ) : null}
          </header>
        ) : null}

        {headerAccent && ((title != null && title !== '') || subtitle || showClose) ? (
          <div
            className="h-0.5 w-full shrink-0 bg-gradient-to-r from-[#1d4ed8] via-[#3b82f6] to-[#93c5fd]/40"
            aria-hidden
          />
        ) : null}

        <div
          className={`min-h-0 max-h-[calc(min(90vh,880px)-9rem)] flex-1 overflow-y-scroll overscroll-contain modal-scrollbar ${bodyClassName}`.trim()}
        >
          {children}
        </div>

        {footer ? (
          <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-gradient-to-b from-slate-50/70 to-[#f8fafc] px-4 py-2.5">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>,
    document.body,
  );
};

export default Modal;
