import React, { useCallback, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';
import { usePortalPopover } from '../../../../../hooks/usePortalPopover.js';

const MENU_MAX_HEIGHT = 220;

function normalizeValue(value) {
  return value == null ? '' : String(value);
}

export default function CombinedFilterDropdown({
  menuId,
  openMenuId,
  setOpenMenuId,
  label,
  value,
  options = [],
  onChange,
  disabled = false,
  placeholder = 'All',
}) {
  const listboxId = useId();
  const panelId = `${listboxId}-panel`;
  const rootRef = useRef(null);

  const open = openMenuId === menuId;
  const setOpen = useCallback(
    (next) => setOpenMenuId(next ? menuId : null),
    [menuId, setOpenMenuId],
  );

  const normalizedValue = normalizeValue(value);
  const allOptions = [
    { value: '', label: placeholder },
    ...options.map((opt) => ({ ...opt, value: normalizeValue(opt.value) })),
  ];
  const selected = allOptions.find((opt) => opt.value === normalizedValue) ?? allOptions[0];

  const panelPos = usePortalPopover({
    open,
    onOpenChange: setOpen,
    panelId,
    rootRef,
    panelWidth: 180,
    align: 'left',
  });

  const handleSelect = (nextValue) => {
    onChange(normalizeValue(nextValue));
    setOpen(false);
  };

  const menu = (
    <AnimatePresence>
      {open && !disabled ? (
        <motion.ul
          id={panelId}
          role="listbox"
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.12 }}
          style={{
            position: 'fixed',
            top: panelPos.top,
            left: panelPos.left,
            width: Math.max(180, panelPos.width),
            maxHeight: MENU_MAX_HEIGHT,
            zIndex: 1200,
          }}
          className="overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
          onMouseDown={(e) => e.stopPropagation()}
        >
          {allOptions.map((opt) => {
            const active = opt.value === normalizedValue;
            return (
              <li key={opt.value || '__all'} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => handleSelect(opt.value)}
                  className={`flex w-full items-center justify-between px-3 py-1.5 text-left text-[12px] hover:bg-slate-50 ${
                    active ? 'bg-slate-100 text-slate-900' : 'text-slate-700'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {active ? <Check className="h-3.5 w-3.5 shrink-0" /> : null}
                </button>
              </li>
            );
          })}
        </motion.ul>
      ) : null}
    </AnimatePresence>
  );

  return (
    <div ref={rootRef} className="relative min-w-[132px] max-w-[200px] flex-1">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => !disabled && setOpen(!open)}
        className="flex h-8 w-full items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-left transition-colors hover:border-slate-300 hover:bg-slate-50/60 disabled:opacity-60"
      >
        <span className="shrink-0 text-[11px] text-slate-500">{label}</span>
        <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-slate-700">{selected.label}</span>
        <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {typeof document !== 'undefined' ? createPortal(menu, document.body) : null}
    </div>
  );
}
