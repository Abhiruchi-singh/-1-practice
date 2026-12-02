import { X } from 'lucide-react';
import { useLanguage } from '../../../i18n';

/**
 * Compact modal shell — fixed header/footer, scrollable body.
 */
const ModalShell = ({
  title,
  subtitle,
  icon,
  badge,
  onClose,
  maxWidthClass = 'max-w-md',
  bodyClassName = '',
  footer,
  children,
  closeDisabled = false,
}) => {
  const { t } = useLanguage();

  return (
  <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4">
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-shell-title"
      className={`bg-white w-full ${maxWidthClass} rounded-t-2xl sm:rounded-2xl shadow-2xl border border-[#e9edef] flex flex-col max-h-[min(92dvh,680px)] overflow-hidden`}
    >
      <div className="shrink-0 flex items-start gap-3 px-4 py-3 sm:px-5 sm:py-3.5 border-b border-[#e9edef] bg-white">
        {icon && (
          <div className="w-9 h-9 rounded-lg bg-[#eff6ff] flex items-center justify-center text-[#1e40af] shrink-0">
            {icon}
          </div>
        )}
        <div className="flex-1 min-w-0 pr-2">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 id="modal-shell-title" className="text-[15px] font-semibold text-[#111b21] leading-tight">
              {title}
            </h2>
            {badge}
          </div>
          {subtitle && (
            <p className="text-[11px] text-[#667781] mt-0.5 leading-snug line-clamp-2">{subtitle}</p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={closeDisabled}
          aria-label={t('common.close')}
          className="shrink-0 p-1.5 rounded-lg text-[#667781] hover:bg-[#f0f2f5] hover:text-[#111b21] transition-colors disabled:opacity-40"
        >
          <X size={16} />
        </button>
      </div>

      <div className={`flex-1 min-h-0 overflow-y-auto overscroll-contain ${bodyClassName}`}>
        {children}
      </div>

      {footer && (
        <div className="shrink-0 border-t border-[#e9edef] bg-[#fafbfc] px-4 py-3 sm:px-5">
          {footer}
        </div>
      )}
    </div>
  </div>
  );
};

export default ModalShell;
