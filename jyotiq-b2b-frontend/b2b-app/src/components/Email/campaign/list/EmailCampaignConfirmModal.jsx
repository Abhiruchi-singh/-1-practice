import React from 'react';
import { AlertTriangle, Ban, Loader2, Trash2, X } from 'lucide-react';
import { useLanguage } from '../../../../i18n';
import { getEmailCampaignName } from '../../../../services/emailCampaignService';

const VARIANTS = {
  cancel: {
    icon: Ban,
    iconWrap: 'bg-[#dbeafe] border-[#93c5fd]',
    iconColor: 'text-[#1e40af]',
    hintWrap: 'border-[#dbeafe] bg-[#eff6ff]',
    hintIcon: 'text-[#1d4ed8]',
    confirmBtn:
      'bg-[#1d4ed8] hover:bg-[#1e40af] text-white shadow-[0_8px_20px_-12px_rgba(29,78,216,0.55)]',
    titleKey: 'confirmCancelTitle',
    titleFallback: 'Cancel campaign?',
    descKey: 'confirmCancelDesc',
    descFallback: 'This will stop the campaign from sending further emails.',
    confirmKey: 'confirmCancelBtn',
    confirmFallback: 'Yes, cancel',
  },
  delete: {
    icon: Trash2,
    iconWrap: 'bg-rose-50 border-rose-100',
    iconColor: 'text-rose-600',
    hintWrap: 'border-[#e9edef] bg-[#f0f2f5]',
    hintIcon: 'text-[#8696a0]',
    confirmBtn: 'bg-rose-600 hover:bg-rose-700 text-white',
    titleKey: 'confirmDeleteTitle',
    titleFallback: 'Delete campaign?',
    descKey: 'confirmDeleteDesc',
    descFallback: 'This action cannot be undone. The campaign will be removed permanently.',
    confirmKey: 'confirmDeleteBtn',
    confirmFallback: 'Yes, delete',
  },
};

const EmailCampaignConfirmModal = ({
  type,
  campaign,
  isOpen,
  onClose,
  onConfirm,
  isSubmitting = false,
}) => {
  const { t } = useLanguage();
  const ct = (key, fallback) => t(`email.campaignList.${key}`, fallback);

  if (!isOpen || !type || !campaign) return null;

  const variant = VARIANTS[type];
  const Icon = variant.icon;
  const name = getEmailCampaignName(campaign);

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-[#111b21]/50 p-4 backdrop-blur-sm"
      onClick={isSubmitting ? undefined : onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-3xl border border-[#e9edef] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#e9edef] bg-[#f8fafc] px-6 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border ${variant.iconWrap}`}
            >
              <Icon size={18} className={variant.iconColor} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[14px] font-semibold text-[#111b21]">
                {ct(variant.titleKey, variant.titleFallback)}
              </p>
              <p className="mt-0.5 truncate text-[11px] font-medium text-[#8696a0]">{name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#667781] hover:bg-[#f0f2f5] disabled:opacity-50"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-6 py-5">
          <p className="text-[13px] leading-relaxed text-[#3b4a54]">
            {ct(variant.descKey, variant.descFallback)}
          </p>
          <div
            className={`mt-4 flex items-start gap-2 rounded-xl border px-4 py-3 ${variant.hintWrap}`}
          >
            <AlertTriangle size={16} className={`mt-0.5 shrink-0 ${variant.hintIcon}`} />
            <p className="text-[11px] font-medium text-[#667781]">
              {ct('confirmHint', 'You can close this dialog if you are not sure.')}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#e9edef] bg-[#f8fafc] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-xl border border-[#e9edef] bg-white px-4 py-2.5 text-[12px] font-semibold text-[#111b21] hover:bg-[#f0f2f5] disabled:opacity-50"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[12px] font-semibold disabled:opacity-50 ${variant.confirmBtn}`}
          >
            {isSubmitting && <Loader2 size={14} className="animate-spin" />}
            {ct(variant.confirmKey, variant.confirmFallback)}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EmailCampaignConfirmModal;
