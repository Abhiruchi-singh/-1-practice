import { Search, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLanguage } from '../../../i18n';
import ModalShell from './ModalShell';
import { formatAllContactsText } from '../utils/allContactsText';
import { getAudienceGroupMemberCount, getAudienceGroupName } from '../utils/audienceGroupUtils';

const GroupPickerModal = ({ groups, contactCount, onCancel, onSelect }) => {
  const { t } = useLanguage();
  const ac = (key, replacements = {}) => formatAllContactsText(t, `groupPicker.${key}`, replacements);
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter((g) => getAudienceGroupName(g).toLowerCase().includes(q));
  }, [groups, searchQuery]);

  const countSuffix = contactCount === 1 ? '' : 's';

  return (
    <ModalShell
      title={t('allContacts.groupPicker.title')}
      subtitle={ac('subtitle', { count: contactCount, countSuffix })}
      icon={<Users size={16} />}
      badge={(
        <span className="text-[10px] font-semibold text-[#1e40af] bg-[#dbeafe] px-2 py-0.5 rounded-full">
          {ac('groupsBadge', { count: groups.length })}
        </span>
      )}
      onClose={onCancel}
      maxWidthClass="max-w-sm"
      bodyClassName="p-0"
    >
      <div className="sticky top-0 z-10 px-3 py-2.5 bg-[#fafbfc] border-b border-[#e9edef]">
        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('allContacts.groupPicker.searchPlaceholder')}
            className="w-full pl-8 pr-3 py-2 bg-white border border-[#e9edef] rounded-lg text-[12px] text-[#111b21] placeholder:text-[#94a3b8] outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/15"
          />
        </div>
      </div>

      <div className="divide-y divide-[#f0f2f5]">
        {filtered.length === 0 ? (
          <div className="py-10 px-4 text-center">
            <p className="text-[12px] font-medium text-[#667781]">{t('allContacts.groupPicker.noGroupsFound')}</p>
            <p className="text-[11px] text-[#94a3b8] mt-1">{t('allContacts.groupPicker.tryDifferentSearch')}</p>
          </div>
        ) : (
          filtered.map((group) => {
            const memberCount = getAudienceGroupMemberCount(group);
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => onSelect(group)}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-left hover:bg-[#f0f9ff] active:bg-[#dbeafe] transition-colors group"
              >
                <div className="w-8 h-8 rounded-lg bg-[#eff6ff] group-hover:bg-[#dbeafe] flex items-center justify-center shrink-0 transition-colors">
                  <Users size={14} className="text-[#1d4ed8]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] font-semibold text-[#111b21] truncate">
                    {getAudienceGroupName(group)}
                  </p>
                  <p className="text-[10px] text-[#667781]">
                    {memberCount}{' '}
                    {memberCount === 1 ? t('allContacts.groupPicker.member') : t('allContacts.groupPicker.members')}
                  </p>
                </div>
                <span className="shrink-0 text-[10px] font-semibold text-[#1e40af] opacity-0 group-hover:opacity-100 transition-opacity">
                  {t('allContacts.groupPicker.addHint')}
                </span>
              </button>
            );
          })
        )}
      </div>
    </ModalShell>
  );
};

export default GroupPickerModal;
