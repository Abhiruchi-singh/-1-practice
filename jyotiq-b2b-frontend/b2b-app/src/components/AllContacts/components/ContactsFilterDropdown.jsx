import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, Check, ChevronDown } from 'lucide-react';

const MENU_MIN_WIDTH = 180;
const MENU_MAX_HEIGHT = 220;

const ContactsFilterDropdown = ({
  label,
  value,
  options = [],
  onChange,
  disabled = false,
  showCalendarIcon = false,
  className = '',
  menuClassName = '',
  /** When true, `value` is a string[] and selecting toggles without closing. */
  multiple = false,
  /** Cap for multi-select (0 / falsy = unlimited). */
  maxSelections = 0,
  /** Shown when multiple has no selection. */
  emptyLabel,
  /** Custom summary for multiple selection display. */
  formatSelectedLabel,
  /** Optional footer hint when max selections are reached. */
  maxReachedHint,
}) => {
  const listboxId = useId();
  const panelId = `${listboxId}-panel`;
  const rootRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [panelPos, setPanelPos] = useState({ top: 0, left: 0, width: MENU_MIN_WIDTH, placement: 'bottom' });

  const selectedValues = useMemo(() => {
    if (!multiple) return [];
    return Array.isArray(value)
      ? value.map((item) => String(item)).filter(Boolean)
      : [];
  }, [multiple, value]);

  const selectedValueSet = useMemo(
    () => new Set(selectedValues.map((item) => item.toLowerCase())),
    [selectedValues],
  );

  const selectionLimit = multiple && maxSelections > 0 ? maxSelections : 0;
  const atSelectionLimit = selectionLimit > 0 && selectedValues.length >= selectionLimit;

  const singleSelected = !multiple
    ? (options.find((opt) => opt.value === value) ?? options[0])
    : null;

  const multiDisplayLabel = useMemo(() => {
    if (!multiple) return '';
    if (selectedValues.length === 0) {
      return emptyLabel || options.find((opt) => opt.value === '')?.label || 'All';
    }
    if (typeof formatSelectedLabel === 'function') {
      return formatSelectedLabel(selectedValues, options);
    }
    const labels = selectedValues.map((selected) => {
      const match = options.find(
        (opt) => opt.value !== '' && String(opt.value).toLowerCase() === selected.toLowerCase(),
      );
      return match?.label || selected;
    });
    if (labels.length === 1) return labels[0];
    return `${labels[0]} +${labels.length - 1}`;
  }, [multiple, selectedValues, emptyLabel, options, formatSelectedLabel]);

  const displayLabel = multiple ? multiDisplayLabel : singleSelected?.label;

  const updatePanelPosition = useCallback(() => {
    const el = rootRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const width = Math.max(MENU_MIN_WIDTH, rect.width);
    const left = Math.min(
      Math.max(8, rect.left),
      window.innerWidth - width - 8,
    );

    const spaceBelow = window.innerHeight - rect.bottom - 8;
    const spaceAbove = rect.top - 8;
    const placement = spaceBelow < MENU_MAX_HEIGHT && spaceAbove > spaceBelow ? 'top' : 'bottom';
    const top = placement === 'bottom'
      ? rect.bottom + 6
      : Math.max(8, rect.top - MENU_MAX_HEIGHT - 6);

    setPanelPos({ top, left, width, placement });
  }, []);

  useLayoutEffect(() => {
    if (!open) return undefined;
    updatePanelPosition();
    window.addEventListener('resize', updatePanelPosition);
    window.addEventListener('scroll', updatePanelPosition, true);
    return () => {
      window.removeEventListener('resize', updatePanelPosition);
      window.removeEventListener('scroll', updatePanelPosition, true);
    };
  }, [open, updatePanelPosition]);

  useEffect(() => {
    if (!open) return undefined;
    const handlePointer = (event) => {
      const target = event.target;
      if (rootRef.current?.contains(target)) return;
      const panel = document.getElementById(panelId);
      if (panel?.contains(target)) return;
      setOpen(false);
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('touchstart', handlePointer, { passive: true });
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('touchstart', handlePointer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, panelId]);

  const handleSelect = (nextValue) => {
    if (!multiple) {
      onChange(nextValue);
      setOpen(false);
      return;
    }

    // Empty value = clear all / "All Tags"
    if (nextValue === '' || nextValue == null) {
      onChange([]);
      setOpen(false);
      return;
    }

    const nextKey = String(nextValue).toLowerCase();
    const alreadySelected = selectedValueSet.has(nextKey);
    if (alreadySelected) {
      onChange(selectedValues.filter((item) => item.toLowerCase() !== nextKey));
      return;
    }
    if (atSelectionLimit) return;
    const nextValues = [...selectedValues, String(nextValue)];
    onChange(selectionLimit > 0 ? nextValues.slice(0, selectionLimit) : nextValues);
  };

  const isOptionSelected = (optValue) => {
    if (!multiple) return optValue === value;
    if (optValue === '' || optValue == null) return selectedValues.length === 0;
    return selectedValueSet.has(String(optValue).toLowerCase());
  };

  const menu = (
    <AnimatePresence>
      {open && !disabled && (
        <motion.div
          id={panelId}
          role="listbox"
          aria-multiselectable={multiple || undefined}
          initial={{ opacity: 0, y: panelPos.placement === 'bottom' ? -6 : 6, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: panelPos.placement === 'bottom' ? -4 : 4, scale: 0.98 }}
          transition={{ duration: 0.15, ease: 'easeOut' }}
          style={{
            position: 'fixed',
            top: panelPos.top,
            left: panelPos.left,
            width: panelPos.width,
            zIndex: 1200,
          }}
          className={`overflow-hidden rounded-xl border border-[#e9edef] bg-white shadow-[0_12px_32px_rgba(15,23,42,0.14)] ${menuClassName}`}
        >
          <ul className="max-h-[220px] overflow-y-auto py-1 custom-scrollbar">
            {options.map((opt) => {
              const isSelected = isOptionSelected(opt.value);
              const isClearOption = multiple && (opt.value === '' || opt.value == null);
              const isDisabledOption = !isClearOption && !isSelected && atSelectionLimit;
              return (
                <li key={opt.value || '__all__'} role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={isDisabledOption || undefined}
                    disabled={isDisabledOption}
                    onClick={() => {
                      if (isDisabledOption) return;
                      handleSelect(opt.value);
                    }}
                    className={`flex w-full items-center gap-2 px-3 py-2.5 text-left text-[12px] font-medium transition-colors ${
                      isDisabledOption
                        ? 'cursor-not-allowed text-[#94a3b8] opacity-60'
                        : isSelected
                          ? 'bg-[#eff6ff] text-[#1e40af]'
                          : 'text-[#111b21] hover:bg-[#f8fafc]'
                    }`}
                  >
                    {multiple && !isClearOption ? (
                      <span
                        className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border ${
                          isSelected
                            ? 'border-[#1d4ed8] bg-[#1d4ed8] text-white'
                            : 'border-[#cbd5e1] bg-white'
                        }`}
                        aria-hidden
                      >
                        {isSelected ? <Check size={10} strokeWidth={3} /> : null}
                      </span>
                    ) : null}
                    <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                    {(!multiple || isClearOption) && isSelected ? (
                      <Check size={14} strokeWidth={2.5} className="shrink-0 text-[#1d4ed8]" aria-hidden />
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
          {multiple && atSelectionLimit && maxReachedHint ? (
            <p className="border-t border-[#f0f2f5] px-3 py-2 text-[10px] font-medium text-[#64748b]">
              {maxReachedHint}
            </p>
          ) : null}
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div ref={rootRef} className={`relative min-w-0 ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={panelId}
        title={
          multiple && selectedValues.length > 0
            ? selectedValues.join(', ')
            : displayLabel
        }
        className="flex h-full w-full min-h-[40px] items-center justify-between gap-1 rounded-md border border-[#e9edef] bg-white px-2 py-1 text-left transition-colors hover:border-[#d1d7db] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8]/25 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span className="min-w-0 flex-1 leading-none">
          <span className="block truncate text-[9px] font-medium text-[#8696a0]">{label}</span>
          <span className="mt-0.5 block truncate text-[11px] font-semibold text-[#111b21]">
            {displayLabel}
          </span>
        </span>
        {showCalendarIcon ? (
          <Calendar size={12} className="shrink-0 text-[#8696a0]" aria-hidden />
        ) : (
          <ChevronDown
            size={12}
            className={`shrink-0 text-[#8696a0] transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
            aria-hidden
          />
        )}
      </button>

      {typeof document !== 'undefined' ? createPortal(menu, document.body) : null}
    </div>
  );
};

export default ContactsFilterDropdown;
