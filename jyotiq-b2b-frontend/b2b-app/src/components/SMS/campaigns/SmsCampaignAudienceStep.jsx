import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Download,
  FileSpreadsheet,
  Loader2,
  Search,
  UploadCloud,
  Users,
} from 'lucide-react';
import { useToast } from '../../shared/Toast';
import { useLanguage } from '../../../i18n';
import marketingService from '../../../services/marketingService';
import { downloadSmsCampaignSampleExcel, parseSmsContactsFromExcelFile } from '../../../utils/smsCampaignExcel';
import {
  contactHasPhone,
  getContactPhoneDigits,
  getSmsContactKey,
  mapContactToSmsRecipient,
} from '../../../utils/smsCampaignContacts';
import {
  SmsCampaignStepCard,
  contactInitials,
} from './smsCampaignUi';

const CONTACTS_PAGE_LIMIT = 2000;

export default function SmsCampaignAudienceStep({
  stepLabel,
  audienceInputMode,
  onAudienceInputModeChange,
  selectedContacts,
  onSelectedContactsChange,
  excelRecipients,
  onExcelRecipientsChange,
  excelFileName,
  onExcelFileNameChange,
}) {
  const { t } = useLanguage();
  const toast = useToast();

  const ct = useCallback(
    (key, fallback) => {
      const val = t(`sms.campaign.${key}`);
      return val && !val.startsWith('sms.campaign.') ? val : fallback;
    },
    [t],
  );

  const [contacts, setContacts] = useState([]);
  const [contactsInitialLoading, setContactsInitialLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const searchRequestRef = useRef(0);
  const excelFileInputRef = useRef(null);
  const [excelDragOver, setExcelDragOver] = useState(false);
  const [excelParsing, setExcelParsing] = useState(false);

  const isContactsMode = audienceInputMode === 'audience';
  const selectedCount = isContactsMode ? selectedContacts.length : excelRecipients.length;

  const applyContactsResponse = (contactRes) => {
    const contactsData = contactRes?.data || contactRes?.response?.data || contactRes?.response || [];
    const list = Array.isArray(contactsData) ? contactsData : [];
    setContacts(list.filter(contactHasPhone));
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setContactsInitialLoading(true);
        const contactRes = await marketingService.getContacts(1, CONTACTS_PAGE_LIMIT);
        if (!cancelled) applyContactsResponse(contactRes);
      } catch (err) {
        if (!cancelled) {
          // Get/list: no toast — show empty contacts list instead.
          console.error(err);
          setContacts([]);
        }
      } finally {
        if (!cancelled) setContactsInitialLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const query = searchQuery.trim();
    if (!query) {
      setSearchResults([]);
      setSearchLoading(false);
      return undefined;
    }

    setSearchLoading(true);
    const timer = setTimeout(async () => {
      const requestId = ++searchRequestRef.current;
      try {
        const res = await marketingService.searchContacts(query);
        if (requestId !== searchRequestRef.current) return;

        if (res?.responseCode === '00') {
          const raw = res?.data || res?.response?.data || res?.response || [];
          const list = Array.isArray(raw) ? raw : [];
          setSearchResults(list.filter(contactHasPhone));
        } else {
          setSearchResults([]);
        }
      } catch (err) {
        console.error(err);
        if (requestId === searchRequestRef.current) {
          setSearchResults([]);
        }
      } finally {
        if (requestId === searchRequestRef.current) setSearchLoading(false);
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      searchRequestRef.current += 1;
    };
  }, [searchQuery]);

  const isApiSearchActive = searchQuery.trim().length > 0;

  const filteredContacts = useMemo(() => {
    const result = isApiSearchActive ? [...searchResults] : [...contacts];
    return result.filter(contactHasPhone);
  }, [contacts, searchResults, isApiSearchActive]);

  const isSelected = (mapped) =>
    mapped &&
    selectedContacts.some((c) => getSmsContactKey(c) === getSmsContactKey(mapped));

  const toggleContact = (contact) => {
    const mapped = mapContactToSmsRecipient(contact);
    if (!mapped) return;

    if (isSelected(mapped)) {
      onSelectedContactsChange(
        selectedContacts.filter((c) => getSmsContactKey(c) !== getSmsContactKey(mapped)),
      );
    } else {
      onSelectedContactsChange([...selectedContacts, mapped]);
    }
  };

  const handleSelectAllVisible = () => {
    const mapped = filteredContacts.map(mapContactToSmsRecipient).filter(Boolean);
    const byKey = new Map(selectedContacts.map((c) => [getSmsContactKey(c), c]));
    mapped.forEach((c) => byKey.set(getSmsContactKey(c), c));
    onSelectedContactsChange(Array.from(byKey.values()));
  };

  const handleExcelFile = async (file) => {
    if (!file) return;
    setExcelParsing(true);
    try {
      const parsed = await parseSmsContactsFromExcelFile(file);
      if (!parsed.length) {
        toast.error(ct('excelNoRows', 'No valid rows found. Ensure name and phone columns are filled.'));
        return;
      }
      onExcelRecipientsChange(parsed);
      onExcelFileNameChange(file.name);
      toast.success(ct('contactsImported', '{count} contacts imported').replace('{count}', String(parsed.length)));
    } catch (err) {
      toast.error(err?.message || ct('parseExcelError', 'Failed to parse contacts file'));
    } finally {
      setExcelParsing(false);
    }
  };

  const switchToAudience = () => {
    onAudienceInputModeChange('audience');
    onExcelRecipientsChange([]);
    onExcelFileNameChange('');
  };

  const modeToggle = (
    <div
      className="flex items-center gap-1.5 rounded-full border border-[#e9edef] bg-[#f0f2f5] p-1"
      role="tablist"
    >
      <button
        type="button"
        role="tab"
        aria-selected={isContactsMode}
        onClick={switchToAudience}
        className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all ${
          isContactsMode ? 'bg-[#1d4ed8] text-white shadow-sm' : 'text-[#667781] hover:text-[#111b21]'
        }`}
      >
        <Users size={12} /> {ct('selectContacts', 'Select contacts')}
      </button>
      <span className="text-[10px] font-medium text-[#8696a0]">or</span>
      <button
        type="button"
        role="tab"
        aria-selected={!isContactsMode}
        onClick={() => onAudienceInputModeChange('excel')}
        className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all ${
          !isContactsMode ? 'bg-[#1d4ed8] text-white shadow-sm' : 'text-[#667781] hover:text-[#111b21]'
        }`}
      >
        <FileSpreadsheet size={12} /> {ct('uploadExcelTab', 'Upload Excel')}
      </button>
    </div>
  );

  return (
    <motion.div
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      className="flex h-full min-h-[min(100%,520px)] flex-col"
    >
      <SmsCampaignStepCard
        stepLabel={stepLabel}
        badge={ct('step2Badge', 'Who receives it')}
        title={
          isContactsMode
            ? ct('step2TitleContacts', 'Choose your audience')
            : ct('step2TitleExcel', 'Upload audience list')
        }
        subtitle={
          isContactsMode
            ? `${selectedCount} ${ct('selected', 'selected')}`
            : excelFileName || ct('step2ExcelHint', 'Spreadsheet with phone numbers')
        }
        icon={isContactsMode ? Users : FileSpreadsheet}
        className="h-full min-h-0 flex-1"
        scrollBody={!isContactsMode}
        noPad
        headerRight={modeToggle}
        searchBar={
          isContactsMode ? (
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8696a0]" size={14} />
              <input
                type="text"
                placeholder={ct('searchContacts', 'Search name or phone…')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-busy={isApiSearchActive && searchLoading}
                className={`w-full rounded-md border border-[#e9edef] bg-white py-1.5 pl-9 text-[12px] text-[#111b21] outline-none focus:border-[#1d4ed8] ${
                  isApiSearchActive && searchLoading
                    ? 'border-[#93c5fd] bg-[#f8fbff] pr-9'
                    : 'pr-3'
                }`}
              />
              {isApiSearchActive && searchLoading && (
                <Loader2
                  size={14}
                  aria-hidden
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-[#1d4ed8]"
                />
              )}
            </div>
          ) : undefined
        }
        footer={
          isContactsMode && isApiSearchActive && !searchLoading && filteredContacts.length > 0 ? (
            <div className="shrink-0 border-t border-[#e9edef] bg-[#f8fafc] px-3 py-2.5 shadow-[0_-4px_12px_rgba(11,20,26,0.04)]">
              <p className="text-center text-[10px] font-medium text-[#667781] sm:text-left sm:text-[11px]">
                Found{' '}
                <span className="font-semibold text-[#111b21]">{filteredContacts.length}</span>{' '}
                contact{filteredContacts.length === 1 ? '' : 's'} for{' '}
                <span className="font-semibold text-[#111b21]">&ldquo;{searchQuery.trim()}&rdquo;</span>
              </p>
            </div>
          ) : null
        }
      >
        {isContactsMode ? (
          <>
            <div className="flex shrink-0 items-center justify-between border-b border-[#e9edef] bg-[#f7f8fa] px-4 py-2">
              <div className="flex items-center gap-3">
                <span className="text-[11px] font-semibold text-[#111b21]">
                  {selectedCount}{' '}
                  <span className="font-normal text-[#667781]">{ct('selected', 'selected')}</span>
                </span>
                {filteredContacts.length > 0 && (
                  <button
                    type="button"
                    onClick={handleSelectAllVisible}
                    className="text-[10px] font-semibold text-[#1e40af] hover:underline"
                  >
                    {ct('selectAll', 'Select all')}
                  </button>
                )}
                {selectedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onSelectedContactsChange([])}
                    className="text-[10px] font-semibold text-[#e53935] hover:underline"
                  >
                    {ct('clear', 'Clear')}
                  </button>
                )}
              </div>
              <p className="text-[10px] text-[#8696a0]">
                {!isApiSearchActive && filteredContacts.length > 0
                  ? ct('contactsTotal', '{count} contacts').replace('{count}', String(filteredContacts.length))
                  : ct('phoneOnlyNote', 'Only contacts with phone')}
              </p>
            </div>

            <div className="relative min-h-0 flex-1 overflow-y-auto">
              {contactsInitialLoading && (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/70 backdrop-blur-[1px]">
                  <Loader2 size={22} className="animate-spin text-[#1d4ed8]" />
                </div>
              )}

              {isApiSearchActive && searchLoading ? (
                <div className="flex flex-col items-center justify-center gap-2 py-14 text-center">
                  <Loader2 size={22} className="animate-spin text-[#1d4ed8]" />
                  <p className="text-[12px] font-medium text-[#667781]">
                    {ct('searchingContacts', 'Searching contacts…')}
                  </p>
                </div>
              ) : filteredContacts.length > 0 ? (
                <div className="divide-y divide-[#e9edef]/60">
                  {filteredContacts.map((c) => {
                    const mapped = mapContactToSmsRecipient(c);
                    const checked = isSelected(mapped);
                    const displayName = c.contact_name || c.fullName || c.name || mapped?.contact_name;
                    const phone = getContactPhoneDigits(c);

                    return (
                      <div
                        key={c.id || c.member_id || phone}
                        onClick={() => toggleContact(c)}
                        className={`flex cursor-pointer items-center gap-3 px-4 py-2.5 transition-colors ${
                          checked ? 'bg-[#eff6ff]' : 'hover:bg-[#f0f2f5]'
                        }`}
                      >
                        <div
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 transition-all ${
                            checked ? 'border-[#1d4ed8] bg-[#1d4ed8]' : 'border-[#e9edef] bg-white'
                          }`}
                        >
                          {checked && <Check size={10} className="text-white" strokeWidth={3} />}
                        </div>
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#93c5fd] bg-[#dbeafe] text-[9px] font-semibold text-[#1e40af]">
                          {contactInitials(displayName)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12px] font-semibold text-[#111b21]">{displayName}</p>
                          <p className="truncate text-[10px] text-[#8696a0]">{phone}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-14 text-center">
                  <Search size={26} className="mb-2 text-[#e9edef]" />
                  <p className="text-[12px] font-semibold text-[#667781]">
                    {isApiSearchActive
                      ? ct('noSearchResults', 'No contacts with phone found')
                      : ct('noContacts', 'No contacts with phone found')}
                  </p>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="space-y-4 p-5">
            <div className="flex items-center justify-between gap-4 rounded-xl border border-[#e9edef] bg-[#f7f8fa] p-3.5">
              <div>
                <p className="text-[12px] font-semibold text-[#111b21]">
                  {ct('downloadSampleStep', '1. Download sample spreadsheet')}
                </p>
                <p className="mt-0.5 text-[10px] text-[#667781]">
                  {ct('downloadSampleHint', 'Columns: contact_name, contact_number')}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {['contact_name', 'contact_number'].map((col) => (
                    <span
                      key={col}
                      className="rounded border border-[#e9edef] bg-white px-1.5 py-0.5 text-[9px] font-semibold text-[#1e40af]"
                    >
                      {col}
                    </span>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={downloadSmsCampaignSampleExcel}
                className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[#1d4ed8] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1e40af]"
              >
                <Download size={13} /> {ct('download', 'Download')}
              </button>
            </div>

            <input
              ref={excelFileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) void handleExcelFile(f);
              }}
            />

            <div
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  excelFileInputRef.current?.click();
                }
              }}
              onDragEnter={(e) => {
                e.preventDefault();
                setExcelDragOver(true);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setExcelDragOver(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setExcelDragOver(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setExcelDragOver(false);
                const f = e.dataTransfer?.files?.[0];
                if (f) void handleExcelFile(f);
              }}
              className={`rounded-xl border-2 border-dashed transition-all ${
                excelDragOver
                  ? 'border-[#1d4ed8] bg-[#dbeafe]/50'
                  : 'border-[#e9edef] bg-[#f7f8fa] hover:border-[#93c5fd] hover:bg-white'
              } ${excelParsing ? 'pointer-events-none opacity-70' : ''}`}
            >
              <div className="flex flex-col items-center gap-2 px-6 py-8 text-center">
                {excelParsing ? (
                  <>
                    <Loader2 className="h-7 w-7 animate-spin text-[#1d4ed8]" />
                    <p className="text-[12px] font-semibold text-[#111b21]">{ct('parsing', 'Reading file…')}</p>
                  </>
                ) : (
                  <>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1d4ed8] text-white">
                      <UploadCloud size={20} />
                    </div>
                    <p className="text-[12px] font-semibold text-[#111b21]">
                      {ct('dropExcel', '2. Drop your Excel here')}
                    </p>
                    <button
                      type="button"
                      onClick={() => excelFileInputRef.current?.click()}
                      className="mt-1 text-[11px] font-semibold text-[#1d4ed8] hover:underline"
                    >
                      {ct('browseFile', 'or click to browse')}
                    </button>
                    <p className="text-[10px] text-[#8696a0]">{ct('supportedFormats', 'Supports .xlsx, .xls, .csv')}</p>
                  </>
                )}
              </div>
            </div>

            {excelRecipients.length > 0 && (
              <div className="overflow-hidden rounded-xl border border-[#e9edef]">
                <div className="flex items-center justify-between border-b border-[#e9edef] bg-[#fafbfc] px-3 py-2">
                  <p className="text-[11px] font-semibold text-[#54656f]">
                    {ct('contactsCount', '{count} contacts').replace('{count}', String(excelRecipients.length))}
                    {excelFileName ? ` · ${excelFileName}` : ''}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onExcelRecipientsChange([]);
                      onExcelFileNameChange('');
                    }}
                    className="text-[10px] font-semibold text-[#e53935] hover:underline"
                  >
                    {ct('clear', 'Clear')}
                  </button>
                </div>
                <div className="max-h-[200px] overflow-y-auto divide-y divide-[#f0f2f5] custom-scrollbar">
                  {excelRecipients.slice(0, 8).map((row) => (
                    <div key={row.contact_number} className="flex items-center justify-between px-3 py-2">
                      <span className="truncate text-[12px] font-medium text-[#111b21]">{row.contact_name}</span>
                      <span className="shrink-0 text-[11px] text-[#667781]">{row.contact_number}</span>
                    </div>
                  ))}
                  {excelRecipients.length > 8 && (
                    <p className="px-3 py-2 text-center text-[10px] text-[#8696a0]">
                      +{excelRecipients.length - 8} more
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </SmsCampaignStepCard>
    </motion.div>
  );
}
