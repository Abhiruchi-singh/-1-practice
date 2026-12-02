import { useEffect, useState } from 'react';
import { Loader2, Pencil, Trash2 } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import ModalShell from './ModalShell';
import { getAudienceGroupDescription, getAudienceGroupName } from '../utils/audienceGroupUtils';

const inputClass =
  'w-full px-3 py-2.5 bg-[#f8fafc] border border-[#e9edef] rounded-lg text-[13px] text-[#111b21] placeholder:text-[#94a3b8] outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/15 transition-all disabled:opacity-60';

const EditGroupModal = ({
  group,
  saving = false,
  archiving = false,
  onCancel,
  onSave,
  onArchive,
}) => {
  const { t } = useLanguage();
  const [groupName, setGroupName] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (!group) return;
    setGroupName(getAudienceGroupName(group));
    setDescription(getAudienceGroupDescription(group));
  }, [group]);

  if (!group) return null;

  const busy = saving || archiving;

  return (
    <ModalShell
      title={t('allContacts.editGroup.title')}
      subtitle={t('allContacts.editGroup.subtitle')}
      icon={<Pencil size={16} />}
      onClose={onCancel}
      closeDisabled={busy}
      bodyClassName="px-4 py-4 sm:px-5"
      footer={(
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={busy}
              className="flex-1 py-2 rounded-lg text-[12px] font-semibold text-[#667781] border border-[#e9edef] bg-white hover:bg-[#f0f2f5] transition-colors disabled:opacity-50"
            >
              {t('allContacts.editGroup.cancel')}
            </button>
            <button
              type="button"
              onClick={() => onSave({ groupName, description })}
              disabled={busy || !groupName.trim()}
              className="flex-[1.4] inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-[12px] font-semibold text-white bg-[#1d4ed8] hover:bg-[#1e40af] transition-colors disabled:opacity-50"
            >
              {saving && <Loader2 size={13} className="animate-spin" />}
              {t('allContacts.editGroup.save')}
            </button>
          </div>
          <button
            type="button"
            onClick={() => onArchive?.(group)}
            disabled={busy}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] font-semibold text-[#f15c6d] border border-[#fecdd3] bg-[#fff1f2] hover:bg-[#ffe4e6] transition-colors disabled:opacity-50"
          >
            {archiving ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
            {t('allContacts.editGroup.archiveGroup')}
          </button>
        </div>
      )}
    >
      <div className="space-y-3">
        <div className="space-y-1">
          <label htmlFor="edit-group-name" className="text-[10px] font-semibold uppercase tracking-wide text-[#667781]">
            {t('allContacts.editGroup.groupName')}
          </label>
          <input
            id="edit-group-name"
            autoFocus
            type="text"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder={t('allContacts.editGroup.groupNamePlaceholder')}
            disabled={busy}
            className={inputClass}
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="edit-group-desc" className="text-[10px] font-semibold uppercase tracking-wide text-[#667781]">
            {t('allContacts.editGroup.description')}{' '}
            <span className="normal-case font-medium text-[#94a3b8]">{t('allContacts.editGroup.descriptionOptional')}</span>
          </label>
          <textarea
            id="edit-group-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('allContacts.editGroup.descriptionPlaceholder')}
            rows={3}
            disabled={busy}
            className={`${inputClass} resize-none min-h-[72px]`}
          />
        </div>
      </div>
    </ModalShell>
  );
};

export default EditGroupModal;
