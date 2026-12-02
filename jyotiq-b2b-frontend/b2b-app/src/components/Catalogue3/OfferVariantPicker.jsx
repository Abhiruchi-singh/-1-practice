import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Loader2, Package, Search, X } from 'lucide-react';
import {
  entityId,
  entityName,
  entityStatus,
  formatDuration,
  formatPrice,
  matchesSearch,
} from './catalogue3Utils';
import { inputClass } from './formStyles';

function variantSummary(variant) {
  const name = entityName(variant);
  const price = variant?.price ?? variant?.price_amount;
  if (price == null) return name;
  const currency = variant?.currencyCode ?? variant?.currency_code ?? 'INR';
  return `${name} · ${formatPrice(price, currency)}`;
}

function VariantPickRow({ variant, selected, onSelect }) {
  const id = entityId(variant);
  const name = entityName(variant);
  const status = entityStatus(variant);
  const price = variant?.price ?? variant?.price_amount;
  const currency = variant?.currencyCode ?? variant?.currency_code ?? 'INR';
  const duration = variant?.durationMinutes ?? variant?.duration_minutes;
  const unit = variant?.unit ?? 'min';
  const description = String(variant?.description ?? '').trim();
  const meta = [price != null ? formatPrice(price, currency) : null, duration ? formatDuration(duration, unit) : null]
    .filter(Boolean)
    .join(' · ');

  return (
    <button
      type="button"
      onClick={() => onSelect(String(id))}
      className={[
        'flex w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition sm:gap-2.5 sm:px-2.5 sm:py-2',
        selected
          ? 'border-[#1d4ed8] bg-[#eff6ff] shadow-[0_0_0_1px_rgba(29,78,216,0.12)]'
          : 'border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/80',
      ].join(' ')}
    >
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-[#1d4ed8] sm:h-8 sm:w-8 sm:rounded-lg">
        <Package size={14} strokeWidth={2} className="sm:hidden" aria-hidden />
        <Package size={15} strokeWidth={2} className="hidden sm:block" aria-hidden />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <p className="min-w-0 flex-1 truncate text-[12px] font-bold text-slate-900 sm:text-[13px]">{name}</p>
          <span
            className={[
              'hidden shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide sm:inline-flex',
              status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600',
            ].join(' ')}
          >
            {status}
          </span>
        </div>
        {meta ? (
          <p className="mt-0.5 truncate text-[10px] font-medium text-slate-500 sm:text-[11px]">{meta}</p>
        ) : description ? (
          <p className="mt-0.5 truncate text-[10px] font-medium text-slate-500 sm:text-[11px]">{description}</p>
        ) : null}
      </div>
      {selected ? (
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1d4ed8] text-white sm:h-6 sm:w-6">
          <Check size={12} strokeWidth={3} className="sm:hidden" aria-hidden />
          <Check size={13} strokeWidth={3} className="hidden sm:block" aria-hidden />
        </span>
      ) : (
        <span className="h-5 w-5 shrink-0 rounded-full border-2 border-slate-200 sm:h-6 sm:w-6" aria-hidden />
      )}
    </button>
  );
}

export default function OfferVariantPicker({
  variants = [],
  value = '',
  onChange,
  loading = false,
  disabled = false,
  serviceSelected = true,
  placeholder,
  loadingLabel,
  noVariantsLabel,
  noSearchMatchLabel,
  searchPlaceholder,
  selectServiceLabel,
  ariaLabel,
}) {
  const listboxId = useId();
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const searchRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [panelStyle, setPanelStyle] = useState(null);

  const selectedVariant = useMemo(
    () => variants.find((variant) => String(entityId(variant)) === String(value)) ?? null,
    [variants, value],
  );

  const filteredVariants = useMemo(
    () => variants.filter((variant) => matchesSearch(variant, search)),
    [variants, search],
  );

  const showSearch = variants.length > 3;
  const isEmpty = !loading && serviceSelected && variants.length === 0;
  const triggerDisabled = disabled || loading || !serviceSelected || isEmpty;
  const useTwoColumns = filteredVariants.length > 4;

  const updatePanelPosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const viewportPadding = 8;
    const gap = 4;
    const spaceBelow = window.innerHeight - rect.bottom - viewportPadding;
    const spaceAbove = rect.top - viewportPadding;
    const preferredMax = window.innerWidth < 640 ? 200 : 240;
    const openUp = spaceBelow < 160 && spaceAbove > spaceBelow;
    const available = openUp ? spaceAbove - gap : spaceBelow - gap;
    const maxHeight = Math.max(120, Math.min(preferredMax, available));

    setPanelStyle({
      position: 'fixed',
      left: Math.max(viewportPadding, rect.left),
      width: Math.min(rect.width, window.innerWidth - viewportPadding * 2),
      top: openUp ? undefined : rect.bottom + gap,
      bottom: openUp ? window.innerHeight - rect.top + gap : undefined,
      maxHeight,
      zIndex: 1300,
    });
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    updatePanelPosition();
    const handleLayout = () => updatePanelPosition();
    window.addEventListener('resize', handleLayout);
    window.addEventListener('scroll', handleLayout, true);
    return () => {
      window.removeEventListener('resize', handleLayout);
      window.removeEventListener('scroll', handleLayout, true);
    };
  }, [open, updatePanelPosition, filteredVariants.length, showSearch]);

  useEffect(() => {
    if (!open) return undefined;
    const handlePointer = (event) => {
      if (rootRef.current?.contains(event.target)) return;
      const panel = document.getElementById(listboxId);
      if (panel?.contains(event.target)) return;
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
  }, [open, listboxId]);

  useEffect(() => {
    if (!open) {
      setSearch('');
      setPanelStyle(null);
    }
  }, [open]);

  useEffect(() => {
    if (open && showSearch) {
      searchRef.current?.focus();
    }
  }, [open, showSearch]);

  const triggerLabel = (() => {
    if (loading) return loadingLabel;
    if (!serviceSelected) return selectServiceLabel;
    if (isEmpty) return noVariantsLabel;
    if (selectedVariant) return variantSummary(selectedVariant);
    return placeholder;
  })();

  const handleSelect = (nextValue) => {
    onChange?.(nextValue);
    setOpen(false);
  };

  const panel = open && !triggerDisabled && panelStyle ? (
    <div
      id={listboxId}
      role="listbox"
      aria-label={ariaLabel}
      style={panelStyle}
      className="flex flex-col overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-[0_16px_40px_rgba(15,23,42,0.14)]"
    >
      {showSearch ? (
        <div className="shrink-0 border-b border-slate-100 bg-[#f8fafc] px-2 py-2 sm:px-2.5">
          <div className="relative">
            <Search
              size={13}
              className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-slate-400"
              aria-hidden
            />
            <input
              ref={searchRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full rounded-md border border-slate-200 bg-white py-1.5 pl-7 pr-7 text-[12px] text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#93c5fd] focus:ring-2 focus:ring-[#1d4ed8]/20"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Clear search"
              >
                <X size={12} />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="min-h-0 flex-1 overflow-y-auto p-1.5 custom-scrollbar sm:p-2">
        {loading ? (
          <div className="flex items-center justify-center gap-2 px-2 py-6 text-[11px] font-medium text-slate-500 sm:py-8 sm:text-[12px]">
            <Loader2 size={14} className="animate-spin text-[#1d4ed8]" aria-hidden />
            {loadingLabel}
          </div>
        ) : filteredVariants.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-1.5 px-3 py-6 text-center sm:py-8">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Package size={16} aria-hidden />
            </div>
            <p className="text-[11px] font-semibold text-slate-600 sm:text-[12px]">
              {variants.length === 0 ? noVariantsLabel : noSearchMatchLabel}
            </p>
          </div>
        ) : (
          <ul
            className={[
              'm-0 grid list-none gap-1 p-0 sm:gap-1.5',
              useTwoColumns ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1',
            ].join(' ')}
          >
            {filteredVariants.map((variant) => {
              const id = entityId(variant);
              return (
                <li key={id} role="presentation" className="min-w-0">
                  <VariantPickRow
                    variant={variant}
                    selected={String(id) === String(value)}
                    onSelect={handleSelect}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  ) : null;

  return (
    <div ref={rootRef} className="relative min-w-0">
      <button
        ref={triggerRef}
        type="button"
        disabled={triggerDisabled}
        onClick={() => setOpen((prev) => !prev)}
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        className={[
          inputClass,
          'flex h-9 w-full items-center justify-between gap-2 text-left',
          triggerDisabled ? 'cursor-not-allowed opacity-70' : 'cursor-pointer',
          !selectedVariant && !loading && !isEmpty ? 'text-slate-400' : 'text-slate-900',
        ].join(' ')}
      >
        <span className="flex min-w-0 flex-1 items-center gap-1.5">
          {loading ? <Loader2 size={13} className="shrink-0 animate-spin text-[#1d4ed8]" aria-hidden /> : null}
          {isEmpty ? <Package size={13} className="shrink-0 text-slate-400" aria-hidden /> : null}
          <span className="truncate text-[12px] font-medium sm:text-[13px]">{triggerLabel}</span>
        </span>
        {!triggerDisabled ? (
          <ChevronDown
            size={15}
            className={`shrink-0 text-slate-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
            aria-hidden
          />
        ) : null}
      </button>

      {panel ? createPortal(panel, document.body) : null}
    </div>
  );
}
