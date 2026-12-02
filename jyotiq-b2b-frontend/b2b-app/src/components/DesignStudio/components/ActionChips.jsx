import React from 'react';
import { ImagePlus, Palette, Globe, Library, Sparkles } from 'lucide-react';
import { useDesignStudioT } from '../designStudioI18n';

const ActionChips = ({ onChipClick }) => {
  const tx = useDesignStudioT();

  const chips = [
    {
      id: 'add-photos',
      Icon: ImagePlus,
      label: tx('chipAddPhotos'),
      description: tx('chipAddPhotosDesc'),
      color: '#5B87B0',
      bg: 'rgba(91,135,176,0.10)',
    },
    {
      id: 'create-image',
      Icon: Palette,
      label: tx('chipCreateImage'),
      description: tx('chipCreateImageDesc'),
      color: '#7A9A72',
      bg: 'rgba(122,154,114,0.10)',
    },
    {
      id: 'web-search',
      Icon: Globe,
      label: tx('chipWebSearch'),
      description: tx('chipWebSearchDesc'),
      color: '#4A97A8',
      bg: 'rgba(74,151,168,0.10)',
    },
    {
      id: 'templates-library',
      Icon: Library,
      label: tx('chipTemplatesLibrary'),
      description: tx('chipTemplatesLibraryDesc'),
      color: '#C4896A',
      bg: 'rgba(196,137,106,0.12)',
    },
    {
      id: 'enhance-ai',
      Icon: Sparkles,
      label: tx('chipEnhanceAi'),
      description: tx('chipEnhanceAiDesc'),
      color: '#7C5CFC',
      bg: 'rgba(124,92,252,0.10)',
      badge: tx('beta'),
    },
  ];

  return (
    <div className="flex flex-col gap-1">
      {chips.map(({ id, Icon, label, description, color, bg, badge }) => (
        <button
          key={id}
          type="button"
          onClick={() => onChipClick?.(id)}
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors duration-150 hover:bg-[#f7f8fa]"
        >
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
            style={{ background: bg, color }}
          >
            <Icon size={16} strokeWidth={1.9} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className="text-[13px] font-medium text-[#111b21]">{label}</span>
              {badge && (
                <span className="rounded-full bg-[#f3e8ff] px-2 py-0.5 text-[10px] font-semibold text-[#7c3aed]">
                  {badge}
                </span>
              )}
            </span>
            <span className="block truncate text-[11px] text-[#8696a0]">{description}</span>
          </span>
        </button>
      ))}
    </div>
  );
};

export default ActionChips;
