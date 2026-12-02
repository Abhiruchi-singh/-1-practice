import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Loader2 } from 'lucide-react';
import {
    getCampaignDisplayName,
    getCampaignIdValue,
} from '../../Marketing/campaignAudienceUtils';
import { NOT_IN_ANY_CAMPAIGN_FILTER } from '../constants';
import { useLanguage } from '../../../i18n';

const MENU_MIN_WIDTH = 220;
const MENU_MAX_HEIGHT = 240;

const InboxCampaignDropdown = ({
    campaigns = [],
    value = '',
    onChange,
    loading = false,
    disabled = false,
}) => {
    const { t } = useLanguage();
    const listboxId = useId();
    const panelId = `${listboxId}-panel`;
    const rootRef = useRef(null);
    const [open, setOpen] = useState(false);
    const [panelPos, setPanelPos] = useState({ top: 0, left: 0, width: MENU_MIN_WIDTH, placement: 'bottom' });

    const options = useMemo(() => [
        { value: '', label: t('clientChat.allCampaigns') },
        { value: NOT_IN_ANY_CAMPAIGN_FILTER, label: t('clientChat.notPartOfAnyCampaign') },
        ...campaigns.map((campaign) => ({
            value: String(getCampaignIdValue(campaign)),
            label: getCampaignDisplayName(campaign),
        })),
    ], [campaigns, t]);

    const selected = options.find((opt) => opt.value === value) ?? options[0];
    const hasSelection = Boolean(value);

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
        onChange(nextValue);
        setOpen(false);
    };

    const isDisabled = disabled || (loading && campaigns.length === 0);

    const menu = (
        <AnimatePresence>
            {open && !isDisabled && (
                <motion.div
                    id={panelId}
                    role="listbox"
                    initial={{ opacity: 0, y: panelPos.placement === 'bottom' ? -4 : 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: panelPos.placement === 'bottom' ? -2 : 2 }}
                    transition={{ duration: 0.14, ease: 'easeOut' }}
                    style={{
                        position: 'fixed',
                        top: panelPos.top,
                        left: panelPos.left,
                        width: panelPos.width,
                        zIndex: 1200,
                    }}
                    className="overflow-hidden rounded-xl border border-[#e9edef] bg-white shadow-[0_8px_24px_rgba(15,23,42,0.1)]"
                >
                    <ul className="max-h-[240px] overflow-y-auto py-1 custom-scrollbar">
                        {options.map((opt) => {
                            const isSelected = opt.value === value;
                            return (
                                <li
                                    key={opt.value || '__all__'}
                                    role="presentation"
                                >
                                    <button
                                        type="button"
                                        role="option"
                                        aria-selected={isSelected}
                                        onClick={() => handleSelect(opt.value)}
                                        className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[12px] transition-colors ${
                                            isSelected
                                                ? 'bg-[#eff6ff] text-[#1e40af]'
                                                : 'font-normal text-[#3b4a54] hover:bg-[#f7f8fa]'
                                        }`}
                                    >
                                        <span className="min-w-0 truncate">{opt.label}</span>
                                        {isSelected ? (
                                            <Check size={13} strokeWidth={2.5} className="shrink-0 text-[#1d4ed8]" aria-hidden />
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
        <div ref={rootRef} className="relative min-w-0 flex-1">
            <button
                type="button"
                disabled={isDisabled}
                onClick={() => setOpen((prev) => !prev)}
                aria-expanded={open}
                aria-haspopup="listbox"
                aria-controls={panelId}
                title={selected?.label}
                className={[
                    'flex h-[32px] w-full items-center justify-between gap-1.5 rounded-full px-3 text-left transition-all duration-200',
                    'focus:outline-none disabled:cursor-not-allowed disabled:opacity-60',
                    open
                        ? 'bg-white shadow-[0_0_0_2px_#1d4ed8]'
                        : 'bg-white/70 hover:bg-white shadow-[0_0_0_1px_rgba(30,64,175,0.18)]',
                ].join(' ')}
            >
                <span
                    className={`min-w-0 flex-1 truncate text-[12px] leading-none ${
                        hasSelection ? 'text-[#111b21]' : 'text-[#8696a0]'
                    }`}
                >
                    {loading && campaigns.length === 0 ? t('clientChat.loadingCampaigns') : selected?.label}
                </span>
                {loading && campaigns.length === 0 ? (
                    <Loader2 size={12} className="shrink-0 animate-spin text-[#8696a0]" aria-hidden />
                ) : (
                    <ChevronDown
                        size={13}
                        strokeWidth={2.2}
                        className={`shrink-0 text-[#8696a0] transition-transform duration-200 ${open ? 'rotate-180 text-[#1d4ed8]' : ''}`}
                        aria-hidden
                    />
                )}
            </button>

            {typeof document !== 'undefined' ? createPortal(menu, document.body) : null}
        </div>
    );
};

export default InboxCampaignDropdown;
