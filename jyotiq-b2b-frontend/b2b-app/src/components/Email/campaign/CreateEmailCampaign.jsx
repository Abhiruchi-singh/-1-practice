import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileSpreadsheet,
  Info,
  Layout,
  Loader2,
  Mail,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  UploadCloud,
  Users,
} from 'lucide-react';
import { useToast } from '../../shared/Toast';
import { Skeleton } from '../../ui/Skeleton';
import { useLanguage } from '../../../i18n';
import { getMetaExampleValueForAttribute } from '../../../utils/templateAttributes';
import marketingService from '../../../services/marketingService';
import emailService, {
  getTemplateId,
  getTemplateName,
  getTemplateSubject,
  getTemplateVariables,
  normalizeEmailTemplateList,
} from '../../../services/emailService';
import { buildVariablesObject, highlightEmailVariables, partitionTemplateVariables, buildRecipientMergeVariables } from '../emailUtils';
import EmailSendMergeFields from '../EmailSendMergeFields';
import EmailCampaignTemplateList from './EmailCampaignTemplateList';
import {
  contactHasEmail,
  downloadEmailCampaignSampleExcel,
  getEmailBulkExcelSpec,
  mapContactToEmailRecipient,
  parseEmailRecipientsFromExcelFile,
} from '../../../utils/emailCampaignExcel';
import {
  contactInitials,
  EmailCampaignFloatingNav,
  EmailCampaignStepCard,
} from './emailCampaignUi';
import EmailCampaignStepper from './EmailCampaignStepper';
import EmailCampaignLivePreview from './EmailCampaignLivePreview';
import EmailCampaignTourHelpButton from '../../../tour/EmailCampaignTourHelpButton.jsx';
import {
  destroyEmailCampaignTour,
  emailCampaignHelpStep,
  emailCampaignTourT,
  startFullEmailCampaignTour,
} from '../../../tour/emailCampaignTour.js';

const STEPS = [
  { id: 1, title: 'What to send', icon: Layout },
  { id: 2, title: 'Who receives it', icon: Users },
  { id: 3, title: 'When to send', icon: Calendar },
  { id: 4, title: 'Try it first', icon: Mail },
  { id: 5, title: 'Review & send', icon: Send },
];

const EMAIL_CAMPAIGN_CONTACTS_PAGE_LIMIT = 50;

const parseContactsPagination = (metadata, pageIndex, pageSize) => {
  const p = metadata?.pagination || {};
  const totalItems = Number(p.totalItems) || 0;
  const currentPage = Number(p.currentPage) || pageIndex;
  const totalPages = totalItems > 0 ? Math.max(1, Math.ceil(totalItems / pageSize)) : 1;
  return { totalItems, currentPage, recordPerPage: pageSize, totalPages };
};

const getVisiblePageNumbers = (currentPage, totalPages, compact = false) => {
  const maxDirect = compact ? 5 : 7;
  if (totalPages <= maxDirect) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = new Set([1, totalPages, currentPage]);
  if (currentPage > 1) pages.add(currentPage - 1);
  if (currentPage < totalPages) pages.add(currentPage + 1);
  if (currentPage <= 3) {
    pages.add(2);
    pages.add(3);
    if (!compact) pages.add(4);
  }
  if (currentPage >= totalPages - 2) {
    pages.add(totalPages - 1);
    pages.add(totalPages - 2);
    if (!compact) pages.add(totalPages - 3);
  }
  const sorted = [...pages].sort((a, b) => a - b);
  const result = [];
  sorted.forEach((page, idx) => {
    if (idx > 0 && page - sorted[idx - 1] > 1) result.push('ellipsis');
    result.push(page);
  });
  return result;
};

const EmailCampaignAudiencePagination = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  loading,
  onPageChange,
}) => {
  if (totalItems === 0) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);
  const isLargePageCount = totalPages > 10;
  const visiblePages = getVisiblePageNumbers(currentPage, totalPages, isLargePageCount);
  const navBtnClass =
    'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#e9edef] bg-white text-[#111b21] transition-colors hover:bg-[#f0f2f5] disabled:opacity-40 disabled:cursor-not-allowed';

  const renderPageButtons = () =>
    visiblePages.map((page, idx) =>
      page === 'ellipsis' ? (
        <span key={`ellipsis-${idx}`} className="shrink-0 select-none px-0.5 text-[11px] text-[#94a3b8]">
          …
        </span>
      ) : (
        <button
          key={page}
          type="button"
          onClick={() => onPageChange(page)}
          disabled={loading}
          aria-label={`Page ${page}`}
          aria-current={page === currentPage ? 'page' : undefined}
          className={`h-7 min-w-[28px] shrink-0 rounded-lg border px-1.5 text-[11px] font-semibold transition-colors disabled:opacity-40 ${
            page === currentPage
              ? 'border-[#1d4ed8] bg-[#1d4ed8] text-white'
              : 'border-[#e9edef] bg-white text-[#111b21] hover:bg-[#f0f2f5]'
          }`}
        >
          {page}
        </button>
      ),
    );

  return (
    <div className="shrink-0 space-y-2 border-t border-[#e9edef] bg-[#f8fafc] px-3 py-2.5 shadow-[0_-4px_12px_rgba(11,20,26,0.04)]">
      <p className="text-center text-[10px] font-medium text-[#667781] sm:text-left sm:text-[11px]">
        Showing{' '}
        <span className="font-semibold text-[#111b21]">
          {startItem}–{endItem}
        </span>{' '}
        of <span className="font-semibold text-[#111b21]">{totalItems}</span> contacts
      </p>
      {isLargePageCount ? (
        <>
          <div className="flex items-center justify-between gap-2 sm:hidden">
            <button
              type="button"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage <= 1 || loading}
              aria-label="Previous page"
              className={navBtnClass}
            >
              <ChevronLeft size={14} />
            </button>
            <span className="text-[11px] font-semibold text-[#111b21]">
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage >= totalPages || loading}
              aria-label="Next page"
              className={navBtnClass}
            >
              <ChevronRight size={14} />
            </button>
          </div>
          <div className="hidden min-w-0 items-center justify-end gap-1 sm:flex">
            <button
              type="button"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage <= 1 || loading}
              aria-label="Previous page"
              className={navBtnClass}
            >
              <ChevronLeft size={14} />
            </button>
            <div className="flex max-w-full items-center gap-1 overflow-x-auto px-0.5 lg:flex-wrap lg:justify-end lg:overflow-visible">
              <span className="shrink-0 px-1 text-[10px] font-semibold text-[#667781] lg:hidden">
                {currentPage}/{totalPages}
              </span>
              {renderPageButtons()}
            </div>
            <button
              type="button"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage >= totalPages || loading}
              aria-label="Next page"
              className={navBtnClass}
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-1 sm:justify-end">
          <button
            type="button"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage <= 1 || loading}
            aria-label="Previous page"
            className={navBtnClass}
          >
            <ChevronLeft size={14} />
          </button>
          <div className="flex max-w-full flex-wrap items-center justify-center gap-1 overflow-x-auto px-0.5">
            {renderPageButtons()}
          </div>
          <button
            type="button"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= totalPages || loading}
            aria-label="Next page"
            className={navBtnClass}
          >
            <ChevronRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
};

const ContactSearchLoadingPanel = ({ query }) => (
  <div className="flex h-full min-h-[220px] flex-col items-center justify-center px-6 py-14 text-center">
    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[#bfdbfe] bg-[#eff6ff]">
      <Loader2 size={22} className="animate-spin text-[#1d4ed8]" />
    </div>
    <p className="text-[12px] font-semibold text-[#111b21]">Searching contacts…</p>
    <p className="mt-1 max-w-[240px] text-[10px] text-[#8696a0]">
      Looking for matches for &ldquo;{query}&rdquo;
    </p>
  </div>
);

const initialCampaignData = () => ({
  name: '',
  templateId: '',
  globalVariableValues: {},
  selectedRecipients: [],
  audienceInputMode: 'audience',
  excelRecipients: [],
  excelFileName: '',
  scheduleType: 'instant',
  startDate: '',
  startTime: '',
  testEmail: '',
  testName: '',
});

export default function CreateEmailCampaign() {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const preselectedId = location.state?.templateId;
  const { setCampaignSubtitle, setStartCampaignTour } = useOutletContext() || {};

  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [contactCurrentPage, setContactCurrentPage] = useState(1);
  const [contactPagination, setContactPagination] = useState({
    totalItems: 0,
    currentPage: 1,
    recordPerPage: EMAIL_CAMPAIGN_CONTACTS_PAGE_LIMIT,
    totalPages: 1,
  });
  const [contactsPageLoading, setContactsPageLoading] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [selectAllPagesLoading, setSelectAllPagesLoading] = useState(false);
  const searchRequestRef = useRef(0);
  const [campaignData, setCampaignData] = useState(initialCampaignData);
  const [searchQuery, setSearchQuery] = useState('');
  const [templateSearch, setTemplateSearch] = useState('');
  const [excelDragOver, setExcelDragOver] = useState(false);
  const [excelParsing, setExcelParsing] = useState(false);
  const excelFileInputRef = useRef(null);

  const ct = useCallback(
    (key, fallback) => {
      const val = t(`email.campaign.${key}`);
      return val && !val.startsWith('email.campaign.') ? val : fallback;
    },
    [t],
  );

  const applyContactsResponse = (contactRes, pageIndex) => {
    const contactsData = contactRes?.data || contactRes?.response?.data || contactRes?.response || [];
    const list = Array.isArray(contactsData) ? contactsData : [];
    setContacts(list.filter(contactHasEmail));
    setContactPagination(
      parseContactsPagination(contactRes?.metadata, pageIndex, EMAIL_CAMPAIGN_CONTACTS_PAGE_LIMIT),
    );
    setContactCurrentPage(pageIndex);
  };

  const fetchContactsPage = async (pageIndex = 1) => {
    const contactRes = await marketingService.getContactsV2(
      pageIndex,
      EMAIL_CAMPAIGN_CONTACTS_PAGE_LIMIT,
      { hasEmail: true },
    );
    applyContactsResponse(contactRes, pageIndex);
  };

  const handleContactPageChange = async (page) => {
    const nextPage = Math.max(1, Math.min(page, contactPagination.totalPages));
    if (nextPage === contactCurrentPage || contactsPageLoading) return;
    try {
      setContactsPageLoading(true);
      await fetchContactsPage(nextPage);
    } catch (error) {
      console.error('Contacts page fetch error:', error);
      toast.error(ct('contactsLoadError', 'Failed to load contacts'));
    } finally {
      setContactsPageLoading(false);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const [templateRes, contactRes] = await Promise.all([
          emailService.listEmailTemplates(),
          marketingService.getContactsV2(1, EMAIL_CAMPAIGN_CONTACTS_PAGE_LIMIT, { hasEmail: true }),
        ]);

        setTemplates(normalizeEmailTemplateList(templateRes));
        applyContactsResponse(contactRes, 1);
      } catch (err) {
        console.error(err);
        toast.error(err?.message || t('email.loadError'));
        setTemplates([]);
        setContacts([]);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [toast, t]);

  useEffect(() => {
    if (preselectedId != null) {
      setCampaignData((prev) => ({ ...prev, templateId: String(preselectedId) }));
    }
  }, [preselectedId]);

  useEffect(() => {
    if (typeof setCampaignSubtitle !== 'function') return undefined;
    const step = STEPS[currentStep - 1];
    setCampaignSubtitle(`Step ${currentStep} of ${STEPS.length} — ${step?.title || ''}`);
    return () => setCampaignSubtitle('');
  }, [currentStep, setCampaignSubtitle]);

  useEffect(() => {
    destroyEmailCampaignTour();
  }, [language]);

  useEffect(() => () => destroyEmailCampaignTour(), []);

  const startTour = useCallback(() => {
    startFullEmailCampaignTour({ setCurrentStep, t, language });
  }, [setCurrentStep, t, language]);

  useEffect(() => {
    if (typeof setStartCampaignTour !== 'function') return undefined;
    // Must wrap in () => — passing startTour directly makes React call it as a state updater.
    setStartCampaignTour(() => startTour);
    return () => setStartCampaignTour(null);
  }, [startTour, setStartCampaignTour]);

  const selectedTemplate = useMemo(
    () => templates.find((tpl) => String(getTemplateId(tpl)) === String(campaignData.templateId)),
    [templates, campaignData.templateId],
  );

  const globalVariableNames = useMemo(
    () => getTemplateVariables(selectedTemplate),
    [selectedTemplate],
  );

  const { contactAutoVariableNames, manualVariableNames } = useMemo(
    () => partitionTemplateVariables(globalVariableNames),
    [globalVariableNames],
  );

  const bulkExcelSpec = useMemo(
    () => getEmailBulkExcelSpec(manualVariableNames),
    [manualVariableNames],
  );

  const recipientsForLaunch = useMemo(() => {
    if (campaignData.audienceInputMode === 'excel') {
      return campaignData.excelRecipients;
    }
    return campaignData.selectedRecipients;
  }, [campaignData.audienceInputMode, campaignData.excelRecipients, campaignData.selectedRecipients]);

  const previewRecipient = useMemo(() => {
    if (currentStep === 4 && campaignData.testEmail.trim()) {
      return {
        email: campaignData.testEmail.trim(),
        name: campaignData.testName.trim() || campaignData.testEmail.trim(),
      };
    }
    const first =
      campaignData.audienceInputMode === 'excel'
        ? campaignData.excelRecipients[0]
        : campaignData.selectedRecipients[0];
    if (first) {
      return { email: first.email, name: first.name };
    }
    return { email: '', name: '' };
  }, [
    currentStep,
    campaignData.testEmail,
    campaignData.testName,
    campaignData.audienceInputMode,
    campaignData.excelRecipients,
    campaignData.selectedRecipients,
  ]);

  useEffect(() => {
    if (!selectedTemplate) return;
    const examples = Array.isArray(selectedTemplate.examples) ? selectedTemplate.examples : [];
    const initial = {};
    manualVariableNames.forEach((name) => {
      const fullIndex = globalVariableNames.indexOf(name);
      const fromExample =
        fullIndex >= 0 &&
        examples[fullIndex] != null &&
        String(examples[fullIndex]).trim()
          ? String(examples[fullIndex]).trim()
          : getMetaExampleValueForAttribute({ attrKey: name });
      initial[name] = fromExample;
    });
    setCampaignData((prev) => ({ ...prev, globalVariableValues: initial }));
  }, [selectedTemplate, globalVariableNames, manualVariableNames]);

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
          setSearchResults(list.filter(contactHasEmail));
        } else {
          setSearchResults([]);
          if (res?.responseMessage) toast.error(res.responseMessage);
        }
      } catch (error) {
        console.error('Contact search error:', error);
        if (requestId === searchRequestRef.current) {
          setSearchResults([]);
          toast.error(ct('searchContactsError', 'Failed to search contacts'));
        }
      } finally {
        if (requestId === searchRequestRef.current) setSearchLoading(false);
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      searchRequestRef.current += 1;
    };
  }, [searchQuery, toast, ct]);

  const isApiSearchActive = searchQuery.trim().length > 0;

  const filteredContacts = useMemo(() => {
    const result = isApiSearchActive ? [...searchResults] : [...contacts];
    return result.filter(contactHasEmail);
  }, [contacts, searchResults, isApiSearchActive]);

  const usesServerContactPagination = !searchQuery.trim();

  const globalVariablesComplete = useMemo(
    () =>
      manualVariableNames.length === 0 ||
      manualVariableNames.every(
        (name) => String(campaignData.globalVariableValues[name] ?? '').trim().length > 0,
      ),
    [manualVariableNames, campaignData.globalVariableValues],
  );

  const toggleRecipient = (contact) => {
    const mapped = mapContactToEmailRecipient(contact);
    if (!mapped) return;
    setCampaignData((prev) => {
      const exists = prev.selectedRecipients.find((r) => r.member_id === mapped.member_id);
      if (exists) {
        return {
          ...prev,
          selectedRecipients: prev.selectedRecipients.filter((r) => r.member_id !== mapped.member_id),
        };
      }
      return { ...prev, selectedRecipients: [...prev.selectedRecipients, mapped] };
    });
  };

  const mergeRecipients = (prevRecipients, additions) => {
    const existingIds = new Set(prevRecipients.map((r) => r.member_id));
    const merged = [...prevRecipients];
    additions.forEach((r) => {
      if (!existingIds.has(r.member_id)) {
        existingIds.add(r.member_id);
        merged.push(r);
      }
    });
    return merged;
  };

  // Selects everything currently rendered — current page in browse mode,
  // or the full result list in search mode. Merges without wiping other selections.
  const handleSelectVisibleContacts = () => {
    const additions = filteredContacts.map(mapContactToEmailRecipient).filter(Boolean);
    if (!additions.length) return;
    setCampaignData((prev) => ({
      ...prev,
      selectedRecipients: mergeRecipients(prev.selectedRecipients, additions),
    }));
  };

  // Selects every email contact across all pages (server-side hasEmail filter).
  const handleSelectAllPages = async () => {
    if (selectAllPagesLoading) return;
    setSelectAllPagesLoading(true);
    try {
      const recipients = [];
      const seen = new Set();
      let pageIndex = 1;
      let totalPages = 1;
      do {
        const res = await marketingService.getContactsV2(
          pageIndex,
          EMAIL_CAMPAIGN_CONTACTS_PAGE_LIMIT,
          { hasEmail: true },
        );
        const raw = res?.data || res?.response?.data || res?.response || [];
        const list = Array.isArray(raw) ? raw : [];
        list.forEach((contact) => {
          const mapped = mapContactToEmailRecipient(contact);
          if (mapped && !seen.has(mapped.member_id)) {
            seen.add(mapped.member_id);
            recipients.push(mapped);
          }
        });
        totalPages = parseContactsPagination(
          res?.metadata,
          pageIndex,
          EMAIL_CAMPAIGN_CONTACTS_PAGE_LIMIT,
        ).totalPages;
        pageIndex += 1;
      } while (pageIndex <= totalPages);

      setCampaignData((prev) => ({ ...prev, selectedRecipients: recipients }));
      toast.success(
        ct('allContactsSelected', `Selected ${recipients.length} contacts`),
      );
    } catch (error) {
      console.error('Select all pages error:', error);
      toast.error(ct('selectAllPagesError', 'Failed to select all contacts'));
    } finally {
      setSelectAllPagesLoading(false);
    }
  };

  const handleDownloadSample = () => {
    if (!campaignData.templateId || !selectedTemplate) {
      toast.warning(ct('selectTemplateFirst', 'Select a template in step 1 before downloading the sample sheet.'));
      return;
    }
    try {
      downloadEmailCampaignSampleExcel({
        templateName: getTemplateName(selectedTemplate),
        variableNames: manualVariableNames,
        contactAutoVariableNames,
      });
      toast.success(ct('sampleDownloaded', 'Sample Excel downloaded.'));
    } catch (err) {
      console.error(err);
      toast.error(ct('sampleDownloadError', 'Could not generate the Excel file.'));
    }
  };

  const handleExcelFile = async (file) => {
    if (!file) return;
    if (!campaignData.templateId) {
      toast.warning(ct('selectTemplateFirst', 'Select a template in step 1 first.'));
      return;
    }
    setExcelParsing(true);
    try {
      const parsed = await parseEmailRecipientsFromExcelFile(file, manualVariableNames);
      if (!parsed.length) {
        toast.error(ct('excelNoRows', 'No valid rows found. Ensure email column is filled.'));
        return;
      }
      setCampaignData((prev) => ({
        ...prev,
        excelRecipients: parsed,
        excelFileName: file.name,
        audienceInputMode: 'excel',
      }));
      toast.success(ct('excelParsed', `Imported ${parsed.length} recipient(s).`));
    } catch (err) {
      console.error(err);
      toast.error(err?.message || ct('excelParseError', 'Could not read the Excel file.'));
    } finally {
      setExcelParsing(false);
    }
  };

  const handleNext = () => {
    if (currentStep === 1) {
      if (!campaignData.templateId) {
        toast.warning(ct('pickTemplate', 'Please select a template first'));
        return;
      }
      if (!globalVariablesComplete) {
        toast.warning(ct('fillGlobalVars', 'Fill in all template merge fields'));
        return;
      }
    }
    if (currentStep === 2) {
      if (campaignData.audienceInputMode === 'audience' && campaignData.selectedRecipients.length === 0) {
        toast.warning(ct('pickAudience', 'Please select at least one contact with email'));
        return;
      }
      if (campaignData.audienceInputMode === 'excel' && campaignData.excelRecipients.length === 0) {
        toast.warning(ct('uploadExcel', 'Upload your Excel file with recipients'));
        return;
      }
    }
    setCurrentStep((s) => Math.min(s + 1, 5));
  };

  const handleBack = () => setCurrentStep((s) => Math.max(s - 1, 1));

  const buildScheduledAt = () => {
    if (!campaignData.startDate || !campaignData.startTime) return null;
    return `${campaignData.startDate}T${campaignData.startTime}:00`;
  };

  const buildApiRecipients = () =>
    recipientsForLaunch.map((recipient) => ({
      email: recipient.email,
      name: recipient.name,
      variables: buildRecipientMergeVariables(
        globalVariableNames,
        campaignData.globalVariableValues,
        recipient,
      ),
    }));

  const handleSendTest = async () => {
    const email = campaignData.testEmail.trim();
    const name = campaignData.testName.trim();
    const templateId = campaignData.templateId ? Number(campaignData.templateId) : null;

    if (!email || !name) {
      toast.error(ct('testRequired', 'Enter test recipient name and email'));
      return;
    }
    if (!templateId) {
      toast.error(ct('pickTemplate', 'Please select a template first'));
      return;
    }

    try {
      setIsTesting(true);
      await emailService.sendEmailWithTemplate({
        templateId,
        toEmail: email,
        toName: name,
        variables: buildRecipientMergeVariables(
          globalVariableNames,
          campaignData.globalVariableValues,
          { email, name },
        ),
      });
      toast.success(ct('testSuccess', 'Test email sent successfully'));
    } catch (err) {
      toast.error(err?.message || ct('testError', 'Failed to send test email'));
    } finally {
      setIsTesting(false);
    }
  };

  const handleLaunch = async () => {
    const name = campaignData.name.trim();
    if (!name) {
      toast.warning(ct('nameRequired', 'Campaign name is required'));
      return;
    }
    if (recipientsForLaunch.length === 0) {
      toast.warning(ct('recipientsRequired', 'Add at least one recipient in step 2'));
      return;
    }

    const templateId = Number(campaignData.templateId);
    if (!templateId) {
      toast.warning(ct('pickTemplate', 'Please select a template'));
      return;
    }

    const isInstant = campaignData.scheduleType === 'instant';
    if (!isInstant && !buildScheduledAt()) {
      toast.warning(ct('scheduleRequired', 'Select date and time for scheduled delivery'));
      return;
    }

    try {
      setIsSubmitting(true);
      await emailService.createEmailCampaign({
        campaignName: name.replace(/\s+/g, '_'),
        templateId,
        scheduleType: isInstant ? 'instant' : 'scheduled',
        scheduledAt: isInstant ? undefined : buildScheduledAt(),
        variables: buildVariablesObject(manualVariableNames, campaignData.globalVariableValues),
        recipients: buildApiRecipients(),
      });
      toast.success(ct('launchSuccess', 'Email campaign created successfully'));
      setTimeout(() => navigate('/dashboard/email/campaigns'), 2000);
    } catch (err) {
      toast.error(err?.message || ct('launchError', 'Failed to create email campaign'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStepReadiness = (stepNum) => {
    const stepMeta = STEPS[stepNum - 1];
    const label = stepMeta ? `Step ${stepNum} — ${stepMeta.title}` : `Step ${stepNum}`;

    switch (stepNum) {
      case 1:
        return {
          ready: !!campaignData.templateId && globalVariablesComplete,
          hint: !campaignData.templateId
            ? ct('hintTemplate', 'Pick an email template')
            : ct('hintGlobalVars', 'Fill all merge fields'),
          label,
        };
      case 2:
        return campaignData.audienceInputMode === 'audience'
          ? {
              ready: campaignData.selectedRecipients.length > 0,
              hint: ct('hintAudience', 'Select contacts with email'),
              label,
            }
          : {
              ready: campaignData.excelRecipients.length > 0,
              hint: ct('hintExcel', 'Upload your recipient spreadsheet'),
              label,
            };
      case 3:
        return campaignData.scheduleType === 'instant'
          ? { ready: true, hint: '', label }
          : {
              ready: !!(campaignData.startDate && campaignData.startTime),
              hint: ct('hintSchedule', 'Choose date and time'),
              label,
            };
      case 4:
        return { ready: true, hint: '', label };
      case 5:
        return {
          ready: !!campaignData.name.trim(),
          hint: ct('hintName', 'Give your campaign a name'),
          label,
        };
      default:
        return { ready: true, hint: '', label };
    }
  };

  const stepReadiness = useMemo(
    () => getStepReadiness(currentStep),
    [currentStep, campaignData, globalVariablesComplete, ct],
  );

  const handleStepClick = (targetStep) => {
    if (targetStep === currentStep) return;
    if (targetStep < currentStep) {
      setCurrentStep(targetStep);
      return;
    }
    for (let s = 1; s < targetStep; s++) {
      const check = getStepReadiness(s);
      if (!check.ready) {
        toast.warning(
          <div className="flex flex-col gap-0.5">
            <span className="text-[12px] font-bold">Complete {check.label} first</span>
            <span className="text-[11px] opacity-80">{check.hint}</span>
          </div>,
          { duration: 3500 },
        );
        setCurrentStep(s);
        return;
      }
    }
    setCurrentStep(targetStep);
  };

  const todayStr = new Date().toISOString().slice(0, 10);
  const isInstant = campaignData.scheduleType === 'instant';

  const handleChooseDifferentTemplate = () => {
    setTemplateSearch('');
    setCampaignData((prev) => ({
      ...prev,
      templateId: '',
      globalVariableValues: {},
      excelRecipients: [],
      excelFileName: '',
    }));
  };

  const handleSelectTemplate = (id) => {
    setTemplateSearch('');
    setCampaignData((prev) => ({
      ...prev,
      templateId: id,
      globalVariableValues: {},
      excelRecipients: [],
      excelFileName: '',
    }));
  };

  const renderStep1 = () => {
    const hasTemplate = !!campaignData.templateId && !!selectedTemplate;
    const hasManualVariables = manualVariableNames.length > 0;
    const hasContactAutoVariables = contactAutoVariableNames.length > 0;
    const showVariableForm = hasTemplate && (hasManualVariables || hasContactAutoVariables);
    const selectedSubject = hasTemplate ? getTemplateSubject(selectedTemplate) : '';

    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
        className="flex h-full flex-col"
        data-tour="ec-template"
      >
        <EmailCampaignStepCard
          stepLabel={ct('stepOf', 'Step 1 of 5')}
          badge={ct('step1Badge', 'What to send')}
          title={
            hasTemplate
              ? getTemplateName(selectedTemplate)
              : ct('step1Title', 'Choose your email template')
          }
          subtitle={
            !hasTemplate
              ? ct('step1Subtitle', 'Pick the template for this campaign')
              : showVariableForm
                ? hasManualVariables
                  ? ct('step1VariablesSubtitle', 'Enter values for each merge field')
                  : ct('step1AutoFillSubtitle', 'Contact fields will be filled automatically in step 2')
                : selectedSubject || ct('step1Selected', 'Template selected')
          }
          icon={Layout}
          className="flex-1"
          noPad
          searchBar={
            !hasTemplate ? (
              <div className="relative">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8696a0]"
                  size={14}
                  aria-hidden
                />
                <input
                  type="text"
                  value={templateSearch}
                  onChange={(e) => setTemplateSearch(e.target.value)}
                  placeholder={ct('searchTemplates', 'Search email templates…')}
                  className="w-full rounded-md border border-[#e9edef] bg-white py-1.5 pl-9 pr-3 text-[12px] text-[#111b21] placeholder:text-[#8696a0] outline-none transition-colors focus:border-[#1d4ed8]"
                />
              </div>
            ) : undefined
          }
          headerRight={
            <div className="flex items-center gap-2">
              <EmailCampaignTourHelpButton
                stepKey={
                  showVariableForm
                    ? emailCampaignHelpStep.VARIABLES
                    : emailCampaignHelpStep.TEMPLATE
                }
                setCurrentStep={setCurrentStep}
              />
              {hasTemplate ? (
                <button
                  type="button"
                  onClick={handleChooseDifferentTemplate}
                  className="flex items-center gap-1.5 rounded-lg border border-[#e9edef] bg-[#f0f2f5] px-3 py-1.5 text-[11px] font-semibold text-[#667781] transition-all hover:bg-[#eff6ff] hover:text-[#1d4ed8]"
                >
                  <RefreshCw size={12} /> {ct('chooseDifferent', 'Choose different')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/email/create')}
                  className="flex items-center gap-1.5 rounded-lg bg-[#1d4ed8] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#1e40af]"
                >
                  <Plus size={14} /> {t('email.navCreate')}
                </button>
              )}
            </div>
          }
        >
          {!hasTemplate ? (
            <EmailCampaignTemplateList
              templates={templates}
              searchQuery={templateSearch}
              onSelect={handleSelectTemplate}
              loading={isLoading}
            />
          ) : showVariableForm ? (
            <div className="space-y-3 p-4 duration-300 animate-in fade-in">
              {selectedSubject && (
                <div className="space-y-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#667781]">
                    {t('email.fieldSubject')}
                  </p>
                  <div className="max-h-28 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#e9edef] bg-[#f7f8fa] p-2.5 text-[11px] leading-relaxed text-[#3b4a54]">
                    {highlightEmailVariables(selectedSubject)}
                  </div>
                </div>
              )}

              <div className="space-y-3 border-t border-[#e9edef] pt-3" data-tour="ec-variables">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles size={14} className="text-[#1d4ed8]" aria-hidden />
                    <span className="text-[11px] font-bold text-[#111b21]">
                      {ct('personalizeBadge', 'Personalize your email')}
                    </span>
                    {hasManualVariables ? (
                      <span className="rounded-full border border-[#bfdbfe] bg-[#dbeafe] px-2 py-0.5 text-[9px] font-semibold text-[#1d4ed8]">
                        {manualVariableNames.length}{' '}
                        {manualVariableNames.length === 1
                          ? ct('personalizeField', 'field')
                          : ct('personalizeFields', 'fields')}
                      </span>
                    ) : null}
                  </div>
                </div>

                {hasContactAutoVariables ? (
                  <div className="flex items-start gap-2 rounded-lg border border-[#86efac] bg-[#dcfce7] p-2.5">
                    <Info size={13} className="mt-0.5 shrink-0 text-[#16a34a]" aria-hidden />
                    <p className="text-[11px] leading-relaxed text-[#15803d]">
                      {ct(
                        'nameVariableAutoFill',
                        'The {{name}} variable in your email will be filled automatically from each contact’s name.',
                      )}
                    </p>
                  </div>
                ) : null}

                {hasManualVariables ? (
                  <>
                    <div className="flex items-start gap-2 rounded-lg border border-[#bfdbfe] bg-[#eff6ff] p-2.5">
                      <Info size={13} className="mt-0.5 shrink-0 text-[#1d4ed8]" aria-hidden />
                      <p className="text-[11px] leading-relaxed text-[#1e40af]">
                        {ct(
                          'personalizeDescription',
                          'These values apply to every email in the campaign. Per-recipient fields can be set in step 2 via Excel.',
                        )}
                      </p>
                    </div>

                    <EmailSendMergeFields
                      variableNames={manualVariableNames}
                      values={campaignData.globalVariableValues}
                      onChange={(name, value) =>
                        setCampaignData((prev) => ({
                          ...prev,
                          globalVariableValues: { ...prev.globalVariableValues, [name]: value },
                        }))
                      }
                      subject={selectedSubject}
                      showSubjectPreview={false}
                    />
                  </>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="space-y-3 p-4 duration-300 animate-in fade-in">
              {selectedSubject && (
                <div className="space-y-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#667781]">
                    {t('email.fieldSubject')}
                  </p>
                  <div className="rounded-lg border border-[#e9edef] bg-[#f7f8fa] p-2.5 text-[12px] font-semibold leading-snug text-[#111b21]">
                    {highlightEmailVariables(selectedSubject)}
                  </div>
                </div>
              )}
              <div className="flex items-center gap-2 rounded-lg border border-[#86efac] bg-[#dcfce7] p-2.5">
                <CheckCircle2 size={13} className="shrink-0 text-[#16a34a]" aria-hidden />
                <p className="text-[11px] font-semibold text-[#15803d]">
                  {ct('noVariablesReady', 'Ready — no personalization needed')}
                </p>
              </div>
            </div>
          )}
        </EmailCampaignStepCard>
      </motion.div>
    );
  };

  const renderStep2 = () => {
    const isContacts = campaignData.audienceInputMode === 'audience';
    const modeToggle = (
      <div className="flex items-center gap-2">
        <EmailCampaignTourHelpButton
          stepKey={emailCampaignHelpStep.MODE_TOGGLE}
          setCurrentStep={setCurrentStep}
        />
        <div
          className="flex items-center gap-1.5 rounded-full border border-[#e9edef] bg-[#f0f2f5] p-1"
          role="tablist"
          data-tour="ec-mode-toggle"
        >
        <button
          type="button"
          role="tab"
          aria-selected={isContacts}
          onClick={() =>
            setCampaignData((prev) => ({
              ...prev,
              audienceInputMode: 'audience',
              excelRecipients: [],
              excelFileName: '',
            }))
          }
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all ${
            isContacts ? 'bg-[#1d4ed8] text-white shadow-sm' : 'text-[#667781] hover:text-[#111b21]'
          }`}
        >
          <Users size={12} /> {ct('selectContacts', 'Select contacts')}
        </button>
        <span className="text-[10px] font-medium text-[#8696a0]">or</span>
        <button
          type="button"
          role="tab"
          aria-selected={!isContacts}
          onClick={() => setCampaignData((prev) => ({ ...prev, audienceInputMode: 'excel' }))}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all ${
            !isContacts ? 'bg-[#1d4ed8] text-white shadow-sm' : 'text-[#667781] hover:text-[#111b21]'
          }`}
        >
          <FileSpreadsheet size={12} /> {ct('uploadExcelTab', 'Upload Excel')}
        </button>
        </div>
      </div>
    );

    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex h-full flex-col"
        data-tour="ec-contacts"
      >
        <EmailCampaignStepCard
          stepLabel={ct('stepOf2', 'Step 2 of 5')}
          badge={ct('step2Badge', 'Who receives it')}
          title={isContacts ? ct('step2TitleContacts', 'Choose your audience') : ct('step2TitleExcel', 'Upload audience list')}
          subtitle={
            isContacts
              ? `${campaignData.selectedRecipients.length} ${ct('selected', 'selected')}`
              : campaignData.excelFileName || ct('step2ExcelHint', 'Spreadsheet with email addresses')
          }
          icon={isContacts ? Users : FileSpreadsheet}
          className="flex-1 min-h-0"
          scrollBody={!isContacts}
          headerRight={
            <div className="flex items-center gap-2">
              <EmailCampaignTourHelpButton
                stepKey={emailCampaignHelpStep.CONTACTS}
                setCurrentStep={setCurrentStep}
              />
              {modeToggle}
            </div>
          }
          searchBar={
            isContacts ? (
              <div className="relative" data-tour="ec-search-bar">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8696a0]" size={14} />
                <input
                  type="text"
                  placeholder={ct('searchContacts', 'Search name or email…')}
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
          noPad
          footer={
            isContacts && usesServerContactPagination ? (
              <EmailCampaignAudiencePagination
                currentPage={contactCurrentPage}
                totalPages={contactPagination.totalPages}
                totalItems={contactPagination.totalItems}
                pageSize={EMAIL_CAMPAIGN_CONTACTS_PAGE_LIMIT}
                loading={contactsPageLoading}
                onPageChange={handleContactPageChange}
              />
            ) : isContacts && isApiSearchActive && !searchLoading && filteredContacts.length > 0 ? (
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
          {isContacts ? (
            <>
              <div className="flex shrink-0 items-center justify-between border-b border-[#e9edef] bg-[#f7f8fa] px-4 py-2">
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-semibold text-[#111b21]">
                    {campaignData.selectedRecipients.length}{' '}
                    <span className="font-normal text-[#667781]">{ct('selected', 'selected')}</span>
                  </span>
                  {isApiSearchActive ? (
                    <button
                      type="button"
                      onClick={handleSelectVisibleContacts}
                      className="text-[10px] font-semibold text-[#1e40af] hover:underline"
                    >
                      {ct('selectAll', 'Select all')}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={handleSelectVisibleContacts}
                        disabled={selectAllPagesLoading}
                        className="text-[10px] font-semibold text-[#1e40af] hover:underline disabled:opacity-50"
                      >
                        {ct('selectThisPage', 'Select this page')}
                      </button>
                      <button
                        type="button"
                        onClick={handleSelectAllPages}
                        disabled={selectAllPagesLoading}
                        className="flex items-center gap-1 text-[10px] font-semibold text-[#1e40af] hover:underline disabled:opacity-50"
                      >
                        {selectAllPagesLoading && <Loader2 size={10} className="animate-spin" />}
                        {ct('selectAllPages', 'Select all')} ({contactPagination.totalItems})
                      </button>
                    </>
                  )}
                  {campaignData.selectedRecipients.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCampaignData((prev) => ({ ...prev, selectedRecipients: [] }))}
                      className="text-[10px] font-semibold text-[#e53935] hover:underline"
                    >
                      {ct('clear', 'Clear')}
                    </button>
                  )}
                </div>
                <p className="text-[10px] text-[#8696a0]">{ct('emailOnlyNote', 'Only contacts with email')}</p>
              </div>
              <div className="relative min-h-0 flex-1 overflow-y-auto">
                {contactsPageLoading && !searchLoading && (
                  <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/70 backdrop-blur-[1px]">
                    <Loader2 size={22} className="animate-spin text-[#1d4ed8]" />
                  </div>
                )}
                {isApiSearchActive && searchLoading ? (
                  <ContactSearchLoadingPanel query={searchQuery.trim()} />
                ) : filteredContacts.length > 0 ? (
                  <div className="divide-y divide-[#e9edef]/60">
                    {filteredContacts.map((c) => {
                      const mapped = mapContactToEmailRecipient(c);
                      const isChecked = !!campaignData.selectedRecipients.find(
                        (r) => r.member_id === mapped?.member_id,
                      );
                      return (
                        <div
                          key={c.id || c.member_id || mapped?.email}
                          onClick={() => toggleRecipient(c)}
                          className={`flex cursor-pointer items-center gap-3 px-4 py-2.5 transition-colors ${
                            isChecked ? 'bg-[#eff6ff]' : 'hover:bg-[#f0f2f5]'
                          }`}
                        >
                          <div
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 transition-all ${
                              isChecked ? 'border-[#1d4ed8] bg-[#1d4ed8]' : 'border-[#e9edef] bg-white'
                            }`}
                          >
                            {isChecked && <Check size={10} className="text-white" strokeWidth={3} />}
                          </div>
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#93c5fd] bg-[#dbeafe] text-[9px] font-semibold text-[#1e40af]">
                            {contactInitials(c.contact_name || c.fullName || c.name)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[12px] font-semibold text-[#111b21]">
                              {c.contact_name || c.fullName || c.name}
                            </p>
                            <p className="truncate text-[10px] text-[#8696a0]">
                              {c.contact_email || c.email}
                            </p>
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
                        ? ct('noSearchResults', 'No contacts with email found')
                        : ct('noContacts', 'No contacts with email found')}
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
                    {ct('downloadSample', '1. Download sample spreadsheet')}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#667781]">
                    {ct(
                      'downloadSampleHint',
                      contactAutoVariableNames.length > 0
                        ? 'Email column only — contact fields like {{name}} are filled automatically'
                        : 'Columns for email and template variables',
                    )}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {bulkExcelSpec.columns.map((col) => (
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
                  onClick={handleDownloadSample}
                  disabled={!campaignData.templateId}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[#1d4ed8] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1e40af] disabled:opacity-40"
                >
                  <Download size={13} /> {ct('download', 'Download')}
                </button>
              </div>

              <input
                ref={excelFileInputRef}
                type="file"
                accept=".xlsx,.xls"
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
                        disabled={!campaignData.templateId}
                        className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-[#1d4ed8] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1e40af] disabled:opacity-40"
                      >
                        <FileSpreadsheet size={13} /> {ct('browse', 'Browse files')}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {campaignData.excelFileName && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#93c5fd] bg-[#dbeafe] p-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <CheckCircle2 size={15} className="shrink-0 text-[#1e40af]" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#1e40af]">
                        {ct('imported', 'Imported')}
                      </p>
                      <p className="truncate text-[11px] font-semibold text-[#111b21]">
                        {campaignData.excelFileName} · {campaignData.excelRecipients.length}{' '}
                        {ct('recipients', 'recipients')}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setCampaignData((prev) => ({
                        ...prev,
                        excelRecipients: [],
                        excelFileName: '',
                      }))
                    }
                    className="shrink-0 rounded-md border border-[#e9edef] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#667781] hover:text-[#e53935]"
                  >
                    {ct('remove', 'Remove')}
                  </button>
                </div>
              )}
            </div>
          )}
        </EmailCampaignStepCard>
      </motion.div>
    );
  };

  const renderStep3 = () => (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="flex h-full flex-col"
      data-tour="ec-schedule"
    >
      <EmailCampaignStepCard
        stepLabel={ct('stepOf3', 'Step 3 of 5')}
        badge={ct('step3Badge', 'When to send')}
        title={ct('step3Title', 'Choose delivery time')}
        subtitle={
          isInstant
            ? ct('step3Instant', 'Emails will be sent right away')
            : ct('step3Scheduled', 'Pick date and time for delivery')
        }
        icon={Calendar}
        className="flex-1"
        headerRight={
          <EmailCampaignTourHelpButton
            stepKey={emailCampaignHelpStep.SCHEDULE}
            setCurrentStep={setCurrentStep}
          />
        }
      >
        <div className="grid grid-cols-2 gap-3" data-tour="ec-schedule-options">
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setCampaignData((prev) => ({
                ...prev,
                scheduleType: 'instant',
                startDate: now.toISOString().slice(0, 10),
                startTime: now.toTimeString().slice(0, 5),
              }));
            }}
            className={`relative rounded-xl border-2 p-4 text-left transition-all ${
              isInstant ? 'border-[#1d4ed8] bg-[#eff6ff] shadow-sm' : 'border-[#e9edef] bg-white hover:border-[#93c5fd]'
            }`}
          >
            <div
              className={`mb-3 flex h-9 w-9 items-center justify-center rounded-lg ${
                isInstant ? 'bg-[#1d4ed8] text-white' : 'bg-[#f0f2f5] text-[#8696a0]'
              }`}
            >
              <Send size={16} />
            </div>
            <p className={`text-[13px] font-bold ${isInstant ? 'text-[#1d4ed8]' : 'text-[#111b21]'}`}>
              {ct('sendNow', 'Send now')}
            </p>
            <p className="mt-0.5 text-[11px] text-[#667781]">
              {ct('sendNowHint', 'Deliver immediately after launch')}
            </p>
            {isInstant && (
              <div className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-[#1d4ed8] text-white">
                <Check size={12} strokeWidth={3} />
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              setCampaignData((prev) => ({
                ...prev,
                scheduleType: 'scheduled',
                startDate: prev.startDate || todayStr,
                startTime: prev.startTime || '09:00',
              }))
            }
            className={`relative rounded-xl border-2 p-4 text-left transition-all ${
              !isInstant
                ? 'border-[#1d4ed8] bg-[#eff6ff] shadow-sm'
                : 'border-[#e9edef] bg-white hover:border-[#93c5fd]'
            }`}
          >
            <div
              className={`mb-3 flex h-9 w-9 items-center justify-center rounded-lg ${
                !isInstant ? 'bg-[#1d4ed8] text-white' : 'bg-[#f0f2f5] text-[#8696a0]'
              }`}
            >
              <Clock size={16} />
            </div>
            <p className={`text-[13px] font-bold ${!isInstant ? 'text-[#1d4ed8]' : 'text-[#111b21]'}`}>
              {ct('scheduleLater', 'Schedule for later')}
            </p>
            <p className="mt-0.5 text-[11px] text-[#667781]">
              {ct('scheduleLaterHint', 'Choose exact date and time')}
            </p>
            {!isInstant && (
              <div className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-[#1d4ed8] text-white">
                <Check size={12} strokeWidth={3} />
              </div>
            )}
          </button>
        </div>

        {!isInstant && (
          <div className="mt-4 space-y-3 rounded-xl border border-[#e9edef] bg-[#f7f8fa] p-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-semibold uppercase tracking-wider text-[#667781]">
                  {ct('date', 'Date')}
                </label>
                <input
                  type="date"
                  min={todayStr}
                  value={campaignData.startDate}
                  onChange={(e) =>
                    setCampaignData((prev) => ({ ...prev, startDate: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-[#e9edef] bg-white p-2.5 text-[12px] font-semibold text-[#111b21] outline-none focus:border-[#1d4ed8]"
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold uppercase tracking-wider text-[#667781]">
                  {ct('time', 'Time')}
                </label>
                <input
                  type="time"
                  value={campaignData.startTime}
                  onChange={(e) =>
                    setCampaignData((prev) => ({ ...prev, startTime: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-[#e9edef] bg-white p-2.5 text-[12px] font-semibold text-[#111b21] outline-none focus:border-[#1d4ed8]"
                />
              </div>
            </div>
            {campaignData.startDate && campaignData.startTime && (
              <p className="text-[11px] font-semibold text-[#1e40af]">
                {ct('scheduledFor', 'Scheduled for')}{' '}
                {new Date(`${campaignData.startDate}T${campaignData.startTime}`).toLocaleString()}
              </p>
            )}
          </div>
        )}
      </EmailCampaignStepCard>
    </motion.div>
  );

  const renderStep4 = () => (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="flex h-full flex-col"
      data-tour="ec-testing"
    >
      <EmailCampaignStepCard
        stepLabel={ct('stepOf4', 'Step 4 of 5')}
        badge={ct('step4Badge', 'Try it first')}
        title={ct('step4Title', 'Send a test email')}
        subtitle={ct('step4Subtitle', 'Optional — verify template and merge fields')}
        icon={Mail}
        className="flex-1"
        headerRight={
          <EmailCampaignTourHelpButton
            stepKey={emailCampaignHelpStep.TESTING}
            setCurrentStep={setCurrentStep}
          />
        }
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl border border-[#bfdbfe] bg-[#eff6ff] p-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1d4ed8] text-white">
              <Mail size={18} />
            </div>
            <p className="text-[11px] text-[#3b82f6]">
              {ct('testExplainer', 'Uses the same send API as single-email test before you launch the campaign.')}
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-[10px] font-semibold uppercase tracking-wider text-[#667781]">
                {t('email.fieldToName')}
              </label>
              <input
                type="text"
                value={campaignData.testName}
                onChange={(e) =>
                  setCampaignData((prev) => ({ ...prev, testName: e.target.value }))
                }
                placeholder={t('email.placeholderToName')}
                className="mt-1 w-full rounded-lg border border-[#e9edef] bg-white px-3 py-2.5 text-[12px] outline-none focus:border-[#1d4ed8]"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold uppercase tracking-wider text-[#667781]">
                {t('email.fieldToEmail')}
              </label>
              <input
                type="email"
                value={campaignData.testEmail}
                onChange={(e) =>
                  setCampaignData((prev) => ({ ...prev, testEmail: e.target.value }))
                }
                placeholder={t('email.placeholderToEmail')}
                className="mt-1 w-full rounded-lg border border-[#e9edef] bg-white px-3 py-2.5 text-[12px] outline-none focus:border-[#1d4ed8]"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={handleSendTest}
            disabled={isTesting || !campaignData.testEmail.trim()}
            className="flex items-center gap-1.5 rounded-lg bg-[#1d4ed8] px-4 py-2.5 text-[11px] font-semibold text-white hover:bg-[#1e40af] disabled:opacity-40"
          >
            {isTesting ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
            {isTesting ? ct('sendingTest', 'Sending…') : ct('sendTest', 'Send test')}
          </button>
          <div className="flex items-center gap-2 rounded-lg border border-[#e9edef] bg-[#f7f8fa] p-2.5">
            <Info size={12} className="shrink-0 text-[#8696a0]" />
            <p className="text-[11px] text-[#667781]">{ct('testOptional', 'This step is optional.')}</p>
          </div>
        </div>
      </EmailCampaignStepCard>
    </motion.div>
  );

  const renderStep5 = () => (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="flex h-full flex-col"
      data-tour="ec-launch"
    >
      <EmailCampaignStepCard
        stepLabel={ct('stepOf5', 'Step 5 of 5')}
        badge={ct('step5Badge', 'Review & send')}
        title={ct('step5Title', "You're almost done")}
        subtitle={ct('step5Subtitle', 'Name your campaign and launch')}
        icon={Send}
        className="flex-1"
        headerRight={
          <EmailCampaignTourHelpButton
            stepKey={emailCampaignHelpStep.LAUNCH}
            setCurrentStep={setCurrentStep}
          />
        }
      >
        <div className="space-y-4">
          <div>
            <label className="text-[11px] font-semibold text-[#111b21]">
              {ct('campaignName', 'Campaign name')}
            </label>
            <input
              type="text"
              value={campaignData.name}
              onChange={(e) => setCampaignData((prev) => ({ ...prev, name: e.target.value }))}
              placeholder={ct('campaignNamePlaceholder', 'e.g. May_Newsletter')}
              className="mt-1 w-full rounded-lg border border-[#e9edef] bg-white px-3 py-2.5 text-[12px] outline-none focus:border-[#1d4ed8]"
            />
          </div>
          <div className="overflow-hidden rounded-lg border border-[#e9edef] divide-y divide-[#f0f2f5]">
            <div className="flex items-center justify-between bg-white px-3 py-2">
              <span className="text-[11px] text-[#667781]">{ct('summaryTemplate', 'Template')}</span>
              <span className="max-w-[180px] truncate text-[11px] font-semibold text-[#111b21]">
                {getTemplateName(selectedTemplate) || '—'}
              </span>
            </div>
            <div className="flex items-center justify-between bg-white px-3 py-2">
              <span className="text-[11px] text-[#667781]">{ct('summaryRecipients', 'Recipients')}</span>
              <span className="text-[11px] font-semibold text-[#111b21]">
                {recipientsForLaunch.length}
              </span>
            </div>
            <div className="flex items-center justify-between bg-white px-3 py-2">
              <span className="text-[11px] text-[#667781]">{ct('summaryDelivery', 'Delivery')}</span>
              <span className="text-[11px] font-semibold text-[#111b21]">
                {isInstant
                  ? ct('sendNow', 'Send now')
                  : buildScheduledAt()
                    ? new Date(buildScheduledAt()).toLocaleString()
                    : '—'}
              </span>
            </div>
          </div>
        </div>
      </EmailCampaignStepCard>
    </motion.div>
  );

  const renderLoadingSkeleton = () => (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-[0_1px_3px_rgba(11,20,26,0.08)]">
      <div className="border-b border-[#e9edef] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-8 w-8" rounded="md" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-24" rounded="sm" />
            <Skeleton className="h-4 w-40" rounded="sm" />
          </div>
        </div>
      </div>
      <div className="border-b border-[#e9edef] bg-[#f7f8fa] px-4 py-2.5">
        <Skeleton className="h-8 w-full" rounded="md" />
      </div>
      <div className="flex-1 divide-y divide-[#f0f2f5]">
        {[88, 72, 96, 64].map((w, i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-3">
            <Skeleton className="h-8 w-8 shrink-0" rounded="md" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3" rounded="sm" style={{ width: `${w}%` }} />
              <Skeleton className="h-2.5 w-[55%]" rounded="sm" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="flex h-full min-h-0 w-full overflow-hidden">
      {/* Form column — matches WhatsApp CreateCampaign */}
      <div className="relative flex flex-1 flex-col overflow-hidden">
        <EmailCampaignStepper
          steps={STEPS}
          currentStep={currentStep}
          onStepClick={handleStepClick}
          setCurrentStep={setCurrentStep}
          isStepDone={(id) => getStepReadiness(id).ready}
        />

        <div
          className={`min-h-0 flex-1 p-4 pb-24 custom-scrollbar ${
            currentStep === 2 && campaignData.audienceInputMode === 'audience'
              ? 'flex flex-col overflow-hidden'
              : 'overflow-y-auto'
          }`}
        >
          {isLoading ? (
            renderLoadingSkeleton()
          ) : (
            <AnimatePresence mode="wait">
              <div
                key={currentStep}
                className={
                  currentStep === 2 && campaignData.audienceInputMode === 'audience'
                    ? 'flex h-full min-h-0 flex-col'
                    : 'flex h-full min-h-[min(100%,520px)] flex-col'
                }
              >
                {currentStep === 1 && renderStep1()}
                {currentStep === 2 && renderStep2()}
                {currentStep === 3 && renderStep3()}
                {currentStep === 4 && renderStep4()}
                {currentStep === 5 && renderStep5()}
              </div>
            </AnimatePresence>
          )}
        </div>

        {!isLoading && (
          <EmailCampaignFloatingNav
            currentStep={currentStep}
            steps={STEPS}
            onBack={handleBack}
            onNext={handleNext}
            onLaunch={handleLaunch}
            onShowTip={startTour}
            isSubmitting={isSubmitting}
            launchDisabled={isSubmitting}
            stepReady={stepReadiness.ready}
            stepHint={stepReadiness.hint}
            continueLabel={`${ct('continue', 'Continue')} ${STEPS.find(s => s.id === currentStep + 1) ? `to ${STEPS.find(s => s.id === currentStep + 1).title}` : ''}`}
            launchLabel={ct('launch', 'Launch campaign')}
            launchingLabel={ct('launching', 'Launching…')}
            tipLabel={emailCampaignTourT(t, 'floatingTip', language)}
          />
        )}
      </div>

      {/* Live preview rail — matches WhatsApp right column */}
      <EmailCampaignLivePreview
        template={selectedTemplate}
        globalVariableNames={globalVariableNames}
        globalVariableValues={campaignData.globalVariableValues}
        toEmail={previewRecipient.email}
        toName={previewRecipient.name}
        setCurrentStep={setCurrentStep}
      />
    </div>
  );
}
