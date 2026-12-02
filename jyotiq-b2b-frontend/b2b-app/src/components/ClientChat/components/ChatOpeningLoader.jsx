import React from 'react';
import { motion } from 'framer-motion';
import { useLanguage } from '../../../i18n';

const ChatOpeningLoader = () => {
    const { t } = useLanguage();

    return (
    <div className="flex flex-col items-center justify-center gap-5 px-6 select-none" role="status" aria-live="polite">
        <div className="text-center space-y-1">
            <p className="text-[13px] font-medium text-[#3b4a54] tracking-tight">{t('clientChat.loadingConversation')}</p>
            <p className="text-[11px] text-[#8696a0]">{t('clientChat.fetchingHistory')}</p>
        </div>

        <div className="flex items-center gap-1.5">
            {[0, 1, 2].map((i) => (
                <motion.span
                    key={i}
                    className="w-1.5 h-1.5 rounded-full bg-[#8696a0]"
                    animate={{ opacity: [0.25, 1, 0.25], scale: [0.85, 1.1, 0.85] }}
                    transition={{ duration: 1, repeat: Infinity, delay: i * 0.18, ease: 'easeInOut' }}
                />
            ))}
        </div>

        <div className="w-full max-w-[240px] space-y-3 mt-1 opacity-70">
            <motion.div
                className="ml-auto h-9 w-[58%] rounded-2xl bg-[#dbeafe]/80"
                animate={{ opacity: [0.35, 0.65, 0.35] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.div
                className="mr-auto h-16 w-[68%] rounded-2xl bg-white/90 border border-[#e9edef]"
                animate={{ opacity: [0.4, 0.75, 0.4] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }}
            />
        </div>
    </div>
    );
};

export default ChatOpeningLoader;
