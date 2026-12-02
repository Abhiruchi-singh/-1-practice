import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bookmark, Trash2 } from 'lucide-react';
import {
  getDateRangeForFilterMode,
  getDefaultDashboardDateRange,
} from '../../../../Analytics/DashboardDateRangeToolbar.jsx';
import { useAnalyticsContext } from '../../context/AnalyticsContext.jsx';
import { clearAnalyticsCache } from '../../hooks/useCampaignAnalytics.js';
import { useCombinedFilters } from '../context/CombinedFilterContext.jsx';
import { clearCombinedAnalyticsCache } from '../hooks/useCombinedAnalyticsData.js';
import { deleteSavedView, loadSavedViews, saveView } from '../utils/combinedSavedViews.js';
import { usePortalPopover } from '../../../../../hooks/usePortalPopover.js';

export default function CombinedSaveViewMenu({
  disabled = false,
  onNotify,
  menuId = 'save-view',
  openMenuId,
  setOpenMenuId,
}) {
  const panelId = useId();
  const rootRef = useRef(null);
  const [views, setViews] = useState(() => loadSavedViews());
  const [name, setName] = useState('');

  const open = openMenuId === menuId;
  const setOpen = useCallback(
    (next) => setOpenMenuId(next ? menuId : null),
    [menuId, setOpenMenuId],
  );

  const {
    filterMode,
    customRange,
    channel,
    setFilterMode,
    setCustomRange,
    setChannel,
    triggerRefresh,
    tx,
  } = useAnalyticsContext();

  const {
    campaignId,
    templateFilterId,
    audienceSegmentId,
    contactId,
    groupId,
    applyFilterSnapshot,
  } = useCombinedFilters();

  const panelPos = usePortalPopover({
    open,
    onOpenChange: setOpen,
    panelId,
    rootRef,
    panelWidth: 300,
    align: 'right',
  });

  useEffect(() => {
    if (open) setViews(loadSavedViews());
  }, [open]);

  const buildSnapshot = useCallback(() => ({
    filterMode,
    customRange,
    channel,
    campaignId,
    templateFilterId,
    audienceSegmentId,
    contactId,
    groupId,
  }), [
    filterMode,
    customRange,
    channel,
    campaignId,
    templateFilterId,
    audienceSegmentId,
    contactId,
    groupId,
  ]);

  const applySnapshot = (snapshot) => {
    clearCombinedAnalyticsCache();
    clearAnalyticsCache();

    const mode = snapshot.filterMode || 'monthly';
    setFilterMode(mode);
    if (mode === 'custom') {
      setCustomRange(snapshot.customRange?.from && snapshot.customRange?.to
        ? snapshot.customRange
        : getDefaultDashboardDateRange());
    } else {
      setCustomRange(getDateRangeForFilterMode(mode));
    }

    setChannel(snapshot.channel || '');
    applyFilterSnapshot(snapshot);
    triggerRefresh();
    setOpen(false);
  };

  const fillTx = (key, vars = {}, fallback) => {
    let text = tx(key, fallback || key);
    Object.entries(vars).forEach(([varName, value]) => {
      text = text.replace(new RegExp(`\\{${varName}\\}`, 'g'), String(value ?? ''));
    });
    return text;
  };

  const handleSave = () => {
    const trimmed = String(name || '').trim();
    if (!trimmed) {
      onNotify?.(tx('enterViewName', 'Enter a name for this view.'), 'error');
      return;
    }
    const entry = saveView(trimmed, buildSnapshot());
    setViews(loadSavedViews());
    setName('');
    onNotify?.(fillTx('savedViewSuccess', { name: entry.name }, `Saved "${entry.name}"`));
    setOpen(false);
  };

  const handleApply = (view) => {
    applySnapshot(view.filters);
    onNotify?.(fillTx('appliedViewSuccess', { name: view.name }, `Applied "${view.name}"`));
  };

  const handleDelete = (event, id) => {
    event.stopPropagation();
    setViews(deleteSavedView(id));
  };

  const menu = (
    <AnimatePresence>
      {open && !disabled ? (
        <motion.div
          id={panelId}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.12 }}
          style={{
            position: 'fixed',
            top: panelPos.top,
            left: panelPos.left,
            width: panelPos.width,
            zIndex: 1200,
          }}
          className="rounded-lg border border-slate-200 bg-white p-3 shadow-lg"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <p className="mb-2 text-xs font-semibold text-slate-800">
            {tx('saveCurrentFilters', 'Save current filters')}
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSave();
              }}
              placeholder={tx('viewNamePlaceholder', 'View name')}
              className="h-9 flex-1 rounded-lg border border-slate-200 px-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
            <button
              type="button"
              onClick={handleSave}
              className="shrink-0 rounded-lg bg-blue-600 px-3 text-sm font-medium text-white hover:bg-blue-700"
            >
              {tx('save', 'Save')}
            </button>
          </div>
          {views.length ? (
            <div className="mt-3 max-h-48 overflow-y-auto border-t border-slate-100 pt-2">
              <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                {tx('savedViews', 'Saved views')}
              </p>
              {views.map((view) => (
                <div key={view.id} className="flex items-center gap-1 py-1">
                  <button
                    type="button"
                    onClick={() => handleApply(view)}
                    className="flex-1 truncate rounded px-1 text-left text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-600"
                  >
                    {view.name}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleDelete(e, view.id)}
                    className="rounded p-1 text-slate-400 hover:bg-slate-50 hover:text-red-500"
                    aria-label={fillTx('deleteViewAria', { name: view.name }, `Delete ${view.name}`)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 border-t border-slate-100 pt-2 text-[11px] text-slate-400">
              {tx('noSavedViews', 'No saved views yet')}
            </p>
          )}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-controls={panelId}
        aria-haspopup="dialog"
        onClick={() => !disabled && setOpen(!open)}
        className={`inline-flex h-8 items-center gap-1.5 rounded-md border bg-white px-2.5 text-[12px] font-medium transition-colors disabled:opacity-60 ${
          open
            ? 'border-slate-300 text-slate-800 bg-slate-50'
            : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
        }`}
      >
        <Bookmark className="h-3.5 w-3.5" />
        {tx('saveView', 'Save View')}
      </button>
      {typeof document !== 'undefined' ? createPortal(menu, document.body) : null}
    </div>
  );
}
