import React, { useState, useEffect } from 'react';
import { Copy, Share2, Edit3, RefreshCw, Download, Check } from 'lucide-react';
import { useDesignStudioT } from '../designStudioI18n';

const TemplatePreviewCard = ({ template, onRefine, onCopyText }) => {
  const tx = useDesignStudioT();
  const { body, footer = [], media } = template || {};

  const [isEditing, setIsEditing] = useState(false);
  const [localBody, setLocalBody] = useState(body || '');

  // Reset local state when template updates
  useEffect(() => {
    setLocalBody(body || '');
    setIsEditing(false);
  }, [body]);

  if (!template) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(localBody).catch(() => {});
    onCopyText?.();
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: tx('shareCampaignTitle'),
          text: localBody,
          url: media?.url || undefined,
        });
      } catch (err) {
        console.warn('[TemplatePreviewCard] Native share failed:', err);
      }
    } else {
      // Fallback copy full info
      const fullText = `${tx('campaignTemplatePrefix')}\n\n${localBody}${media?.url ? `\n\n${tx('imageBannerLabel')}: ${media.url}` : ''}`;
      await navigator.clipboard.writeText(fullText);
      onCopyText?.(); // Trigger "Copied!" notification
    }
  };

  const handleDownloadImage = async () => {
    if (!media?.url) return;
    try {
      let fetchUrl = media.url;
      // Get the backend root origin to check for cross-origin local domain matching
      const apiBase = import.meta.env.VITE_B2B_API_URL || '';
      const backendOrigin = new URL(apiBase || 'https://jyotiq-b2b-dev.astroraag.com').origin;

      if (fetchUrl.startsWith(backendOrigin)) {
        fetchUrl = fetchUrl.replace(backendOrigin, '');
      } else if (fetchUrl.startsWith('https://grovit.ai')) {
        fetchUrl = fetchUrl.replace('https://grovit.ai', '/image-proxy');
      }

      const res = await fetch(fetchUrl);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `campaign-image-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.warn('[TemplatePreviewCard] CORS download failed, falling back to new tab:', err);
      window.open(media.url, '_blank');
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* WhatsApp-style mockup */}
      <div className="mx-auto w-full max-w-sm">
        <div className="overflow-hidden rounded-2xl border border-[#e9edef] bg-[#f0f2f5] shadow-[0_2px_8px_rgba(11,20,26,0.10)]">
          {/* Header bar */}
          <div className="flex items-center gap-2 bg-[#075e54] px-3 py-2">
            <div className="h-6 w-6 rounded-full bg-[#25d366]" />
            <span className="text-[12px] font-semibold text-white">{tx('whatsappBusiness')}</span>
          </div>

          {/* Message bubble */}
          <div className="p-3">
            <div className="overflow-hidden rounded-xl bg-white shadow-sm">
              {/* Banner image */}
              {media?.url && (
                <div className="relative group">
                  <img
                    src={media.url}
                    alt={media.alt_text || tx('campaignBannerAlt')}
                    className="w-full object-contain bg-[#f0f2f5]"
                    style={{ maxHeight: '320px' }}
                  />
                  {/* Floating download button */}
                  <button
                    type="button"
                    onClick={handleDownloadImage}
                    title={tx('downloadImage')}
                    className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-slate-900/60 text-white backdrop-blur-sm opacity-0 transition-opacity hover:bg-slate-900/80 group-hover:opacity-100"
                  >
                    <Download size={14} />
                  </button>
                </div>
              )}

              {/* Body text */}
              <div className="px-3 py-2.5">
                {isEditing ? (
                  <textarea
                    value={localBody}
                    onChange={(e) => setLocalBody(e.target.value)}
                    className="w-full min-h-[140px] resize-none rounded-lg border border-[#e9edef] bg-[#fafafa] p-2 text-[13px] leading-relaxed text-[#111b21] outline-none transition-colors focus:border-[#93c5fd] focus:ring-1 focus:ring-[#dbeafe]"
                    placeholder={tx('enterTemplateText')}
                    autoFocus
                  />
                ) : (
                  <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-[#111b21]">{localBody}</p>
                )}
              </div>

              {/* CTA buttons */}
              {footer.length > 0 && (
                <div className="border-t border-[#f0f2f5]">
                  {footer.map((btn, i) => (
                    <div
                      key={btn.id || i}
                      className="flex items-center justify-center border-b border-[#f0f2f5] py-2 text-[13px] font-semibold text-[#1d4ed8] last:border-b-0"
                    >
                      {btn.text}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Action row */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleCopy}
          title={tx('copyBodyTitle')}
          className="flex items-center gap-1.5 rounded-lg border border-[#e9edef] bg-white px-3 py-2 text-[12px] font-medium text-[#3b4a54] transition-colors hover:border-[#93c5fd] hover:text-[#1d4ed8]"
        >
          <Copy size={13} strokeWidth={2} /> {tx('copyText')}
        </button>
        <button
          type="button"
          onClick={handleShare}
          title={tx('shareTitle')}
          className="flex items-center gap-1.5 rounded-lg border border-[#e9edef] bg-white px-3 py-2 text-[12px] font-medium text-[#3b4a54] transition-colors hover:border-[#93c5fd] hover:text-[#1d4ed8]"
        >
          <Share2 size={13} strokeWidth={2} /> {tx('share')}
        </button>
        <button
          type="button"
          onClick={() => setIsEditing(!isEditing)}
          title={isEditing ? tx('saveChangesTitle') : tx('editTitle')}
          className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[12px] font-semibold transition-all
            ${isEditing
              ? 'border-[#059669] bg-[#ecfdf5] text-[#059669] hover:bg-[#d1fae5]'
              : 'border-[#e9edef] bg-white text-[#3b4a54] hover:border-[#93c5fd] hover:text-[#1d4ed8]'
            }`}
        >
          {isEditing ? (
            <>
              <Check size={13} strokeWidth={2.5} /> {tx('done')}
            </>
          ) : (
            <>
              <Edit3 size={13} strokeWidth={2} /> {tx('edit')}
            </>
          )}
        </button>

        {media?.url && (
          <button
            type="button"
            onClick={handleDownloadImage}
            title={tx('downloadBannerTitle')}
            className="flex items-center gap-1.5 rounded-lg border border-[#e9edef] bg-white px-3 py-2 text-[12px] font-medium text-[#3b4a54] transition-colors hover:border-[#93c5fd] hover:text-[#1d4ed8]"
          >
            <Download size={13} strokeWidth={2} /> {tx('downloadImage')}
          </button>
        )}

        {/* Refine button — primary */}
        {onRefine && (
          <button
            type="button"
            onClick={onRefine}
            className="ml-auto flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#7C5CFC] to-[#1d4ed8] px-4 py-2 text-[12px] font-semibold text-white shadow-[0_2px_8px_rgba(124,92,252,0.35)] transition-all hover:shadow-[0_4px_12px_rgba(124,92,252,0.5)] active:scale-[0.98]"
          >
            <RefreshCw size={13} strokeWidth={2.2} /> {tx('refineCampaign')}
          </button>
        )}
      </div>

      <p className="text-center text-[10px] text-[#8696a0]">
        {tx('previewDisclaimer')}
      </p>
    </div>
  );
};

export default TemplatePreviewCard;
