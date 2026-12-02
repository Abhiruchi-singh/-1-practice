import React, { useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { usePortalPopover } from '../../hooks/usePortalPopover.js';

/**
 * Branded header filter — matches MessageLogDateRangePicker trigger + flyout styling.
 * Menu is portaled so app-shell / chrome overflow cannot clip it.
 */
const AnalyticsFilterSelect = ({
  value,
  onChange,
  options,
  disabled = false,
  icon: Icon,
  ariaLabel,
  className = '',
  menuAlign = 'right',
}) => {
  const listboxId = useId();
  const panelId = `${listboxId}-panel`;
  const rootRef = useRef(null);
  const [open, setOpen] = useState(false);

  const selected = options.find((opt) => opt.value === value) ?? options[0];
  const panelPos = usePortalPopover({
    open,
    onOpenChange: setOpen,
    panelId,
    rootRef,
    panelWidth: 180,
    align: menuAlign === 'left' ? 'left' : 'right',
  });

  const handleSelect = (nextValue) => {
    onChange(nextValue);
    setOpen(false);
  };

  const menu = (
    <AnimatePresence>
      {open && !disabled && (
        <motion.div
          id={panelId}
          role="listbox"
          aria-label={ariaLabel}
          initial={{ opacity: 0, y: -6, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4, scale: 0.98 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          style={{
            position: 'fixed',
            top: panelPos.top,
            left: panelPos.left,
            width: Math.min(Math.max(panelPos.width, 160), 280),
            zIndex: 1600,
          }}
          className="overflow-hidden rounded-xl border border-[#e9edef] bg-white shadow-[0_16px_40px_rgba(15,23,42,0.14)]"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <ul className="max-h-[240px] overflow-y-auto py-1 custom-scrollbar">
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <li key={opt.value || '__all__'} role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(opt.value)}
                    title={opt.label}
                    className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-[12px] font-medium transition-colors ${
                      isSelected
                        ? 'bg-[#dbeafe] text-[#1e40af]'
                        : 'text-[#111b21] hover:bg-[#f8fafc]'
                    }`}
                  >
                    <span className="min-w-0 truncate">{opt.label}</span>
                    {isSelected ? (
                      <Check size={14} strokeWidth={2.5} className="shrink-0 text-[#1d4ed8]" aria-hidden />
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <motion.div ref={rootRef} className={`relative shrink-0 ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={panelId}
        title={selected?.label}
        className={`
          inline-flex h-9 max-w-[min(100vw-8rem,20rem)] items-center gap-2 rounded-full border border-[#e9edef]
          bg-[rgba(11,20,26,0.06)] px-3 text-left text-[12px] font-semibold text-[#3b4a54]
          shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] transition-colors
          hover:bg-[rgba(11,20,26,0.09)]
          focus:outline-none focus-visible:shadow-[0_0_0_2px_#1d4ed8]
          disabled:cursor-not-allowed disabled:opacity-50
        `}
      >
        {Icon ? (
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#dbeafe] text-[#1e40af]">
            <Icon size={13} strokeWidth={2.25} aria-hidden />
          </span>
        ) : null}
        <span className="min-w-0 truncate">{selected?.label}</span>
        <ChevronDown
          size={14}
          strokeWidth={2.25}
          className={`shrink-0 text-[#8696a0] transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>

      {typeof document !== 'undefined' ? createPortal(menu, document.body) : null}
    </motion.div>
  );
};

export default AnalyticsFilterSelect;
