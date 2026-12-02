import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Globe, Loader2, Search, X } from 'lucide-react';
import {
  filterCountryPhoneOptions,
  getCountryFlagSrc,
  getCountryOptionKey,
} from '../../../utils/countryDisplay';

const PANEL_WIDTH = 360;
const PANEL_MAX_HEIGHT = 320;
const VIEWPORT_PAD = 12;

const CountryFlag = ({ isoCode, name }) => {
  const [failed, setFailed] = useState(false);
  const src = getCountryFlagSrc(isoCode);

  if (!src || failed) {
    return (
      <span
        className="inline-flex h-[18px] w-[26px] shrink-0 items-center justify-center rounded-[3px] bg-[#e2e8f0] text-[9px] font-bold uppercase text-[#64748b]"
        aria-hidden
      >
        {isoCode || (name ? name.slice(0, 2) : <Globe size={10} />)}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-[18px] w-[26px] shrink-0 rounded-[3px] object-cover ring-1 ring-black/5"
    />
  );
};

const CountryOptionRow = ({ item, selected, onSelect }) => {
  const iso = String(item.isoCode || '').toUpperCase();

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className={`flex w-full items-center gap-3 border-b border-[#f0f2f5] px-3 py-2.5 text-left transition-colors last:border-0 hover:bg-[#f8fafc] ${
        selected ? 'bg-[#eff6ff]' : ''
      }`}
    >
      <CountryFlag isoCode={item.isoCode} name={item.name} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-semibold text-[#111b21]">{item.name}</p>
        {iso ? (
          <p className="mt-0.5 text-[11px] text-[#667781]">
            <span className="inline-flex rounded bg-[#f1f5f9] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#475569]">
              {iso}
            </span>
          </p>
        ) : null}
      </div>
      {selected ? <Check size={14} className="shrink-0 text-[#1d4ed8]" aria-hidden /> : null}
    </button>
  );
};

const CountryIsoSelect = ({
  value,
  onChange,
  countries = [],
  loading = false,
  placeholder = 'Select country',
  searchPlaceholder = 'Search country…',
  loadingLabel = 'Loading countries…',
  emptyLabel = 'No countries match your search',
  panelTitle = 'Select country',
  clearSearchLabel = 'Clear search',
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [panelPos, setPanelPos] = useState({ left: 0, top: 0, width: PANEL_WIDTH });
  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  const searchRef = useRef(null);
  const panelId = useId();

  const selectableCountries = useMemo(
    () => countries
      .filter((country) => country.isoCode)
      .sort((a, b) => a.name.localeCompare(b.name)),
    [countries],
  );

  const selectedCountry = useMemo(
    () => selectableCountries.find(
      (country) => String(country.isoCode).toLowerCase() === String(value || '').toLowerCase(),
    ) || null,
    [selectableCountries, value],
  );

  const activeOptionKey = selectedCountry ? getCountryOptionKey(selectedCountry) : null;

  const filteredCountries = useMemo(
    () => filterCountryPhoneOptions(selectableCountries, search),
    [selectableCountries, search],
  );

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
  }, [open, updatePanelPosition, filteredCountries.length, search]);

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
    if (open) {
      const frame = window.requestAnimationFrame(() => searchRef.current?.focus());
      return () => window.cancelAnimationFrame(frame);
    }
    setSearch('');
    return undefined;
  }, [open]);

  const handleSelect = (item) => {
    onChange(String(item.isoCode).toLowerCase());
    setOpen(false);
  };

  const handleToggle = () => {
    if (loading && selectableCountries.length === 0) return;
    setOpen((current) => !current);
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        disabled={loading && selectableCountries.length === 0}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`flex h-10 w-full items-center gap-2.5 rounded-lg border bg-white px-3 text-left outline-none transition-all ${
          open
            ? 'border-[#93c5fd] ring-2 ring-[#dbeafe]'
            : 'border-[#e9edef] hover:border-[#cbd5e1] focus-visible:border-[#93c5fd] focus-visible:ring-2 focus-visible:ring-[#dbeafe]'
        } disabled:cursor-wait disabled:opacity-70`}
      >
        {loading && selectableCountries.length === 0 ? (
          <Loader2 size={16} className="shrink-0 animate-spin text-[#94a3b8]" />
        ) : (
          <CountryFlag isoCode={selectedCountry?.isoCode} name={selectedCountry?.name} />
        )}
        <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-[#111b21]">
          {loading && selectableCountries.length === 0
            ? loadingLabel
            : selectedCountry?.name || placeholder}
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-[#94a3b8] transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>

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
                <div className="relative">
                  <Search
                    size={14}
                    className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#94a3b8]"
                  />
                  <input
                    ref={searchRef}
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={searchPlaceholder}
                    className="w-full rounded-lg border border-[#e2e8f0] bg-white py-2 pl-8 pr-8 text-[12px] text-[#111b21] outline-none placeholder:text-[#94a3b8] focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/15"
                  />
                  {search ? (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#94a3b8] hover:bg-[#f1f5f9] hover:text-[#111b21]"
                      aria-label={clearSearchLabel}
                    >
                      <X size={12} />
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto">
                {loading && selectableCountries.length === 0 ? (
                  <div className="flex items-center justify-center gap-2 px-4 py-8 text-[12px] text-[#667781]">
                    <Loader2 size={14} className="animate-spin" />
                    {loadingLabel}
                  </div>
                ) : filteredCountries.length === 0 ? (
                  <div className="px-4 py-8 text-center text-[12px] font-medium text-[#667781]">
                    {emptyLabel}
                  </div>
                ) : (
                  filteredCountries.map((item) => (
                    <CountryOptionRow
                      key={getCountryOptionKey(item)}
                      item={item}
                      selected={getCountryOptionKey(item) === activeOptionKey}
                      onSelect={handleSelect}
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

export default CountryIsoSelect;
