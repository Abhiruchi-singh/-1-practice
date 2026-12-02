import { Loader2, Users } from 'lucide-react';
import { getAudienceGroupMemberCount, getAudienceGroupName } from '../../AllContacts/utils/audienceGroupUtils';
import { useLanguage } from '../../../i18n';

const ContactAudienceGroupList = ({
  groups,
  loading,
  error,
  onRetry,
  selectedGroupId,
  onSelectGroup,
}) => {
  const { t } = useLanguage();

  if (loading && groups.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <Loader2 className="animate-spin text-[#1d4ed8]" size={24} />
        <p className="text-[10px] font-bold text-[#8696a0] uppercase tracking-widest">{t('clientChat.loadingGroups')}</p>
      </div>
    );
  }

  if (error && groups.length === 0) {
    return (
      <div className="p-8 text-center py-20">
        <Users className="mx-auto text-[#e9edef] mb-3" size={48} strokeWidth={1} />
        <p className="text-[10px] font-bold text-[#8696a0] uppercase tracking-widest mb-3">{error}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="text-[10px] font-semibold text-[#1e40af] hover:underline"
          >
            {t('clientChat.retry')}
          </button>
        )}
      </div>
    );
  }

  if (groups.length === 0) {
    return (
      <div className="p-8 text-center py-20">
        <Users className="mx-auto text-[#e9edef] mb-3" size={48} strokeWidth={1} />
        <p className="text-[10px] font-bold text-[#8696a0] uppercase tracking-widest">{t('clientChat.emptyNoGroups')}</p>
      </div>
    );
  }

  return (
    <>
      {groups.map((group) => {
        const id = group?.id ?? group?.groupId;
        const name = getAudienceGroupName(group);
        const count = getAudienceGroupMemberCount(group);
        const isActive = selectedGroupId != null && String(selectedGroupId) === String(id);
        const membersLabel = count === 1
          ? t('clientChat.membersCountOne').replace('{count}', String(count))
          : t('clientChat.membersCount').replace('{count}', String(count));

        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectGroup(group)}
            className={`w-full flex items-center gap-3 px-3 py-3 text-left border-b border-[#e9edef] transition-colors ${
              isActive ? 'bg-[#f0f2f5]' : 'hover:bg-[#f7f8fa]'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border border-white shadow-sm ${
                isActive ? 'bg-[#1e40af] text-white' : 'bg-[#dbeafe] text-[#1e40af]'
              }`}
            >
              <Users size={16} strokeWidth={2.2} />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-[13px] font-medium truncate ${isActive ? 'text-[#111b21]' : 'text-[#3b4a54]'}`}>
                {name}
              </p>
              <p className="text-[10px] text-[#8696a0] mt-0.5">
                {membersLabel}
              </p>
            </div>
          </button>
        );
      })}
    </>
  );
};

export default ContactAudienceGroupList;
