import React from 'react';
import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';
import { useLanguage } from '../../../i18n';

const PlatformGlyph = ({ platform, className = 'w-[18px] h-[18px]' }) => {
    if (platform === 'whatsapp') {
        return (
            <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
                <path d="M12 2.1a9.85 9.85 0 0 0-8.53 14.8L2 22l5.25-1.37A9.9 9.9 0 1 0 12 2.1Zm0 17.9c-1.5 0-2.9-.4-4.1-1.1l-.3-.18-3.1.8.84-3.03-.2-.32A7.9 7.9 0 1 1 12 20Zm4.34-5.73c-.24-.12-1.45-.71-1.67-.79-.22-.08-.38-.12-.54.12-.16.24-.62.79-.76.95-.14.16-.28.18-.52.06-.24-.12-1-.36-1.9-1.16-.7-.62-1.18-1.38-1.32-1.62-.14-.24-.01-.37.1-.48.1-.1.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.54-1.3-.74-1.78-.2-.48-.4-.41-.54-.42h-.46c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.32.98 2.48c.12.16 1.68 2.56 4.08 3.58.57.24 1.02.38 1.37.48.58.18 1.1.16 1.52.1.46-.07 1.45-.59 1.66-1.15.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28Z" />
            </svg>
        );
    }
    if (platform === 'instagram') {
        return (
            <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3.5" y="3.5" width="17" height="17" rx="5.2" />
                <circle cx="12" cy="12" r="4.1" />
                <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" />
            </svg>
        );
    }
    if (platform === 'sms') {
        return (
            <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15a4 4 0 0 1-4 4H7l-4 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M8 10h8M8 13h5" strokeLinecap="round" />
            </svg>
        );
    }
    if (platform === 'email') {
        return (
            <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="5" width="18" height="14" rx="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="m3 7 9 6 9-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        );
    }
    return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4.5 12c0-4.2 3.4-7.5 7.5-7.5s7.5 3.3 7.5 7.5-3.4 7.5-7.5 7.5h-.3l-3.1 1.9.8-2.9A7.46 7.46 0 0 1 4.5 12Z" />
            <path d="m8.8 13.2 3-3 3.5 3-2.8.8-1.1 2.6-.8-2.2-1.8-1.2Z" fill="currentColor" stroke="none" />
        </svg>
    );
};

const ACTIVE_LABEL_CLASS = {
    whatsapp: 'text-[#128C7E]',
    instagram: 'text-[#E1306C]',
    sms: 'text-[#6366F1]',
    email: 'text-[#EA580C]',
};

const ACTIVE_PILL_CLASS = {
    whatsapp: 'ring-[#25D366]/25',
    instagram: 'ring-pink-200/80',
    sms: 'ring-violet-200/80',
    email: 'ring-orange-200/80',
};

const DISABLED_SURFACE_CLASS = {
    instagram: 'bg-gradient-to-br from-pink-50 to-rose-50/90 ring-pink-100/80',
    sms: 'bg-gradient-to-br from-violet-50 to-indigo-50/90 ring-violet-100/80',
    email: 'bg-gradient-to-br from-orange-50 to-amber-50/90 ring-orange-100/80',
};

const resolvePlatformLabel = (platform, t) => t(platform.labelKey || platform.label);

const HeaderChannelSwitcher = ({ platformTabs, activePlatform, onPlatformChange }) => {
    const { t } = useLanguage();

    return (
    <div
        className="inline-flex h-[36px] max-w-full items-stretch overflow-x-auto rounded-full bg-white/70 p-0.5 shadow-[0_0_0_1px_rgba(30,64,175,0.2)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        role="tablist"
        aria-label={t('clientChat.channelSwitcherAria')}
    >
        {platformTabs.map((platform) => {
            const isActive = activePlatform === platform.id;
            const isDisabled = !platform.enabled;
            const label = resolvePlatformLabel(platform, t);
            const activeLabelClass = ACTIVE_LABEL_CLASS[platform.id] ?? 'text-[#1e40af]';
            const activePillClass = ACTIVE_PILL_CLASS[platform.id] ?? 'ring-[#bfdbfe]';

            return (
                <button
                    key={platform.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={label}
                    title={isDisabled ? t('clientChat.channelComingSoon').replace('{channel}', label) : label}
                    disabled={isDisabled}
                    onClick={() => !isDisabled && onPlatformChange(platform.id)}
                    className={`relative flex shrink-0 items-center justify-center gap-1.5 rounded-full px-2.5 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8]/40 focus-visible:ring-offset-1 sm:px-3 ${
                        isDisabled ? 'cursor-not-allowed' : 'cursor-pointer'
                    }`}
                >
                    {isActive && (
                        <motion.span
                            layoutId="header-channel-pill"
                            className={`absolute inset-0 rounded-full bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06)] ring-1 ${activePillClass}`}
                            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        />
                    )}

                    <span
                        className={`relative z-[1] flex shrink-0 items-center justify-center ${
                            isDisabled ? `${platform.iconTone} opacity-45` : platform.iconTone
                        } ${isActive ? 'opacity-100' : ''}`}
                    >
                        <PlatformGlyph platform={platform.id} className="h-[15px] w-[15px]" />
                    </span>

                    <span
                        className={`relative z-[1] whitespace-nowrap text-[11px] font-semibold leading-none ${
                            isActive
                                ? activeLabelClass
                                : isDisabled
                                    ? 'text-[#8696a0]'
                                    : 'text-[#667781]'
                        }`}
                    >
                        {label}
                    </span>

                    {isDisabled && (
                        <Lock
                            size={9}
                            strokeWidth={2.5}
                            className="relative z-[1] shrink-0 text-[#8696a0] opacity-70"
                            aria-hidden="true"
                        />
                    )}
                </button>
            );
        })}
    </div>
    );
};

const SidebarChannelSwitcher = ({ platformTabs, activePlatform, onPlatformChange }) => {
    const { t } = useLanguage();

    return (
    <motion.div layout className="px-3 pt-3 pb-2" role="region" aria-label={t('clientChat.channelSwitcherAria')}>
        <div className="overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-4px_rgba(15,23,42,0.08)] ring-1 ring-[#e9edef]/90">
            <div className="grid grid-cols-4 gap-1.5 bg-[#f4f6f8] p-1.5">
                {platformTabs.map((platform) => {
                    const isActive = activePlatform === platform.id;
                    const isDisabled = !platform.enabled;
                    const label = resolvePlatformLabel(platform, t);

                    return (
                        <button
                            key={platform.id}
                            type="button"
                            onClick={() => !isDisabled && onPlatformChange(platform.id)}
                            aria-label={label}
                            aria-selected={isActive}
                            title={isDisabled ? t('clientChat.channelComingSoon').replace('{channel}', label) : label}
                            disabled={isDisabled}
                            className={`group relative flex h-9 w-full p-1.5 transition-all duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8]/40 focus-visible:ring-offset-1 ${
                                isActive
                                    ? 'z-10 rounded-lg bg-white text-[#111b21] shadow-[0_1px_2px_rgba(15,23,42,0.05)]'
                                    : isDisabled
                                        ? 'cursor-not-allowed rounded-lg opacity-90'
                                        : 'rounded-lg text-[#667781] hover:bg-[#eef1f4]/60'
                            }`}
                        >
                            <span
                                className={`relative flex h-full w-full items-center justify-center rounded-[6px] ring-1 transition-all duration-300 ${
                                    isActive
                                        ? 'bg-[#25D366]/10 ring-[#25D366]/12'
                                        : isDisabled
                                            ? DISABLED_SURFACE_CLASS[platform.id] ?? 'bg-gradient-to-br from-sky-50 to-blue-50/90 ring-sky-100/80'
                                            : 'bg-white/70 ring-[#e9edef]/80 group-hover:bg-white'
                                }`}
                            >
                                <span className={isDisabled ? `${platform.iconTone} opacity-50` : platform.iconTone}>
                                    <PlatformGlyph platform={platform.id} className="h-[17px] w-[17px]" />
                                </span>
                                {isDisabled && (
                                    <span className="absolute right-1 bottom-1 flex h-3 w-3 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-[#e9edef]">
                                        <Lock size={6.5} className="text-[#8696a0]" strokeWidth={2.5} />
                                    </span>
                                )}
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    </motion.div>
    );
};

const ChannelSwitcher = ({
    platformTabs,
    activePlatform,
    onPlatformChange,
    assignmentFilter: _assignmentFilter,
    onAssignmentFilterChange: _onAssignmentFilterChange,
    /** @type {'sidebar' | 'header'} */
    variant = 'sidebar',
}) => {
    if (variant === 'header') {
        return (
            <HeaderChannelSwitcher
                platformTabs={platformTabs}
                activePlatform={activePlatform}
                onPlatformChange={onPlatformChange}
            />
        );
    }

    return (
        <SidebarChannelSwitcher
            platformTabs={platformTabs}
            activePlatform={activePlatform}
            onPlatformChange={onPlatformChange}
        />
    );
};

export default ChannelSwitcher;
