import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Pencil, X } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { formatAllContactsText } from '../utils/allContactsText';

const ACCENT = {
  email: {
    bar: 'from-[#fb923c] via-[#f97316] to-[#ea580c]',
    iconWrap: 'bg-gradient-to-br from-[#fff7ed] to-[#ffedd5] text-[#ea580c] ring-[#fed7aa]',
  },
  phone: {
    bar: 'from-[#34d399] via-[#10b981] to-[#059669]',
    iconWrap: 'bg-gradient-to-br from-[#ecfdf5] to-[#d1fae5] text-[#059669] ring-[#a7f3d0]',
  },
  soon: {
    bar: 'from-[#a78bfa] via-[#8b5cf6] to-[#7c3aed]',
    iconWrap: 'bg-gradient-to-br from-[#f5f3ff] to-[#ede9fe] text-[#7c3aed] ring-[#ddd6fe]',
  },
};

const ContactActionNoticeModal = ({
  variant = 'email',
  title,
  message,
  contactName,
  icon,
  showEdit = false,
  onEdit,
  onClose,
}) => {
  const { t } = useLanguage();
  const ac = (key, replacements = {}) => formatAllContactsText(t, key, replacements);
  const accent = ACCENT[variant] || ACCENT.email;

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[220] flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
      role="presentation"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-[#0f172a]/50 backdrop-blur-[3px]"
      />

      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="contact-action-notice-title"
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        onClick={(event) => event.stopPropagation()}
        className="relative w-full max-w-[380px] overflow-hidden rounded-2xl bg-white shadow-[0_28px_80px_-16px_rgba(15,23,42,0.35)]"
      >
        <div className={`h-1 bg-gradient-to-r ${accent.bar}`} aria-hidden />

        <button
          type="button"
          onClick={onClose}
          aria-label={t('common.close')}
          className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full text-[#94a3b8] transition-colors hover:bg-[#f1f5f9] hover:text-[#475569]"
        >
          <X size={16} />
        </button>

        <div className="px-6 pb-6 pt-8 text-center">
          <div
            className={`mx-auto mb-4 flex h-[60px] w-[60px] items-center justify-center rounded-2xl ring-1 ${accent.iconWrap}`}
          >
            {icon}
          </div>

          <h2
            id="contact-action-notice-title"
            className="text-[17px] font-semibold tracking-tight text-[#111b21]"
          >
            {title}
          </h2>

          {contactName ? (
            <p className="mt-1 text-[12px] font-medium text-[#64748b]">{contactName}</p>
          ) : null}

          <p className="mx-auto mt-3 max-w-[300px] text-[13px] leading-relaxed text-[#64748b]">
            {message}
          </p>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-[#f1f5f9] bg-[#fafbfc] px-5 py-4 sm:flex-row sm:justify-end">
          {showEdit && onEdit ? (
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[#e2e8f0] bg-white px-4 text-[13px] font-semibold text-[#475569] transition-colors hover:border-[#cbd5e1] hover:bg-[#f8fafc] sm:w-auto"
            >
              <Pencil size={14} aria-hidden />
              {ac('quickActions.editContact')}
            </button>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-[#1d4ed8] px-5 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-[#1e40af] sm:w-auto"
          >
            {ac('quickActions.gotIt')}
          </button>
        </div>
      </motion.div>
    </div>,
    document.body,
  );
};

export default ContactActionNoticeModal;
