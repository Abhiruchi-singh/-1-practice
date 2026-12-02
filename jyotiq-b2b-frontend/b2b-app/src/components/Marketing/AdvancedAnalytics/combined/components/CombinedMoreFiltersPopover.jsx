import React, { useCallback, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Filter } from 'lucide-react';
import { CHANNEL_OPTIONS } from '../../constants.js';
import { useAnalyticsContext } from '../../context/AnalyticsContext.jsx';
import { clearAnalyticsCache } from '../../hooks/useCampaignAnalytics.js';
import { clearCombinedAnalyticsCache } from '../hooks/useCombinedAnalyticsData.js';
import { usePortalPopover } from '../../../../../hooks/usePortalPopover.js';

const SELECT_CLASS =
  'h-8 w-full rounded-lg border border-[#e9edef] bg-white px-2.5 text-[12px] text-[#3b4a54] focus:outline-none focus:ring-2 focus:ring-[#bfdbfe] disabled:opacity-50';

export default function CombinedMoreFiltersPopover({
  disabled = false,
  menuId = 'more-filters',
  openMenuId,
  setOpenMenuId,
}) {
  const panelId = useId();
  const rootRef = useRef(null);

  const open = openMenuId === menuId;
  const setOpen = useCallback(
    (next) => setOpenMenuId(next ? menuId : null),
    [menuId, setOpenMenuId],
  );

  const { channel, setChannel, tx, triggerRefresh } = useAnalyticsContext();

  const panelPos = usePortalPopover({
    open,
    onOpenChange: setOpen,
    panelId,
    rootRef,
    panelWidth: 260,
    align: 'left',
  });

  const handleChannelChange = (value) => {
    clearCombinedAnalyticsCache();
    clearAnalyticsCache();
    setChannel(value);
    triggerRefresh();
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
          <p className="mb-2 text-[10px] font-medium uppercase tracking-wide text-slate-500">
            {tx('filterChannel', 'Channel')}
          </p>
          <select
            value={channel}
            onChange={(e) => handleChannelChange(e.target.value)}
            className={SELECT_CLASS}
            aria-label={tx('filterChannel', 'Channel')}
          >
            {CHANNEL_OPTIONS.map((opt) => (
              <option key={opt.value || 'all'} value={opt.value}>
                {opt.labelKey ? tx(opt.labelKey) : opt.label}
              </option>
            ))}
          </select>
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
        <Filter className="h-3.5 w-3.5" />
        {tx('moreFilters', 'More Filters')}
      </button>
      {typeof document !== 'undefined' ? createPortal(menu, document.body) : null}
    </div>
  );
}
