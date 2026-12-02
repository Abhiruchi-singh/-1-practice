import React from 'react';
import { Undo2, Redo2 } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import CanvasDeviceToggle from './CanvasDeviceToggle';

export default function CanvasFloatingControls({
  device,
  onDeviceChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}) {
  const { t } = useLanguage();

  return (
    <div className="pointer-events-none absolute bottom-5 left-5 z-20 flex flex-col gap-2">
      <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-xl border border-[#e2e8f0] bg-white/95 p-1.5 shadow-[0_8px_24px_rgba(15,23,42,0.12)] backdrop-blur-md">
        <div className="flex flex-col gap-0.5 px-1">
          <span className="text-[9px] font-bold uppercase tracking-wider text-[#94a3b8]">
            {t('email.advancedBuilder.canvasPreviewLabel')}
          </span>
          <CanvasDeviceToggle device={device} onDeviceChange={onDeviceChange} />
        </div>
        <div className="hidden h-8 w-px bg-[#e2e8f0] sm:block" aria-hidden />
        <div className="flex items-center gap-0.5 px-0.5">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#54656f] transition-colors hover:bg-[#f1f5f9] disabled:opacity-30"
            title={t('email.advancedBuilder.undo')}
          >
            <Undo2 size={16} />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#54656f] transition-colors hover:bg-[#f1f5f9] disabled:opacity-30"
            title={t('email.advancedBuilder.redo')}
          >
            <Redo2 size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
