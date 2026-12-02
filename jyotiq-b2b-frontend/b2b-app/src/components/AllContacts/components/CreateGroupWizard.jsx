import { useMemo, useState, useCallback } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Search,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { useFeedbackPopup } from '../../shared/feedbackPopup';
import { formatAllContactsText } from '../utils/allContactsText';
import ContactsFilterDropdown from './ContactsFilterDropdown';
import { getCampaignDisplayName, getCampaignIdValue } from '../../Marketing/campaignAudienceUtils';

const inputClass =
  'w-full px-3.5 py-2.5 bg-white border border-[#e9edef] rounded-xl text-[13px] text-[#111b21] placeholder:text-[#94a3b8] outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/15 transition-all disabled:opacity-60';

const ContactAvatar = ({ name, selected, size = 'md' }) => {
  const dim = size === 'sm' ? 'w-7 h-7 text-[10px]' : 'w-9 h-9 text-[12px]';
  return (
    <div
      className={`${dim} rounded-full flex items-center justify-center font-semibold shrink-0 ${
        selected ? 'bg-[#1d4ed8] text-white' : 'bg-[#e9edef] text-[#667781]'
      }`}
    >
      {name?.charAt(0).toUpperCase() || '?'}
    </div>
  );
};

const CreateGroupWizard = ({
  contacts = [],
  contactsLoading = false,
  campaigns = [],
  campaignsLoading = false,
  selectedCampaignId = '',
  onCampaignChange,
  campaignContacts = [],
  campaignContactsLoading = false,
  initialSelected = [],
  initialStep = 1,
  creating = false,
  onCancel,
  onCreate,
}) => {
  const { t } = useLanguage();
  const popup = useFeedbackPopup();
  const w = useCallback((key, replacements = {}) => formatAllContactsText(t, `wizard.${key}`, replacements), [t]);
  const [step, setStep] = useState(initialStep);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState(() => [...initialSelected]);
  const [groupName, setGroupName] = useState('');
  const [description, setDescription] = useState('');

  const showCampaignFilter = typeof onCampaignChange === 'function';
  const isCampaignView = showCampaignFilter && Boolean(selectedCampaignId);
  const listLoading = contactsLoading || (isCampaignView && campaignContactsLoading);
  const listContacts = isCampaignView ? campaignContacts : contacts;

  const campaignOptions = useMemo(() => [
    { value: '', label: t('allContacts.filterBar.allCampaigns') },
    ...campaigns.map((campaign) => ({
      value: String(getCampaignIdValue(campaign) ?? ''),
      label: getCampaignDisplayName(campaign),
    })),
  ], [campaigns, t]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selectedContacts = useMemo(() => {
    const pool = isCampaignView
      ? [...contacts, ...campaignContacts]
      : contacts;
    const byId = new Map(pool.map((c) => [c.id, c]));
    return selectedIds.map((id) => byId.get(id)).filter(Boolean);
  }, [contacts, campaignContacts, isCampaignView, selectedIds]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return listContacts;
    return listContacts.filter(
      (c) =>
        c.contact_name.toLowerCase().includes(q)
        || c.contact_number.includes(q)
        || (c.contact_email || '').toLowerCase().includes(q),
    );
  }, [listContacts, searchQuery]);

  const toggleSelect = (id) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));

  const selectAllVisible = () => {
    const visibleIds = filtered.map((c) => c.id);
    setSelectedIds((prev) => [...new Set([...prev, ...visibleIds])]);
  };

  const steps = useMemo(() => ([
    { id: 1, label: t('allContacts.wizard.stepSelect') },
    { id: 2, label: t('allContacts.wizard.stepDetails') },
  ]), [t]);

  const goNext = () => {
    if (selectedIds.length === 0) return popup.error(t('allContacts.wizard.toastSelectContact'));
    setStep(2);
  };

  const handleCreate = () => {
    const name = groupName.trim();
    if (!name) return popup.error(t('allContacts.wizard.toastGroupNameRequired'));
    if (selectedIds.length === 0) return popup.error(t('allContacts.wizard.toastSelectContact'));
    onCreate({ groupName: name, description: description.trim(), memberIds: selectedIds });
  };

  const busy = creating;

  return (
    <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[3px] p-0 sm:p-5">
      <div
        role="dialog"
        aria-modal="true"
        className="bg-white w-full max-w-3xl rounded-t-2xl sm:rounded-2xl shadow-2xl border border-[#e9edef] flex flex-col max-h-[min(94dvh,760px)] overflow-hidden"
      >
        {/* Header */}
        <div className="shrink-0 bg-gradient-to-r from-[#eff6ff] via-white to-white border-b border-[#e9edef] px-4 pt-4 pb-3 sm:px-6 sm:pt-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#1d4ed8] flex items-center justify-center text-white shrink-0 shadow-sm">
              <Users size={18} />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-[16px] sm:text-[17px] font-semibold text-[#111b21] leading-tight">
                {t('allContacts.wizard.title')}
              </h2>
              <p className="text-[12px] text-[#667781] mt-0.5">
                {step === 1
                  ? t('allContacts.wizard.subtitleSelect')
                  : t('allContacts.wizard.subtitleDetails')}
              </p>
            </div>
            <button
              type="button"
              onClick={onCancel}
              disabled={busy}
              aria-label={t('common.close')}
              className="shrink-0 p-2 rounded-lg text-[#667781] hover:bg-[#f0f2f5] hover:text-[#111b21] transition-colors disabled:opacity-40"
            >
              <X size={18} />
            </button>
          </div>

          {/* Stepper */}
          <div className="flex items-center gap-2 mt-4 sm:mt-5">
            {steps.map((s, idx) => {
              const done = step > s.id;
              const active = step === s.id;
              return (
                <div key={s.id} className="flex items-center gap-2 flex-1 min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 transition-colors ${
                        done
                          ? 'bg-[#059669] text-white'
                          : active
                            ? 'bg-[#1d4ed8] text-white'
                            : 'bg-[#e9edef] text-[#667781]'
                      }`}
                    >
                      {done ? <Check size={12} strokeWidth={3} /> : s.id}
                    </div>
                    <span
                      className={`text-[11px] sm:text-[12px] font-semibold truncate ${
                        active ? 'text-[#111b21]' : done ? 'text-[#059669]' : 'text-[#94a3b8]'
                      }`}
                    >
                      {s.label}
                    </span>
                  </div>
                  {idx < steps.length - 1 && (
                    <div className={`flex-1 h-px min-w-[12px] ${done ? 'bg-[#059669]' : 'bg-[#e9edef]'}`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row overflow-hidden">
          {step === 1 ? (
            <>
              {/* Contact list */}
              <div className="flex-1 min-h-0 flex flex-col min-w-0 border-b sm:border-b-0 sm:border-r border-[#e9edef]">
                <div className="shrink-0 px-3 py-2.5 sm:px-4 bg-[#fafbfc] border-b border-[#e9edef] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[#667781]">
                      {listLoading
                        ? (isCampaignView
                          ? t('allContacts.wizard.loadingCampaignMembers')
                          : t('allContacts.wizard.loadingContacts'))
                        : w('contactsCount', { count: listContacts.length })}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={selectAllVisible}
                        disabled={filtered.length === 0 || busy || listLoading}
                        className="px-2 py-1 rounded-md text-[10px] font-semibold text-[#1e40af] hover:bg-[#eff6ff] disabled:opacity-40"
                      >
                        {t('allContacts.wizard.selectVisible')}
                      </button>
                      <span className="text-[#e9edef]">·</span>
                      <button
                        type="button"
                        onClick={() => setSelectedIds([])}
                        disabled={selectedIds.length === 0 || busy}
                        className="px-2 py-1 rounded-md text-[10px] font-semibold text-[#667781] hover:bg-[#f0f2f5] disabled:opacity-40"
                      >
                        {t('allContacts.wizard.clearAll')}
                      </button>
                    </div>
                  </div>
                  <div className="flex items-stretch gap-2">
                    <div className="relative flex-1 min-w-0">
                      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={t('allContacts.wizard.searchPlaceholder')}
                        className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#e9edef] rounded-xl text-[13px] text-[#111b21] placeholder:text-[#94a3b8] outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/15"
                      />
                    </div>
                    {showCampaignFilter && (
                      <ContactsFilterDropdown
                        label={t('allContacts.filterBar.campaign')}
                        value={selectedCampaignId || ''}
                        options={campaignOptions}
                        onChange={onCampaignChange}
                        disabled={busy || campaignsLoading || listLoading}
                        className="w-[148px] shrink-0 sm:w-[168px]"
                      />
                    )}
                  </div>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
                  {listLoading ? (
                    <div className="flex flex-col items-center justify-center py-16 gap-2">
                      <Loader2 size={24} className="text-[#1d4ed8] animate-spin" />
                      <p className="text-[12px] text-[#667781]">
                        {isCampaignView
                          ? t('allContacts.wizard.loadingCampaignMembers')
                          : t('allContacts.wizard.loadingContacts')}
                      </p>
                    </div>
                  ) : filtered.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                      <div className="w-12 h-12 rounded-full bg-[#f0f2f5] flex items-center justify-center mb-3">
                        <Search size={20} className="text-[#94a3b8]" />
                      </div>
                      <p className="text-[13px] font-medium text-[#667781]">
                        {isCampaignView && !searchQuery.trim()
                          ? t('allContacts.wizard.noCampaignMembers')
                          : t('allContacts.wizard.noContactsFound')}
                      </p>
                      <p className="text-[11px] text-[#94a3b8] mt-1">
                        {isCampaignView && !searchQuery.trim()
                          ? t('allContacts.wizard.selectAnotherCampaign')
                          : t('allContacts.wizard.tryDifferentSearch')}
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#f0f2f5]">
                      {filtered.map((contact) => {
                        const isSelected = selectedSet.has(contact.id);
                        return (
                          <button
                            key={contact.id}
                            type="button"
                            onClick={() => toggleSelect(contact.id)}
                            className={`w-full flex items-center gap-3 px-3 sm:px-4 py-2.5 text-left transition-colors ${
                              isSelected ? 'bg-[#eff6ff]/60' : 'hover:bg-[#f8fafc]'
                            }`}
                          >
                            <div
                              className={`w-[18px] h-[18px] rounded-md border-2 flex items-center justify-center shrink-0 transition-all ${
                                isSelected ? 'bg-[#1d4ed8] border-[#1d4ed8]' : 'border-[#cbd5e1] bg-white'
                              }`}
                            >
                              {isSelected && <Check size={11} className="text-white" strokeWidth={3} />}
                            </div>
                            <ContactAvatar name={contact.contact_name} selected={isSelected} />
                            <div className="flex-1 min-w-0">
                              <p className="text-[13px] font-medium text-[#111b21] truncate">
                                {contact.contact_name}
                              </p>
                              <p className="text-[11px] text-[#667781] truncate tabular-nums">
                                {contact.contact_number}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Selected panel */}
              <div className="shrink-0 sm:shrink sm:w-[240px] lg:w-[260px] flex flex-col max-h-[180px] sm:max-h-none bg-[#fafbfc]">
                <div className="shrink-0 px-3 py-2.5 sm:px-4 border-b border-[#e9edef] flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-[#111b21]">{t('allContacts.wizard.selected')}</span>
                  <span className="text-[11px] font-bold text-[#1e40af] bg-[#dbeafe] px-2 py-0.5 rounded-full">
                    {selectedIds.length}
                  </span>
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2 sm:p-3 space-y-1.5">
                  {selectedContacts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-6 px-2 text-center">
                      <Users size={20} className="text-[#cbd5e1] mb-2" />
                      <p className="text-[11px] text-[#94a3b8] leading-snug">
                        {t('allContacts.wizard.selectedEmptyHint')}
                      </p>
                    </div>
                  ) : (
                    selectedContacts.map((contact) => (
                      <div
                        key={contact.id}
                        className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-white border border-[#e9edef] group"
                      >
                        <ContactAvatar name={contact.contact_name} selected size="sm" />
                        <div className="flex-1 min-w-0">
                          <p className="text-[11px] font-medium text-[#111b21] truncate">
                            {contact.contact_name}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleSelect(contact.id)}
                          aria-label={`Remove ${contact.contact_name}`}
                          className="p-1 rounded-md text-[#94a3b8] hover:text-[#f15c6d] hover:bg-[#fff1f2] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all"
                        >
                          <UserMinus size={13} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
              <div className="p-4 sm:p-6 space-y-5 max-w-lg mx-auto w-full">
                {/* Selected summary */}
                <div className="rounded-xl border border-[#dbeafe] bg-gradient-to-br from-[#eff6ff] to-white p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex -space-x-2">
                      {selectedContacts.slice(0, 4).map((c) => (
                        <ContactAvatar key={c.id} name={c.contact_name} selected size="sm" />
                      ))}
                      {selectedContacts.length > 4 && (
                        <div className="w-7 h-7 rounded-full bg-[#1e40af] text-white text-[10px] font-bold flex items-center justify-center border-2 border-white">
                          +{selectedContacts.length - 4}
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="text-[13px] font-semibold text-[#111b21]">
                        {w('membersSelected', {
                          count: selectedIds.length,
                          countSuffix: selectedIds.length === 1 ? '' : 's',
                        })}
                      </p>
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        disabled={busy}
                        className="text-[11px] font-semibold text-[#1d4ed8] hover:underline disabled:opacity-50"
                      >
                        {t('allContacts.wizard.editSelection')}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="wizard-group-name" className="text-[12px] font-semibold text-[#3b4a54]">
                      {t('allContacts.wizard.groupNameLabel')}{' '}
                      <span className="text-[#f15c6d]">{t('allContacts.wizard.groupNameRequired')}</span>
                    </label>
                    <input
                      id="wizard-group-name"
                      autoFocus
                      type="text"
                      value={groupName}
                      onChange={(e) => setGroupName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && groupName.trim() && !busy) handleCreate();
                      }}
                      placeholder={t('allContacts.wizard.groupNamePlaceholder')}
                      disabled={busy}
                      className={inputClass}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="wizard-group-desc" className="text-[12px] font-semibold text-[#3b4a54]">
                      {t('allContacts.wizard.descriptionLabel')}
                      <span className="ml-1.5 text-[11px] font-normal text-[#94a3b8]">
                        {t('allContacts.wizard.descriptionOptional')}
                      </span>
                    </label>
                    <textarea
                      id="wizard-group-desc"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder={t('allContacts.wizard.descriptionPlaceholder')}
                      rows={3}
                      disabled={busy}
                      className={`${inputClass} resize-none`}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-[#e9edef] bg-white px-4 py-3 sm:px-6 flex items-center gap-2 sm:gap-3">
          {step === 2 ? (
            <button
              type="button"
              onClick={() => setStep(1)}
              disabled={busy}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-[12px] font-semibold text-[#667781] border border-[#e9edef] hover:bg-[#f0f2f5] transition-colors disabled:opacity-50"
            >
              <ArrowLeft size={14} />
              {t('allContacts.wizard.back')}
            </button>
          ) : (
            <div className="hidden sm:block w-0" />
          )}
          <div className="flex-1" />
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="px-3 py-2 rounded-xl text-[12px] font-semibold text-[#667781] hover:bg-[#f0f2f5] transition-colors disabled:opacity-50"
          >
            {t('allContacts.wizard.cancel')}
          </button>
          {step === 1 ? (
            <button
              type="button"
              onClick={goNext}
              disabled={selectedIds.length === 0 || listLoading}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl text-[13px] font-semibold text-white bg-[#1d4ed8] hover:bg-[#1e40af] disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              {t('allContacts.wizard.continue')}
              <span className="opacity-90">({selectedIds.length})</span>
              <ArrowRight size={15} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCreate}
              disabled={busy || !groupName.trim()}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-[13px] font-semibold text-white bg-[#1d4ed8] hover:bg-[#1e40af] disabled:opacity-50 transition-colors shadow-sm"
            >
              {busy && <Loader2 size={15} className="animate-spin" />}
              {t('allContacts.wizard.createGroup')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default CreateGroupWizard;
