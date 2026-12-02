import React, { useEffect, useRef } from 'react';
import { LayoutGrid, PanelRight, Rows3 } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { ROW_LAYOUTS } from './constants';
import { applyDragGhost, endDrag, setRowLayoutDrag } from './dndHelpers';
import BuilderPropertiesPanel from './BuilderPropertiesPanel';
import BuilderSettingsPanel from './BuilderSettingsPanel';
import ContentPalette from './ContentPalette';
import BuilderReviewContinueButton from './BuilderReviewContinueButton';
import {
  BuilderFooterNavDivider,
  BuilderFooterNavShell,
  BuilderFooterNavStepper,
} from './BuilderFooterNav';
import EmailAdvancedBuilderTourHintButton from '../../../tour/EmailAdvancedBuilderTourHintButton';

const TAB_CLASS = (active) =>
  `flex flex-1 flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-bold uppercase tracking-wide transition-colors ${
    active
      ? 'bg-white text-[#111b21] shadow-sm'
      : 'bg-[#e5e7eb] text-[#6b7280] hover:text-[#374151]'
  }`;

function RowLayoutPreview({ columns }) {
  return (
    <div className="flex h-8 w-full gap-0.5 rounded bg-[#f3f4f6] p-1">
      {columns.map((w, i) => (
        <div
          key={i}
          className="h-full rounded-sm bg-[#9ca3af]"
          style={{ flex: w }}
        />
      ))}
    </div>
  );
}

function RowsPalette({ onAddRow }) {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col gap-2 p-3">
      {ROW_LAYOUTS.map((layout) => (
        <button
          key={layout.id}
          type="button"
          draggable
          onDragStart={(e) => {
            setRowLayoutDrag(e.dataTransfer, layout.id);
            applyDragGhost(e, t(`email.advancedBuilder.${layout.labelKey}`));
          }}
          onDragEnd={() => endDrag()}
          onClick={() => onAddRow(layout.id)}
          className="flex cursor-grab items-center gap-3 rounded-lg border border-[#e5e7eb] bg-white px-3 py-2.5 text-left transition-colors hover:border-[#bfdbfe] hover:bg-[#eff6ff] active:cursor-grabbing"
        >
          <div className="w-24 shrink-0">
            <RowLayoutPreview columns={layout.columns} />
          </div>
          <span className="text-[11px] font-semibold text-[#374151]">
            {t(`email.advancedBuilder.${layout.labelKey}`)}
          </span>
        </button>
      ))}
    </div>
  );
}

export default function BuilderSidebar({
  sidebarTab,
  onTabChange,
  design,
  selectedBlockId,
  onAddRow,
  onUpdateSettings,
  onUpdateBlock,
  onRemoveBlock,
  onDuplicateBlock,
  onClearSelection,
  onOpenAppDownload,
  onAddBlockFromPalette,
  onContinueToReview,
  onStartTour,
}) {
  const { t } = useLanguage();
  const tabBeforeInspectRef = useRef('content');
  const wasInspectingRef = useRef(false);
  const inspectMode = Boolean(selectedBlockId);

  useEffect(() => {
    if (inspectMode && !wasInspectingRef.current) {
      tabBeforeInspectRef.current = sidebarTab;
    }
    wasInspectingRef.current = inspectMode;
  }, [inspectMode, sidebarTab]);

  const handleCloseInspector = () => {
    onClearSelection?.();
    onTabChange(tabBeforeInspectRef.current || 'content');
  };

  const tabs = [
    { id: 'content', label: t('email.advancedBuilder.tabContent'), icon: LayoutGrid, featured: true },
    { id: 'rows', label: t('email.advancedBuilder.tabRows'), icon: Rows3 },
    { id: 'settings', label: t('email.advancedBuilder.tabSettings'), icon: PanelRight },
  ];

  return (
    <aside
      className="flex h-full w-[320px] shrink-0 flex-col border-l border-[#e5e7eb] bg-[#f3f4f6]"
      data-tour="eb-sidebar"
      aria-label={inspectMode ? t('email.advancedBuilder.blockProperties') : t('email.advancedBuilder.sidebarLabel')}
    >
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {inspectMode ? (
          <BuilderPropertiesPanel
            design={design}
            blockId={selectedBlockId}
            onUpdateBlock={onUpdateBlock}
            onRemoveBlock={onRemoveBlock}
            onDuplicateBlock={onDuplicateBlock}
            onClose={handleCloseInspector}
          />
        ) : (
          <>
            <div className="flex shrink-0 border-b border-[#e5e7eb]" data-tour="eb-sidebar-tabs">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onTabChange(tab.id)}
                    className={`${TAB_CLASS(sidebarTab === tab.id)} relative ${
                      tab.featured && sidebarTab !== tab.id
                        ? 'ring-1 ring-inset ring-[#bfdbfe]'
                        : ''
                    }`}
                  >
                    <Icon size={16} strokeWidth={2} />
                    {tab.label}
                    {tab.featured ? (
                      <span
                        className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[#1d4ed8]"
                        aria-hidden
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto custom-scrollbar">
              {sidebarTab === 'content' ? (
                <div data-tour="eb-content">
                  <ContentPalette
                    onOpenAppDownload={onOpenAppDownload}
                    onAddBlockFromPalette={onAddBlockFromPalette}
                  />
                </div>
              ) : null}
              {sidebarTab === 'rows' ? (
                <div data-tour="eb-rows">
                  <RowsPalette onAddRow={onAddRow} />
                </div>
              ) : null}
              {sidebarTab === 'settings' ? (
                <div data-tour="eb-settings">
                  <BuilderSettingsPanel
                    settings={design.settings}
                    onUpdateSettings={onUpdateSettings}
                  />
                </div>
              ) : null}
            </div>
          </>
        )}
      </div>

      {onContinueToReview ? (
        <BuilderFooterNavShell
          dataTour="eb-review-footer"
          aria-label={t('email.advancedBuilder.footerNavLabel')}
        >
          {onStartTour ? (
            <>
              <EmailAdvancedBuilderTourHintButton onStartTour={onStartTour} />
              <BuilderFooterNavDivider />
            </>
          ) : null}
          <BuilderFooterNavStepper
            currentStep={1}
            stepLabels={[
              t('email.advancedBuilder.stepDesign'),
              t('email.advancedBuilder.stepReview'),
            ]}
          />
          <BuilderFooterNavDivider />
          <BuilderReviewContinueButton onClick={onContinueToReview} />
        </BuilderFooterNavShell>
      ) : null}
    </aside>
  );
}
