import React from 'react';
import { initials } from '../utils/displayHelpers';
import { useLanguage } from '../../../i18n';

// ── Contact List Item (Sidebar) ──────────────────────────────────────────────
const UserListItem = ({ user, isActive, onClick, lastBooking }) => {
    const { t } = useLanguage();

    return (
    <div
        onClick={onClick}
        className={`flex items-center gap-3 px-3 py-3 cursor-pointer transition-colors border-b border-[#e9edef] group ${
            isActive
                ? 'bg-[#f0f2f5]'
                : 'hover:bg-[#f7f8fa]'
        }`}
    >
        <div className="relative shrink-0">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-[11px] border border-white shadow-sm transition-all ${
                isActive ? 'bg-[#1e40af] text-white' : 'bg-[#dbeafe] text-[#1e40af]'
            }`}>
                {initials(user.name)}
            </div>
        </div>
        <div className="flex-1 min-w-0">
            <div className="flex justify-between items-start mb-1">
                <h4 className={`text-[13px] font-medium truncate transition-colors ${isActive ? 'text-[#111b21]' : 'text-[#3b4a54]'}`}>
                    {user.name}
                </h4>
                <span className="text-[10px] text-[#8696a0]">
                    {lastBooking ? lastBooking.scheduled_time : t('clientChat.justNow')}
                </span>
            </div>
            <p className="text-[11px] text-[#667781] truncate mb-1">
                {lastBooking ? `${lastBooking.service_name} • ${lastBooking.scheduled_date}` : t('clientChat.activeRecently')}
            </p>
            <div className="flex items-center gap-2">
                {lastBooking?.booking_status === 'done' && (
                    <span className="px-2 py-0.5 text-[9px] font-semibold rounded-full bg-[#dbeafe] text-[#1e40af]">
                        {t('clientChat.completed')}
                    </span>
                )}
            </div>
        </div>
    </div>
    );
};

export default UserListItem;
