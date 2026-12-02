import React from 'react';
import { Copy, Share2, Edit3, MoreHorizontal, ImageIcon } from 'lucide-react';
import { useDesignStudioT } from '../designStudioI18n';

const BADGE_STYLES = {
  prompt: { color: '#1e40af', bg: '#dbeafe' },
  image_prompt: { color: '#5b21b6', bg: '#ede9fe' },
  draft: { color: '#065f46', bg: '#d1fae5' },
};

const RecentTemplatesPanel = ({ template, isLoading }) => {
  const tx = useDesignStudioT();

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3 animate-pulse">
        <div className="h-3 w-28 rounded bg-[#e9edef]" />
        <div className="h-36 w-full rounded-xl bg-[#e9edef]" />
        <div className="h-3 w-3/4 rounded bg-[#e9edef]" />
        <div className="h-3 w-1/2 rounded bg-[#e9edef]" />
      </div>
    );
  }

  if (!template) {
    return (
      <div className="flex flex-col gap-3">
        <span className="text-[12px] font-semibold text-[#3b4a54]">{tx('recentTemplates')}</span>
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-[#e9edef] py-6 text-center">
          <ImageIcon size={20} className="text-[#c5d0da]" />
          <p className="text-[11px] text-[#8696a0]">{tx('noTemplatesYet')}</p>
        </div>
      </div>
    );
  }

  const { body, media, metadata } = template;
  const scenarioType = metadata?.scenario_type;
  const style = BADGE_STYLES[scenarioType] ?? BADGE_STYLES.prompt;
  const badgeLabels = {
    prompt: tx('badgePromotional'),
    image_prompt: tx('badgeImage'),
    draft: tx('badgeEnhanced'),
  };
  const badgeLabel = badgeLabels[scenarioType] ?? badgeLabels.prompt;

  return (
    <div className="flex flex-col gap-3">
      <span className="text-[12px] font-semibold text-[#3b4a54]">{tx('recentTemplates')}</span>

      {/* Preview card */}
      <div className="overflow-hidden rounded-xl border border-[#e9edef] bg-white shadow-[0_1px_4px_rgba(11,20,26,0.08)]">
        {/* Banner */}
        {media?.url
          ? <img src={media.url} alt="" className="w-full object-cover" style={{ maxHeight: '140px' }} />
          : <div className="flex h-24 w-full items-center justify-center bg-gradient-to-br from-[#eff6ff] to-[#f5f3ff]">
              <ImageIcon size={24} className="text-[#c5d0da]" />
            </div>
        }

        <div className="px-3 py-2.5">
          {/* Body snippet */}
          <p className="line-clamp-2 text-[12px] leading-relaxed text-[#3b4a54]">{body}</p>

          {/* Badges */}
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
              style={{ background: style.bg, color: style.color }}
            >
              {badgeLabel}
            </span>
          </div>

          {/* Actions */}
          <div className="mt-2.5 flex items-center gap-1">
            {[
              { Icon: Copy, title: tx('actionCopy') },
              { Icon: Share2, title: tx('actionShare') },
              { Icon: Edit3, title: tx('actionEdit') },
              { Icon: MoreHorizontal, title: tx('actionMore') },
            ].map(({ Icon, title }) => (
              <button
                key={title}
                type="button"
                title={title}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[#8696a0] transition-colors hover:bg-[#f0f2f5] hover:text-[#1d4ed8]"
              >
                <Icon size={13} strokeWidth={2} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecentTemplatesPanel;
