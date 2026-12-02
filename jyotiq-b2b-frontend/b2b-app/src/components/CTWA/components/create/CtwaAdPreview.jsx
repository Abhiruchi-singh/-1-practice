import React from 'react';
import { FaWhatsapp } from 'react-icons/fa';
import { Image as ImageIcon, Play, Type } from 'lucide-react';
import { getCtaLabel } from '../../ctwaUtils';

/**
 * Live preview rail — mirrors Meta feed ad layout for CTWA campaigns.
 */
export default function CtwaAdPreview({
  campaignName,
  objective,
  adCreative,
}) {
  const creative = adCreative || {};
  const primaryText = creative.primaryText?.trim() || 'Your primary ad text will appear here…';
  const headline = creative.headline?.trim() || campaignName?.trim() || 'Your headline';
  const description = creative.description?.trim();
  const mediaFormat = creative.mediaFormat || 'IMAGE';
  const previewSrc = creative.mediaLocalPreview || creative.imageUrl || creative.videoUrl;
  const ctaLabel = getCtaLabel(creative.callToAction);
  const isCtwa = objective === 'OUTCOME_TRAFFIC';

  const renderMedia = () => {
    if (mediaFormat === 'NONE') {
      return (
        <div className="flex aspect-square items-center justify-center bg-gradient-to-br from-[#f8fafc] to-[#e2e8f0]">
          <div className="text-center px-4">
            <Type size={28} className="mx-auto text-[#94a3b8]" />
            <p className="mt-2 text-[10px] font-semibold text-[#64748b]">Text-only ad</p>
          </div>
        </div>
      );
    }

    if (!previewSrc) {
      return (
        <div className="flex aspect-square items-center justify-center bg-gradient-to-br from-[#eff6ff] via-[#f8fafc] to-[#e0e7ff]">
          <div className="text-center px-4">
            {mediaFormat === 'VIDEO' ? (
              <Play size={28} className="mx-auto text-[#93c5fd]" />
            ) : (
              <ImageIcon size={28} className="mx-auto text-[#93c5fd]" />
            )}
            <p className="mt-2 text-[10px] font-semibold text-[#64748b]">
              {mediaFormat === 'VIDEO' ? 'Video preview' : 'Image preview'}
            </p>
          </div>
        </div>
      );
    }

    if (mediaFormat === 'VIDEO') {
      return (
        <div className="relative aspect-square overflow-hidden bg-black">
          <video src={previewSrc} className="h-full w-full object-cover" muted playsInline />
          <div className="absolute inset-0 flex items-center justify-center bg-black/20">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 shadow-lg">
              <Play size={18} className="ml-0.5 text-[#111b21]" fill="currentColor" />
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="aspect-square overflow-hidden bg-[#f0f2f5]">
        <img src={previewSrc} alt="Ad creative preview" className="h-full w-full object-cover" />
      </div>
    );
  };

  return (
    <div className="w-full max-w-[280px]">
      <div className="overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-[0_8px_24px_rgba(11,20,26,0.08)]">
        {/* Page header */}
        <div className="flex items-center gap-2 border-b border-[#f0f2f5] px-3 py-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#1d4ed8] to-[#2563eb] text-[10px] font-bold text-white">
            AD
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-bold text-[#111b21]">Your Business</p>
            <p className="text-[9px] text-[#8696a0]">Sponsored · Facebook & Instagram</p>
          </div>
        </div>

        {/* Primary text above media (Meta feed style) */}
        <div className="px-3 pt-3">
          <p className="whitespace-pre-wrap text-[11px] leading-relaxed text-[#111b21]">{primaryText}</p>
        </div>

        {/* Media */}
        <div className="mt-2">{renderMedia()}</div>

        {/* Headline + description below media */}
        <div className="space-y-0.5 px-3 py-2.5">
          <p className="text-[12px] font-bold leading-snug text-[#111b21]">{headline}</p>
          {description && (
            <p className="text-[10px] leading-relaxed text-[#667781]">{description}</p>
          )}
          {creative.adName?.trim() && (
            <p className="pt-1 text-[9px] text-[#8696a0]">Ad: {creative.adName.trim()}</p>
          )}
        </div>

        {/* CTA button */}
        <div className="border-t border-[#f0f2f5] px-3 py-2.5">
          {isCtwa ? (
            <div className="flex items-center justify-center gap-2 rounded-lg bg-[#25D366] px-3 py-2.5 text-white shadow-sm">
              <FaWhatsapp size={14} />
              <span className="text-[11px] font-bold">{ctaLabel}</span>
            </div>
          ) : (
            <div className="flex items-center justify-center rounded-lg border border-[#e9edef] bg-[#f8fafc] px-3 py-2.5">
              <span className="text-[11px] font-bold text-[#1d4ed8]">{ctaLabel}</span>
            </div>
          )}
        </div>

        {creative.whatsappGreeting?.trim() && isCtwa && (
          <div className="border-t border-[#f0f2f5] bg-[#f0fdf4] px-3 py-2">
            <p className="text-[9px] font-semibold uppercase tracking-wide text-[#16a34a]">WhatsApp opens with</p>
            <p className="mt-0.5 line-clamp-2 text-[10px] italic text-[#54656f]">
              &ldquo;{creative.whatsappGreeting.trim()}&rdquo;
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
