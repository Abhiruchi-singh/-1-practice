import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Building2,
  Check,
  ChevronDown,
  PenLine,
  Stethoscope,
  Utensils,
  Coffee,
  Croissant,
  ShoppingCart,
  Store,
  Shirt,
  Smartphone,
  Sparkles,
  Scissors,
  Dumbbell,
  Landmark,
  Fuel,
  Wrench,
  Home,
  GraduationCap,
  Hotel,
  LayoutGrid,
} from 'lucide-react';
import {
  ALL_BUSINESS_TYPE,
  ALL_BUSINESS_TYPE_ID,
  CUSTOM_BUSINESS_TYPE_ID,
  GOOGLE_PLACES_BUSINESS_TYPES,
  resolveBusinessTypeSelection,
} from '../constants/businessTypes';

const PANEL_WIDTH = 380;
const PANEL_MAX_HEIGHT = 360;
const VIEWPORT_PAD = 12;

const ICONS = {
  all: LayoutGrid,
  pharmacy: Stethoscope,
  hospital: Stethoscope,
  doctor: Stethoscope,
  dentist: Stethoscope,
  restaurant: Utensils,
  cafe: Coffee,
  bakery: Croissant,
  supermarket: ShoppingCart,
  convenience_store: Store,
  clothing_store: Shirt,
  electronics_store: Smartphone,
  beauty_salon: Sparkles,
  hair_care: Scissors,
  gym: Dumbbell,
  bank: Landmark,
  gas_station: Fuel,
  car_repair: Wrench,
  real_estate_agency: Home,
  school: GraduationCap,
  lodging: Hotel,
};

const BusinessTypeIcon = ({ typeId, className = 'text-[#1e40af]' }) => {
  const Icon = ICONS[typeId] || Building2;
  return (
    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#eff6ff] border border-[#dbeafe]">
      <Icon size={15} className={className} aria-hidden />
    </span>
  );
};

const BusinessTypeOptionRow = ({ item, label, subtitle, selected, onSelect }) => (
  <button
    type="button"
    onClick={() => onSelect(item)}
    className={`flex w-full items-center gap-3 border-b border-[#f0f2f5] px-3 py-2.5 text-left transition-colors last:border-0 hover:bg-[#f8fafc] ${
      selected ? 'bg-[#eff6ff]' : ''
    }`}
  >
    <BusinessTypeIcon typeId={item.id} />
    <div className="min-w-0 flex-1">
      <p className="truncate text-[13px] font-semibold text-[#111b21]">{label}</p>
      {subtitle ? (
        <p className="mt-0.5 text-[11px] text-[#667781]">
          <span className="inline-flex rounded bg-[#f1f5f9] px-1.5 py-0.5 text-[10px] font-medium text-[#475569]">
            {subtitle}
          </span>
        </p>
      ) : null}
    </div>
    {selected ? <Check size={14} className="shrink-0 text-[#1d4ed8]" aria-hidden /> : null}
  </button>
);

const BusinessTypeSelect = ({
  value,
  onChange,
  placeholder = 'Select business type',
  panelTitle = 'Select business type',
  customOptionLabel = 'Write custom business type',
  customInputPlaceholder = 'e.g. yoga studio, pet clinic',
  customHint = 'Enter any business type — we search using Google Places.',
  backToListLabel = 'Back to list',
  allTypesOptionLabel = 'All business types',
  allTypesOptionHint = 'Search every business category',
  getTypeLabel,
  highlighted = false,
}) => {
  const [open, setOpen] = useState(false);
  const [panelPos, setPanelPos] = useState({ left: 0, top: 0, width: PANEL_WIDTH });
  const [selection, setSelection] = useState(() => resolveBusinessTypeSelection(value));
  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  const customInputRef = useRef(null);
  const panelId = useId();

  useEffect(() => {
    setSelection(resolveBusinessTypeSelection(value));
  }, [value]);

  const selectedPreset = useMemo(() => {
    if (selection.presetId === ALL_BUSINESS_TYPE_ID) return ALL_BUSINESS_TYPE;
    return GOOGLE_PLACES_BUSINESS_TYPES.find((item) => item.id === selection.presetId) || null;
  }, [selection.presetId]);

  const isCustom = selection.mode === 'custom';

  const resolveTypeLabel = useCallback(
    (item) => {
      const translated = getTypeLabel?.(item.id);
      if (translated && !String(translated).startsWith('getNewContacts.')) {
        return translated;
      }
      return item.label;
    },
    [getTypeLabel],
  );

  const isTranslatedLabel = useCallback(
    (item) => {
      const translated = getTypeLabel?.(item.id);
      return Boolean(translated && !String(translated).startsWith('getNewContacts.'));
    },
    [getTypeLabel],
  );

  const displayLabel = useMemo(() => {
    if (isCustom) return selection.customValue || customOptionLabel;
    if (selectedPreset) return resolveTypeLabel(selectedPreset);
    return placeholder;
  }, [isCustom, selection.customValue, selectedPreset, customOptionLabel, placeholder, resolveTypeLabel]);

  const updatePanelPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const panelHeight = Math.min(PANEL_MAX_HEIGHT, panelRef.current?.offsetHeight || PANEL_MAX_HEIGHT);
    const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_PAD;
    const spaceAbove = rect.top - VIEWPORT_PAD;
    const openAbove = spaceBelow < panelHeight && spaceAbove > spaceBelow;

    const width = Math.min(Math.max(rect.width, PANEL_WIDTH), window.innerWidth - VIEWPORT_PAD * 2);
    const left = Math.min(
      Math.max(VIEWPORT_PAD, rect.left),
      window.innerWidth - width - VIEWPORT_PAD,
    );
    const top = openAbove
      ? Math.max(VIEWPORT_PAD, rect.top - panelHeight - 8)
      : Math.min(window.innerHeight - VIEWPORT_PAD - panelHeight, rect.bottom + 8);

    setPanelPos({ left, top, width });
  }, []);

  const assignPanelRef = useCallback(
    (node) => {
      panelRef.current = node;
      if (node) updatePanelPosition();
    },
    [updatePanelPosition],
  );

  useLayoutEffect(() => {
    if (!open) return undefined;
    updatePanelPosition();
    window.addEventListener('scroll', updatePanelPosition, true);
    window.addEventListener('resize', updatePanelPosition);
    return () => {
      window.removeEventListener('scroll', updatePanelPosition, true);
      window.removeEventListener('resize', updatePanelPosition);
    };
  }, [open, updatePanelPosition, isCustom]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      const trigger = triggerRef.current;
      const panel = document.getElementById(panelId);
      if (trigger?.contains(event.target)) return;
      if (panel?.contains(event.target)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('touchstart', onPointer, { passive: true });
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('touchstart', onPointer);
    };
  }, [open, panelId]);

  useEffect(() => {
    if (!open || !isCustom) return undefined;
    const frame = window.requestAnimationFrame(() => customInputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [open, isCustom]);

  const handleSelectPreset = (item) => {
    const isAllTypes = item.id === ALL_BUSINESS_TYPE_ID;
    setSelection({
      mode: 'preset',
      presetId: item.id,
      customValue: '',
    });
    onChange(isAllTypes ? '' : item.label);
    setOpen(false);
  };

  const handleSelectCustom = () => {
    const nextCustom = isCustom ? selection.customValue : '';
    setSelection({ mode: 'custom', presetId: CUSTOM_BUSINESS_TYPE_ID, customValue: nextCustom });
    onChange(nextCustom);
  };

  const handleCustomInput = (event) => {
    const nextValue = event.target.value;
    setSelection({ mode: 'custom', presetId: CUSTOM_BUSINESS_TYPE_ID, customValue: nextValue });
    onChange(nextValue);
  };

  const shellClass = highlighted
    ? `flex h-12 w-full items-center gap-2.5 rounded-xl border-2 bg-white px-3.5 text-left outline-none shadow-[0_1px_2px_rgba(29,78,216,0.06)] transition-all ${
      open
        ? 'border-[#1d4ed8] ring-4 ring-[#dbeafe]/45'
        : 'border-[#bfdbfe] hover:border-[#93c5fd] focus-visible:border-[#1d4ed8] focus-visible:ring-4 focus-visible:ring-[#dbeafe]/45'
    }`
    : `flex h-10 w-full items-center gap-2.5 rounded-lg border bg-white px-3 text-left outline-none transition-all ${
      open
        ? 'border-[#93c5fd] ring-2 ring-[#dbeafe]'
        : 'border-[#e9edef] hover:border-[#cbd5e1] focus-visible:border-[#93c5fd] focus-visible:ring-2 focus-visible:ring-[#dbeafe]'
    }`;

  const labelClass = highlighted
    ? 'min-w-0 flex-1 truncate text-[14px] font-medium'
    : 'min-w-0 flex-1 truncate text-[13px] font-medium';

  const inputTextClass = highlighted
    ? 'min-w-0 flex-1 bg-transparent text-[14px] font-medium text-[#0f172a] outline-none placeholder:text-[#94a3b8] placeholder:font-normal'
    : 'min-w-0 flex-1 bg-transparent text-[13px] font-medium text-[#111b21] outline-none placeholder:text-[#94a3b8]';

  return (
    <>
      {isCustom && !open ? (
        <div ref={triggerRef} className={`${shellClass} pr-2`}>
          <BusinessTypeIcon typeId="custom" className="text-[#1d4ed8]" />
          <input
            ref={customInputRef}
            type="text"
            value={selection.customValue}
            onChange={handleCustomInput}
            placeholder={customInputPlaceholder}
            className={inputTextClass}
            required
          />
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#94a3b8] hover:bg-[#f8fafc] hover:text-[#1d4ed8]"
            aria-label={panelTitle}
          >
            <ChevronDown size={16} />
          </button>
        </div>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          aria-haspopup="listbox"
          className={shellClass}
        >
          <BusinessTypeIcon typeId={selectedPreset?.id || 'custom'} />
          <span className={`${labelClass} ${selectedPreset || isCustom ? 'text-[#0f172a]' : 'text-[#94a3b8]'}`}>
            {displayLabel}
          </span>
          <ChevronDown
            size={16}
            className={`shrink-0 text-[#94a3b8] transition-transform ${open ? 'rotate-180' : ''}`}
            aria-hidden
          />
        </button>
      )}

      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              ref={assignPanelRef}
              id={panelId}
              role="listbox"
              aria-label={panelTitle}
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.98 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              style={{
                position: 'fixed',
                left: panelPos.left,
                top: panelPos.top,
                width: panelPos.width,
                maxHeight: PANEL_MAX_HEIGHT,
              }}
              className="z-[1500] flex flex-col overflow-hidden rounded-xl border border-[#e9edef] bg-white shadow-[0_16px_40px_rgba(15,23,42,0.14)]"
            >
              <div className="border-b border-[#e9edef] bg-[#f8fafc] px-3 py-2.5">
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[#667781]">
                  {panelTitle}
                </p>
                <button
                  type="button"
                  onClick={() => handleSelectPreset(ALL_BUSINESS_TYPE)}
                  className={`mb-2 flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors ${
                    selection.presetId === ALL_BUSINESS_TYPE_ID
                      ? 'border-[#1d4ed8] bg-[#dbeafe]'
                      : 'border-[#93c5fd] bg-[#eff6ff] hover:bg-[#dbeafe]'
                  }`}
                >
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#bfdbfe] bg-white">
                    <LayoutGrid size={14} className="text-[#1d4ed8]" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12px] font-semibold text-[#1e40af]">
                      {getTypeLabel?.(ALL_BUSINESS_TYPE_ID) || allTypesOptionLabel}
                    </span>
                    <span className="block truncate text-[10px] text-[#3b82f6]">{allTypesOptionHint}</span>
                  </span>
                  {selection.presetId === ALL_BUSINESS_TYPE_ID ? (
                    <Check size={14} className="shrink-0 text-[#1d4ed8]" aria-hidden />
                  ) : null}
                </button>
                <button
                  type="button"
                  onClick={handleSelectCustom}
                  className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors ${
                    isCustom
                      ? 'border-[#93c5fd] bg-[#dbeafe]'
                      : 'border-[#bfdbfe] bg-[#eff6ff] hover:bg-[#dbeafe]'
                  }`}
                >
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#bfdbfe] bg-white">
                    <PenLine size={14} className="text-[#1d4ed8]" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12px] font-semibold text-[#1e40af]">{customOptionLabel}</span>
                    <span className="block truncate text-[10px] text-[#3b82f6]">{customInputPlaceholder}</span>
                  </span>
                  {isCustom ? <Check size={14} className="shrink-0 text-[#1d4ed8]" aria-hidden /> : null}
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto">
                {isCustom ? (
                  <div className="p-3">
                    <p className="mb-2 text-[11px] text-[#667781] leading-relaxed">{customHint}</p>
                    <input
                      ref={customInputRef}
                      type="text"
                      value={selection.customValue}
                      onChange={handleCustomInput}
                      placeholder={customInputPlaceholder}
                      className="w-full rounded-lg border border-[#bfdbfe] bg-white px-3 py-2.5 text-[13px] text-[#111b21] outline-none placeholder:text-[#94a3b8] focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/15"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setSelection({ mode: 'preset', presetId: ALL_BUSINESS_TYPE_ID, customValue: '' });
                        onChange('');
                      }}
                      className="mt-3 text-[11px] font-semibold text-[#1d4ed8] hover:underline"
                    >
                      {backToListLabel}
                    </button>
                  </div>
                ) : (
                  GOOGLE_PLACES_BUSINESS_TYPES.map((item) => (
                    <BusinessTypeOptionRow
                      key={item.id}
                      item={item}
                      label={resolveTypeLabel(item)}
                      subtitle={isTranslatedLabel(item) ? '' : item.placeType.replace(/_/g, ' ')}
                      selected={selection.presetId === item.id}
                      onSelect={handleSelectPreset}
                    />
                  ))
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
};

export default BusinessTypeSelect;
