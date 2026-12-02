import React from 'react';
import { motion } from 'framer-motion';
import { Users } from 'lucide-react';
import { formatContactPhoneDisplay } from '../../../constants/countryCodes';
import { initials } from '../utils/displayHelpers';
import { getConversationSnippet, formatContactTime } from '../utils/contactHelpers';
import { useLanguage } from '../../../i18n';

// ── Prmoto contact row (getContacts API) ─────────────────────────────────────
const ContactListItem = ({ contact, isActive, onClick }) => {
    const { t } = useLanguage();
    const displayName = contact.name === 'Unnamed' ? t('clientChat.unnamedContact') : contact.name;
    const snippet = contact.campaign_status
        ? t('clientChat.campaignStatusPrefix').replace('{status}', contact.campaign_status)
        : getConversationSnippet(contact.last_conversation, t);

    return (
    <motion.div
        layout
        onClick={onClick}
        className={`flex items-center gap-2.5 sm:gap-3 px-3 py-2.5 sm:py-3 cursor-pointer transition-colors border-b border-[#e9edef] group ${
            isActive ? 'bg-[#f0f2f5]' : 'bg-white sm:hover:bg-[#f7f8fa]'
        }`}
    >
        <motion.div layout className="relative shrink-0">
            <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold text-[11px] border border-white shadow-sm transition-all ${
                isActive ? 'bg-[#1e40af] text-white' : 'bg-[#dbeafe] text-[#1e40af]'
            }`}>
                {contact.is_group ? <Users size={16} strokeWidth={2.2} /> : initials(contact.name)}
            </div>
            {contact.unread_count > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-[#25D366] border-2 border-white rounded-full flex items-center justify-center">
                    <span className="text-[8px] font-bold text-white leading-none">
                        {contact.unread_count > 99 ? '99+' : contact.unread_count}
                    </span>
                </span>
            )}
        </motion.div>
        <motion.div layout className="flex-1 min-w-0">
            <motion.div layout className="flex justify-between items-start mb-0.5 sm:mb-1 gap-2">
                <h4 className={`text-[13px] font-medium truncate transition-colors ${isActive ? 'text-[#111b21]' : 'text-[#3b4a54]'}`}>
                    {displayName}
                </h4>
                <span className="text-[10px] text-[#8696a0] shrink-0">
                    {formatContactTime(contact.timestamp)}
                </span>
            </motion.div>
            <p className={`text-[11px] truncate mb-0.5 ${contact.unread_count > 0 ? 'text-[#111b21] font-medium' : 'text-[#667781]'}`}>
                {snippet}
            </p>
            {contact.mobile && (
                <p className="text-[10px] text-[#8696a0] truncate tabular-nums">{formatContactPhoneDisplay(contact)}</p>
            )}
        </motion.div>
    </motion.div>
    );
};

export default ContactListItem;
