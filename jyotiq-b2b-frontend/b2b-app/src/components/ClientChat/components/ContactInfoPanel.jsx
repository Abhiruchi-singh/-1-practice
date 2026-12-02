import React from 'react';
import { Phone, Mail, Calendar } from 'lucide-react';
import { formatContactPhoneDisplay } from '../../../constants/countryCodes';
import { formatDate, initials, avatarColor } from '../utils/displayHelpers';
import { useLanguage } from '../../../i18n';
import marketingService from '../../../services/marketingService.js';

// ── Contact Info Panel (WhatsApp-style Minimalist Card) ───────────────────────
const ContactInfoPanel = ({ user, bookings, onClose }) => {
    const { t } = useLanguage();
    const [isBlocked, setIsBlocked] = React.useState(Boolean(user?.is_blocked || user?.blocked));
    const [confirming, setConfirming] = React.useState(false);
    const [isBlocking, setIsBlocking] = React.useState(false);
    if (!user) return null;

    // Task #56: wire the block/unblock action — two-step inline confirm,
    // calls /user/blockWhatsappUser or /user/unblockWhatsappUser.
    const handleBlockToggle = async () => {
        const mobile = user.mobile || user.clientNumber || user.client_number || user.mobile_no || user.phone || user.phone_number || user.wa_no || '';
        if (!mobile) { setConfirming(false); return; }
        setIsBlocking(true);
        try {
            if (isBlocked) {
                await marketingService.unblockWhatsappUser({ mobile });
                setIsBlocked(false);
            } else {
                await marketingService.blockWhatsappUser({ mobile, name: user.name || '' });
                setIsBlocked(true);
            }
        } catch (e) { console.warn('block toggle failed:', e); }
        setIsBlocking(false);
        setConfirming(false);
    };
    const userBookings = bookings.filter(b => b.user_id === user.user_id);

    return (
        <div className="w-full h-full bg-white flex flex-col relative font-sans">
            <div className="flex-1 overflow-y-auto custom-scrollbar">
                <div className="p-4 flex items-center gap-4 bg-[#f0f2f5]/20 border-b border-[#e9edef]">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-black shadow-sm shrink-0 border-2 border-white ${avatarColor(user.user_id)}`}>
                        {initials(user.name)}
                    </div>
                    <div className="min-w-0">
                        <h2 className="text-sm font-bold text-[#111b21] leading-none">{user.name}</h2>
                        <div className="flex items-center gap-1.5 mt-1.5">
                            <span className="text-[9px] text-[#8696a0] font-bold uppercase tracking-widest bg-white/60 px-1.5 py-0.5 rounded border border-[#e9edef]">
                                @{user.name?.replace(/\s/g, '').toLowerCase()}
                            </span>
                            <div className="w-1.5 h-1.5 bg-[#1d4ed8] rounded-full"></div>
                        </div>
                    </div>
                </div>

                <div className="divide-y divide-[#e9edef]">
                    <div className="px-6 py-3.5">
                        <label className="text-[9px] font-bold text-[#1d4ed8] uppercase tracking-widest block mb-1">{t('clientChat.birthPlace')}</label>
                        <p className="text-[13px] text-[#3b4a54] font-medium leading-relaxed">
                            {user.birth_place ? `${user.birth_place}` : t('clientChat.noIntelligenceData')}
                        </p>
                    </div>

                    {/* Task #59: contact tags — rendered when the contact
                        object carries them (JSON array or string). */}
                    {(() => {
                        let tagList = [];
                        try {
                            tagList = Array.isArray(user.tags) ? user.tags
                                : (typeof user.tags === 'string' ? JSON.parse(user.tags) : []);
                        } catch (_) { tagList = []; }
                        return Array.isArray(tagList) && tagList.length > 0 ? (
                            <div className="px-6 py-3.5">
                                <label className="text-[9px] font-bold text-[#1d4ed8] uppercase tracking-widest block mb-1">{t('clientChat.tagsLabel')}</label>
                                <div className="flex flex-wrap gap-1.5">
                                    {tagList.map((tag, i) => {
                                        const label = tag && typeof tag === 'object'
                                            ? (tag.name || tag.tag_name || tag.label || JSON.stringify(tag))
                                            : String(tag);
                                        return (
                                            <span key={i} className="rounded-full bg-[#e8f0fe] px-2 py-0.5 text-[10px] font-semibold text-[#1e40af]">{label}</span>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : null;
                    })()}

                    <div className="px-6 py-3.5 space-y-3">
                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 bg-[#f0f2f5] rounded-xl flex items-center justify-center text-[#8696a0]">
                                <Phone size={18} />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-[9px] font-bold text-[#8696a0] uppercase tracking-widest leading-none mb-1">{t('clientChat.mobileNumber')}</p>
                                <p className="text-[13px] font-bold text-[#3b4a54] tabular-nums">{formatContactPhoneDisplay(user) || t('clientChat.notConfigured')}</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 bg-[#f0f2f5] rounded-xl flex items-center justify-center text-[#8696a0]">
                                <Mail size={18} />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-[9px] font-bold text-[#8696a0] uppercase tracking-widest leading-none mb-1">{t('clientChat.emailAddress')}</p>
                                <p className="text-[13px] font-bold text-[#3b4a54]">{user.email || t('clientChat.noneRecord')}</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 bg-[#f0f2f5] rounded-xl flex items-center justify-center text-[#8696a0]">
                                <Calendar size={18} />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-[9px] font-bold text-[#8696a0] uppercase tracking-widest leading-none mb-1">{t('clientChat.dateOfBirth')}</p>
                                <p className="text-[13px] font-bold text-[#3b4a54]">{formatDate(user.birth_date)}</p>
                            </div>
                        </div>
                    </div>

                    <div className="px-6 py-3.5">
                        <div className="flex items-center justify-between mb-2.5">
                            <h4 className="text-[11px] font-black text-[#8696a0] uppercase tracking-widest">{t('clientChat.recentActivity')}</h4>
                            <span className="text-[9px] font-bold text-[#1d4ed8] uppercase">{t('clientChat.totalCount').replace('{count}', String(userBookings.length))}</span>
                        </div>
                        <div className="space-y-2.5">
                            {userBookings.slice(0, 3).map((b, i) => (
                                <div key={i} className="flex items-center gap-3">
                                    <div className="w-2 h-2 bg-[#e9edef] rounded-full" />
                                    <div className="flex-1">
                                        <p className="text-[11px] font-bold text-[#3b4a54]">{b.service_name}</p>
                                        <p className="text-[9px] text-[#8696a0] font-medium">{b.scheduled_date}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            <div className="p-6 border-t border-[#e9edef] bg-[#f0f2f5]/20">
                {isBlocked && (
                    <p className="mb-2 text-center text-[9px] font-bold uppercase tracking-widest text-[#e53935]">{t('clientChat.blockedLabel')}</p>
                )}
                {confirming ? (
                    <div className="flex gap-2">
                        <button type="button" onClick={handleBlockToggle} disabled={isBlocking} className="flex-1 py-2 rounded-xl bg-[#e53935] text-white text-[9px] font-semibold uppercase tracking-widest transition-colors hover:bg-[#c62828] disabled:opacity-50">
                            {isBlocking ? '...' : t(isBlocked ? 'clientChat.confirmUnblock' : 'clientChat.confirmBlock')}
                        </button>
                        <button type="button" onClick={() => setConfirming(false)} className="flex-1 py-2 rounded-xl border border-[#e9edef] bg-white text-[#667781] text-[9px] font-semibold uppercase tracking-widest transition-colors hover:bg-[#f0f2f5]">
                            {t('clientChat.confirmCancel')}
                        </button>
                    </div>
                ) : (
                    <button type="button" onClick={() => setConfirming(true)} className="w-full py-2 text-[#8696a0] hover:text-[#e53935] hover:bg-[#fdecea]/50 rounded-xl text-[9px] font-semibold uppercase tracking-widest transition-all border border-transparent hover:border-[#f9dddb]/50">
                        {isBlocked ? t('clientChat.unblockSystemAccess') : t('clientChat.blockSystemAccess')}
                    </button>
                )}
            </div>
        </div>
    );
};

export default ContactInfoPanel;
