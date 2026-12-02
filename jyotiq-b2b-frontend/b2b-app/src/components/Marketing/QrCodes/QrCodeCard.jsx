import React from 'react';
import { ChevronRight, Download, Eye, ExternalLink, Loader2, Send } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { getQrImageUrl } from '../../../utils/qrCodeNormalize.js';
import {
  formatQrDateShort,
  getQrStatusConfig,
  getQrTypeConfig,
  getQrValidityStatusConfig,
} from './qrCodeUi';

function QrCardValidityBand({ row, dateLocale, validityCfg, canExtend, onExtendValidity, t }) {
  if (!row.endDateTime) return null;

  const isExpired = String(row.validityStatus || '').toUpperCase() === 'EXPIRED';
  const validityLabel = validityCfg.labelKey ? t(validityCfg.labelKey) : row.validityStatus;

  return (
    <div className="-mx-4 mb-3 space-y-2 border-y border-[#f0f2f5] bg-[#f8fafc] px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-medium text-[#8696a0]">
            {t('whatsappQrCodes.colValidUntil')}
          </p>
          <p className="mt-0.5 text-[13px] font-semibold tabular-nums text-[#111b21]">
            {formatQrDateShort(row.endDateTime, dateLocale)}
          </p>
        </div>

        {row.validityStatus ? (
          <span className={`shrink-0 rounded-md px-2 py-1 text-[10px] font-semibold ${validityCfg.badge}`}>
            {validityLabel}
          </span>
        ) : null}
      </div>

      <p className="text-[10px] leading-relaxed text-[#667781]">
        {isExpired ? t('whatsappQrCodes.expiryExpiredNote') : t('whatsappQrCodes.expiryReminderNote')}
      </p>

      {canExtend ? (
        <button
          type="button"
          onClick={() => onExtendValidity(row)}
          className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#1d4ed8] transition-colors hover:text-[#1e40af]"
        >
          {t('whatsappQrCodes.extendValidity')}
          <ChevronRight size={14} className="shrink-0" aria-hidden />
        </button>
      ) : null}
    </div>
  );
}

const QrCodeCard = ({ row, dateLocale, downloading, onView, onDownload, onSend, onOpenLink, onExtendValidity }) => {
  const { t } = useLanguage();
  const imageUrl = getQrImageUrl(row);
  const typeCfg = getQrTypeConfig(row.qrType);
  const statusCfg = getQrStatusConfig(row.status);
  const validityCfg = getQrValidityStatusConfig(row.validityStatus);
  const TypeIcon = typeCfg.icon;
  const StatusIcon = statusCfg.icon;
  const linkUrl = row.qrLink || row.qrCode || imageUrl;
  const canExtend = Boolean(row.endDateTime && onExtendValidity);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-sm transition-[border-color,box-shadow] hover:border-[#93c5fd] hover:shadow-[0_10px_28px_-18px_rgba(30,64,175,0.35)]">
      <button
        type="button"
        onClick={() => onView(row)}
        className="relative flex aspect-[4/3] items-center justify-center bg-[linear-gradient(180deg,#f8fafc_0%,#eef2ff_100%)] p-6 text-left"
      >
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${typeCfg.badge}`}>
            <TypeIcon size={11} />
            {typeCfg.labelKey ? t(typeCfg.labelKey) : row.qrType}
          </span>
        </div>

        <div className="absolute right-3 top-3">
          <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusCfg.badge}`}>
            {StatusIcon ? <StatusIcon size={11} /> : null}
            {row.status || '—'}
          </span>
        </div>

        <div className="flex h-[148px] w-[148px] items-center justify-center rounded-2xl border border-white/80 bg-white p-3 shadow-[0_12px_30px_-18px_rgba(15,23,42,0.35)] transition-transform duration-200 group-hover:scale-[1.02]">
          {imageUrl ? (
            <img src={imageUrl} alt="" className="h-full w-full object-contain" />
          ) : (
            <TypeIcon size={28} className="text-[#94a3b8]" />
          )}
        </div>
      </button>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wide text-[#8696a0]">
              {t('whatsappQrCodes.cardIdLabel')} #{row.id}
            </p>
            <p className="mt-0.5 text-[12px] font-medium text-[#667781]">
              {formatQrDateShort(row.createdAt, dateLocale)}
            </p>
          </div>
          {row.sourceValue ? (
            <span className="shrink-0 rounded-md bg-[#f0f2f5] px-2 py-1 text-[10px] font-semibold text-[#64748b]">
              {row.sourceValue}
            </span>
          ) : null}
        </div>

        <QrCardValidityBand
          row={row}
          dateLocale={dateLocale}
          validityCfg={validityCfg}
          canExtend={canExtend}
          onExtendValidity={onExtendValidity}
          t={t}
        />

        <div className="mt-auto grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onView(row)}
            className="inline-flex min-w-0 items-center justify-center gap-1 rounded-xl border border-[#e9edef] px-2 py-2 text-[10px] font-semibold text-[#374151] transition-colors hover:bg-[#f8fafc] sm:text-[11px]"
          >
            <Eye size={13} className="shrink-0" />
            <span className="truncate">{t('whatsappQrCodes.view')}</span>
          </button>
          <button
            type="button"
            onClick={() => onDownload(row)}
            disabled={downloading}
            className="inline-flex min-w-0 items-center justify-center gap-1 rounded-xl bg-[#1d4ed8] px-2 py-2 text-[10px] font-semibold text-white transition-colors hover:bg-[#1e40af] disabled:cursor-not-allowed disabled:opacity-60 sm:text-[11px]"
          >
            {downloading ? <Loader2 size={13} className="shrink-0 animate-spin" /> : <Download size={13} className="shrink-0" />}
            <span className="truncate">{t('whatsappQrCodes.download')}</span>
          </button>
          <button
            type="button"
            onClick={() => onSend?.(row)}
            className="inline-flex min-w-0 items-center justify-center gap-1 rounded-xl border border-[#bbf7d0] bg-[#f0fdf4] px-2 py-2 text-[10px] font-semibold text-[#15803d] transition-colors hover:bg-[#dcfce7] sm:text-[11px]"
          >
            <Send size={13} className="shrink-0" />
            <span className="truncate">{t('whatsappQrCodes.sendQr')}</span>
          </button>
          {linkUrl ? (
            <button
              type="button"
              onClick={() => onOpenLink(linkUrl)}
              title={t('whatsappQrCodes.openLink')}
              className="inline-flex min-w-0 items-center justify-center gap-1 rounded-xl border border-[#e9edef] px-2 py-2 text-[10px] font-semibold text-[#64748b] transition-colors hover:bg-[#f8fafc] hover:text-[#1d4ed8] sm:text-[11px]"
            >
              <ExternalLink size={13} className="shrink-0" />
              <span className="truncate">{t('whatsappQrCodes.openLink')}</span>
            </button>
          ) : (
            <div />
          )}
        </div>
      </div>
    </article>
  );
};

export default QrCodeCard;
