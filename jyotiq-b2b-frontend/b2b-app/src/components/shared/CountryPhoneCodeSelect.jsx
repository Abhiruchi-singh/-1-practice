import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Globe, Loader2, Search, X } from 'lucide-react';
import {
  filterCountryPhoneOptions,
  getCountryFlagSrc,
  getCountryOptionKey,
} from '../../utils/countryDisplay';

const PANEL_WIDTH = 360;
const PANEL_MAX_HEIGHT = 320;
const VIEWPORT_PAD = 12;

const CountryFlag = ({ isoCode, name, size = 'md' }) => {
  const [failed, setFailed] = useState(false);
  const src = getCountryFlagSrc(isoCode);
  const sizeClass = size === 'sm' ? 'h-4 w-6' : 'h-[18px] w-[26px]';

  if (!src || failed) {
    return (
      <span
        className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-[3px] bg-[#e2e8f0] text-[9px] font-bold uppercase text-[#64748b]`}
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
      className={`${sizeClass} shrink-0 rounded-[3px] object-cover ring-1 ring-black/5`}
    />
  );
};

const CountryOptionRow = ({ item, selected, onSelect }) => (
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
      <p className="mt-0.5 text-[11px] text-[#667781]">
        {item.isoCode ? (
          <span className="mr-2 inline-flex rounded bg-[#f1f5f9] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#475569]">
            {item.isoCode}
          </span>
        ) : null}
        <span className="tabular-nums">Dial code +{item.code}</span>
      </p>
    </div>
    <span className="shrink-0 text-[13px] font-bold tabular-nums text-[#1d4ed8]">+{item.code}</span>
    {selected ? <Check size={14} className="shrink-0 text-[#1d4ed8]" aria-hidden /> : null}
  </button>
);

export default function CountryPhoneCodeSelect({
  value,
  onChange,
  countries = [],
  loading = false,
  className = '',
  hideCountryFlag = false,
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedKey, setSelectedKey] = useState(null);
  const [panelPos, setPanelPos] = useState({ left: 0, top: 0, width: PANEL_WIDTH });
  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  const searchRef = useRef(null);
  const panelId = useId();

  const selectedCountry = useMemo(() => {
    if (selectedKey) {
      const byKey = countries.find((item) => getCountryOptionKey(item) === selectedKey);
      if (byKey && byKey.code === value) return byKey;
    }
    const match = countries.find((item) => item.code === value);
    if (match) return match;
    if (!value) return null;
    return { code: value, name: 'Selected code', isoCode: null };
  }, [countries, value, selectedKey]);

  const activeOptionKey = selectedCountry ? getCountryOptionKey(selectedCountry) : null;

  const filteredCountries = useMemo(
    () => filterCountryPhoneOptions(countries, search),
    [countries, search],
  );

  const updatePanelPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const panelHeight = Math.min(PANEL_MAX_HEIGHT, panelRef.current?.offsetHeight || PANEL_MAX_HEIGHT);
    const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_PAD;
    const spaceAbove = rect.top - VIEWPORT_PAD;
    const openAbove = spaceBelow < panelHeight && spaceAbove > spaceBelow;

    const width = Math.min(PANEL_WIDTH, window.innerWidth - VIEWPORT_PAD * 2);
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
    setSelectedKey(getCountryOptionKey(item));
    onChange(item.code);
    setOpen(false);
  };

  const handleToggle = () => {
    if (loading && countries.length === 0) return;
    setOpen((current) => !current);
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        disabled={loading && countries.length === 0}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label="Country code"
        className={`group relative flex h-full min-h-[42px] items-center gap-2 bg-[#f8fafc] px-2.5 py-2 text-left outline-none transition-colors hover:bg-[#f1f5f9] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1d4ed8]/30 disabled:cursor-wait ${
          hideCountryFlag ? 'min-w-[84px] max-w-[108px]' : 'min-w-[118px] max-w-[148px]'
        } ${className}`}
      >
        {loading ? (
          <Loader2 size={14} className="shrink-0 animate-spin text-[#94a3b8]" />
        ) : hideCountryFlag ? null : (
          <CountryFlag
            isoCode={selectedCountry?.isoCode}
            name={selectedCountry?.name}
            size="sm"
          />
        )}
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-semibold tabular-nums leading-tight text-[#111b21]">
            +{value || '—'}
          </span>
          {!hideCountryFlag && selectedCountry?.name ? (
            <span className="block truncate text-[10px] leading-tight text-[#667781]">
              {selectedCountry.name}
            </span>
          ) : null}
        </span>
        <ChevronDown
          size={14}
          className={`shrink-0 text-[#94a3b8] transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={assignPanelRef}
                id={panelId}
                role="listbox"
                aria-label="Select country code"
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
                    Select country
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
                      placeholder="Search by country, ISO or code…"
                      className="w-full rounded-lg border border-[#e2e8f0] bg-white py-2 pl-8 pr-8 text-[12px] text-[#111b21] outline-none placeholder:text-[#94a3b8] focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/15"
                    />
                    {search ? (
                      <button
                        type="button"
                        onClick={() => setSearch('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#94a3b8] hover:bg-[#f1f5f9] hover:text-[#111b21]"
                        aria-label="Clear search"
                      >
                        <X size={12} />
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto">
                  {loading && countries.length === 0 ? (
                    <div className="flex items-center justify-center gap-2 px-4 py-8 text-[12px] text-[#667781]">
                      <Loader2 size={14} className="animate-spin" />
                      Loading countries…
                    </div>
                  ) : filteredCountries.length === 0 ? (
                    <div className="px-4 py-8 text-center text-[12px] font-medium text-[#667781]">
                      No countries match your search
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
}
