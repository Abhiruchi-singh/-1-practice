import { useCallback, useMemo, useState } from 'react';
import { Check, Search, UserPlus } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { useFeedbackPopup } from '../../shared/feedbackPopup';
import ModalShell from '../components/ModalShell';
import { formatAllContactsText } from '../utils/allContactsText';

const CreateListView = ({
  contacts,
  initialSelected = [],
  onCancel,
  onProceed,
  title,
  subtitle,
  proceedLabel,
  excludeContactIds = [],
  proceedDisabled = false,
  asModal = false,
}) => {
  const { t } = useLanguage();
  const popup = useFeedbackPopup();
  const cp = useCallback((key, replacements = {}) => formatAllContactsText(t, `contactPicker.${key}`, replacements), [t]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState(initialSelected || []);

  const resolvedTitle = title ?? t('allContacts.contactPicker.defaultTitle');
  const resolvedSubtitle = subtitle ?? t('allContacts.contactPicker.defaultSubtitle');
  const resolvedProceedLabel = proceedLabel ?? t('allContacts.contactPicker.proceed');

  const excluded = useMemo(() => new Set(excludeContactIds), [excludeContactIds]);
  const availableContacts = useMemo(
    () => contacts.filter((c) => !excluded.has(c.id)),
    [contacts, excluded],
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return availableContacts;
    return availableContacts.filter(
      (c) =>
        c.contact_name.toLowerCase().includes(q)
        || c.contact_number.includes(q)
        || (c.contact_email || '').toLowerCase().includes(q),
    );
  }, [availableContacts, searchQuery]);

  const toggleSelect = (id) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));

  const selectAllVisible = () => {
    const visibleIds = filtered.map((c) => c.id);
    setSelectedIds((prev) => [...new Set([...prev, ...visibleIds])]);
  };

  const clearSelection = () => setSelectedIds([]);

  const toolbar = (
    <div className="sticky top-0 z-10 px-3 py-2.5 bg-[#fafbfc] border-b border-[#e9edef] space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center text-[11px] font-semibold bg-[#dbeafe] text-[#1e40af] px-2 py-0.5 rounded-full shrink-0">
            {cp('selected', { count: selectedIds.length })}
          </span>
          <span className="text-[10px] text-[#667781] truncate">
            {cp('available', { count: availableContacts.length })}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={selectAllVisible}
            disabled={filtered.length === 0 || proceedDisabled}
            className="px-2 py-1 rounded-md text-[10px] font-semibold text-[#1e40af] hover:bg-[#eff6ff] disabled:opacity-40"
          >
            {t('allContacts.contactPicker.allVisible')}
          </button>
          <span className="text-[#e9edef]">|</span>
          <button
            type="button"
            onClick={clearSelection}
            disabled={selectedIds.length === 0 || proceedDisabled}
            className="px-2 py-1 rounded-md text-[10px] font-semibold text-[#667781] hover:bg-[#f0f2f5] disabled:opacity-40"
          >
            {t('allContacts.contactPicker.clear')}
          </button>
        </div>
      </div>
      <div className="relative">
        <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={t('allContacts.contactPicker.searchPlaceholder')}
          className="w-full pl-8 pr-3 py-2 bg-white border border-[#e9edef] rounded-lg text-[12px] text-[#111b21] placeholder:text-[#94a3b8] outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/15"
        />
      </div>
    </div>
  );

  const listContent = (
    <>
      {toolbar}
      {filtered.length === 0 ? (
        <div className="py-12 px-4 text-center">
          <p className="text-[12px] font-medium text-[#667781]">
            {availableContacts.length === 0
              ? t('allContacts.contactPicker.noAvailable')
              : t('allContacts.contactPicker.noMatches')}
          </p>
          <p className="text-[11px] text-[#94a3b8] mt-1">
            {availableContacts.length === 0
              ? t('allContacts.contactPicker.allInGroup')
              : t('allContacts.contactPicker.tryDifferentSearch')}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#f0f2f5]">
          {filtered.map((contact) => {
            const isSelected = selectedIds.includes(contact.id);
            return (
              <button
                key={contact.id}
                type="button"
                onClick={() => toggleSelect(contact.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-left transition-colors ${
                  isSelected ? 'bg-[#f0faf7]' : 'hover:bg-[#f8fafc]'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-all ${
                    isSelected ? 'bg-[#1d4ed8] border-[#1d4ed8]' : 'border-[#cbd5e1] bg-white'
                  }`}
                >
                  {isSelected && <Check size={9} className="text-white" strokeWidth={3} />}
                </div>
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold text-[11px] shrink-0 ${
                    isSelected ? 'bg-[#1d4ed8] text-white' : 'bg-[#e9edef] text-[#667781]'
                  }`}
                >
                  {contact.contact_name?.charAt(0).toUpperCase() || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] font-medium text-[#111b21] truncate">{contact.contact_name}</p>
                  <p className="text-[10px] text-[#667781] truncate tabular-nums">{contact.contact_number}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </>
  );

  const footer = (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onCancel}
        disabled={proceedDisabled}
        className="flex-1 py-2 rounded-lg text-[12px] font-semibold text-[#667781] border border-[#e9edef] bg-white hover:bg-[#f0f2f5] transition-colors disabled:opacity-50"
      >
        {t('allContacts.contactPicker.cancel')}
      </button>
      <button
        type="button"
        onClick={() => {
          if (selectedIds.length === 0) return popup.error(t('allContacts.contactPicker.toastSelectOne'));
          onProceed(selectedIds);
        }}
        disabled={proceedDisabled || selectedIds.length === 0}
        className="flex-[1.4] py-2 rounded-lg text-[12px] font-semibold text-white bg-[#1d4ed8] hover:bg-[#1e40af] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {resolvedProceedLabel}
        {selectedIds.length > 0 && !proceedDisabled && (
          <span className="ml-1 opacity-90">({selectedIds.length})</span>
        )}
      </button>
    </div>
  );

  if (asModal) {
    return (
      <ModalShell
        title={resolvedTitle}
        subtitle={resolvedSubtitle}
        icon={<UserPlus size={16} />}
        onClose={onCancel}
        closeDisabled={proceedDisabled}
        maxWidthClass="max-w-lg"
        bodyClassName="p-0"
        footer={footer}
      >
        {listContent}
      </ModalShell>
    );
  }

  return (
    <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-[#e9edef] overflow-hidden flex flex-col max-h-[min(92dvh,640px)]">
      <div className="shrink-0 px-4 py-3 border-b border-[#e9edef]">
        <h2 className="text-[15px] font-semibold text-[#111b21]">{resolvedTitle}</h2>
        <p className="text-[11px] text-[#667781] mt-0.5">{resolvedSubtitle}</p>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">{listContent}</div>
      <div className="shrink-0 border-t border-[#e9edef] bg-[#fafbfc] px-4 py-3">{footer}</div>
    </div>
  );
};

export default CreateListView;
