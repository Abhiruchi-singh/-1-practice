import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, MapPin } from 'lucide-react';
import marketingService from '../../../services/marketingService';
import {
  isGeocodeApiSuccess,
  normalizeGeocodeResponse,
} from '../utils/geocodeResponseParser';

const PANEL_MAX_HEIGHT = 280;
const VIEWPORT_PAD = 12;
const MIN_QUERY_LENGTH = 3;
const DEBOUNCE_MS = 350;

const buildLocationSubtitle = (location) => {
  const parts = [location.city, location.state].filter(Boolean);
  return parts.join(', ');
};

const LocationOptionRow = ({ location, active, onSelect }) => {
  const subtitle = buildLocationSubtitle(location);

  return (
    <button
      type="button"
      role="option"
      aria-selected={active}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => onSelect(location)}
      className={`flex w-full items-start gap-3 border-b border-[#f0f2f5] px-3 py-2.5 text-left transition-colors last:border-0 hover:bg-[#f8fafc] ${
        active ? 'bg-[#eff6ff]' : ''
      }`}
    >
      <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#eff6ff] border border-[#dbeafe]">
        <MapPin size={14} className="text-[#1d4ed8]" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium leading-snug text-[#111b21]">
          {location.formattedAddress}
        </p>
        {subtitle ? (
          <p className="mt-0.5 truncate text-[11px] text-[#667781]">{subtitle}</p>
        ) : null}
      </div>
    </button>
  );
};

const LocationAutocomplete = ({
  value,
  onChange,
  onSelect,
  placeholder,
  searchingLabel = 'Searching locations…',
  noResultsLabel = 'No locations found',
  searchFailedLabel = 'Could not load locations',
  inputClassName = '',
  highlighted = false,
  required = false,
}) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [panelPos, setPanelPos] = useState({ left: 0, top: 0, width: 0 });
  const [searchError, setSearchError] = useState(false);

  const inputRef = useRef(null);
  const panelRef = useRef(null);
  const debounceRef = useRef(null);
  const abortRef = useRef(null);
  const skipNextSearchRef = useRef(false);
  const requestIdRef = useRef(0);
  const listboxId = useId();

  const updatePanelPosition = useCallback(() => {
    const input = inputRef.current;
    if (!input) return;

    const rect = input.getBoundingClientRect();
    const panelHeight = Math.min(
      PANEL_MAX_HEIGHT,
      panelRef.current?.offsetHeight || PANEL_MAX_HEIGHT,
    );
    const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_PAD;
    const spaceAbove = rect.top - VIEWPORT_PAD;
    const openAbove = spaceBelow < panelHeight && spaceAbove > spaceBelow;

    const width = Math.min(
      Math.max(rect.width, 280),
      window.innerWidth - VIEWPORT_PAD * 2,
    );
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

  const closePanel = useCallback(() => {
    setOpen(false);
    setActiveIndex(-1);
  }, []);

  const runSearch = useCallback(async (query) => {
    const trimmed = query.trim();
    if (trimmed.length < MIN_QUERY_LENGTH) {
      abortRef.current?.abort();
      setSuggestions([]);
      setLoading(false);
      setSearchError(false);
      setOpen(false);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setLoading(true);
    setSearchError(false);
    setOpen(true);

    try {
      const res = await marketingService.getGeocodeDetails(trimmed, {
        signal: controller.signal,
      });

      if (requestId !== requestIdRef.current) return;

      if (!isGeocodeApiSuccess(res)) {
        setSuggestions([]);
        setSearchError(true);
        setOpen(true);
        return;
      }

      const normalized = normalizeGeocodeResponse(res);
      setSuggestions(normalized);
      setActiveIndex(normalized.length ? 0 : -1);
      setOpen(true);
    } catch (error) {
      if (error?.name === 'AbortError') return;
      if (requestId !== requestIdRef.current) return;
      setSuggestions([]);
      setSearchError(true);
      setOpen(true);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  const scheduleSearch = useCallback((query) => {
    if (debounceRef.current) {
      window.clearTimeout(debounceRef.current);
    }

    debounceRef.current = window.setTimeout(() => {
      runSearch(query);
    }, DEBOUNCE_MS);
  }, [runSearch]);

  const handleInputChange = (event) => {
    const nextValue = event.target.value;
    onChange(nextValue);

    if (skipNextSearchRef.current) {
      skipNextSearchRef.current = false;
      return;
    }

    scheduleSearch(nextValue);
  };

  const handleSelect = useCallback((location) => {
    if (!location?.formattedAddress) return;

    skipNextSearchRef.current = true;
    abortRef.current?.abort();
    if (debounceRef.current) {
      window.clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }

    onChange(location.formattedAddress);
    onSelect?.(location);
    setSuggestions([]);
    setLoading(false);
    setSearchError(false);
    closePanel();
    inputRef.current?.focus();
  }, [closePanel, onChange, onSelect]);

  const handleKeyDown = (event) => {
    if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      if (value.trim().length >= MIN_QUERY_LENGTH) {
        setOpen(true);
        scheduleSearch(value);
      }
      return;
    }

    if (event.key === 'Escape') {
      closePanel();
      return;
    }

    if (!open || !suggestions.length) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
      return;
    }

    if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      handleSelect(suggestions[activeIndex]);
    }
  };

  useLayoutEffect(() => {
    if (!open) return undefined;
    updatePanelPosition();
    window.addEventListener('scroll', updatePanelPosition, true);
    window.addEventListener('resize', updatePanelPosition);
    return () => {
      window.removeEventListener('scroll', updatePanelPosition, true);
      window.removeEventListener('resize', updatePanelPosition);
    };
  }, [open, updatePanelPosition, suggestions.length, loading, searchError]);

  useEffect(() => {
    if (!open) return undefined;

    const onPointer = (event) => {
      const input = inputRef.current;
      const panel = document.getElementById(listboxId);
      if (input?.contains(event.target)) return;
      if (panel?.contains(event.target)) return;
      closePanel();
    };

    document.addEventListener('mousedown', onPointer);
    document.addEventListener('touchstart', onPointer, { passive: true });
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('touchstart', onPointer);
    };
  }, [closePanel, listboxId, open]);

  useEffect(() => () => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    abortRef.current?.abort();
  }, []);

  const showPanel = open && value.trim().length >= MIN_QUERY_LENGTH;
  const showEmptyState = !loading && !searchError && suggestions.length === 0;
  const showErrorState = !loading && searchError;

  const resolvedInputClassName = inputClassName || (
    highlighted
      ? 'w-full h-12 pl-11 pr-11 text-[14px] font-medium text-[#0f172a] bg-white border-2 border-[#bfdbfe] rounded-xl outline-none shadow-[0_1px_2px_rgba(29,78,216,0.06)] transition-all placeholder:text-[#94a3b8] placeholder:font-normal focus:border-[#1d4ed8] focus:ring-4 focus:ring-[#dbeafe]/45'
      : 'w-full h-10 px-3 text-[13px] text-[#111b21] bg-white border border-[#e9edef] rounded-lg outline-none transition-colors focus:border-[#93c5fd] focus:ring-2 focus:ring-[#dbeafe] placeholder:text-[#94a3b8]'
  );

  return (
    <>
      <div className="relative">
        {highlighted ? (
          <MapPin
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#1d4ed8]"
            aria-hidden
          />
        ) : null}
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (value.trim().length >= MIN_QUERY_LENGTH && (suggestions.length || loading || searchError)) {
              setOpen(true);
            }
          }}
          placeholder={placeholder}
          className={resolvedInputClassName}
          required={required}
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={showPanel ? listboxId : undefined}
          aria-autocomplete="list"
          autoComplete="off"
        />
        {loading ? (
          <Loader2
            size={highlighted ? 18 : 16}
            className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 animate-spin text-[#1d4ed8]"
            aria-hidden
          />
        ) : null}
      </div>

      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {showPanel && (
            <motion.div
              ref={assignPanelRef}
              id={listboxId}
              role="listbox"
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
              <div className="min-h-0 flex-1 overflow-y-auto">
                {loading ? (
                  <div className="flex items-center justify-center gap-2 px-4 py-6 text-[12px] text-[#667781]">
                    <Loader2 size={14} className="animate-spin" />
                    {searchingLabel}
                  </div>
                ) : showErrorState ? (
                  <div className="px-4 py-6 text-center text-[12px] font-medium text-[#b45309]">
                    {searchFailedLabel}
                  </div>
                ) : showEmptyState ? (
                  <div className="px-4 py-6 text-center text-[12px] font-medium text-[#667781]">
                    {noResultsLabel}
                  </div>
                ) : (
                  suggestions.map((location, index) => (
                    <LocationOptionRow
                      key={location.id}
                      location={location}
                      active={index === activeIndex}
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

export default LocationAutocomplete;
