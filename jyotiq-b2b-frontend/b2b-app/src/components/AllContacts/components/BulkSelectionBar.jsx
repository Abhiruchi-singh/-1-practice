import { motion } from 'framer-motion';
import { FolderPlus, Loader2, UserMinus, Users, X } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { formatAllContactsText } from '../utils/allContactsText';

const BulkSelectionBar = ({
  count,
  loading = false,
  groupsAvailable = false,
  isGroupView = false,
  groupName = '',
  onAddToGroup,
  onCreateGroup,
  onRemoveFromGroup,
  onDeselect,
}) => {
  const { t } = useLanguage();
  const ac = (key, replacements = {}) => formatAllContactsText(t, key, replacements);
  const countSuffix = count === 1 ? '' : 's';

  return (
    <motion.div
      initial={{ y: 72, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 72, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      className="fixed bottom-4 left-1/2 z-[80] w-[min(calc(100%-1.5rem),42rem)] -translate-x-1/2"
    >
      <div className="overflow-hidden rounded-xl border border-[#dbeafe] bg-white shadow-[0_8px_30px_rgba(29,78,216,0.12)]">
        <div className="flex items-center gap-3 border-b border-[#dbeafe] bg-[#eff6ff] px-3.5 py-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1d4ed8] text-[13px] font-bold text-white shadow-sm">
            {count}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-semibold text-[#111b21] leading-tight">
              {ac('bulkBar.selectedCount', { count, countSuffix })}
            </p>
            <p className="mt-0.5 truncate text-[10px] text-[#667781]">
              {isGroupView && groupName
                ? ac('bulkBar.hintInGroup', { groupName })
                : ac('bulkBar.hint')}
            </p>
          </div>
          <button
            type="button"
            onClick={onDeselect}
            disabled={loading}
            aria-label={t('allContacts.deselect')}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#667781] transition-colors hover:bg-white/80 hover:text-[#111b21] disabled:opacity-50"
          >
            <X size={16} strokeWidth={2.5} />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 bg-white px-3.5 py-2.5">
          {groupsAvailable && (
            <button
              type="button"
              onClick={onAddToGroup}
              disabled={loading}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#93c5fd] bg-white px-3 text-[11px] font-semibold text-[#1e40af] transition-colors hover:bg-[#eff6ff] disabled:opacity-50"
            >
              {loading ? <Loader2 size={13} className="animate-spin" /> : <Users size={13} strokeWidth={2.5} />}
              {t('allContacts.addToGroup')}
            </button>
          )}

          <button
            type="button"
            onClick={onCreateGroup}
            disabled={loading}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1d4ed8] px-3 text-[11px] font-semibold text-white shadow-sm transition-colors hover:bg-[#1e40af] disabled:opacity-50"
          >
            <FolderPlus size={13} strokeWidth={2.5} />
            {t('allContacts.createGroupFromSelection')}
          </button>

          {isGroupView && onRemoveFromGroup && (
            <button
              type="button"
              onClick={onRemoveFromGroup}
              disabled={loading}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#fecdd3] bg-[#fff1f2] px-3 text-[11px] font-semibold text-[#e11d48] transition-colors hover:bg-[#ffe4e6] disabled:opacity-50"
            >
              {loading ? <Loader2 size={13} className="animate-spin" /> : <UserMinus size={13} strokeWidth={2.5} />}
              {ac('bulkBar.removeFromGroup')}
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default BulkSelectionBar;
