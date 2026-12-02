import React from 'react';
import { Loader2 } from 'lucide-react';
import { useLanguage } from '../../../i18n';

const TabLoader = () => {
    const { t } = useLanguage();

    return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-white/60 backdrop-blur-sm z-50">
        <Loader2 className="animate-spin text-[#1d4ed8]" size={32} />
        <p className="text-[11px] font-medium text-[#667781] animate-pulse">{t('clientChat.loadingEllipsis')}</p>
    </div>
    );
};

export default TabLoader;
