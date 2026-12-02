import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Download, ExternalLink, Copy, Check, QrCode, CalendarClock } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { getQrImageUrl } from '../../../utils/qrCodeNormalize.js';
import { downloadQrImage, buildQrDownloadFilename } from './qrCodeDownload';
import { formatQrDate, getQrStatusConfig, getQrTypeConfig, getQrValidityStatusConfig } from './qrCodeUi';

const QrCodeViewModal = ({
  open,
  qrCode,
  onClose,
  onOpenExtendValidity,
  onDownloadError,
}) => {
  const { t, language } = useLanguage();
  const [copied, setCopied] = useState(false);

  const imageUrl = getQrImageUrl(qrCode);
  const linkUrl = qrCode?.qrLink || qrCode?.qrCode || imageUrl;
  const typeCfg = getQrTypeConfig(qrCode?.qrType);
  const statusCfg = getQrStatusConfig(qrCode?.status);
  const validityCfg = getQrValidityStatusConfig(qrCode?.validityStatus);
  const TypeIcon = typeCfg.icon;
  const locale = { en: 'en-US', hi: 'hi-IN', pt: 'pt-BR', es: 'es-ES' }[language] || 'en-US';
  const canExtend = Boolean(qrCode?.endDateTime && onOpenExtendValidity);

  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const handleDownload = async () => {
    try {
      await downloadQrImage(imageUrl, buildQrDownloadFilename(qrCode));
    } catch (error) {
      onDownloadError?.(error);
    }
  };

  const handleCopyLink = async () => {
    if (!linkUrl) return;
    try {
      await navigator.clipboard.writeText(linkUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onDownloadError?.(new Error(t('whatsappQrCodes.copyError')));
    }
  };

  return (
    <AnimatePresence>
      {open && qrCode && (
        <motion.div
          className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            aria-label={t('common.close')}
            className="absolute inset-0 bg-[#0f172a]/45 backdrop-blur-[2px]"
            onClick={onClose}
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="qr-code-view-title"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            onClick={(event) => event.stopPropagation()}
            className="relative z-[121] flex w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-[0_24px_60px_rgba(15,23,42,0.18)] max-h-[min(calc(100dvh-2rem),720px)] sm:max-h-[min(calc(100dvh-3rem),760px)]"
          >
            {/* Header — fixed */}
            <div className="shrink-0 border-b border-[#e9edef] bg-gradient-to-r from-[#f8fafc] to-[#eff6ff] px-4 py-3 sm:px-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#dbeafe] text-[#1d4ed8]">
                    <QrCode size={18} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 id="qr-code-view-title" className="text-[15px] font-semibold text-[#111b21] sm:text-[16px]">
                        {t('whatsappQrCodes.viewTitle')}
                      </h2>
                      <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${typeCfg.badge}`}>
                        <TypeIcon size={10} />
                        {typeCfg.labelKey ? t(typeCfg.labelKey) : qrCode.qrType}
                      </span>
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusCfg.badge}`}>
                        {qrCode.status || '—'}
                      </span>
                      {qrCode.validityStatus ? (
                        <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${validityCfg.badge}`}>
                          {validityCfg.labelKey ? t(validityCfg.labelKey) : qrCode.validityStatus}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-[11px] text-[#667781] sm:text-[12px]">
                      {t('whatsappQrCodes.cardIdLabel')} #{qrCode.id} · {formatQrDate(qrCode.createdAt, locale)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#54656f] transition-colors hover:bg-white/80"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Body — scrolls when content exceeds viewport (zoom / small screens) */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5 sm:py-5">
              <div className="mx-auto w-full max-w-[320px]">
                <div className="overflow-hidden rounded-2xl border border-[#e9edef] bg-[linear-gradient(180deg,#f8fafc_0%,#eef2ff_100%)] p-4 shadow-inner sm:p-5">
                  {imageUrl ? (
                    <div className="flex aspect-square w-full items-center justify-center rounded-xl bg-white p-4 shadow-[0_12px_30px_-18px_rgba(15,23,42,0.35)] sm:p-5">
                      <img
                        src={imageUrl}
                        alt={t('whatsappQrCodes.qrImageAlt')}
                        className="h-full w-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex aspect-square w-full items-center justify-center rounded-xl bg-white px-4">
                      <p className="text-center text-[12px] text-[#667781]">
                        {t('whatsappQrCodes.imageUnavailable')}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <dl className="mt-4 space-y-3 rounded-xl border border-[#e9edef] bg-[#f8fafc] p-3.5 text-[12px] sm:mt-5">
                <div className="flex items-start justify-between gap-3">
                  <dt className="shrink-0 text-[#667781]">{t('whatsappQrCodes.colSource')}</dt>
                  <dd className="font-medium text-[#111b21] text-right">{qrCode.sourceValue || '—'}</dd>
                </div>
                {qrCode.startDateTime ? (
                  <div className="flex items-start justify-between gap-3">
                    <dt className="shrink-0 text-[#667781]">{t('whatsappQrCodes.colValidFrom')}</dt>
                    <dd className="font-medium text-[#111b21] text-right">{formatQrDate(qrCode.startDateTime, locale)}</dd>
                  </div>
                ) : null}
                {qrCode.endDateTime ? (
                  <div className="flex items-start justify-between gap-3">
                    <dt className="shrink-0 text-[#667781]">{t('whatsappQrCodes.colValidUntil')}</dt>
                    <dd className="font-medium text-[#111b21] text-right">{formatQrDate(qrCode.endDateTime, locale)}</dd>
                  </div>
                ) : null}
                {qrCode.scanCount != null ? (
                  <div className="flex items-start justify-between gap-3">
                    <dt className="shrink-0 text-[#667781]">{t('whatsappQrCodes.colScanCount')}</dt>
                    <dd className="font-medium text-[#111b21] text-right">{qrCode.scanCount}</dd>
                  </div>
                ) : null}
                {qrCode.lastScannedOn ? (
                  <div className="flex items-start justify-between gap-3">
                    <dt className="shrink-0 text-[#667781]">{t('whatsappQrCodes.colLastScanned')}</dt>
                    <dd className="font-medium text-[#111b21] text-right">{formatQrDate(qrCode.lastScannedOn, locale)}</dd>
                  </div>
                ) : null}
                {linkUrl ? (
                  <div className="space-y-2">
                    <dt className="text-[#667781]">{t('whatsappQrCodes.colQrLink')}</dt>
                    <dd className="rounded-lg border border-[#e9edef] bg-white px-3 py-2">
                      <div className="flex items-center gap-2">
                        <a
                          href={linkUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="min-w-0 flex-1 break-all text-[#1d4ed8] hover:underline sm:truncate sm:break-normal"
                        >
                          {linkUrl}
                        </a>
                        <button
                          type="button"
                          onClick={handleCopyLink}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e9edef] text-[#64748b] transition-colors hover:bg-[#f8fafc] hover:text-[#1d4ed8]"
                          title={t('whatsappQrCodes.copyLink')}
                        >
                          {copied ? <Check size={14} className="text-[#16a34a]" /> : <Copy size={14} />}
                        </button>
                        <a
                          href={linkUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e9edef] text-[#64748b] transition-colors hover:bg-[#f8fafc] hover:text-[#1d4ed8]"
                          title={t('whatsappQrCodes.openLink')}
                        >
                          <ExternalLink size={14} />
                        </a>
                      </div>
                    </dd>
                  </div>
                ) : null}
              </dl>
            </div>

            {/* Footer — fixed */}
            <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[#e9edef] bg-[#f8fafc] px-4 py-3 sm:px-5">
              {canExtend ? (
                <button
                  type="button"
                  onClick={() => onOpenExtendValidity(qrCode)}
                  className="mr-auto inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#bfdbfe] bg-[#eff6ff] px-3.5 text-[12px] font-semibold text-[#1d4ed8] transition-colors hover:bg-[#dbeafe]"
                >
                  <CalendarClock size={14} />
                  {t('whatsappQrCodes.extendValidity')}
                </button>
              ) : null}
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-lg px-3.5 text-[12px] font-semibold text-[#374151] transition-colors hover:bg-[#eef2f7]"
              >
                {t('common.close')}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1d4ed8] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#1e40af]"
              >
                <Download size={14} />
                {t('whatsappQrCodes.download')}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default QrCodeViewModal;
