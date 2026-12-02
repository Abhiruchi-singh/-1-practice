import React from 'react';
import { ChevronRight, Smartphone } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import StoreBadgeImage from './StoreBadgeImage';

export default function AppDownloadContentCta({ onClick }) {
  const { t } = useLanguage();

  return (
    <button
      type="button"
      onClick={onClick}
      className="group w-full overflow-hidden rounded-xl border-2 border-[#bfdbfe] bg-gradient-to-br from-[#1d4ed8] to-[#1e40af] text-left shadow-[0_2px_12px_rgba(29,78,216,0.22)] transition-all hover:from-[#1e40af] hover:to-[#1e3a8a] hover:shadow-[0_4px_16px_rgba(29,78,216,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93c5fd] focus-visible:ring-offset-2"
    >
      <div className="flex items-center gap-2.5 px-3 py-3">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white"
          style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
        >
          <Smartphone size={18} strokeWidth={2} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-bold leading-snug text-white">
            {t('email.advancedBuilder.addAppDownload')}
          </p>
          <p className="mt-0.5 text-[10px] leading-snug text-[#bfdbfe]">
            {t('email.advancedBuilder.contentCtaDesc')}
          </p>
        </div>
        <ChevronRight
          size={16}
          className="shrink-0 text-white/90 transition-transform group-hover:translate-x-0.5"
          aria-hidden
        />
      </div>

      <div
        className="flex flex-wrap items-center justify-center gap-2 border-t px-2 py-2"
        style={{ borderColor: 'rgba(255,255,255,0.15)', backgroundColor: 'rgba(255,255,255,0.08)' }}
      >
        <StoreBadgeImage store="ios" width={92} alt="" className="inline-block h-auto" />
        <StoreBadgeImage store="android" width={100} alt="" className="inline-block h-auto" />
      </div>
    </button>
  );
}
