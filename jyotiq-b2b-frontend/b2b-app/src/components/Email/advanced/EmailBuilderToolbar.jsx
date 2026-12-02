import React, { useMemo } from 'react';
import { Redo2, Undo2 } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { countDesignBlocks } from './designDocument';
import CanvasDeviceToggle from './CanvasDeviceToggle';

/** Toolbar strip above canvas / review preview — not white, no card chrome on controls. */
export const TOOLBAR_ROW =
  'shrink-0 border-b border-[#c8cdd3] bg-[#e2e6ec]';

const flatControlBtn =
  'flex h-8 w-8 items-center justify-center rounded-md text-[#5c6670] transition-colors hover:bg-[#0000000a] disabled:cursor-not-allowed disabled:opacity-30';

export function getDesignToolbarStats(design, device, t) {
  const settings = design?.settings || {};
  const contentWidth = Math.min(800, Math.max(320, Number(settings.contentWidth) || 600));
  const rowCount = design?.rows?.length ?? 0;
  const blockCount = countDesignBlocks(design);
  const alignLabel = t(
    `email.advancedBuilder.align_${settings.contentAlign === 'left' ? 'left' : 'center'}`,
  );
  const deviceLabel =
    device === 'mobile'
      ? t('email.advancedBuilder.mobile')
      : t('email.advancedBuilder.desktop');

  return [
    t('email.advancedBuilder.canvasStatRowsBlocks')
      .replace('{rows}', String(rowCount))
      .replace('{blocks}', String(blockCount)),
    t('email.advancedBuilder.canvasStatWidthAlign')
      .replace('{width}', String(contentWidth))
      .replace('{align}', alignLabel),
    t('email.advancedBuilder.canvasStatPreviewDevice').replace('{device}', deviceLabel),
  ];
}

export function EmailBuilderToolbarStats({ items, lead, ariaLabel }) {
  return (
    <div
      className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1"
      aria-label={ariaLabel}
    >
      {lead ? (
        <>
          <span className="text-[11px] font-semibold text-[#374151]">{lead}</span>
          <span className="text-[#9ca3af]" aria-hidden>
            ·
          </span>
        </>
      ) : null}
      {items.map((text, index) => (
        <React.Fragment key={`${index}-${text}`}>
          {index > 0 ? (
            <span className="text-[11px] text-[#9ca3af] select-none" aria-hidden>
              ·
            </span>
          ) : null}
          <span className="whitespace-nowrap text-[11px] font-medium tabular-nums text-[#4b5563]">
            {text}
          </span>
        </React.Fragment>
      ))}
    </div>
  );
}

export function EmailBuilderHistoryControls({ canUndo, canRedo, onUndo, onRedo }) {
  const { t } = useLanguage();

  return (
    <div
      className="flex items-center"
      role="group"
      aria-label={t('email.advancedBuilder.historyControls')}
    >
      <button
        type="button"
        disabled={!canUndo}
        onClick={onUndo}
        className={flatControlBtn}
        title={t('email.advancedBuilder.undo')}
        aria-label={t('email.advancedBuilder.undo')}
      >
        <Undo2 size={15} strokeWidth={2} aria-hidden />
      </button>
      <button
        type="button"
        disabled={!canRedo}
        onClick={onRedo}
        className={flatControlBtn}
        title={t('email.advancedBuilder.redo')}
        aria-label={t('email.advancedBuilder.redo')}
      >
        <Redo2 size={15} strokeWidth={2} aria-hidden />
      </button>
    </div>
  );
}

export function EmailBuilderToolbarRow({ stats, statsLead, statsAriaLabel, children, controls }) {
  return (
    <header className={TOOLBAR_ROW} data-tour="eb-toolbar">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
        {stats ? (
          <EmailBuilderToolbarStats
            items={stats}
            lead={statsLead}
            ariaLabel={statsAriaLabel}
          />
        ) : (
          children
        )}
        {controls ? (
          <div className="ml-auto flex shrink-0 items-center gap-2">{controls}</div>
        ) : null}
      </div>
    </header>
  );
}

export function EmailBuilderCanvasToolbar({
  design,
  device,
  onDeviceChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}) {
  const { t } = useLanguage();
  const stats = useMemo(() => getDesignToolbarStats(design, device, t), [design, device, t]);

  return (
    <EmailBuilderToolbarRow
      stats={stats}
      statsAriaLabel={t('email.advancedBuilder.canvasDesignDetails')}
      controls={
        <>
          <EmailBuilderHistoryControls
            canUndo={canUndo}
            canRedo={canRedo}
            onUndo={onUndo}
            onRedo={onRedo}
          />
          <span className="h-5 w-px bg-[#b8bec6]" aria-hidden />
          <CanvasDeviceToggle device={device} onDeviceChange={onDeviceChange} variant="flat" />
        </>
      }
    />
  );
}
