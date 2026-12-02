import React, { useRef, useState } from 'react';
import { useLanguage } from '../../../i18n';
import BlockIcon from './BlockIcon';
import { CONTENT_BLOCKS } from './constants';
import { applyDragGhost, endDrag, setBlockTypeDrag } from './dndHelpers';
import AppDownloadContentCta from './AppDownloadContentCta';

export default function ContentPalette({
  onOpenAppDownload,
  onAddBlockFromPalette,
}) {
  const { t } = useLanguage();
  const [draggingType, setDraggingType] = useState(null);
  const didDragRef = useRef(false);

  return (
    <div className="flex flex-col gap-0 p-3">
      <p className="mb-2 text-[10px] leading-relaxed text-[#8696a0]">
        {t('email.advancedBuilder.contentDragHint')}
      </p>

      <div className="grid grid-cols-3 gap-2">
        {CONTENT_BLOCKS.map((block) => {
          const isDragging = draggingType === block.type;
          return (
            <div
              key={block.type}
              role="button"
              tabIndex={0}
              draggable
              onClick={() => {
                if (didDragRef.current) return;
                onAddBlockFromPalette?.(block.type);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onAddBlockFromPalette?.(block.type);
                }
              }}
              onDragStart={(e) => {
                didDragRef.current = true;
                setDraggingType(block.type);
                setBlockTypeDrag(e.dataTransfer, block.type);
                applyDragGhost(
                  e,
                  t(`email.advancedBuilder.${block.labelKey}`),
                );
              }}
              onDragEnd={() => {
                setDraggingType(null);
                endDrag();
                requestAnimationFrame(() => {
                  didDragRef.current = false;
                });
              }}
              className={`flex cursor-grab flex-col items-center justify-center gap-1.5 rounded-lg border bg-white px-1 py-3 text-center transition-all active:cursor-grabbing ${
                isDragging
                  ? 'scale-95 border-[#1d4ed8] bg-[#eff6ff] opacity-60'
                  : 'border-[#e5e7eb] hover:border-[#93c5fd] hover:bg-[#eff6ff] hover:shadow-sm'
              }`}
              title={`${t(`email.advancedBuilder.${block.labelKey}`)} — ${t('email.advancedBuilder.paletteBlockTitle')}`}
            >
              <BlockIcon name={block.icon} size={22} className="text-[#111b21]" />
              <span className="text-[9px] font-bold uppercase tracking-wide text-[#374151] leading-tight">
                {t(`email.advancedBuilder.${block.labelKey}`)}
              </span>
            </div>
          );
        })}
      </div>

      <p className="mt-2 text-[9px] text-[#94a3b8]">{t('email.advancedBuilder.contentClickHint')}</p>

      <div className="mt-3">
        <AppDownloadContentCta onClick={onOpenAppDownload} />
      </div>
    </div>
  );
}
