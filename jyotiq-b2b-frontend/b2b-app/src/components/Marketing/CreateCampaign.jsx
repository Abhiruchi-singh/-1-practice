import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ChevronRight, 
  ChevronLeft, 
  Plus, 
  Search, 
  Users, 
  Calendar, 
  Send, 
  CheckCircle2, 
  Smartphone,
  Filter,
  UserPlus,
  Trash2,
  List,
  Clock,
  Layout,
  MessageSquare,
  Moon,
  AlertCircle,
  AlertTriangle,
  Wifi,
  Battery,
  Info,
  Loader2,
  Globe,
  Tag,
  Check,
  X,
  Image as ImageIcon,
  PlayCircle,
  FileText,
  FileSpreadsheet,
  Download,
  UploadCloud,
  Sparkles,
  CircleHelp,
  RefreshCw,
  Eye,
  Megaphone,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import marketingService, { getUserIdFromToken } from '../../services/marketingService';
import {
  parseTemplateComponents,
  parseTemplatesApiResponse,
  getBulkExcelSpec,
  getTemplateBodyVariables,
  getTemplateHeaderTextVariables,
  getTemplateBodyDisplayText,
  getTemplateButtonUrlVariables,
  buildExecuteTemplateParams,
} from '../../utils/whatsappTemplateVariables';
import {
  fileToDataUrl,
  uploadB2bFileDataUrl,
  uploadExcelDataUrl,
  isB2bUploadSuccess,
  getB2bUploadMessage,
  getB2bUploadedUrl,
  fetchTenantMedia,
  isTenantMediaSuccess,
  parseTenantMediaItems,
  getTenantMediaItemUrl,
  getTenantMediaPagination,
} from '../../services/b2bUploadService';
import { useToast } from '../shared/Toast';
import { Skeleton } from '../ui/Skeleton';
import Modal from '../ui/Modal';
import PageWrapper, { ActionBtn } from '../Layout/PageWrapper';
import { useLanguage } from '../../i18n';
import {
  useCreateCampaignTourAutostart,
  startFullCreateCampaignTour,
  createCampaignHelpStep,
  destroyCreateCampaignTour,
  highlightCreateCampaignHelp,
  campaignTourT,
} from '../../tour/index.js';
// import CampaignBillingPreview from './CampaignBillingPreview.jsx';
import WhatsAppTemplateMessagePreview from './WhatsAppTemplateMessagePreview.jsx';
import { isConsentTemplate } from './templateComplianceUtils';
import CampaignAudienceFocusMode from './CampaignAudienceFocusMode.jsx';
import {
  CampaignAudiencePagination,
  CampaignAudienceFullScreenCta,
  CampaignContactPickerList,
} from './campaignAudiencePickerUi.jsx';
import {
  AUDIENCE_MODE,
  applyClientContactFilters,
  buildAudienceContactsV2Filters,
  buildContactIdentityKeySet,
  buildSelectedContactKeySet,
  collectCampaignNumericIds,
  DEFAULT_AUDIENCE_FILTERS,
  filterContactsExcludingKeys,
  getAudienceModeSummary,
  getCampaignDisplayName,
  getContactOptInState,
  hasActiveAudienceFilters,
  isContactEligibleForConsentMode,
  isFilteredAudiencePreviousCampaign,
  MEMBERSHIP_CAMPAIGN_ACTION,
  normalizeAudienceFiltersInput,
  parseAudienceTagsApiResponse,
  parseCampaignsApiList,
  parseContactTagsForFilter,
  scopeSearchResultsToAudienceFilters,
  sortCampaignsByDateDesc,
  splitContactsByMembership,
} from './campaignAudienceUtils.js';
import {
  COUNTRY_CODES,
  DEFAULT_COUNTRY_CODE,
  buildCampaignMember,
  formatCampaignMemberMobile,
  normalizePhoneE164,
  resolveContactCountryCode,
  resolveContactDisplayName,
  resolveContactMemberId,
  sanitizeDigits,
} from '../../constants/countryCodes';
import {
  formatQuietTime,
  isWithinQuietHours,
  normalizeMessagingSettings,
  parseCapExclusionCount,
  getMetaMessagingLimit,
} from './messagingSettingsUtils';

/** Present Meta-style codes (e.g. marketing, en_us) in readable mixed case for UI only. */
const humanizeLabel = (raw) => {
  if (raw === null || raw === undefined) return '';
  const s = String(raw).trim();
  if (!s) return '';
  return s
    .split(/[_\s]+/g)
    .filter(Boolean)
    .map((token) => token.charAt(0).toUpperCase() + token.slice(1).toLowerCase())
    .join(' ');
};

const formatLanguageLabel = (raw) => {
  if (raw === null || raw === undefined) return '';
  const s = String(raw).trim();
  if (!s) return '';
  if (s.includes('_')) {
    const [a, b, ...rest] = s.split('_');
    const tail = [b, ...rest].filter(Boolean).join('_');
    if (a && tail && a.length === 2 && tail.length === 2) {
      return `${a.toLowerCase()}-${tail.toLowerCase()}`;
    }
  }
  return humanizeLabel(s);
};

const safeTemplateFilenamePart = (raw) => {
  const s = String(raw || 'template')
    .trim()
    .replace(/[<>:"/\\|?*]/g, '')
    .replace(/[\n\r\t]/g, '')
    .replace(/\s+/g, '_');
  return (s || 'template').slice(0, 80);
};

const TEMPLATE_KIND_META = {
  IMAGE: {
    icon: ImageIcon,
    labelKey: 'templateImage',
    boxClass: 'bg-[#eff6ff] text-[#1d4ed8] border-[#bfdbfe]',
  },
  VIDEO: {
    icon: PlayCircle,
    labelKey: 'templateVideo',
    boxClass: 'bg-[#f5f3ff] text-[#7c3aed] border-[#ddd6fe]',
  },
  DOCUMENT: {
    icon: FileText,
    labelKey: 'templateDocument',
    boxClass: 'bg-[#f8fafc] text-[#475569] border-[#e2e8f0]',
  },
  TEXT: {
    icon: MessageSquare,
    labelKey: 'templateText',
    boxClass: 'bg-[#f0fdf4] text-[#16a34a] border-[#bbf7d0]',
  },
};

const getTemplateListRowMeta = (template, translate) => {
  const components = parseTemplateComponents(template);
  const headerComp = components.find((c) => c.type === 'HEADER');
  const buttons = components.find((c) => c.type === 'BUTTONS')?.buttons || [];
  const replyButtonCount = buttons.filter(
    (btn) => String(btn?.type || 'QUICK_REPLY').toUpperCase() === 'QUICK_REPLY',
  ).length;

  let kind = 'TEXT';
  if (headerComp?.format) {
    const format = String(headerComp.format).toUpperCase();
    if (['IMAGE', 'VIDEO', 'DOCUMENT'].includes(format)) kind = format;
  }

  const meta = TEMPLATE_KIND_META[kind];
  return {
    ...meta,
    label: typeof translate === 'function' ? translate(meta.labelKey) : meta.labelKey,
    replyButtonCount,
  };
};

const VIDEO_MAX_BYTES = 16 * 1024 * 1024;

function isMp4VideoFile(file) {
  if (!file) return false;
  const name = String(file.name || '').toLowerCase().trim();
  if (!name.endsWith('.mp4') || name.length < 5) return false;
  const mime = String(file.type || '').toLowerCase();
  if (!mime) return true;
  return mime === 'video/mp4' || mime.startsWith('video/mp4;');
}

function isVideoDataUrl(dataUrl) {
  return /^data:video\/mp4(?:;|$)/i.test(String(dataUrl || ''));
}

/** If /upload returns a known recipients shape, map into campaign `selectedContacts`. */
const tryMapUploadResponseToContacts = (apiData) => {
  const d = apiData?.data;
  if (!d) return null;
  const raw =
    (Array.isArray(d) && d) ||
    (Array.isArray(d.members) && d.members) ||
    (Array.isArray(d.contacts) && d.contacts) ||
    (Array.isArray(d.recipients) && d.recipients) ||
    (Array.isArray(d.rows) && d.rows) ||
    null;
  if (!raw) return null;
  const mapped = raw
    .map((row) => {
      if (!row || typeof row !== 'object') return null;
      const member = buildCampaignMember(row);
      if (!member.contact_number && !member.member_id) return null;
      return member;
    })
    .filter(Boolean);
  return mapped.length ? mapped : null;
};

const CAMPAIGN_CONTACTS_PAGE_LIMIT = 500;
/** Filtered Audience (v2 getContacts) — matches API contract examples. */
const FILTERED_AUDIENCE_PAGE_LIMIT = 50;

const parseContactsPagination = (metadata, pageIndex, pageSize) => {
  const p = metadata?.pagination || {};
  const totalItems = Number(p.totalItems) || 0;
  const currentPage = Number(p.currentPage) || pageIndex;
  const totalPages = totalItems > 0 ? Math.max(1, Math.ceil(totalItems / pageSize)) : 1;
  return { totalItems, currentPage, recordPerPage: pageSize, totalPages };
};

const normalizeContactApiRow = (row) => {
  const member = buildCampaignMember(row);
  const contactId = resolveContactMemberId(row) ?? member.member_id;
  const displayName = resolveContactDisplayName(row);

  return {
    ...row,
    id: contactId,
    member_id: contactId,
    contact_id: contactId,
    contact_name: displayName,
    contactName: displayName,
    name: displayName,
    contact_number: member.contact_number,
    country_code: member.country_code,
    mobile: row.mobile ?? member.contact_number,
    contact_email: row.contact_email || row.contactEmail || row.email || '',
    gender: row.gender || '',
    city: row.city ?? row.contact_city ?? '',
    state: row.state ?? row.contact_state ?? '',
    tags: parseContactTagsForFilter(row.tags),
    age: row.age != null && row.age !== '' ? row.age : null,
    date_of_birth: row.date_of_birth ?? row.dateOfBirth ?? '',
    language: row.language ?? '',
    income_range: row.income_range ?? row.incomeRange ?? '',
    channel: row.channel ?? '',
    domain: row.domain ?? '',
    device: row.device ?? '',
    product: row.product ?? '',
    opt_in: row.opt_in ?? row.optIn,
    source: row.source ?? '',
    lead_score: row.lead_score ?? row.leadScore ?? '',
    lifecycle_stage: row.lifecycle_stage ?? row.lifecycleStage ?? '',
    label: row.label ?? '',
    assigned_user: row.assigned_user ?? row.assignedUser ?? '',
    assigned_user_name: row.assigned_user_name ?? row.assignedUserName ?? '',
    last_campaign: row.last_campaign ?? row.lastCampaign ?? '',
    included_in_previous_campaign:
      row.included_in_previous_campaign ?? row.includedInPreviousCampaign ?? '',
  };
};

/** Exclude-list rows use `id` for the exclude record; `contact_id` is the actual contact. */
const normalizeExcludedContactApiRow = (row) => {
  const contactRow = {
    ...row,
    id: row.contact_id,
    member_id: row.contact_id,
    contact_id: row.contact_id,
  };
  const member = buildCampaignMember(contactRow);
  const contactExcludeId = String(row.id ?? row.contactExcludeId ?? row.contact_exclude_id ?? '').trim();
  return {
    ...row,
    contactExcludeId,
    id: member.member_id,
    member_id: member.member_id,
    contact_id: row.contact_id ?? member.member_id,
    contact_name: member.name,
    name: member.name,
    contact_number: member.contact_number,
    country_code: member.country_code,
    mobile: row.mobile ?? member.contact_number,
    last_campaign: row.last_campaign ?? row.lastCampaign ?? '',
    included_in_previous_campaign:
      row.included_in_previous_campaign ?? row.includedInPreviousCampaign ?? '',
  };
};

/** Only-send-to list rows use `id` for the include record; `contact_id` is the actual contact. */
const normalizeIncludedContactApiRow = (row) => {
  const contactRow = {
    ...row,
    id: row.contact_id,
    member_id: row.contact_id,
    contact_id: row.contact_id,
  };
  const member = buildCampaignMember(contactRow);
  const contactIncludeId = String(row.id ?? row.contactIncludeId ?? row.contact_include_id ?? '').trim();
  return {
    ...row,
    contactIncludeId,
    id: member.member_id,
    member_id: member.member_id,
    contact_id: row.contact_id ?? member.member_id,
    contact_name: member.name,
    name: member.name,
    contact_number: member.contact_number,
    country_code: member.country_code,
    mobile: row.mobile ?? member.contact_number,
    last_campaign: row.last_campaign ?? row.lastCampaign ?? '',
    included_in_previous_campaign:
      row.included_in_previous_campaign ?? row.includedInPreviousCampaign ?? '',
  };
};

const getContactIdentityKeys = (contact) => {
  const member = buildCampaignMember(contact);
  const id = String(contact?.contact_id ?? contact?.id ?? contact?.member_id ?? '').trim();
  const phone = String(member.contact_number || member.mobile || '').trim();
  const keys = [];
  if (id) keys.push(`id:${id}`);
  if (phone) keys.push(`phone:${phone}`);
  return keys;
};

const contactIdentityKeySet = (contact) => new Set(getContactIdentityKeys(contact));

/** Fill previous-campaign fields from the broader contact pool when list APIs omit them. */
const enrichContactsWithCampaignHistory = (rows, pool) => {
  const source = Array.isArray(rows) ? rows : [];
  const lookupPool = Array.isArray(pool) ? pool : [];
  if (source.length === 0 || lookupPool.length === 0) return source;

  const byKey = new Map();
  lookupPool.forEach((contact) => {
    getContactIdentityKeys(contact).forEach((key) => {
      if (!byKey.has(key)) byKey.set(key, contact);
    });
  });

  return source.map((row) => {
    const hasCampaign = Boolean(String(row?.last_campaign ?? row?.lastCampaign ?? '').trim());
    const hasInclusion = Boolean(String(
      row?.included_in_previous_campaign ?? row?.includedInPreviousCampaign ?? '',
    ).trim());
    if (hasCampaign && hasInclusion) return row;

    const match = getContactIdentityKeys(row)
      .map((key) => byKey.get(key))
      .find(Boolean);
    if (!match) return row;

    return {
      ...row,
      last_campaign: hasCampaign
        ? (row.last_campaign ?? row.lastCampaign ?? '')
        : (match.last_campaign ?? match.lastCampaign ?? ''),
      included_in_previous_campaign: hasInclusion
        ? (row.included_in_previous_campaign ?? row.includedInPreviousCampaign ?? '')
        : (match.included_in_previous_campaign ?? match.includedInPreviousCampaign ?? ''),
    };
  });
};

const selectedMemberMatchesContact = (selectedMember, contact) => {
  const selectedKeys = getContactIdentityKeys({
    id: selectedMember?.member_id,
    member_id: selectedMember?.member_id,
    contact_id: selectedMember?.member_id,
    contact_number: selectedMember?.contact_number,
    mobile: selectedMember?.mobile,
  });
  if (selectedKeys.size === 0) return false;
  const contactKeys = contactIdentityKeySet(contact);
  for (const key of selectedKeys) {
    if (contactKeys.has(key)) return true;
  }
  return false;
};

const removeContactFromSelectedMembers = (selectedContacts, contact) =>
  (selectedContacts || []).filter((selected) => !selectedMemberMatchesContact(selected, contact));

const upsertContactInSelectedMembers = (selectedContacts, contact) => {
  const member = buildCampaignMember(contact);
  const memberKey = String(member.member_id ?? '').trim();
  if (!memberKey && !String(member.contact_number || '').trim()) {
    return selectedContacts || [];
  }
  const without = removeContactFromSelectedMembers(selectedContacts, contact);
  return [...without, member];
};

const buildExcludeListPayload = (contact) => {
  const member = buildCampaignMember(contact);
  return {
    contactId: String(contact.contact_id ?? contact.id ?? contact.member_id ?? ''),
    contactNumber: String(member.contact_number || member.mobile || ''),
    countryCode: String(member.country_code || '91'),
    contactName: member.name,
  };
};

const getContactExcludeId = (contact) =>
  String(contact?.contactExcludeId ?? contact?.contact_exclude_id ?? '').trim();

const getContactIncludeId = (contact) =>
  String(contact?.contactIncludeId ?? contact?.contact_include_id ?? '').trim();

const getContactExcludeActionKey = (contact) =>
  String(contact?.contact_id ?? contact?.id ?? contact?.member_id ?? '').trim();

const getExcludedListActionKey = (contact) => getContactExcludeId(contact);

const getIncludeListActionKey = (contact) => getContactIncludeId(contact);

const parseContactsApiRows = (contactRes, normalizeRow) => {
  const raw = contactRes?.data || contactRes?.response?.data || contactRes?.response || [];
  return Array.isArray(raw) ? raw.map(normalizeRow) : [];
};

const fetchAllPaginatedContactRows = async (
  fetchPage,
  normalizeRow,
  pageSize = CAMPAIGN_CONTACTS_PAGE_LIMIT,
  { throwOnError = false } = {},
) => {
  const collected = [];
  let pageIndex = 1;
  let totalPages = 1;
  do {
    const contactRes = await fetchPage(pageIndex);
    if (contactRes?.responseCode && contactRes.responseCode !== '00') {
      if (throwOnError) {
        throw new Error(contactRes.responseMessage || 'Failed to load contacts');
      }
      break;
    }
    collected.push(...parseContactsApiRows(contactRes, normalizeRow));
    const pageMeta = parseContactsPagination(
      contactRes?.metadata,
      pageIndex,
      pageSize,
    );
    // Prefer API totalPages when present; otherwise derive from totalItems (safer for full loads).
    const apiTotalPages = Number(contactRes?.metadata?.pagination?.totalPages);
    totalPages = Number.isFinite(apiTotalPages) && apiTotalPages > 0
      ? apiTotalPages
      : pageMeta.totalPages;
    pageIndex += 1;
  } while (pageIndex <= totalPages);
  return collected;
};

const StepCard = ({
  stepLabel,
  title,
  icon: Icon,
  headerRight,
  searchBar,
  children,
  footer,
  scrollBody = true,
  fillHeight = true,
  className = '',
  noPad = false,
  style,
}) => (
  <div className={`bg-white rounded-2xl border border-[#e9edef] shadow-[0_1px_3px_rgba(11,20,26,0.08)] flex flex-col ${fillHeight ? 'overflow-hidden' : ''} ${className}`} style={style}>
    <div className="border-b border-[#e9edef] shrink-0 px-4 py-3">
      <div className="flex items-center gap-2.5">
        {Icon && (
          <div className="w-8 h-8 rounded-lg bg-[#1d4ed8] text-white flex items-center justify-center shrink-0">
            <Icon size={15} />
          </div>
        )}
        <div className="min-w-0 flex-1">
          {title && (
            typeof title === 'string' ? (
              <h3 className="text-[14px] font-semibold text-[#111b21] leading-tight truncate">{title}</h3>
            ) : (
              <div className="text-[14px] font-semibold text-[#111b21] leading-tight">{title}</div>
            )
          )}
          {stepLabel && <p className="text-[11px] text-[#667781] mt-0.5 truncate">{stepLabel}</p>}
        </div>
        {headerRight && <div className="shrink-0">{headerRight}</div>}
      </div>
    </div>
    {searchBar && (
      <div className="px-4 py-2.5 border-b border-[#e9edef] bg-[#f7f8fa] shrink-0">
        {searchBar}
      </div>
    )}
    {scrollBody ? (
      <div className={`${fillHeight ? 'flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden' : ''} ${noPad ? '' : 'p-5'}`}>
        {children}
      </div>
    ) : (
      <div className={fillHeight ? 'flex-1 min-h-0 flex flex-col overflow-hidden' : 'flex flex-col'}>
        {children}
      </div>
    )}
    {footer}
  </div>
);

const FloatingNav = ({ currentStep, steps, onBack, onNext, onLaunch, isSubmitting, launchDisabled, stepReady, stepHint }) => {
  const { t } = useLanguage();
  const ft = useCallback((key, vars) => {
    const fullKey = `marketing.createCampaignForm.${key}`;
    let text = t(fullKey);
    if (typeof text !== 'string' || text === fullKey) {
      text = key;
    }
    if (vars && typeof text === 'string') {
      Object.entries(vars).forEach(([name, value]) => {
        text = text.replace(new RegExp(`\\{\\{${name}\\}\\}`, 'g'), String(value));
      });
    }
    return text;
  }, [t]);
  const pillRef = useRef(null);
  const dragState = useRef({ dragging: false, startX: 0, startLeft: 0 });
  const [offsetX, setOffsetX] = useState(0);

  const handlePointerDown = (e) => {
    if (e.target.closest('button')) return;
    dragState.current = { dragging: true, startX: e.clientX, startLeft: offsetX };
    pillRef.current?.setPointerCapture(e.pointerId);
  };
  const handlePointerMove = (e) => {
    if (!dragState.current.dragging) return;
    const delta = e.clientX - dragState.current.startX;
    const pill = pillRef.current;
    if (!pill) return;
    const containerWidth = pill.parentElement?.clientWidth ?? window.innerWidth;
    const edgePad = 12;
    const maxShift = Math.max(0, (containerWidth - pill.offsetWidth) / 2 - edgePad);
    setOffsetX(Math.max(-maxShift, Math.min(maxShift, dragState.current.startLeft + delta)));
  };
  const handlePointerUp = (e) => {
    dragState.current.dragging = false;
    try {
      pillRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      /* noop */
    }
  };

  const isLast = currentStep === 5;

  const pill = (
    <div
      ref={pillRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="pointer-events-none absolute bottom-5 left-1/2 z-[80] flex flex-col items-center gap-1.5 select-none touch-none animate-in slide-in-from-bottom-4 duration-500"
      style={{
        transform: `translateX(calc(-50% + ${offsetX}px))`,
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      {/* Hint text — only shows when step is NOT ready */}
      {!stepReady && stepHint && (
        <div className="px-3 py-1 rounded-full bg-[#fef2f2] border border-[#fecaca] shadow-sm animate-in fade-in duration-300">
          <p className="text-[10px] font-semibold text-[#dc2626] whitespace-nowrap">{stepHint}</p>
        </div>
      )}

      {/* Navigation pill */}
      <div className="pointer-events-auto flex cursor-grab items-center gap-1 rounded-full bg-[#111b21] px-1.5 py-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.25)] active:cursor-grabbing">
        {currentStep > 1 && (
          <button type="button" onClick={onBack} className="flex items-center gap-1 px-3 py-2 rounded-full text-[11px] font-semibold text-white/70 hover:text-white hover:bg-white/10 transition-all">
            <ChevronLeft size={14} /> {ft('previous')}
          </button>
        )}

        <div className="flex items-center gap-1.5 px-2.5">
          {steps.map((step) => (
            <div key={step.id} className={`rounded-full transition-all duration-300 ${
              currentStep === step.id
                ? 'w-5 h-2 bg-white'
                : currentStep > step.id
                  ? 'w-2 h-2 bg-[#1d4ed8]'
                  : 'w-2 h-2 bg-white/25'
            }`} />
          ))}
        </div>

        {!isLast ? (
          <button
            type="button"
            onClick={onNext}
            disabled={!stepReady}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-[11px] font-bold transition-all duration-500 ${
              stepReady
                ? 'bg-[#1d4ed8] hover:bg-[#2563eb] text-white'
                : 'bg-white/10 text-white/30 cursor-not-allowed'
            }`}
            style={stepReady ? { boxShadow: '0 0 16px rgba(29,78,216,0.55), 0 0 40px rgba(29,78,216,0.2)', animation: 'floatGlow 2s ease-in-out 3' } : undefined}
          >
            {ft('continue')} {steps?.find(s => s.id === currentStep + 1) ? `to ${steps.find(s => s.id === currentStep + 1).title}` : ''} <ChevronRight size={14} />
          </button>
        ) : (
          <button
            type="button"
            onClick={onLaunch}
            disabled={launchDisabled || !stepReady}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-[11px] font-bold transition-all duration-500 ${
              stepReady && !launchDisabled
                ? 'bg-[#1d4ed8] hover:bg-[#2563eb] text-white'
                : 'bg-white/10 text-white/30 cursor-not-allowed'
            }`}
            style={stepReady && !launchDisabled ? { boxShadow: '0 0 16px rgba(29,78,216,0.55), 0 0 40px rgba(29,78,216,0.2)', animation: 'floatGlow 2s ease-in-out 3' } : undefined}
          >
            {isSubmitting ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
            {isSubmitting ? ft('launching') : ft('launchCampaign')}
          </button>
        )}
      </div>
    </div>
  );

  return pill;
};


const CampaignTourHelpButton = ({ stepKey, setCurrentStep, className = '' }) => {
  const { t } = useLanguage();
  const ariaLabel = campaignTourT(t, `help.${stepKey}`);
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      title={ariaLabel}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        highlightCreateCampaignHelp(stepKey, { setCurrentStep, t });
      }}
      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#e9edef] bg-white text-[#667781] transition-colors hover:border-[#93c5fd] hover:bg-[#eff6ff] hover:text-[#1d4ed8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#93c5fd] ${className}`.trim()}
    >
      <CircleHelp size={15} strokeWidth={2} aria-hidden />
    </button>
  );
};

const CreateCampaign = () => {
  const { t, language } = useLanguage();
  const ft = useCallback((key, vars) => {
    const fullKey = `marketing.createCampaignForm.${key}`;
    let text = t(fullKey);
    if (typeof text !== 'string' || text === fullKey) {
      text = key;
    }
    if (vars && typeof text === 'string') {
      Object.entries(vars).forEach(([name, value]) => {
        text = text.replace(new RegExp(`\\{\\{${name}\\}\\}`, 'g'), String(value));
      });
    }
    return text;
  }, [t]);
  const navigate = useNavigate();
  const location = useLocation();
  const draftCampaignId = location.state?.campaignId ? String(location.state.campaignId) : '';
  const toast = useToast();
  const [currentStep, setCurrentStep] = useState(() => {
    if (location.state?.returnToStep && [1, 2, 3].includes(Number(location.state.returnToStep))) {
      return Number(location.state.returnToStep);
    }
    return 1;
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [campaignTypeSelected, setCampaignTypeSelected] = useState(true);

  const handleOpenAskConsent = useCallback((contactsList) => {
    const list = Array.isArray(contactsList) ? contactsList : [contactsList];
    const onlyPending = list.filter((c) => getContactOptInState(c) === 'pending');
    if (onlyPending.length === 0) {
      toast.warning('Consent requests can only be sent to contacts with pending consent. Opted-out contacts cannot be messaged.');
      return;
    }
    navigate('/dashboard/campaign/consent', {
      state: {
        targetContacts: onlyPending,
        returnToStep: currentStep,
      },
    });
  }, [navigate, toast, currentStep]);

  useCreateCampaignTourAutostart(setCurrentStep, t);

  useEffect(() => {
    destroyCreateCampaignTour();
  }, [language]);
  
  // Data State
  const [templates, setTemplates] = useState([]);
  const [messagingQuota, setMessagingQuota] = useState(null);

  // Task #10: daily messaging quota — fetched once; failure leaves the
  // warning hidden rather than blocking campaign creation.
  useEffect(() => {
    let cancelled = false;
    getMetaMessagingLimit()
      .then((meta) => { if (!cancelled) setMessagingQuota(meta); })
      .catch(() => { });
    return () => { cancelled = true; };
  }, []);
  const [contacts, setContacts] = useState([]);
  const [contactCurrentPage, setContactCurrentPage] = useState(1);
  const [contactPagination, setContactPagination] = useState({
    totalItems: 0,
    currentPage: 1,
    recordPerPage: CAMPAIGN_CONTACTS_PAGE_LIMIT,
    totalPages: 1,
  });
  const [contactsPageLoading, setContactsPageLoading] = useState(false);
  const [excludedContacts, setExcludedContacts] = useState([]);
  const [excludedPagination, setExcludedPagination] = useState({
    totalItems: 0,
    currentPage: 1,
    recordPerPage: CAMPAIGN_CONTACTS_PAGE_LIMIT,
    totalPages: 1,
  });
  const [excludedCurrentPage, setExcludedCurrentPage] = useState(1);
  const [excludedPageLoading, setExcludedPageLoading] = useState(false);
  const [onlySendToContacts, setOnlySendToContacts] = useState([]);
  const [onlySendToPagination, setOnlySendToPagination] = useState({
    totalItems: 0,
    currentPage: 1,
    recordPerPage: CAMPAIGN_CONTACTS_PAGE_LIMIT,
    totalPages: 1,
  });
  const [onlySendToCurrentPage, setOnlySendToCurrentPage] = useState(1);
  const [onlySendToPageLoading, setOnlySendToPageLoading] = useState(false);
  const [allExcludedContacts, setAllExcludedContacts] = useState([]);
  const [allIncludedContacts, setAllIncludedContacts] = useState([]);
  const [allExcludedLoading, setAllExcludedLoading] = useState(false);
  const [allIncludedLoading, setAllIncludedLoading] = useState(false);
  const [membershipActionKey, setMembershipActionKey] = useState(null);
  const [excludeActionContactKey, setExcludeActionContactKey] = useState(null);
  const [includeActionContactKey, setIncludeActionContactKey] = useState(null);
  const [onlySendToActionContactKey, setOnlySendToActionContactKey] = useState(null);
  const [removeFromOnlySendToActionKey, setRemoveFromOnlySendToActionKey] = useState(null);
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const searchRequestRef = useRef(0);
  const campaignStepScrollRef = useRef(null);
  const [groups, setGroups] = useState([]);
  const [allCampaignNames, setAllCampaignNames] = useState([]);
  const [pastCampaigns, setPastCampaigns] = useState([]);
  const [previousCampaignContacts, setPreviousCampaignContacts] = useState([]);
  const [previousCampaignCurrentPage, setPreviousCampaignCurrentPage] = useState(1);
  const [previousCampaignPagination, setPreviousCampaignPagination] = useState({
    totalItems: 0,
    currentPage: 1,
    recordPerPage: CAMPAIGN_CONTACTS_PAGE_LIMIT,
    totalPages: 1,
  });
  const [previousCampaignPageLoading, setPreviousCampaignPageLoading] = useState(false);
  const [filterSourceContacts, setFilterSourceContacts] = useState([]);
  const [filterSourceLoading, setFilterSourceLoading] = useState(false);
  const [filteredAudienceCurrentPage, setFilteredAudienceCurrentPage] = useState(1);
  const [filteredAudiencePagination, setFilteredAudiencePagination] = useState({
    totalItems: 0,
    currentPage: 1,
    recordPerPage: FILTERED_AUDIENCE_PAGE_LIMIT,
    totalPages: 1,
  });
  const [audienceTagOptions, setAudienceTagOptions] = useState([]);
  const [audienceTagsLoading, setAudienceTagsLoading] = useState(false);
  const filteredAudienceRequestRef = useRef(0);
  const appliedFilteredContactNumberRef = useRef('');
  const appliedExcludeCampaignIdsRef = useRef([]);
  const appliedIncludeCampaignIdsRef = useRef([]);
  const [previousCampaignLoading, setPreviousCampaignLoading] = useState(false);
  const [filteredPreviousCampaignIds, setFilteredPreviousCampaignIds] = useState([]);
  const [filteredPreviousCampaignAction, setFilteredPreviousCampaignAction] = useState(
    MEMBERSHIP_CAMPAIGN_ACTION.INCLUDE,
  );
  const [filteredPreviousCampaignApplying, setFilteredPreviousCampaignApplying] = useState(false);

  // Campaign Configuration State
  const [campaignData, setCampaignData] = useState({
    name: '',
    purpose: '2', // 1: Lead Gen, 2: Marketing (mapped to API)
    consentMode: 'normal', // 'normal' (opt-in = 1) | 'consent' (opt-in = null)
    templateId: '',
    templateMetaId: '',
    languageCode: 'en',
    templateName: '',
    /** Step 2 audience rule — customFilter | all | except | onlyThese */
    audienceMode: AUDIENCE_MODE.CUSTOM_FILTER,
    audienceFilters: { ...DEFAULT_AUDIENCE_FILTERS },
    previousCampaignId: '',
    /** Filtered Audience: exclude contacts who appeared in any past campaign (v2 excludeCampaignIds). */
    neverInPastCampaign: false,
    selectedContacts: [], // Array of objects {member_id, name, mobile}
    activeGroupId: null, // Track currently selected group for filtering
    selectedGroupIds: [],
    scheduleType: 'one-time', // 'one-time' or 'recurring'
    startDate: new Date().toISOString().slice(0, 10),
    startTime: new Date().toTimeString().slice(0, 5),
    endDate: '',
    endTime: '',
    frequencyValue: 1, // Base value
    frequencyUnit: 1440, // Multiplier: 1 (min), 60 (hr), 1440 (day), 10080 (week)
    testCountryCode: DEFAULT_COUNTRY_CODE,
    testNumber: '',
    headerParams: [],
    bodyParams: [],
    buttonParams: [],
    instant: 'Y',
    /** Step 2: pick contacts in UI vs template-specific Excel + B2B /upload. */
    audienceInputMode: 'audience', // 'audience' | 'excel'
    /** After successful POST /upload: { fileName, response } */
    bulkExcelUpload: null
  });

  // Pre-selection from main Audience page (Step 4 doc)
  useEffect(() => {
    if (location.state?.contacts) {
      const preSelected = location.state.contacts.map((c) => buildCampaignMember(c));
      setCampaignData(prev => ({
        ...prev,
        selectedContacts: preSelected,
        audienceInputMode: 'audience',
      }));
      // Simple alert as requested until Toast is re-enabled
      setTimeout(() => toast.info(`${preSelected.length} contacts pre-selected from contact list.`), 500);
    }
  }, [location.state]);

  // Pre-selection from Templates list ("Use in Campaign")
  useEffect(() => {
    const prefillId = location.state?.prefillTemplateId;
    if (prefillId && templates.length > 0 && !campaignData.templateId) {
      const match = templates.find((t) => (t.id === prefillId || t.templateId === prefillId) && t.status === 'APPROVED');
      if (match) {
        const isConsent = isConsentTemplate(match);
        setCampaignData((prev) => ({
          ...prev,
          consentMode: isConsent ? 'consent' : 'normal',
          templateId: match.id || match.templateId,
          templateName: match.name,
          languageCode: match.language || 'en',
        }));
        setCampaignTypeSelected(true);
        setCurrentStep(1);
      }
    }
  }, [location.state?.prefillTemplateId, templates, campaignData.templateId]);

  const [searchQuery, setSearchQuery] = useState('');
  const [templateSearch, setTemplateSearch] = useState('');
  const [hoveredPreviewTemplate, setHoveredPreviewTemplate] = useState(null);
  const [previewMousePos, setPreviewMousePos] = useState({ x: 0, y: 0 });
  const [tagSearch, setTagSearch] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [excelDragOver, setExcelDragOver] = useState(false);
  const [excelUploading, setExcelUploading] = useState(false);
  const [audienceFocusOpen, setAudienceFocusOpen] = useState(false);
  const [allContactsClearedInFocus, setAllContactsClearedInFocus] = useState(false);
  const [filterAudienceClearedInFocus, setFilterAudienceClearedInFocus] = useState(true);
  /** Contacts unchecked while Filtered Audience is in "all matching selected" mode. */
  const [filteredAudienceExcludedContacts, setFilteredAudienceExcludedContacts] = useState([]);
  const [confirmedAllContactsAudience, setConfirmedAllContactsAudience] = useState(false);
  const [confirmedFilteredAudience, setConfirmedFilteredAudience] = useState(false);
  const [audienceFocusConfigured, setAudienceFocusConfigured] = useState(false);
  const [selectionActionLoading, setSelectionActionLoading] = useState(false);
  const previousStepRef = useRef(1);
  const excelFileInputRef = useRef(null);

  // Tenant messaging limits (per-contact frequency cap + quiet hours) — loaded once per visit.
  const [messagingSettings, setMessagingSettings] = useState(null);
  const [capExclusion, setCapExclusion] = useState({ count: 0, loading: false });
  const capExclusionKeyRef = useRef('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await marketingService.getMessagingSettings();
        if (!cancelled && res?.responseCode === '00') {
          // Cap is mandatory — always enabled even if an older saved record says otherwise.
          setMessagingSettings({ ...normalizeMessagingSettings(res), frequencyCapEnabled: true });
        }
      } catch (error) {
        console.warn('Messaging settings unavailable:', error);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (currentStep !== 2 || campaignData.audienceInputMode !== 'audience') {
      setAudienceFocusOpen(false);
    }
  }, [currentStep, campaignData.audienceInputMode]);

  useEffect(() => {
    if (currentStep === 2 && previousStepRef.current < 2) {
      setAudienceFocusOpen(false);
      setAllContactsClearedInFocus(false);
      setFilterAudienceClearedInFocus(true);
      setFilteredAudienceExcludedContacts([]);
      setConfirmedAllContactsAudience(false);
      setConfirmedFilteredAudience(false);
      setAudienceFocusConfigured(false);
    }
    previousStepRef.current = currentStep;
  }, [currentStep]);

  // Media Upload Logic for Header
  const [isUploading, setIsUploading] = useState(false);
  const [tenantMediaLoading, setTenantMediaLoading] = useState(false);
  const [tenantMediaResponse, setTenantMediaResponse] = useState(null);
  const [tenantMediaError, setTenantMediaError] = useState('');
  const [tenantMediaPage, setTenantMediaPage] = useState(1);
  const [tenantMediaPreview, setTenantMediaPreview] = useState(null);

  const loadTenantMediaLibrary = async (pageIndex = 1) => {
    setTenantMediaLoading(true);
    setTenantMediaError('');
    try {
      const response = await fetchTenantMedia({ pageIndex: String(pageIndex), recordPerPage: '8' });
      setTenantMediaResponse(response);
      setTenantMediaPage(pageIndex);
      if (!isTenantMediaSuccess(response)) {
        setTenantMediaError(
          response?.responseMessage || response?.message || ft('mediaLibraryLoadFailed'),
        );
      }
    } catch (error) {
      console.error('Tenant media fetch error:', error);
      setTenantMediaError(error?.message || ft('mediaLibraryLoadFailed'));
      setTenantMediaResponse(null);
    } finally {
      setTenantMediaLoading(false);
    }
  };

  const handleSelectTenantMedia = (url) => {
    if (!url) return;
    setCampaignData((prev) => ({ ...prev, headerParams: [url] }));
    toast.success(ft('mediaSelected'));
  };

  const handleMediaUpload = async (event, format) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const headerFormat = String(format || '').toUpperCase();
    if (!['IMAGE', 'VIDEO', 'DOCUMENT'].includes(headerFormat)) return;

    if (headerFormat === 'VIDEO') {
      if (!isMp4VideoFile(file)) {
        toast.error(ft('onlyMp4'));
        if (event.target) event.target.value = '';
        return;
      }
      if (file.size > VIDEO_MAX_BYTES) {
        toast.error(ft('videoSizeLimit'));
        if (event.target) event.target.value = '';
        return;
      }
    }

    setIsUploading(true);
    try {
      const fileDataUrl = await fileToDataUrl(file);

      if (headerFormat === 'VIDEO' && !isVideoDataUrl(fileDataUrl)) {
        toast.error(ft('invalidVideo'));
        return;
      }

      const fileType =
        headerFormat === 'DOCUMENT' ? 'pdf' : headerFormat === 'VIDEO' ? 'video' : 'image';
      const result = await uploadB2bFileDataUrl(fileDataUrl, fileType);
      if (!isB2bUploadSuccess(result)) {
        toast.error(getB2bUploadMessage(result.data) || ft('mediaUploadFailed'));
        return;
      }
      const uploadedUrl = getB2bUploadedUrl(result.data);
      if (!uploadedUrl) {
        toast.error(ft('mediaUploadNoUrl'));
        return;
      }
      setCampaignData((prev) => ({ ...prev, headerParams: [uploadedUrl] }));
      toast.success(ft('mediaUploaded', { type: humanizeLabel(headerFormat) }));
      if (headerFormat === 'IMAGE') {
        loadTenantMediaLibrary(1);
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error?.message || ft('mediaNetworkError'));
    } finally {
      setIsUploading(false);
      if (event.target) event.target.value = '';
    }
  };

  // Load Initial Data
  const applyContactsResponse = (contactRes, pageIndex) => {
    const raw = contactRes?.data || contactRes?.response?.data || contactRes?.response || [];
    const contactsData = Array.isArray(raw) ? raw.map(normalizeContactApiRow) : [];
    setContacts(contactsData);
    setContactPagination(parseContactsPagination(contactRes?.metadata, pageIndex, CAMPAIGN_CONTACTS_PAGE_LIMIT));
    setContactCurrentPage(pageIndex);
  };

  const applyExcludedResponse = (contactRes, pageIndex) => {
    const raw = contactRes?.data || contactRes?.response?.data || contactRes?.response || [];
    const contactsData = Array.isArray(raw) ? raw.map(normalizeExcludedContactApiRow) : [];
    setExcludedContacts(contactsData);
    setExcludedPagination(parseContactsPagination(contactRes?.metadata, pageIndex, CAMPAIGN_CONTACTS_PAGE_LIMIT));
    setExcludedCurrentPage(pageIndex);
  };

  const applyOnlySendToResponse = (contactRes, pageIndex) => {
    const raw = contactRes?.data || contactRes?.response?.data || contactRes?.response || [];
    const contactsData = Array.isArray(raw) ? raw.map(normalizeIncludedContactApiRow) : [];
    setOnlySendToContacts(contactsData);
    setOnlySendToPagination(parseContactsPagination(contactRes?.metadata, pageIndex, CAMPAIGN_CONTACTS_PAGE_LIMIT));
    setOnlySendToCurrentPage(pageIndex);
  };

  const applyPreviousCampaignResponse = (contactRes, pageIndex) => {
    const contactsData = parseContactsApiRows(contactRes, normalizeContactApiRow);
    setPreviousCampaignContacts(contactsData);
    setPreviousCampaignPagination(parseContactsPagination(contactRes?.metadata, pageIndex, CAMPAIGN_CONTACTS_PAGE_LIMIT));
    setPreviousCampaignCurrentPage(pageIndex);
  };

  const fetchContactsPage = async (pageIndex = 1) => {
    const contactRes = draftCampaignId
      ? await marketingService.getCampaignContacts(draftCampaignId, pageIndex, CAMPAIGN_CONTACTS_PAGE_LIMIT)
      : await marketingService.getContacts(pageIndex, CAMPAIGN_CONTACTS_PAGE_LIMIT);
    applyContactsResponse(contactRes, pageIndex);
  };

  const fetchExcludedPage = async (pageIndex = 1) => {
    const contactRes = await marketingService.getContactsToExcludeList(pageIndex, CAMPAIGN_CONTACTS_PAGE_LIMIT);
    applyExcludedResponse(contactRes, pageIndex);
  };

  const fetchOnlySendToPage = async (pageIndex = 1) => {
    const contactRes = await marketingService.getContactsToIncludeList(pageIndex, CAMPAIGN_CONTACTS_PAGE_LIMIT);
    applyOnlySendToResponse(contactRes, pageIndex);
  };

  const fetchPreviousCampaignPage = async (campaignId, pageIndex = 1) => {
    const contactRes = await marketingService.getCampaignContacts(campaignId, pageIndex, CAMPAIGN_CONTACTS_PAGE_LIMIT);
    applyPreviousCampaignResponse(contactRes, pageIndex);
  };

  const loadPreviousCampaignAudience = async (campaignId) => {
    if (!campaignId) {
      setPreviousCampaignContacts([]);
      setPreviousCampaignPagination({
        totalItems: 0,
        currentPage: 1,
        recordPerPage: CAMPAIGN_CONTACTS_PAGE_LIMIT,
        totalPages: 1,
      });
      setPreviousCampaignCurrentPage(1);
      setCampaignData((prev) => ({
        ...prev,
        previousCampaignId: '',
        neverInPastCampaign: false,
        selectedContacts: [],
      }));
      return;
    }

    try {
      setPreviousCampaignLoading(true);
      appliedExcludeCampaignIdsRef.current = [];
      appliedIncludeCampaignIdsRef.current = [];
      setFilteredPreviousCampaignIds([]);
      setFilteredPreviousCampaignAction(MEMBERSHIP_CAMPAIGN_ACTION.INCLUDE);
      const allRows = await fetchAllPaginatedContactRows(
        (pageIndex) => marketingService.getCampaignContacts(campaignId, pageIndex, CAMPAIGN_CONTACTS_PAGE_LIMIT),
        normalizeContactApiRow,
      );
      setCampaignData((prev) => ({
        ...prev,
        previousCampaignId: campaignId,
        neverInPastCampaign: false,
        selectedContacts: allRows.map((contact) => buildCampaignMember(contact)),
      }));
      setFilterAudienceClearedInFocus(false);
      setFilteredAudienceExcludedContacts([]);
      setConfirmedFilteredAudience(false);
      await fetchPreviousCampaignPage(campaignId, 1);
    } catch (error) {
      console.error('Previous campaign contacts fetch error:', error);
      toast.error(ft('loadSelectedCampaignContactsFailed'));
    } finally {
      setPreviousCampaignLoading(false);
    }
  };

  const refreshAllExcludedContacts = async () => {
    try {
      setAllExcludedLoading(true);
      const rows = await fetchAllPaginatedContactRows(
        (pageIndex) => marketingService.getContactsToExcludeList(pageIndex, CAMPAIGN_CONTACTS_PAGE_LIMIT),
        normalizeExcludedContactApiRow,
      );
      setAllExcludedContacts(rows);
      await fetchExcludedPage(1);
    } catch (error) {
      console.error('All excluded contacts fetch error:', error);
      toast.error(ft('loadExcludedContactsFailed'));
    } finally {
      setAllExcludedLoading(false);
    }
  };

  const refreshAllIncludedContacts = async () => {
    try {
      setAllIncludedLoading(true);
      const rows = await fetchAllPaginatedContactRows(
        (pageIndex) => marketingService.getContactsToIncludeList(pageIndex, CAMPAIGN_CONTACTS_PAGE_LIMIT),
        normalizeIncludedContactApiRow,
      );
      setAllIncludedContacts(rows);
      await fetchOnlySendToPage(1);
    } catch (error) {
      console.error('All included contacts fetch error:', error);
      toast.error(ft('loadIncludedContactsFailed'));
    } finally {
      setAllIncludedLoading(false);
    }
  };

  const fetchAllContactsForCampaign = async () => {
    if (draftCampaignId) {
      return fetchAllPaginatedContactRows(
        (pageIndex) => marketingService.getCampaignContacts(draftCampaignId, pageIndex, CAMPAIGN_CONTACTS_PAGE_LIMIT),
        normalizeContactApiRow,
      );
    }
    return fetchAllPaginatedContactRows(
      (pageIndex) => marketingService.getContacts(pageIndex, CAMPAIGN_CONTACTS_PAGE_LIMIT),
      normalizeContactApiRow,
    );
  };

  const fetchAllFilteredAudienceContacts = async (
    filtersInput,
    contactNumber = '',
    excludeCampaignIds = appliedExcludeCampaignIdsRef.current,
    includeCampaignIds = appliedIncludeCampaignIdsRef.current,
  ) => {
    const apiFilters = buildAudienceContactsV2Filters(filtersInput, {
      contactNumber,
      excludeCampaignIds,
      includeCampaignIds,
    });
    return fetchAllPaginatedContactRows(
      (pageIndex) => marketingService.getContactsV2(pageIndex, FILTERED_AUDIENCE_PAGE_LIMIT, apiFilters),
      normalizeContactApiRow,
      FILTERED_AUDIENCE_PAGE_LIMIT,
    );
  };

  const loadAudienceTagOptions = async () => {
    if (audienceTagOptions.length > 0 || audienceTagsLoading) return;
    try {
      setAudienceTagsLoading(true);
      const res = await marketingService.getTags();
      if (res?.responseCode && res.responseCode !== '00') {
        throw new Error(res?.responseMessage || 'Failed to load tags');
      }
      setAudienceTagOptions(parseAudienceTagsApiResponse(res));
    } catch (error) {
      console.error('Audience tags fetch error:', error);
      setAudienceTagOptions([]);
    } finally {
      setAudienceTagsLoading(false);
    }
  };

  const fetchFilteredAudiencePage = async (
    pageIndex = 1,
    filtersInput = campaignData.audienceFilters,
    contactNumber = appliedFilteredContactNumberRef.current,
    options = {},
  ) => {
    const requestId = filteredAudienceRequestRef.current + 1;
    filteredAudienceRequestRef.current = requestId;
    const excludeCampaignIds = Object.prototype.hasOwnProperty.call(options, 'excludeCampaignIds')
      ? (Array.isArray(options.excludeCampaignIds) ? options.excludeCampaignIds : [])
      : appliedExcludeCampaignIdsRef.current;
    const includeCampaignIds = Object.prototype.hasOwnProperty.call(options, 'includeCampaignIds')
      ? (Array.isArray(options.includeCampaignIds) ? options.includeCampaignIds : [])
      : appliedIncludeCampaignIdsRef.current;

    appliedFilteredContactNumberRef.current = String(contactNumber || '').replace(/\D/g, '');
    appliedExcludeCampaignIdsRef.current = excludeCampaignIds;
    appliedIncludeCampaignIdsRef.current = includeCampaignIds;

    const apiFilters = buildAudienceContactsV2Filters(filtersInput, {
      contactNumber: appliedFilteredContactNumberRef.current,
      excludeCampaignIds,
      includeCampaignIds,
    });

    try {
      setFilterSourceLoading(true);
      // No active filters → payload is only { userid, pageIndex, recordPerPage } (no filters key).
      const contactRes = await marketingService.getContactsV2(
        pageIndex,
        FILTERED_AUDIENCE_PAGE_LIMIT,
        apiFilters,
      );

      if (requestId !== filteredAudienceRequestRef.current) return;

      if (contactRes?.responseCode && contactRes.responseCode !== '00') {
        throw new Error(contactRes?.responseMessage || 'Failed to load filtered contacts');
      }

      const rows = parseContactsApiRows(contactRes, normalizeContactApiRow);
      setFilterSourceContacts(rows);
      setFilteredAudiencePagination(
        parseContactsPagination(contactRes?.metadata, pageIndex, FILTERED_AUDIENCE_PAGE_LIMIT),
      );
      setFilteredAudienceCurrentPage(pageIndex);
    } catch (error) {
      if (requestId !== filteredAudienceRequestRef.current) return;
      console.error('Filtered audience contacts fetch error:', error);
      if (!options.silent) {
        toast.error(ft('loadFilterContactsFailed'));
      }
      setFilterSourceContacts([]);
      setFilteredAudiencePagination({
        totalItems: 0,
        currentPage: 1,
        recordPerPage: FILTERED_AUDIENCE_PAGE_LIMIT,
        totalPages: 1,
      });
      setFilteredAudienceCurrentPage(1);
      throw error;
    } finally {
      if (requestId === filteredAudienceRequestRef.current) {
        setFilterSourceLoading(false);
      }
    }
  };

  const handleContactPageChange = async (page) => {
    const nextPage = Math.max(1, Math.min(page, contactPagination.totalPages));
    if (nextPage === contactCurrentPage || contactsPageLoading) return;
    try {
      setContactsPageLoading(true);
      await fetchContactsPage(nextPage);
    } catch (error) {
      console.error('Contacts page fetch error:', error);
      toast.error(ft('loadContactsFailed'));
    } finally {
      setContactsPageLoading(false);
    }
  };

  const handleFocusPageChange = async (page) => {
    if (
      isFilteredAudiencePreviousCampaign(campaignData.audienceMode, campaignData.previousCampaignId)
      && campaignData.previousCampaignId
    ) {
      const nextPage = Math.max(1, Math.min(page, previousCampaignPagination.totalPages));
      if (nextPage === previousCampaignCurrentPage || previousCampaignPageLoading) return;
      try {
        setPreviousCampaignPageLoading(true);
        await fetchPreviousCampaignPage(campaignData.previousCampaignId, nextPage);
      } catch (error) {
        console.error('Previous campaign contacts page fetch error:', error);
        toast.error(ft('loadCampaignContactsFailed'));
      } finally {
        setPreviousCampaignPageLoading(false);
      }
      return;
    }

    const usesV2AudienceList =
      campaignData.audienceMode === AUDIENCE_MODE.ALL
      || (
        campaignData.audienceMode === AUDIENCE_MODE.CUSTOM_FILTER
        && !isFilteredAudiencePreviousCampaign(campaignData.audienceMode, campaignData.previousCampaignId)
      );

    if (usesV2AudienceList) {
      const nextPage = Math.max(1, Math.min(page, filteredAudiencePagination.totalPages));
      if (nextPage === filteredAudienceCurrentPage || filterSourceLoading) return;
      try {
        await fetchFilteredAudiencePage(
          nextPage,
          campaignData.audienceFilters,
          appliedFilteredContactNumberRef.current,
        );
      } catch (error) {
        console.error('Audience contacts page fetch error:', error);
      }
      return;
    }

    await handleContactPageChange(page);
  };

  const loadServerAudienceListForMode = (mode = campaignData.audienceMode) => {
    loadAudienceTagOptions().catch((error) => {
      console.error('Audience tags fetch error:', error);
    });

    // Preserve applied previous-campaign include/exclude filters on Filtered Audience.
    // Passing `{ excludeCampaignIds: [] }` would wipe an active exclude filter on reopen.
    if (mode === AUDIENCE_MODE.CUSTOM_FILTER) {
      if (campaignData.neverInPastCampaign) {
        fetchFilteredAudiencePage(
          1,
          campaignData.audienceFilters,
          appliedFilteredContactNumberRef.current,
          {
            excludeCampaignIds: collectCampaignNumericIds(pastCampaigns),
            includeCampaignIds: [],
          },
        ).catch((error) => {
          console.error('Audience contacts fetch error:', error);
        });
        return;
      }

      fetchFilteredAudiencePage(
        1,
        campaignData.audienceFilters,
        appliedFilteredContactNumberRef.current,
      ).catch((error) => {
        console.error('Audience contacts fetch error:', error);
      });
      return;
    }

    fetchFilteredAudiencePage(
      1,
      campaignData.audienceFilters,
      appliedFilteredContactNumberRef.current,
      { excludeCampaignIds: [], includeCampaignIds: [] },
    ).catch((error) => {
      console.error('Audience contacts fetch error:', error);
    });
  };

  const handleAudienceModeChange = (nextMode) => {
    const normalizedMode = nextMode === AUDIENCE_MODE.PREVIOUS_CAMPAIGN
      ? AUDIENCE_MODE.CUSTOM_FILTER
      : nextMode;

    const leavingFiltered = normalizedMode !== AUDIENCE_MODE.CUSTOM_FILTER;

    setCampaignData((prev) => ({
      ...prev,
      audienceMode: normalizedMode,
      // Prevent previous-mode selections from leaking into the next mode.
      selectedContacts: [],
      ...(leavingFiltered
        ? {
          previousCampaignId: '',
          neverInPastCampaign: false,
        }
        : {}),
    }));

    setFilteredAudienceExcludedContacts([]);
    setConfirmedAllContactsAudience(false);
    setConfirmedFilteredAudience(false);
    // Require explicit Select All when entering All Contacts or Filtered Audience.
    setAllContactsClearedInFocus(normalizedMode === AUDIENCE_MODE.ALL);
    setFilterAudienceClearedInFocus(normalizedMode === AUDIENCE_MODE.CUSTOM_FILTER);

    if (leavingFiltered) {
      appliedExcludeCampaignIdsRef.current = [];
      appliedIncludeCampaignIdsRef.current = [];
      setFilteredPreviousCampaignIds([]);
      setFilteredPreviousCampaignAction(MEMBERSHIP_CAMPAIGN_ACTION.INCLUDE);
    }

    if (normalizedMode === AUDIENCE_MODE.EXCEPT) {
      refreshAllExcludedContacts().catch((error) => {
        console.error('Excluded contacts fetch error:', error);
      });
    } else if (normalizedMode === AUDIENCE_MODE.ONLY_THESE) {
      refreshAllIncludedContacts().catch((error) => {
        console.error('Included contacts fetch error:', error);
      });
    } else if (normalizedMode === AUDIENCE_MODE.ALL) {
      loadServerAudienceListForMode(AUDIENCE_MODE.ALL);
    } else if (normalizedMode === AUDIENCE_MODE.CUSTOM_FILTER) {
      loadServerAudienceListForMode(AUDIENCE_MODE.CUSTOM_FILTER);
      if (
        nextMode === AUDIENCE_MODE.PREVIOUS_CAMPAIGN
        && campaignData.previousCampaignId
      ) {
        fetchPreviousCampaignPage(campaignData.previousCampaignId, 1).catch((error) => {
          console.error('Previous campaign contacts fetch error:', error);
        });
      }
    }
  };

  const handleClearPreviousCampaignSelection = () => {
    const hadAppliedFilter =
      filteredPreviousCampaignIds.length > 0
      || appliedIncludeCampaignIdsRef.current.length > 0
      || appliedExcludeCampaignIdsRef.current.length > 0
      || Boolean(campaignData.previousCampaignId)
      || Boolean(campaignData.neverInPastCampaign);

    appliedExcludeCampaignIdsRef.current = [];
    appliedIncludeCampaignIdsRef.current = [];
    setFilteredPreviousCampaignIds([]);
    setFilteredPreviousCampaignAction(MEMBERSHIP_CAMPAIGN_ACTION.INCLUDE);

    // Checkbox-only clear: do not wipe contact selection or refetch the audience.
    if (!hadAppliedFilter) return;

    setPreviousCampaignContacts([]);
    setPreviousCampaignPagination({
      totalItems: 0,
      currentPage: 1,
      recordPerPage: CAMPAIGN_CONTACTS_PAGE_LIMIT,
      totalPages: 1,
    });
    setPreviousCampaignCurrentPage(1);
    setConfirmedAllContactsAudience(false);
    // Campaign membership changed — require explicit Select All again, but keep manual picks.
    setFilterAudienceClearedInFocus(true);
    setFilteredAudienceExcludedContacts([]);
    setConfirmedFilteredAudience(false);
    setCampaignData((prev) => ({
      ...prev,
      previousCampaignId: '',
      neverInPastCampaign: false,
    }));
    fetchFilteredAudiencePage(
      1,
      campaignData.audienceFilters,
      appliedFilteredContactNumberRef.current,
      { excludeCampaignIds: [], includeCampaignIds: [] },
    ).catch((error) => {
      console.error('Reload filtered audience after clear error:', error);
    });
  };

  const handleAudienceFiltersApply = (nextFilters, applyOptions = {}) => {
    const normalized = normalizeAudienceFiltersInput(nextFilters);
    // Search uses searchContact API separately — do not send search text as v2 contactNumber.
    const contactNumber = Object.prototype.hasOwnProperty.call(applyOptions, 'contactNumber')
      ? sanitizeDigits(applyOptions.contactNumber)
      : appliedFilteredContactNumberRef.current;
    const excludeCampaignIds = appliedExcludeCampaignIdsRef.current;
    const includeCampaignIds = appliedIncludeCampaignIdsRef.current;
    setCampaignData((prev) => ({
      ...prev,
      audienceFilters: normalized,
      selectedContacts: [],
    }));
    setFilteredAudienceExcludedContacts([]);
    if (campaignData.audienceMode === AUDIENCE_MODE.ALL) {
      setAllContactsClearedInFocus(false);
      setConfirmedAllContactsAudience(false);
    } else {
      // Changing filters clears selection; do not auto-select the new match set.
      setFilterAudienceClearedInFocus(true);
      setConfirmedFilteredAudience(false);
    }
    fetchFilteredAudiencePage(1, normalized, contactNumber, {
      excludeCampaignIds,
      includeCampaignIds,
    }).catch((error) => {
      console.error('Apply audience filters error:', error);
    });
  };

  const handleApplyFilteredPreviousCampaigns = async ({
    campaignIds = [],
    action,
  } = {}) => {
    const numericIds = [...new Set(
      (campaignIds || [])
        .map((id) => Number(id))
        .filter((id) => Number.isFinite(id) && id > 0),
    )];
    const isExclude = action === MEMBERSHIP_CAMPAIGN_ACTION.EXCLUDE;
    const isInclude = action === MEMBERSHIP_CAMPAIGN_ACTION.INCLUDE;

    if (!numericIds.length || (!isExclude && !isInclude)) {
      return false;
    }
    if (filteredPreviousCampaignApplying) return false;
    if (campaignData.audienceMode !== AUDIENCE_MODE.CUSTOM_FILTER) {
      return false;
    }

    const previousInclude = [...appliedIncludeCampaignIdsRef.current];
    const previousExclude = [...appliedExcludeCampaignIdsRef.current];
    const previousIds = [...filteredPreviousCampaignIds];
    const previousAction = filteredPreviousCampaignAction;
    const previousSelectedContacts = [...campaignData.selectedContacts];
    const previousCleared = filterAudienceClearedInFocus;
    const previousConfirmed = confirmedFilteredAudience;
    const previousExclusions = [...filteredAudienceExcludedContacts];

    try {
      setFilteredPreviousCampaignApplying(true);

      setPreviousCampaignContacts([]);
      setPreviousCampaignPagination({
        totalItems: 0,
        currentPage: 1,
        recordPerPage: CAMPAIGN_CONTACTS_PAGE_LIMIT,
        totalPages: 1,
      });
      setPreviousCampaignCurrentPage(1);
      setCampaignData((prev) => ({
        ...prev,
        previousCampaignId: '',
        neverInPastCampaign: false,
        selectedContacts: [],
      }));
      setFilterAudienceClearedInFocus(true);
      setFilteredAudienceExcludedContacts([]);
      setConfirmedFilteredAudience(false);

      const includeCampaignIds = isInclude ? numericIds : [];
      const excludeCampaignIds = isExclude ? numericIds : [];
      appliedIncludeCampaignIdsRef.current = includeCampaignIds;
      appliedExcludeCampaignIdsRef.current = excludeCampaignIds;

      await fetchFilteredAudiencePage(
        1,
        campaignData.audienceFilters,
        appliedFilteredContactNumberRef.current,
        { includeCampaignIds, excludeCampaignIds },
      );

      setFilteredPreviousCampaignIds(numericIds.map(String));
      setFilteredPreviousCampaignAction(
        isExclude ? MEMBERSHIP_CAMPAIGN_ACTION.EXCLUDE : MEMBERSHIP_CAMPAIGN_ACTION.INCLUDE,
      );
      return true;
    } catch (error) {
      console.error('Apply filtered previous campaigns error:', error);
      appliedIncludeCampaignIdsRef.current = previousInclude;
      appliedExcludeCampaignIdsRef.current = previousExclude;
      setFilteredPreviousCampaignIds(previousIds);
      setFilteredPreviousCampaignAction(previousAction);
      setFilterAudienceClearedInFocus(previousCleared);
      setConfirmedFilteredAudience(previousConfirmed);
      setFilteredAudienceExcludedContacts(previousExclusions);
      setCampaignData((prev) => ({
        ...prev,
        selectedContacts: previousSelectedContacts,
      }));
      fetchFilteredAudiencePage(
        1,
        campaignData.audienceFilters,
        appliedFilteredContactNumberRef.current,
        {
          includeCampaignIds: previousInclude,
          excludeCampaignIds: previousExclude,
          silent: true,
        },
      ).catch((restoreError) => {
        console.error('Restore filtered audience after apply failure:', restoreError);
      });
      return false;
    } finally {
      setFilteredPreviousCampaignApplying(false);
    }
  };

  const handleOpenAudienceFocus = () => {
    const mode = campaignData.audienceMode;
    const isFilteredNonPrev =
      mode === AUDIENCE_MODE.CUSTOM_FILTER
      && !isFilteredAudiencePreviousCampaign(mode, campaignData.previousCampaignId);

    // Capture before resetting confirm flags (close will re-confirm from live focus state).
    const wasConfirmedFiltered = confirmedFilteredAudience;
    const hasExplicitFilteredPicks = campaignData.selectedContacts.length > 0;

    setConfirmedAllContactsAudience(false);
    setConfirmedFilteredAudience(false);
    // All Contacts: restore implicit "everyone matching" when reopening.
    setAllContactsClearedInFocus(false);

    if (isFilteredNonPrev) {
      if (wasConfirmedFiltered && !hasExplicitFilteredPicks) {
        // Restore Select All (+ any exclusions) after reopen.
        setFilterAudienceClearedInFocus(false);
      } else if (hasExplicitFilteredPicks) {
        // Keep manual picks; exclusions only apply in all-matching mode.
        setFilterAudienceClearedInFocus(true);
        setFilteredAudienceExcludedContacts([]);
      } else {
        // Fresh Filtered Audience session — nothing selected until Select All / picks.
        setFilterAudienceClearedInFocus(true);
        setFilteredAudienceExcludedContacts([]);
      }
    } else {
      setFilterAudienceClearedInFocus(false);
    }

    setAudienceFocusOpen(true);

    if (mode === AUDIENCE_MODE.EXCEPT) {
      refreshAllExcludedContacts().catch((error) => {
        console.error('Excluded contacts fetch error:', error);
      });
      return;
    }
    if (mode === AUDIENCE_MODE.ONLY_THESE) {
      refreshAllIncludedContacts().catch((error) => {
        console.error('Included contacts fetch error:', error);
      });
      return;
    }
    if (isFilteredAudiencePreviousCampaign(mode, campaignData.previousCampaignId)) {
      fetchPreviousCampaignPage(campaignData.previousCampaignId, previousCampaignCurrentPage || 1)
        .catch((error) => {
          console.error('Previous campaign contacts fetch error:', error);
        });
      return;
    }
    loadServerAudienceListForMode(
      mode === AUDIENCE_MODE.CUSTOM_FILTER ? AUDIENCE_MODE.CUSTOM_FILTER : AUDIENCE_MODE.ALL,
    );
  };

  const handleAudienceFocusClose = () => {
    const filteredEffectiveCount = Math.max(
      0,
      customFilterMatchedTotal - filteredAudienceExcludedContacts.length,
    );

    const shouldConfirmAllAudience =
      campaignData.audienceMode === AUDIENCE_MODE.ALL
      && campaignData.selectedContacts.length === 0
      && !allContactsClearedInFocus
      && Math.max(0, serverAudienceMatchedTotal - filteredAudienceExcludedContacts.length) > 0;

    const shouldConfirmFilteredAudience =
      campaignData.audienceMode === AUDIENCE_MODE.CUSTOM_FILTER
      && !isFilteredAudiencePreviousCampaign(campaignData.audienceMode, campaignData.previousCampaignId)
      && campaignData.selectedContacts.length === 0
      && !filterAudienceClearedInFocus
      && filteredEffectiveCount > 0;

    setCampaignData((prev) => {
      if (prev.audienceMode === AUDIENCE_MODE.ONLY_THESE) {
        return {
          ...prev,
          selectedContacts: allIncludedContacts.map((contact) => buildCampaignMember(contact)),
        };
      }
      if (prev.audienceMode === AUDIENCE_MODE.EXCEPT) {
        return { ...prev, selectedContacts: [] };
      }
      return prev;
    });
    setConfirmedAllContactsAudience(shouldConfirmAllAudience && campaignData.selectedContacts.length === 0);
    setConfirmedFilteredAudience(shouldConfirmFilteredAudience);
    setAudienceFocusConfigured(true);
    setAudienceFocusOpen(false);
  };

  const handleExcludeContact = async (contact) => {
    const payload = buildExcludeListPayload(contact);
    if (!payload.contactId && !payload.contactNumber) {
      toast.warning(ft('cannotExcludeContact'));
      return;
    }
    const actionKey = getContactExcludeActionKey(contact);
    try {
      setExcludeActionContactKey(actionKey);
      const res = await marketingService.addContactsToExcludeList([payload]);
      if (res.responseCode === '00') {
        const memberId = contact.id || contact.member_id;
        setCampaignData((prev) => ({
          ...prev,
          selectedContacts: prev.selectedContacts.filter((c) => c.member_id !== memberId),
        }));
        toast.success(ft('contactExcluded'));
        await refreshAllExcludedContacts();
      } else {
        toast.error(res.responseMessage || ft('excludeContactFailed'));
      }
    } catch (error) {
      console.error('Exclude contact error:', error);
      toast.error(ft('excludeContactFailed'));
    } finally {
      setExcludeActionContactKey(null);
    }
  };

  const handleIncludeContact = async (contact) => {
    const contactExcludeId = getContactExcludeId(contact);
    if (!contactExcludeId) {
      toast.warning(ft('cannotIncludeContact'));
      return;
    }
    try {
      setIncludeActionContactKey(contactExcludeId);
      const res = await marketingService.deleteContactFromExcludeList(contactExcludeId);
      if (res.responseCode === '00') {
        toast.success(ft('contactAddedBack'));
        await refreshAllExcludedContacts();
        await fetchContactsPage(contactCurrentPage);
      } else {
        toast.error(res.responseMessage || ft('includeContactFailed'));
      }
    } catch (error) {
      console.error('Include contact error:', error);
      toast.error(ft('includeContactFailed'));
    } finally {
      setIncludeActionContactKey(null);
    }
  };

  const handleOnlySendToContact = async (contact) => {
    const payload = buildExcludeListPayload(contact);
    if (!payload.contactId && !payload.contactNumber) {
      toast.warning(ft('cannotAddOnlyTheseContact'));
      return;
    }
    const actionKey = getContactExcludeActionKey(contact);
    try {
      setOnlySendToActionContactKey(actionKey);
      const res = await marketingService.addContactsToIncludeList([payload]);
      if (res.responseCode === '00') {
        toast.success(ft('contactAddedToInclude'));
        await refreshAllIncludedContacts();
      } else {
        toast.error(res.responseMessage || ft('addContactFailed'));
      }
    } catch (error) {
      console.error('Only-send-to contact error:', error);
      toast.error(ft('addContactFailed'));
    } finally {
      setOnlySendToActionContactKey(null);
    }
  };

  const handleRemoveFromOnlySendTo = async (contact) => {
    const contactIncludeId = getContactIncludeId(contact);
    if (!contactIncludeId) {
      toast.warning(ft('cannotRemoveContact'));
      return;
    }
    try {
      setRemoveFromOnlySendToActionKey(contactIncludeId);
      const res = await marketingService.deleteContactFromIncludeList(contactIncludeId);
      if (res.responseCode === '00') {
        toast.success(ft('contactRemovedFromInclude'));
        await refreshAllIncludedContacts();
      } else {
        toast.error(res.responseMessage || ft('removeContactFailed'));
      }
    } catch (error) {
      console.error('Remove from only-send-to error:', error);
      toast.error(ft('removeContactFailed'));
    } finally {
      setRemoveFromOnlySendToActionKey(null);
    }
  };

  useEffect(() => {
    if (!audienceFocusOpen) return undefined;
    refreshAllExcludedContacts().catch((error) => {
      console.error('Excluded contacts fetch error:', error);
    });
    refreshAllIncludedContacts().catch((error) => {
      console.error('Included contacts fetch error:', error);
    });
    return undefined;
  }, [audienceFocusOpen]);

  useEffect(() => {
    if (currentStep !== 2) return undefined;
    fetchExcludedPage(1).catch((error) => {
      console.error('Excluded contacts fetch error:', error);
    });
    fetchOnlySendToPage(1).catch((error) => {
      console.error('Only-send-to contacts fetch error:', error);
    });
    return undefined;
  }, [currentStep]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const [templateRes, contactRes, campaignRes, groupRes] = await Promise.all([
          marketingService.fetchTemplatesList(),
          draftCampaignId
            ? marketingService.getCampaignContacts(draftCampaignId, 1, CAMPAIGN_CONTACTS_PAGE_LIMIT)
            : marketingService.getContacts(1, CAMPAIGN_CONTACTS_PAGE_LIMIT),
          marketingService.getCampaigns(),
          marketingService.getAudienceGroups()
        ]);

        const templateList = parseTemplatesApiResponse(templateRes);
        if (templateList.length > 0) {
          // Task #9: keep every Meta status so Step 1 can render non-APPROVED
          // templates as disabled rows; selectability is enforced at render.
          setTemplates(templateList);
        } else if (templateRes?.responseCode && templateRes.responseCode !== '00') {
          console.warn('Templates:', templateRes.responseMessage || 'Request failed');
          setTemplates([]);
        }

        applyContactsResponse(contactRes, 1);

        if (groupRes?.data && Array.isArray(groupRes.data)) {
          setGroups(groupRes.data);
        } else if (groupRes?.response?.data && Array.isArray(groupRes.response.data)) {
          setGroups(groupRes.response.data);
        }

        if (campaignRes?.data && Array.isArray(campaignRes.data)) {
          setPastCampaigns(sortCampaignsByDateDesc(campaignRes.data));
          setAllCampaignNames(campaignRes.data.map((c) => (c.campaign_name || c.campaignName || '').toLowerCase()).filter(Boolean));
        } else if (campaignRes?.response?.data && Array.isArray(campaignRes.response.data)) {
          setPastCampaigns(sortCampaignsByDateDesc(campaignRes.response.data));
          setAllCampaignNames(campaignRes.response.data.map((c) => (c.campaign_name || c.campaignName || '').toLowerCase()).filter(Boolean));
        } else {
          const campaignList = parseCampaignsApiList(campaignRes);
          setPastCampaigns(sortCampaignsByDateDesc(campaignList));
          setAllCampaignNames(campaignList.map((c) => (c.campaign_name || c.campaignName || '').toLowerCase()).filter(Boolean));
        }
      } catch (error) {
        console.error("Fetch error:", error);
        // Fallback for demo if APIs fail
        setTemplates([]);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (campaignData.activeGroupId) {
      setSearchResults([]);
      setSearchLoading(false);
      return undefined;
    }

    // Previous-campaign list is filtered client-side from loaded campaign contacts.
    if (isFilteredAudiencePreviousCampaign(campaignData.audienceMode, campaignData.previousCampaignId)) {
      setSearchResults([]);
      setSearchLoading(false);
      return undefined;
    }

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
        const usesServerAudienceFilters =
          campaignData.audienceMode === AUDIENCE_MODE.ALL
          || campaignData.audienceMode === AUDIENCE_MODE.CUSTOM_FILTER;

        // Filtered Audience / All Contacts: search through v2 so demographic +
        // previous-campaign include/exclude filters stay applied.
        if (usesServerAudienceFilters) {
          const digitQuery = sanitizeDigits(query);
          const includeCampaignIds =
            campaignData.audienceMode === AUDIENCE_MODE.CUSTOM_FILTER
              ? appliedIncludeCampaignIdsRef.current
              : [];
          const excludeCampaignIds =
            campaignData.audienceMode === AUDIENCE_MODE.CUSTOM_FILTER
              ? appliedExcludeCampaignIdsRef.current
              : [];
          const apiFilters = buildAudienceContactsV2Filters(campaignData.audienceFilters, {
            contactNumber: digitQuery,
            includeCampaignIds,
            excludeCampaignIds,
          });
          const contactRes = await marketingService.getContactsV2(
            1,
            FILTERED_AUDIENCE_PAGE_LIMIT,
            apiFilters,
          );
          if (requestId !== searchRequestRef.current) return;

          if (contactRes?.responseCode && contactRes.responseCode !== '00') {
            setSearchResults([]);
            if (contactRes?.responseMessage) toast.error(contactRes.responseMessage);
            return;
          }

          let rows = parseContactsApiRows(contactRes, normalizeContactApiRow);
          const needle = query.toLowerCase();
          const digitOnly = digitQuery.length > 0 && sanitizeDigits(query) === query.replace(/\s+/g, '');
          if (!digitOnly) {
            rows = rows.filter((contact) => {
              const name = String(
                contact?.name || contact?.contact_name || contact?.contactName || '',
              ).toLowerCase();
              const phone = String(contact?.contact_number || contact?.mobile || '');
              const email = String(contact?.contact_email || contact?.email || '').toLowerCase();
              return name.includes(needle) || phone.includes(query) || email.includes(needle);
            });
          }
          setSearchResults(rows);
          return;
        }

        // POST /Campaign/v1.0/searchContact { userid, searchText }
        const res = await marketingService.searchContacts(query);
        if (requestId !== searchRequestRef.current) return;

        if (res?.responseCode === '00') {
          const raw = res?.data || res?.response?.data || res?.response || [];
          const rows = Array.isArray(raw) ? raw.map(normalizeContactApiRow) : [];
          const scopedRows = scopeSearchResultsToAudienceFilters(
            rows,
            campaignData.audienceFilters,
            { neverInPastCampaign: Boolean(campaignData.neverInPastCampaign) },
          );
          setSearchResults(scopedRows);
        } else {
          setSearchResults([]);
          if (res?.responseMessage) toast.error(res.responseMessage);
        }
      } catch (error) {
        console.error('Contact search error:', error);
        if (requestId === searchRequestRef.current) {
          setSearchResults([]);
          toast.error(ft('searchContactsFailed'));
        }
      } finally {
        if (requestId === searchRequestRef.current) setSearchLoading(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [
    searchQuery,
    campaignData.activeGroupId,
    campaignData.audienceMode,
    campaignData.previousCampaignId,
    campaignData.audienceFilters,
    campaignData.neverInPastCampaign,
    filteredPreviousCampaignIds,
    filteredPreviousCampaignAction,
    ft,
  ]);

  // Steps Configuration
  const steps = [
    { id: 1, title: ft('stepWhatToSend'), icon: Layout },
    { id: 2, title: ft('stepWhoReceives'), icon: Users },
    { id: 3, title: ft('stepWhenToSend'), icon: Calendar },
    { id: 4, title: ft('stepTryItFirst'), icon: Smartphone },
    { id: 5, title: ft('stepReviewSend'), icon: Send }
  ];

  const selectedTemplate = useMemo(() => 
    templates.find(t => t.id === campaignData.templateId || t.name === campaignData.templateName),
    [templates, campaignData.templateId, campaignData.templateName]
  );

  const segregatedTemplates = useMemo(() => {
    const isConsentMode = campaignData.consentMode === 'consent';
    return templates.filter((t) => {
      const isConsent = isConsentTemplate(t);
      return isConsentMode ? isConsent : !isConsent;
    });
  }, [templates, campaignData.consentMode]);

  const filteredStep1Templates = useMemo(() => {
    const query = (templateSearch || '').trim().toLowerCase();
    if (!query) return segregatedTemplates;
    return segregatedTemplates.filter((t) => (t.name || '').toLowerCase().includes(query));
  }, [segregatedTemplates, templateSearch]);

  const selectedTemplateHeaderFormat = useMemo(() => {
    if (!selectedTemplate) return '';
    const components = parseTemplateComponents(selectedTemplate);
    const header = components.find((c) => c.type === 'HEADER');
    return String(header?.format || '').toUpperCase();
  }, [selectedTemplate]);

  const tenantMediaItems = useMemo(
    () => parseTenantMediaItems(tenantMediaResponse).filter((item) => getTenantMediaItemUrl(item)),
    [tenantMediaResponse],
  );

  const tenantMediaPagination = useMemo(
    () => getTenantMediaPagination(tenantMediaResponse),
    [tenantMediaResponse],
  );

  useEffect(() => {
    if (selectedTemplateHeaderFormat !== 'IMAGE') {
      setTenantMediaResponse(null);
      setTenantMediaError('');
      setTenantMediaPage(1);
      return undefined;
    }

    let cancelled = false;
    (async () => {
      setTenantMediaLoading(true);
      setTenantMediaError('');
      try {
        const response = await fetchTenantMedia({ pageIndex: '1', recordPerPage: '8' });
        if (cancelled) return;
        setTenantMediaResponse(response);
        setTenantMediaPage(1);
        if (!isTenantMediaSuccess(response)) {
          setTenantMediaError(
            response?.responseMessage || response?.message || ft('mediaLibraryLoadFailed'),
          );
        }
      } catch (error) {
        if (cancelled) return;
        console.error('Tenant media fetch error:', error);
        setTenantMediaError(error?.message || ft('mediaLibraryLoadFailed'));
        setTenantMediaResponse(null);
      } finally {
        if (!cancelled) setTenantMediaLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedTemplateHeaderFormat, selectedTemplate?.id, selectedTemplate?.templateId, selectedTemplate?.name]);

  const bulkExcelSpec = useMemo(
    () => getBulkExcelSpec(selectedTemplate),
    [selectedTemplate]
  );

  const handleDownloadBulkRecipientSample = () => {
    if (!campaignData.templateId || !selectedTemplate) {
      toast.warning(ft('excelSampleRequired'));
      return;
    }

    const {
      columns,
      headerSlots,
      bodySlots,
      buttonSlots,
      varHeaders,
      bodyExamples,
      bodyUsesNamed,
      buttonExamples,
      buttonUrlSlots,
    } = bulkExcelSpec;
    const exampleVars = varHeaders.map((colKey, i) => {
      if (i < headerSlots) {
        return colKey === 'header_media'
          ? 'https://example.com/image.jpg'
          : `Example_header_${colKey}`;
      }
      if (i < headerSlots + bodySlots) {
        const bodyIdx = i - headerSlots;
        if (bodyExamples[bodyIdx]) return bodyExamples[bodyIdx];
        if (bodyUsesNamed) return `Example_${colKey}`;
        return `Example_body_${bodyIdx + 1}`;
      }
      const btnIdx = i - headerSlots - bodySlots;
      if (buttonExamples[btnIdx]) return buttonExamples[btnIdx];
      return ft('buttonSuffixPlaceholder');
    });
    const sampleRow = ['919876543210', ...exampleVars];

    try {
      const dataSheet = XLSX.utils.aoa_to_sheet([columns, sampleRow]);
      dataSheet['!cols'] = columns.map((h) => ({ wch: Math.min(Math.max(String(h).length, 12), 28) }));

      const guideRows = [
        ['Field', 'Description'],
        [
          'number',
          'WhatsApp number with country code, digits only (e.g. 919876543210).',
        ],
        ...columns.slice(1).map((col, idx) => {
          if (idx < headerSlots) {
            if (col === 'header_media') {
              return [
                col,
                `Header: public URL for the template media header (image, video, or document). Template: "${selectedTemplate.name || ''}".`,
              ];
            }
            return [
              col,
              `Header: value for "${col}" in the template header. Template: "${selectedTemplate.name || ''}".`,
            ];
          }
          if (idx < headerSlots + bodySlots) {
            const bodyIdx = idx - headerSlots;
            const bodyLabel = bulkExcelSpec.bodyUsesNamed
              ? `{{${bulkExcelSpec.bodyKeys[bodyIdx]}}}`
              : `{{${bodyIdx + 1}}}`;
            return [
              col,
              `Body: value for ${bodyLabel} (column "${col}"). Template: "${selectedTemplate.name || ''}".`,
            ];
          }
          const btnIdx = idx - headerSlots - bodySlots;
          const slot = buttonUrlSlots?.[btnIdx];
          return [
            col,
            `Button "${slot?.buttonText || col}": personalized part added to the end of the link (suffix only, e.g. ?mobile=919876543210). Not the full URL. Template: "${selectedTemplate.name || ''}".`,
          ];
        }),
      ];
      const guideSheet = XLSX.utils.aoa_to_sheet(guideRows);
      guideSheet['!cols'] = [{ wch: 12 }, { wch: 72 }];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, dataSheet, ft('recipients'));
      XLSX.utils.book_append_sheet(wb, guideSheet, 'Column guide');

      const fname = `campaign_recipients_${safeTemplateFilenamePart(selectedTemplate.name)}.xlsx`;
      XLSX.writeFile(wb, fname);
      toast.success(ft('toastSampleExcelDownloaded'));
    } catch (err) {
      console.error(err);
      toast.error(ft('excelGenerateFailed'));
    }
  };

  // Initialize header/body param arrays when template changes (positional + named beta API).
  useEffect(() => {
    if (!selectedTemplate) return;

    const components = parseTemplateComponents(selectedTemplate);
    const headerComponent = components.find((c) => c.type === 'HEADER');
    const bodyVars = getTemplateBodyVariables(selectedTemplate);
    const headerTextVars = getTemplateHeaderTextVariables(selectedTemplate);
    const buttonUrlVars = getTemplateButtonUrlVariables(selectedTemplate);
    const isMediaHeader =
      headerComponent &&
      ['IMAGE', 'VIDEO', 'DOCUMENT'].includes(headerComponent.format);

    setCampaignData((prev) => ({
      ...prev,
      bodyParams: Array(bodyVars.count).fill(''),
      buttonParams: buttonUrlVars.slots.map((s) => s.exampleSuffix || ''),
      headerParams: isMediaHeader
        ? ['']
        : Array(headerTextVars.count).fill(''),
      templateMetaId: selectedTemplate.id || selectedTemplate.templateId,
      languageCode: selectedTemplate.language || 'en',
      templateName: selectedTemplate.name,
    }));
  }, [selectedTemplate]);

  const handleNext = () => {
    // Validation for steps
    if (currentStep === 1 && !campaignData.templateId) {
      toast.warning(ft('selectTemplateFirst'));
      return;
    }
    if (
      currentStep === 2 &&
      campaignData.audienceInputMode === 'audience' &&
      !getStepReadiness(2).ready
    ) {
      toast.warning(getStepReadiness(2).hint || ft('audienceIncomplete'));
      return;
    }
    if (currentStep === 2 && campaignData.audienceInputMode === 'excel') {
      const up = campaignData.bulkExcelUpload;
      if (!up?.response || !isB2bUploadSuccess({ ok: true, data: up.response })) {
        toast.warning(ft('excelWaitingForUpload'));
        return;
      }
    }
    setCurrentStep(prev => Math.min(prev + 1, 5));
  };
  
  const handleBack = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const handleSelectCampaignType = (type, options = {}) => {
    setCampaignTypeSelected(true);
    const initialSelected =
      Array.isArray(options.preselectedContacts) && options.preselectedContacts.length > 0
        ? options.preselectedContacts.map((c) => buildCampaignMember(c))
        : [];

    setCampaignData((prev) => ({
      ...prev,
      consentMode: type === 'consent' ? 'consent' : 'normal',
      selectedContacts: initialSelected,
      templateId: '',
      templateName: '',
      languageCode: 'en',
    }));

    setCurrentStep(1);
  };

  // WhatsApp Mockup Sub-component
  const WhatsAppMockup = ({ template, bodyParams, headerParams }) => {
    const bodyVars = getTemplateBodyVariables(template);

    const renderContent = () => {
      const text = getTemplateBodyDisplayText(template);
      let result = text || '';
      bodyVars.keys.forEach((key, idx) => {
        const val = bodyParams[idx];
        const placeholder = bodyVars.usesNamed ? `{{${key}}}` : `{{${idx + 1}}}`;
        const replacement = val
          ? `<span class="bg-[#dbeafe] text-[#1e40af] font-bold px-1 rounded">${String(val).replace(/</g, '&lt;')}</span>`
          : placeholder;
        if (bodyVars.usesNamed) {
          result = result.replace(
            new RegExp(`\\{\\{${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\}\\}`, 'g'),
            replacement
          );
        }
        result = result.replace(new RegExp(`\\{\\{${idx + 1}\\}\\}`, 'g'), replacement);
      });
      return <div className="break-words" dangerouslySetInnerHTML={{ __html: result }} />;
    };

    const components = parseTemplateComponents(template);

    const header = components.find(c => c.type === 'HEADER');
    const body = components.find(c => c.type === 'BODY');
    const footer = components.find(c => c.type === 'FOOTER');
    const buttonsArr = components.find(c => c.type === 'BUTTONS')?.buttons || components.filter(c => c.type === 'BUTTON');

    return (
      <div className="w-[260px] h-[520px] bg-[#0c0c0c] rounded-[2.5rem] p-2 border-[5px] border-[#1f1f1f] shadow-xl relative overflow-hidden group">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-5 bg-[#1f1f1f] rounded-b-2xl z-20" />
        
        <div className="w-full h-full bg-[#efeae2] rounded-[2.8rem] overflow-hidden flex flex-col relative">
          {/* Header */}
          <div className="bg-[#1e3a8a] pt-9 pb-3 px-4 text-white flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-slate-200 border border-white/20 flex items-center justify-center text-[#1e3a8a] font-bold">
               B
            </div>
            <div className="flex-1">
              <p className="text-[13px] font-semibold leading-tight">{ft('previewBusiness')}</p>
              <p className="text-[10px] opacity-80">{ft('previewOnline')}</p>
            </div>
            <div className="flex gap-3 opacity-90">
                <Wifi size={14} />
                <Battery size={14} className="rotate-90" />
            </div>
          </div>

          {/* Chat Background Pattern (Simulated) */}
          <div className="absolute inset-x-0 bottom-0 top-24 opacity-[0.03] pointer-events-none" 
               style={{ backgroundImage: 'url("https://w0.peakpx.com/wallpaper/580/630/HD-wallpaper-whatsapp-bg-cool-dark-graphy-pattern.jpg")', backgroundSize: '200px' }} />

          {/* Message Content */}
          <div className="flex-1 p-3 overflow-y-auto z-10">
            <div className="bg-white rounded-xl rounded-tl-none shadow-sm max-w-[92%] relative animate-in slide-in-from-left duration-300">
              {/* Media Header */}
              {header && (header.format === 'IMAGE' || header.format === 'VIDEO') && (
                <div className="p-1">
                  <div className="aspect-video bg-slate-100 rounded-lg flex items-center justify-center overflow-hidden">
                    {headerParams[0] ? (
                        <img src={headerParams[0]} alt="Header" className="w-full h-full object-cover" />
                    ) : (
                        <div className="flex flex-col items-center gap-1 text-slate-400">
                            {header.format === 'IMAGE' ? <ImageIcon size={24} /> : <PlayCircle size={24} />}
                            <span className="text-[10px]">{ft('mediaPlaceholder')}</span>
                        </div>
                    )}
                  </div>
                </div>
              )}

              {header && header.type === 'HEADER' && header.format === 'TEXT' && (
                  <div className="px-3 pt-3 pb-1 font-bold text-[13px] text-slate-900">
                      {header.text}
                  </div>
              )}

              {/* Body */}
              <div className="px-3 py-2 text-[12.5px] leading-[1.4] text-slate-800">
                {body ? renderContent() : ft('previewFallback')}
              </div>

              {/* Footer */}
              {footer && (
                <div className="px-3 pb-2 text-[11px] text-slate-400">
                  {footer.text}
                </div>
              )}

              <div className="px-2 pb-1 flex justify-end">
                <span className="text-[10px] text-slate-400 flex items-center gap-1">
                    19:34 <Check size={10} className="text-[#53bdeb]" />
                </span>
              </div>
            </div>

            {/* Buttons */}
            {buttonsArr.map((btn, i) => (
                <div key={i} className="mt-1 max-w-[92%] flex flex-col gap-1">
                    <div className="bg-white p-2.5 rounded-xl shadow-sm text-[#1d4ed8] font-semibold text-[13px] text-center border-t border-slate-50">
                        {btn.text}
                    </div>
                </div>
            ))}
          </div>

          {/* Input Area */}
          <div className="p-2.5 bg-[#f0f2f5] flex items-center gap-2">
            <div className="flex-1 bg-white rounded-full px-4 py-2 text-[12px] text-slate-400 shadow-sm border border-slate-100 italic">
               {ft('previewMessage')}
            </div>
            <div className="w-10 h-10 rounded-full bg-[#1d4ed8] flex items-center justify-center text-white shadow-md">
               <Send size={18} fill="white" />
            </div>
          </div>
        </div>
      </div>
    );
  };

  const handleTemplatePreviewMouseMove = (e) => {
    setPreviewMousePos({ x: e.clientX, y: e.clientY });
  };

  // Step 1: Template Selection
  const renderStep1 = () => {
    const tplComponents = selectedTemplate ? parseTemplateComponents(selectedTemplate) : [];
    const tplHeader = tplComponents.find(c => c.type === 'HEADER');
    const bodyVars = selectedTemplate
      ? getTemplateBodyVariables(selectedTemplate)
      : { keys: [], usesNamed: false, examples: [], count: 0 };
    const buttonUrlVars = selectedTemplate
      ? getTemplateButtonUrlVariables(selectedTemplate)
      : { slots: [], count: 0 };
    const isMediaHeader = tplHeader && ['IMAGE', 'VIDEO', 'DOCUMENT'].includes(tplHeader.format);
    const headerTextVars = selectedTemplate ? getTemplateHeaderTextVariables(selectedTemplate) : { count: 0 };
    const hasHeaderVars = headerTextVars.count > 0;
    const needsHeaderInput = isMediaHeader || hasHeaderVars;
    const needsBodyInput = campaignData.bodyParams.length > 0;
    const needsButtonInput = buttonUrlVars.count > 0;
    const needsCustomization = needsHeaderInput || needsBodyInput || needsButtonInput;
    const personalizeFieldCount =
      (isMediaHeader ? 1 : headerTextVars.count)
      + campaignData.bodyParams.length
      + buttonUrlVars.count;

    return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="h-full flex flex-col" data-tour="cc-template">
      {pendingConsentCount > 0 && (
        <div className="mb-3 shrink-0 rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 via-amber-50/90 to-orange-50 p-3.5 sm:p-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-300/80 text-amber-700 shadow-2xs">
                <ShieldAlert size={20} className="text-amber-600" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs sm:text-sm font-bold text-amber-950 truncate">
                    {pendingConsentCount} {pendingConsentCount === 1 ? 'contact has' : 'contacts have'} consent pending
                  </h4>
                  <span className="shrink-0 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200/80 text-amber-900 border border-amber-300">
                    Consent Advised
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-amber-800/90 leading-relaxed max-w-xl">
                  Meta mandates verified opt-in before sending marketing broadcasts. Asking for consent first prevents user spam reports and keeps your WhatsApp quality score high.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <button
                type="button"
                onClick={() =>
                  navigate('/dashboard/campaign/consent', {
                    state: {
                      targetContacts: pendingConsentContacts,
                      returnToStep: 1,
                    },
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white text-xs font-semibold shadow-md shadow-amber-600/20 active:scale-[0.98] transition-all cursor-pointer"
              >
                <ShieldCheck size={14} />
                <span>Get Consent</span>
                <ArrowRight size={13} className="ml-0.5" />
              </button>
            </div>
          </div>
        </div>
      )}
      <StepCard
        stepLabel={ft('stepLabel1')}
        title={
          campaignData.templateId
            ? selectedTemplate?.name || ''
            : campaignData.consentMode === 'consent'
            ? 'Choose Consent Template'
            : ft('chooseYourMessage')
        }
        icon={Layout}
        className="flex-1"
        headerRight={
          <div className="flex items-center gap-2">
            <CampaignTourHelpButton stepKey={createCampaignHelpStep.TEMPLATE} setCurrentStep={setCurrentStep} />
            {!campaignData.templateId ? (
              <>
                <div className="relative w-[min(100%,220px)]">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8696a0]" size={13} />
                  <input
                    type="text"
                    placeholder={
                      campaignData.consentMode === 'consent'
                        ? 'Search consent templates...'
                        : ft('templateSearchPlaceholder')
                    }
                    className="w-full rounded-lg border border-[#e9edef] bg-white py-1.5 pl-8 pr-3 text-[11px] text-[#111b21] outline-none transition-colors placeholder:text-[#8696a0] focus:border-[#1d4ed8]"
                    value={templateSearch}
                    onChange={(e) => setTemplateSearch(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    navigate('/dashboard/template/create', {
                      state: campaignData.consentMode === 'consent' ? { preselectPurpose: 'CONSENT' } : undefined,
                    })
                  }
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold text-white transition-colors ${
                    campaignData.consentMode === 'consent'
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : 'bg-[#1d4ed8] hover:bg-[#1e40af]'
                  }`}
                >
                  <Plus size={14} />{' '}
                  {campaignData.consentMode === 'consent' ? 'New Consent Template' : ft('createNewTemplate')}
                </button>
              </>
            ) : (
              <button
                onClick={() => {
                  setCampaignData({ ...campaignData, templateId: '', templateName: '' });
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-[#667781] hover:text-[#1d4ed8] bg-[#f0f2f5] hover:bg-[#eff6ff] rounded-lg border border-[#e9edef] transition-all"
              >
                <RefreshCw size={12} /> {ft('chooseAnotherTemplate')}
              </button>
            )}
          </div>
        }
        noPad
      >
        {!campaignData.templateId ? (
          <div className="divide-y divide-[#f0f2f5]" onMouseMove={handleTemplatePreviewMouseMove}>
            {filteredStep1Templates.map((tmpl, index) => {
              const meta = getTemplateListRowMeta(tmpl, ft);
              const TypeIcon = meta.icon;
              const isConsent = isConsentTemplate(tmpl);
              const isSelectable = tmpl.status === 'APPROVED';
              const statusLabel = humanizeLabel(tmpl.status) || 'N/A';
              return (
                <div
                  key={tmpl.id}
                  title={!isSelectable ? ft('templateNotSelectable', { status: statusLabel }) : undefined}
                  className={`group flex w-full items-center gap-2 px-4 py-2.5 transition-colors ${isSelectable ? 'hover:bg-[#f8fafc]' : 'opacity-60 bg-[#fafbfc]'}`}
                >
                  <button
                    type="button"
                    aria-disabled={!isSelectable}
                    onClick={() => {
                      if (!isSelectable) return;
                      setCampaignData({ ...campaignData, templateId: tmpl.id, templateName: tmpl.name, languageCode: tmpl.language });
                      setTemplateSearch('');
                    }}
                    className={`flex min-w-0 flex-1 items-center gap-2 text-left ${!isSelectable ? 'cursor-not-allowed' : ''}`}
                  >
                    <span className="w-5 shrink-0 text-center text-[11px] font-semibold tabular-nums text-[#94a3b8]">
                      {index + 1}
                    </span>
                    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${meta.boxClass}`}>
                      <TypeIcon size={14} strokeWidth={2.25} aria-hidden />
                    </div>
                    <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
                      <span className={`truncate text-[12px] font-semibold text-[#111b21] transition-colors ${isSelectable ? 'group-hover:text-[#1d4ed8]' : ''}`}>
                        {tmpl.name}
                      </span>
                      {isConsent && (
                        <span className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                          <ShieldCheck size={11} className="text-amber-700" />
                          Consent
                        </span>
                      )}
                      <span className="shrink-0 text-[10px] text-[#cbd5e1]" aria-hidden>·</span>
                      <span className="shrink-0 text-[10px] font-medium text-[#667781]">{meta.label}</span>
                      <span className="shrink-0 text-[9px] font-medium text-[#8696a0] bg-[#f0f2f5] px-1.5 py-0.5 rounded">
                        {humanizeLabel(tmpl.category || 'marketing')}
                      </span>
                      <span className="shrink-0 text-[9px] font-medium text-[#8696a0] bg-[#f0f2f5] px-1.5 py-0.5 rounded">
                        {formatLanguageLabel(tmpl.language)}
                      </span>
                      {meta.replyButtonCount > 0 ? (
                        <span className="shrink-0 text-[9px] font-semibold text-[#1e40af] bg-[#eff6ff] border border-[#bfdbfe] px-1.5 py-0.5 rounded-full">
                          {meta.replyButtonCount === 1 ? ft('hasReplyButton', { count: meta.replyButtonCount }) : ft('hasReplyButtons', { count: meta.replyButtonCount })}
                        </span>
                      ) : null}
                      {!isSelectable && (
                        <span className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                          {statusLabel}
                        </span>
                      )}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => e.stopPropagation()}
                    onMouseEnter={() => setHoveredPreviewTemplate(tmpl)}
                    onMouseLeave={() => setHoveredPreviewTemplate(null)}
                    title={t('whatsappMessages.previewTemplateTitle')}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#e9edef] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#54656f] transition-colors hover:border-[#bfdbfe] hover:bg-[#eff6ff] hover:text-[#1d4ed8]"
                  >
                    <Eye size={14} />
                    {t('common.view')}
                  </button>
                </div>
              );
            })}
            {segregatedTemplates.length === 0 ? (
              campaignData.consentMode === 'consent' ? (
                <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                  <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center text-amber-700 mb-3 border border-amber-200">
                    <ShieldAlert size={24} />
                  </div>
                  <p className="text-[14px] font-bold text-slate-800 mb-1">No Consent Templates Found</p>
                  <p className="text-[12px] text-slate-500 max-w-md mb-4">
                    Consent campaigns require an approved WhatsApp template with Opt-in / Opt-out quick replies (Meta UTILITY category).
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard/template/create', { state: { preselectPurpose: 'CONSENT' } })}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-sm transition-all"
                  >
                    <Plus size={14} />
                    Create Consent Template
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Search size={24} className="text-[#e9edef] mb-2" />
                  <p className="text-[12px] font-semibold text-[#667781]">{ft('noApprovedTemplates')}</p>
                  <p className="text-[11px] text-[#8696a0] mt-0.5">{ft('noApprovedTemplatesHint')}</p>
                </div>
              )
            ) : filteredStep1Templates.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Search size={24} className="text-[#e9edef] mb-2" />
                <p className="text-[12px] font-semibold text-[#667781]">No matching templates found</p>
                <p className="text-[11px] text-[#8696a0] mt-0.5">Try a different search query</p>
              </div>
            ) : null}
          </div>
        ) : (
          (() => {
            const selectedMeta = getTemplateListRowMeta(selectedTemplate, ft);
            const SelectedTypeIcon = selectedMeta.icon;
            return (
          <div className="flex flex-col animate-in fade-in duration-300">
            <div className="flex items-center gap-2.5 border-b border-[#e9edef] bg-[#f8fafc] px-4 py-2.5">
              <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${selectedMeta.boxClass}`}>
                <SelectedTypeIcon size={14} strokeWidth={2.25} aria-hidden />
              </div>
              <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
                <span className="shrink-0 text-[10px] font-medium text-[#667781]">{selectedMeta.label}</span>
                <span className="shrink-0 text-[9px] font-medium text-[#8696a0] bg-white border border-[#e9edef] px-1.5 py-0.5 rounded">
                  {humanizeLabel(selectedTemplate?.category || 'marketing')}
                </span>
                <span className="shrink-0 text-[9px] font-medium text-[#8696a0] bg-white border border-[#e9edef] px-1.5 py-0.5 rounded">
                  {formatLanguageLabel(selectedTemplate?.language)}
                </span>
                {selectedMeta.replyButtonCount > 0 ? (
                  <span className="shrink-0 text-[9px] font-semibold text-[#1e40af] bg-[#eff6ff] border border-[#bfdbfe] px-1.5 py-0.5 rounded-full">
                    {selectedMeta.replyButtonCount === 1 ? ft('hasReplyButton', { count: selectedMeta.replyButtonCount }) : ft('hasReplyButtons', { count: selectedMeta.replyButtonCount })}
                  </span>
                ) : null}
              </div>
              {selectedTemplate?.status && selectedTemplate.status !== 'APPROVED' ? (
                <span
                  className="inline-flex shrink-0 items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-800 border border-amber-300"
                  title={ft('templateNotSelectable', { status: humanizeLabel(selectedTemplate.status) })}
                >
                  <AlertTriangle size={10} aria-hidden />
                  {humanizeLabel(selectedTemplate.status)}
                </span>
              ) : null}
              <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold text-[#16a34a]">
                <CheckCircle2 size={13} aria-hidden />
                {ft('selectedBadge')}
              </span>
            </div>

            {needsCustomization ? (
              <div className="space-y-4 p-4" data-tour="cc-variables">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[12px] font-semibold text-[#111b21]">{ft('personalization')}</p>
                    <p className="mt-0.5 text-[10px] text-[#667781]">
                      {personalizeFieldCount > 0
                        ? (personalizeFieldCount === 1
                          ? ft('fieldsToComplete', { count: personalizeFieldCount })
                          : ft('fieldsToCompletePlural', { count: personalizeFieldCount }))
                        : ft('addHeaderMediaToContinue')}
                    </p>
                  </div>
                  <CampaignTourHelpButton stepKey={createCampaignHelpStep.VARIABLES} setCurrentStep={setCurrentStep} />
                </div>

                {isMediaHeader && (
                  <div className="space-y-3 rounded-xl border border-[#e9edef] bg-white p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[#667781]">
                      {ft('headerFormatLabel', { format: humanizeLabel(tplHeader.format) })}
                    </p>
                    {campaignData.headerParams[0] ? (
                      <div className="flex items-center gap-3 rounded-xl border border-[#86efac] bg-[#f0fdf4] p-3">
                        {tplHeader.format === 'IMAGE' && /^https?:\/\//i.test(campaignData.headerParams[0]) ? (
                          <img
                            src={campaignData.headerParams[0]}
                            alt={ft('selectedHeaderAlt')}
                            className="h-14 w-14 shrink-0 rounded-lg border border-[#bbf7d0] object-cover"
                          />
                        ) : (
                          <CheckCircle2 size={16} className="shrink-0 text-[#16a34a]" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-semibold text-[#15803d]">{humanizeLabel(tplHeader.format)} ready</p>
                          <p className="truncate text-[10px] text-[#16a34a]/80">{campaignData.headerParams[0]}</p>
                        </div>
                        {tplHeader.format === 'IMAGE' && /^https?:\/\//i.test(campaignData.headerParams[0]) ? (
                          <button
                            type="button"
                            onClick={() => setTenantMediaPreview({
                              url: campaignData.headerParams[0],
                              label: ft('selectedHeaderImage'),
                            })}
                            className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-[#bbf7d0] bg-white px-2 py-1 text-[10px] font-semibold text-[#15803d] transition-colors hover:border-[#86efac] hover:bg-[#f0fdf4]"
                          >
                            <Eye size={12} />
                            {ft('view')}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => setCampaignData({ ...campaignData, headerParams: [''] })}
                          className="shrink-0 text-[10px] font-semibold text-[#667781] transition-colors hover:text-[#e53935]"
                        >
                          {ft('remove')}
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="relative flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#e9edef] bg-[#f8fafc] px-3 py-4 transition-colors hover:border-[#93c5fd] hover:bg-white">
                          <input
                            type="file"
                            className="absolute inset-0 cursor-pointer opacity-0"
                            onChange={(e) => handleMediaUpload(e, tplHeader.format)}
                            accept={tplHeader.format === 'IMAGE' ? 'image/*' : tplHeader.format === 'VIDEO' ? '.mp4,video/mp4' : '.pdf'}
                          />
                          {isUploading ? (
                            <>
                              <Loader2 size={16} className="animate-spin text-[#1d4ed8]" />
                              <span className="text-[11px] font-medium text-[#667781]">{ft('mediaUploading')}</span>
                            </>
                          ) : (
                            <>
                              <UploadCloud size={16} className="text-[#1d4ed8]" />
                              <span className="text-[11px] font-medium text-[#111b21]">
                                {ft('uploadNewMedia', { format: humanizeLabel(tplHeader.format).toLowerCase() })}
                              </span>
                            </>
                          )}
                        </div>

                        {tplHeader.format === 'IMAGE' ? (
                          <>
                            <div className="flex items-center gap-3">
                              <div className="h-px flex-1 bg-[#e9edef]" />
                              <span className="text-[10px] font-medium uppercase tracking-wide text-[#8696a0]">{ft('orDivider')}</span>
                              <div className="h-px flex-1 bg-[#e9edef]" />
                            </div>

                            <div className="space-y-3 rounded-xl border border-[#e9edef] bg-[#f8fafc] p-3">
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <p className="text-[12px] font-semibold text-[#111b21]">{ft('chooseFromLibrary')}</p>
                                  <p className="mt-0.5 text-[10px] text-[#667781]">
                                    {ft('chooseFromLibraryHint')}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => loadTenantMediaLibrary(tenantMediaPage)}
                                  disabled={tenantMediaLoading}
                                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#e9edef] bg-white px-2 py-1 text-[10px] font-semibold text-[#54656f] transition-colors hover:border-[#bfdbfe] hover:text-[#1d4ed8] disabled:opacity-50"
                                  title={ft('refreshMediaLibrary')}
                                >
                                  <RefreshCw size={12} className={tenantMediaLoading ? 'animate-spin' : ''} />
                                  {ft('refresh')}
                                </button>
                              </div>

                              {tenantMediaLoading ? (
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                  {Array.from({ length: 4 }).map((_, idx) => (
                                    <div
                                      key={idx}
                                      className="aspect-square animate-pulse rounded-xl border border-[#e9edef] bg-white"
                                    />
                                  ))}
                                </div>
                              ) : tenantMediaError ? (
                                <div className="flex items-start gap-2 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2.5">
                                  <AlertCircle size={14} className="mt-0.5 shrink-0 text-[#dc2626]" />
                                  <p className="text-[11px] text-[#b91c1c]">{tenantMediaError}</p>
                                </div>
                              ) : tenantMediaItems.length === 0 ? (
                                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#e9edef] bg-white px-4 py-8 text-center">
                                  <ImageIcon size={22} className="mb-2 text-[#cbd5e1]" />
                                  <p className="text-[11px] font-medium text-[#475569]">{ft('noImagesInLibrary')}</p>
                                  <p className="mt-0.5 text-[10px] text-[#94a3b8]">{ft('noImagesInLibraryHint')}</p>
                                </div>
                              ) : (
                                <>
                                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                    {tenantMediaItems.map((item, idx) => {
                                      const url = getTenantMediaItemUrl(item);
                                      const isSelected = campaignData.headerParams[0] === url;
                                      return (
                                        <div
                                          key={url || idx}
                                          className={`overflow-hidden rounded-xl border bg-white text-left transition-all ${
                                            isSelected
                                              ? 'border-[#1d4ed8] ring-2 ring-[#bfdbfe] ring-offset-1'
                                              : 'border-[#e9edef] hover:border-[#93c5fd] hover:shadow-sm'
                                          }`}
                                        >
                                          <div className="relative aspect-square overflow-hidden bg-[#f1f5f9]">
                                            <img
                                              src={url}
                                              alt={ft('mediaLibraryImageAlt', { n: idx + 1 })}
                                              className="h-full w-full object-cover"
                                            />
                                            {isSelected ? (
                                              <span className="absolute right-2 top-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#1d4ed8] text-white shadow-sm">
                                                <Check size={12} strokeWidth={3} />
                                              </span>
                                            ) : null}
                                          </div>
                                          <div className="border-t border-[#f1f5f9] p-2">
                                            <div className="flex gap-1">
                                              <button
                                                type="button"
                                                onClick={() => setTenantMediaPreview({ url, label: ft('mediaPreviewImageLabel', { n: idx + 1 }) })}
                                                className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#e9edef] bg-white px-1.5 py-1 text-[10px] font-semibold text-[#54656f] transition-colors hover:border-[#bfdbfe] hover:text-[#1d4ed8]"
                                              >
                                                <Eye size={11} />
                                                {ft('view')}
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => handleSelectTenantMedia(url)}
                                                className={`inline-flex flex-1 items-center justify-center gap-1 rounded-lg px-1.5 py-1 text-[10px] font-semibold transition-colors ${
                                                  isSelected
                                                    ? 'bg-[#1d4ed8] text-white'
                                                    : 'border border-[#dbeafe] bg-[#eff6ff] text-[#1d4ed8] hover:bg-[#dbeafe]'
                                                }`}
                                              >
                                                {isSelected ? <Check size={11} /> : <Plus size={11} />}
                                                {isSelected ? ft('selectedBadge') : ft('use')}
                                              </button>
                                            </div>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                  {tenantMediaPagination.totalPages > 1 ? (
                                    <div className="flex items-center justify-between gap-2 pt-1">
                                      <button
                                        type="button"
                                        disabled={tenantMediaLoading || tenantMediaPage <= 1}
                                        onClick={() => loadTenantMediaLibrary(tenantMediaPage - 1)}
                                        className="rounded-lg border border-[#e9edef] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#54656f] transition-colors hover:border-[#bfdbfe] hover:text-[#1d4ed8] disabled:opacity-40"
                                      >
                                        {ft('previous')}
                                      </button>
                                      <p className="text-[10px] text-[#8696a0]">
                                        {ft('page', { current: tenantMediaPage, total: tenantMediaPagination.totalPages })}
                                      </p>
                                      <button
                                        type="button"
                                        disabled={tenantMediaLoading || tenantMediaPage >= tenantMediaPagination.totalPages}
                                        onClick={() => loadTenantMediaLibrary(tenantMediaPage + 1)}
                                        className="rounded-lg border border-[#e9edef] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#54656f] transition-colors hover:border-[#bfdbfe] hover:text-[#1d4ed8] disabled:opacity-40"
                                      >
                                        {t('common.next')}
                                      </button>
                                    </div>
                                  ) : null}
                                </>
                              )}
                            </div>
                          </>
                        ) : null}
                      </>
                    )}
                    <div className="relative">
                      <Globe className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8696a0]" size={12} />
                      <input
                        type="text"
                        value={campaignData.headerParams[0] || ''}
                        onChange={(e) => setCampaignData({ ...campaignData, headerParams: [e.target.value] })}
                        placeholder={ft('pastePublicUrlPlaceholder')}
                        className="w-full rounded-lg border border-[#e9edef] bg-[#f8fafc] py-2 pl-8 pr-3 text-[11px] text-[#111b21] outline-none transition-colors placeholder:text-[#8696a0] focus:border-[#1d4ed8]"
                      />
                    </div>
                  </div>
                )}

                {hasHeaderVars ? (
                  <div className="space-y-2 rounded-xl border border-[#e9edef] bg-white p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[#667781]">{ft('headerVariables')}</p>
                    <div className="grid grid-cols-2 gap-2">
                      {campaignData.headerParams.map((param, idx) => (
                        <div key={idx}>
                          <label className="mb-1 block text-[9px] font-medium text-[#8696a0]">{ft('headerVarLabel', { n: idx + 1 })}</label>
                          <input type="text" value={param} onChange={(e) => { const p = [...campaignData.headerParams]; p[idx] = e.target.value; setCampaignData({ ...campaignData, headerParams: p }); }} placeholder={ft('headerVarPlaceholder')} className="w-full rounded-lg border border-[#e9edef] bg-[#f8fafc] px-2.5 py-2 text-[11px] text-[#111b21] outline-none transition-colors focus:border-[#1d4ed8]" />
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                {needsBodyInput ? (
                  <div className="space-y-2 rounded-xl border border-[#e9edef] bg-white p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[#667781]">{ft('messageVariables')}</p>
                    <div className="grid grid-cols-2 gap-2">
                      {campaignData.bodyParams.map((param, idx) => {
                        const varLabel = bodyVars.usesNamed
                          ? `{{${bodyVars.keys[idx]}}}`
                          : `{{${idx + 1}}}`;
                        const exampleVal =
                          bodyVars.examples[idx] ||
                          ['Customer name', 'Service type', 'Link or offer', ft('dateLabel'), 'Amount'][idx] ||
                          bodyVars.keys[idx] ||
                          `Value ${idx + 1}`;
                        return (
                          <div key={idx}>
                            <label className="mb-1 flex items-center gap-1 text-[9px] font-medium text-[#1e40af]">
                              <span className="rounded bg-[#dbeafe] px-1 py-0.5 text-[8px] font-bold text-[#1d4ed8]">{varLabel}</span>
                              {bodyVars.examples[idx] ? (
                                <span className="font-normal text-[#8696a0]">e.g. {bodyVars.examples[idx]}</span>
                              ) : null}
                            </label>
                            <input type="text" value={param} onChange={(e) => { const p = [...campaignData.bodyParams]; p[idx] = e.target.value; setCampaignData({ ...campaignData, bodyParams: p }); }} placeholder={String(exampleVal)} className="w-full rounded-lg border border-[#e9edef] bg-[#f8fafc] px-2.5 py-2 text-[11px] text-[#111b21] outline-none transition-colors focus:border-[#1d4ed8]" />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                {needsButtonInput ? (
                  <div className="space-y-2 rounded-xl border border-[#e9edef] bg-white p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[#667781]">{ft('buttonLinks')}</p>
                    <div className="space-y-2">
                      {buttonUrlVars.slots.map((slot, idx) => (
                        <div key={slot.columnKey}>
                          <label className="mb-1 block text-[9px] font-medium text-[#1e40af]">{slot.buttonText}</label>
                          {slot.urlBase ? (
                            <p className="mb-1 truncate text-[9px] text-[#8696a0]" title={slot.urlBase}>{ft('startsWith', { url: slot.urlBase })}</p>
                          ) : null}
                          <input
                            type="text"
                            value={campaignData.buttonParams[idx] || ''}
                            onChange={(e) => {
                              const p = [...campaignData.buttonParams];
                              p[idx] = e.target.value;
                              setCampaignData({ ...campaignData, buttonParams: p });
                            }}
                            placeholder={slot.exampleSuffix || ft('buttonSuffixPlaceholder')}
                            className="w-full rounded-lg border border-[#e9edef] bg-[#f8fafc] px-2.5 py-2 text-[11px] text-[#111b21] outline-none transition-colors focus:border-[#1d4ed8]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="px-4 py-6">
                <div className="flex items-center gap-2.5 rounded-xl border border-[#86efac] bg-[#f0fdf4] px-4 py-3">
                  <CheckCircle2 size={16} className="shrink-0 text-[#16a34a]" />
                  <p className="text-[12px] font-semibold text-[#15803d]">{ft('readyNoFields')}</p>
                </div>
                <p className="mt-2 text-center text-[10px] text-[#8696a0]">{ft('previewShownOnRight')}</p>
              </div>
            )}
          </div>
            );
          })()
        )}
      </StepCard>
    </motion.div>
    );
  };

  // Step 2: Contacts
  const isApiSearchActive = !campaignData.activeGroupId && searchQuery.trim().length > 0;

  const filteredContacts = useMemo(() => {
    let result = isApiSearchActive ? [...searchResults] : [...contacts];

    if (!isApiSearchActive && campaignData.activeGroupId && Array.isArray(groups)) {
        const activeGroup = groups.find(g => g.id === campaignData.activeGroupId);
        if (activeGroup?.members && Array.isArray(activeGroup.members)) {
            result = activeGroup.members;
        } else {
            result = result.filter(c => c.groupId === campaignData.activeGroupId);
        }
    }

    if (!isApiSearchActive && searchQuery && Array.isArray(result)) {
        const query = searchQuery.toLowerCase();
        result = result.filter(c => {
            const rowQuery = (
              c.contact_name
              || c.contactName
              || c.fullName
              || c.full_name
              || c.name
              || ''
            ).toLowerCase();
            const phoneQuery = (c.contact_number || c.phone || c.mobile || '');
            const rawTags = c.tags;
            const safeTags = Array.isArray(rawTags) ? rawTags : (typeof rawTags === 'string' ? rawTags.split(',').map(t => t.trim()).filter(Boolean) : []);
            
            return rowQuery.includes(query) || 
                   phoneQuery.includes(query) ||
                   safeTags.some(t => t.toLowerCase().includes(query));
        });
    }

    if (tagSearch && Array.isArray(result)) {
        const query = tagSearch.toLowerCase();
        result = result.filter(c => {
            const rawTags = c.tags;
            const safeTags = Array.isArray(rawTags) ? rawTags : (typeof rawTags === 'string' ? rawTags.split(',').map(t => t.trim()).filter(Boolean) : []);
            return safeTags.some(t => t.toLowerCase().includes(query));
        });
    }

    const sanitizedResult = Array.isArray(result) ? result : [];
    return sanitizedResult;
  }, [contacts, searchResults, groups, campaignData.activeGroupId, searchQuery, tagSearch, isApiSearchActive]);

  const usesServerContactPagination =
    !campaignData.activeGroupId && !searchQuery.trim() && !tagSearch.trim();

  const pendingConsentContacts = useMemo(() => {
    const list = Array.isArray(filteredContacts) && filteredContacts.length > 0
      ? filteredContacts
      : (Array.isArray(contacts) ? contacts : []);
    return list.filter((c) => getContactOptInState(c) === 'pending');
  }, [filteredContacts, contacts]);

  const pendingConsentCount = pendingConsentContacts.length;

  const focusCustomFilterContacts = useMemo(() => {
    if (campaignData.audienceMode !== AUDIENCE_MODE.CUSTOM_FILTER) return [];
    if (isFilteredAudiencePreviousCampaign(campaignData.audienceMode, campaignData.previousCampaignId)) {
      return [];
    }
    if (searchQuery.trim()) return searchResults;
    return filterSourceContacts;
  }, [
    campaignData.audienceMode,
    campaignData.previousCampaignId,
    filterSourceContacts,
    searchQuery,
    searchResults,
  ]);

  const customFilterMatchedTotal = filteredAudiencePagination.totalItems;
  /** Shared v2 list total for All Contacts + Filtered Audience (non–previous-campaign). */
  const serverAudienceMatchedTotal = customFilterMatchedTotal;

  const filteredAudienceBadgeTotal = useMemo(() => {
    if (campaignData.audienceMode !== AUDIENCE_MODE.CUSTOM_FILTER) return 0;
    if (isFilteredAudiencePreviousCampaign(campaignData.audienceMode, campaignData.previousCampaignId)) {
      // Always reflect current selection — do not fall back to campaign size after Clear.
      return campaignData.selectedContacts.length;
    }
    return customFilterMatchedTotal;
  }, [
    campaignData.audienceMode,
    campaignData.previousCampaignId,
    campaignData.selectedContacts.length,
    customFilterMatchedTotal,
  ]);

  const focusServerListMatchedTotal = (() => {
    const usesServerFilterList =
      campaignData.audienceMode === AUDIENCE_MODE.ALL
      || (
        campaignData.audienceMode === AUDIENCE_MODE.CUSTOM_FILTER
        && !isFilteredAudiencePreviousCampaign(campaignData.audienceMode, campaignData.previousCampaignId)
      );
    if (usesServerFilterList && searchQuery.trim()) {
      return searchResults.length;
    }
    if (usesServerFilterList) return serverAudienceMatchedTotal;
    return filteredAudienceBadgeTotal;
  })();

  const selectedPreviousCampaign = useMemo(
    () => pastCampaigns.find((c) => String(c.id ?? c.campaign_id ?? '') === String(campaignData.previousCampaignId ?? '')),
    [pastCampaigns, campaignData.previousCampaignId],
  );
  const previousCampaignName = getCampaignDisplayName(selectedPreviousCampaign, ft);

  const audienceSummaryBase = useMemo(() => ({
    audienceMode: campaignData.audienceMode,
    totalContacts: contactPagination.totalItems,
    excludedTotal: excludedPagination.totalItems,
    includedTotal: onlySendToPagination.totalItems,
    selectedCount: campaignData.selectedContacts.length,
    previousCampaignName,
    previousCampaignContactTotal: previousCampaignPagination.totalItems,
    filteredTotal: filteredAudienceBadgeTotal,
    audienceFilters: campaignData.audienceFilters,
    filtersActive: hasActiveAudienceFilters(campaignData.audienceFilters),
    previousCampaignId: campaignData.previousCampaignId,
  }), [
    campaignData.audienceMode,
    campaignData.audienceFilters,
    campaignData.previousCampaignId,
    contactPagination.totalItems,
    excludedPagination.totalItems,
    onlySendToPagination.totalItems,
    campaignData.selectedContacts.length,
    previousCampaignName,
    previousCampaignPagination.totalItems,
    filteredAudienceBadgeTotal,
  ]);

  const isImplicitAllContactsSelected =
    audienceFocusOpen
    && campaignData.audienceMode === AUDIENCE_MODE.ALL
    && campaignData.selectedContacts.length === 0
    && serverAudienceMatchedTotal > 0
    && !allContactsClearedInFocus;

  const isImplicitFilteredAudienceSelected =
    audienceFocusOpen
    && campaignData.audienceMode === AUDIENCE_MODE.CUSTOM_FILTER
    && !isFilteredAudiencePreviousCampaign(campaignData.audienceMode, campaignData.previousCampaignId)
    && campaignData.selectedContacts.length === 0
    // Only after an explicit Select All (cleared flag false) — never on open / filter change.
    && !filterAudienceClearedInFocus
    && customFilterMatchedTotal > 0;

  const isImplicitAudienceSelected = isImplicitAllContactsSelected || isImplicitFilteredAudienceSelected;

  const serverAudienceEffectiveSelectedCount = (() => {
    if (isImplicitAllContactsSelected || isImplicitFilteredAudienceSelected) {
      return Math.max(0, serverAudienceMatchedTotal - filteredAudienceExcludedContacts.length);
    }
    return campaignData.selectedContacts.length;
  })();

  const treatEmptyAllContactsAsFullAudience =
    campaignData.audienceMode === AUDIENCE_MODE.ALL
    && campaignData.selectedContacts.length === 0
    && (
      audienceFocusOpen
        ? serverAudienceMatchedTotal > 0
        : contactPagination.totalItems > 0
    )
    && (isImplicitAllContactsSelected || confirmedAllContactsAudience)
    && (
      filteredAudienceExcludedContacts.length === 0
      || Math.max(0, serverAudienceMatchedTotal - filteredAudienceExcludedContacts.length) > 0
    );

  const treatEmptyCustomFilterAsFullAudience =
    campaignData.audienceMode === AUDIENCE_MODE.CUSTOM_FILTER
    && !isFilteredAudiencePreviousCampaign(campaignData.audienceMode, campaignData.previousCampaignId)
    && campaignData.selectedContacts.length === 0
    && customFilterMatchedTotal > 0
    && (isImplicitFilteredAudienceSelected || confirmedFilteredAudience)
    && Math.max(0, customFilterMatchedTotal - filteredAudienceExcludedContacts.length) > 0;

  const compactImplicitAllSelected =
    !audienceFocusOpen
    && campaignData.audienceMode === AUDIENCE_MODE.ALL
    && campaignData.selectedContacts.length === 0
    && confirmedAllContactsAudience;

  const compactContactSelectionOptions = useMemo(() => {
    // Focus mode renders in a portal; skip expensive key-set builds for the hidden compact list.
    if (audienceFocusOpen) {
      return { implicitAllSelected: false };
    }

    if (campaignData.selectedContacts.length > 0) {
      return {
        recipientKeySet: buildSelectedContactKeySet(campaignData.selectedContacts),
      };
    }

    if (!audienceFocusConfigured) {
      return { implicitAllSelected: false };
    }

    switch (campaignData.audienceMode) {
      case AUDIENCE_MODE.EXCEPT:
        return {
          selectionMode: 'all_except_excluded',
          excludedKeySet: buildContactIdentityKeySet(allExcludedContacts, getContactIdentityKeys),
        };
      case AUDIENCE_MODE.ONLY_THESE:
        return {
          recipientKeySet: buildContactIdentityKeySet(allIncludedContacts, getContactIdentityKeys),
        };
      case AUDIENCE_MODE.CUSTOM_FILTER:
        if (isFilteredAudiencePreviousCampaign(campaignData.audienceMode, campaignData.previousCampaignId)) {
          return {
            recipientKeySet: buildSelectedContactKeySet(campaignData.selectedContacts),
          };
        }
        if (campaignData.selectedContacts.length > 0) {
          return {
            recipientKeySet: buildSelectedContactKeySet(campaignData.selectedContacts),
          };
        }
        if (treatEmptyCustomFilterAsFullAudience) {
          // Full filtered set lives on the server; compact list cannot materialize every id.
          // When exclusions exist, use all_except_excluded so excluded rows render unchecked.
          if (filteredAudienceExcludedContacts.length > 0) {
            return {
              selectionMode: 'all_except_excluded',
              excludedKeySet: buildContactIdentityKeySet(filteredAudienceExcludedContacts, getContactIdentityKeys),
            };
          }
          // No exclusions — all rows render as checked.
          return { implicitAllSelected: true };
        }
        return { recipientKeySet: new Set() };
      case AUDIENCE_MODE.ALL:
      default:
        // When implicit all is selected with exclusions, use all_except_excluded so
        // excluded rows render unchecked while the rest stay checked.
        if (compactImplicitAllSelected && filteredAudienceExcludedContacts.length > 0) {
          return {
            selectionMode: 'all_except_excluded',
            excludedKeySet: buildContactIdentityKeySet(filteredAudienceExcludedContacts, getContactIdentityKeys),
          };
        }
        return {
          implicitAllSelected: compactImplicitAllSelected,
        };
    }
  }, [
    audienceFocusOpen,
    audienceFocusConfigured,
    campaignData.audienceMode,
    campaignData.previousCampaignId,
    campaignData.selectedContacts,
    allExcludedContacts,
    allIncludedContacts,
    compactImplicitAllSelected,
    treatEmptyCustomFilterAsFullAudience,
    filteredAudienceExcludedContacts,
  ]);

  const compactAudienceSummary = useMemo(
    () => getAudienceModeSummary({
      ...audienceSummaryBase,
      filteredTotal: (
        confirmedFilteredAudience
        || (campaignData.audienceMode === AUDIENCE_MODE.CUSTOM_FILTER && customFilterMatchedTotal > 0)
      )
        ? customFilterMatchedTotal
        : audienceSummaryBase.filteredTotal,
      selectedCount: (
        confirmedFilteredAudience
        && campaignData.selectedContacts.length === 0
        && filteredAudienceExcludedContacts.length > 0
      )
        ? Math.max(0, customFilterMatchedTotal - filteredAudienceExcludedContacts.length)
        : audienceSummaryBase.selectedCount,
      treatEmptyAsAllSelected:
        campaignData.audienceMode === AUDIENCE_MODE.CUSTOM_FILTER
        && confirmedFilteredAudience
        && campaignData.selectedContacts.length === 0
        && filteredAudienceExcludedContacts.length === 0
        && customFilterMatchedTotal > 0,
      translate: ft,
    }),
    [
      audienceSummaryBase,
      confirmedFilteredAudience,
      campaignData.audienceMode,
      campaignData.selectedContacts.length,
      filteredAudienceExcludedContacts.length,
      customFilterMatchedTotal,
      ft,
    ],
  );

  const focusAudienceSummary = useMemo(
    () => getAudienceModeSummary({
      ...audienceSummaryBase,
      totalContacts: isImplicitAllContactsSelected
        ? serverAudienceMatchedTotal
        : audienceSummaryBase.totalContacts,
      filteredTotal: (
        isImplicitAllContactsSelected || isImplicitFilteredAudienceSelected
      )
        ? serverAudienceMatchedTotal
        : audienceSummaryBase.filteredTotal,
      selectedCount: (
        isImplicitAllContactsSelected || isImplicitFilteredAudienceSelected
      )
        ? (
          filteredAudienceExcludedContacts.length > 0
            ? serverAudienceEffectiveSelectedCount
            : 0
        )
        : audienceSummaryBase.selectedCount,
      treatEmptyAsAllSelected:
        isImplicitAudienceSelected && filteredAudienceExcludedContacts.length === 0,
      translate: ft,
    }),
    [
      audienceSummaryBase,
      isImplicitAudienceSelected,
      isImplicitAllContactsSelected,
      isImplicitFilteredAudienceSelected,
      serverAudienceEffectiveSelectedCount,
      serverAudienceMatchedTotal,
      filteredAudienceExcludedContacts.length,
      ft,
    ],
  );

  const launchRecipientCount = useMemo(
    () => getAudienceModeSummary({
      ...audienceSummaryBase,
      totalContacts: treatEmptyAllContactsAsFullAudience
        ? (audienceFocusOpen ? serverAudienceMatchedTotal : contactPagination.totalItems)
        : audienceSummaryBase.totalContacts,
      filteredTotal: treatEmptyCustomFilterAsFullAudience
        ? serverAudienceMatchedTotal
        : audienceSummaryBase.filteredTotal,
      selectedCount: (
        (treatEmptyAllContactsAsFullAudience || treatEmptyCustomFilterAsFullAudience)
        && filteredAudienceExcludedContacts.length > 0
      )
        ? Math.max(0, serverAudienceMatchedTotal - filteredAudienceExcludedContacts.length)
        : audienceSummaryBase.selectedCount,
      treatEmptyAsAllSelected: (
        (
          treatEmptyAllContactsAsFullAudience
          && filteredAudienceExcludedContacts.length === 0
        )
        || (
          treatEmptyCustomFilterAsFullAudience
          && filteredAudienceExcludedContacts.length === 0
        )
      ),
      translate: ft,
    }).recipientCount,
    [
      audienceSummaryBase,
      treatEmptyAllContactsAsFullAudience,
      treatEmptyCustomFilterAsFullAudience,
      filteredAudienceExcludedContacts.length,
      serverAudienceMatchedTotal,
      audienceFocusOpen,
      contactPagination.totalItems,
      ft,
    ],
  );

  const compactAudienceDisplayLabel = useMemo(() => {
    if (campaignData.selectedContacts.length > 0) {
      const count = campaignData.selectedContacts.length;
      return ft(count === 1 ? 'contactsSelected' : 'contactsSelectedPlural', { count });
    }
    if (campaignData.audienceMode === AUDIENCE_MODE.ALL) {
      const allModeSummary = getAudienceModeSummary({
        ...audienceSummaryBase,
        totalContacts: treatEmptyAllContactsAsFullAudience
          ? (audienceFocusOpen ? serverAudienceMatchedTotal : contactPagination.totalItems)
          : audienceSummaryBase.totalContacts,
        selectedCount: (
          treatEmptyAllContactsAsFullAudience
          && filteredAudienceExcludedContacts.length > 0
        )
          ? Math.max(
              0,
              (audienceFocusOpen ? serverAudienceMatchedTotal : contactPagination.totalItems)
                - filteredAudienceExcludedContacts.length,
            )
          : audienceSummaryBase.selectedCount,
        translate: ft,
        treatEmptyAsAllSelected:
          treatEmptyAllContactsAsFullAudience
          && filteredAudienceExcludedContacts.length === 0,
      });
      if (allModeSummary.recipientCount === 0) return '';
      return allModeSummary.headline;
    }
    if (campaignData.audienceMode === AUDIENCE_MODE.CUSTOM_FILTER) {
      if (!audienceFocusConfigured || compactAudienceSummary.recipientCount === 0) return '';
      return compactAudienceSummary.headline;
    }
    if (!audienceFocusConfigured || compactAudienceSummary.recipientCount === 0) return '';
    return compactAudienceSummary.headline;
  }, [
    audienceFocusConfigured,
    campaignData.audienceMode,
    campaignData.selectedContacts.length,
    confirmedAllContactsAudience,
    compactImplicitAllSelected,
    ft,
    audienceSummaryBase,
    compactAudienceSummary.headline,
    compactAudienceSummary.recipientCount,
    treatEmptyAllContactsAsFullAudience,
    filteredAudienceExcludedContacts.length,
    serverAudienceMatchedTotal,
    audienceFocusOpen,
    contactPagination.totalItems,
  ]);

  const compactAudienceDisplayCount = audienceFocusConfigured
    ? launchRecipientCount
    : (
      campaignData.selectedContacts.length > 0
        ? campaignData.selectedContacts.length
        : confirmedAllContactsAudience
          ? contactPagination.totalItems
          : confirmedFilteredAudience
            ? customFilterMatchedTotal
            : 0
    );

  const isPreviousCampaignAudienceMode = isFilteredAudiencePreviousCampaign(
    campaignData.audienceMode,
    campaignData.previousCampaignId,
  );

  const isFilteredAudienceMode =
    campaignData.audienceMode === AUDIENCE_MODE.CUSTOM_FILTER
    && !isPreviousCampaignAudienceMode;

  const areAllMatchingContactsSelected = (() => {
    if (isImplicitAllContactsSelected || isImplicitFilteredAudienceSelected) {
      return filteredAudienceExcludedContacts.length === 0;
    }
    const selectedCount = campaignData.selectedContacts.length;
    if (selectedCount === 0) return false;

    if (isFilteredAudienceMode) {
      return customFilterMatchedTotal > 0 && selectedCount >= customFilterMatchedTotal;
    }

    if (isPreviousCampaignAudienceMode) {
      const previousTotal = previousCampaignPagination.totalItems;
      return previousTotal > 0 && selectedCount >= previousTotal;
    }

    if (campaignData.audienceMode === AUDIENCE_MODE.ALL) {
      const total = audienceFocusOpen ? serverAudienceMatchedTotal : contactPagination.totalItems;
      return total > 0 && selectedCount >= total;
    }

    return false;
  })();

  const canClearAudienceSelection =
    campaignData.selectedContacts.length > 0
    || isImplicitAudienceSelected
    || filteredAudienceExcludedContacts.length > 0;

  const focusContactSelectionOptions = useMemo(() => {
    if (isImplicitAllContactsSelected || isImplicitFilteredAudienceSelected) {
      return {
        selectionMode: 'all_except_excluded',
        excludedKeySet: buildSelectedContactKeySet(filteredAudienceExcludedContacts),
      };
    }
    return null;
  }, [
    isImplicitAllContactsSelected,
    isImplicitFilteredAudienceSelected,
    filteredAudienceExcludedContacts,
  ]);

  const audienceModeSummary = compactAudienceSummary;

  const focusAllModeContacts = useMemo(() => {
    if (campaignData.audienceMode !== AUDIENCE_MODE.ALL) return [];
    if (searchQuery.trim()) return searchResults;
    return filterSourceContacts;
  }, [campaignData.audienceMode, filterSourceContacts, searchQuery, searchResults]);

  const focusPreviousCampaignContacts = useMemo(() => {
    if (!isFilteredAudiencePreviousCampaign(campaignData.audienceMode, campaignData.previousCampaignId)) {
      return [];
    }
    return applyClientContactFilters(previousCampaignContacts, { searchQuery, tagSearch });
  }, [
    campaignData.audienceMode,
    campaignData.previousCampaignId,
    previousCampaignContacts,
    searchQuery,
    tagSearch,
  ]);

  const focusMergedLists = useMemo(() => {
    const filters = { searchQuery, tagSearch };
    const pool = isApiSearchActive ? searchResults : contacts;

    if (campaignData.audienceMode === AUDIENCE_MODE.ONLY_THESE) {
      const memberKeys = buildContactIdentityKeySet(allIncludedContacts, getContactIdentityKeys);
      const filteredPool = applyClientContactFilters(pool, filters);
      const { nonMembers } = splitContactsByMembership(filteredPool, memberKeys, getContactIdentityKeys);
      const primary = enrichContactsWithCampaignHistory(
        applyClientContactFilters(allIncludedContacts, filters),
        pool,
      );
      return {
        primary,
        secondary: nonMembers,
        primarySectionTitle: ft('willReceiveSection'),
        secondarySectionTitle: ft('addMoreContactsSection'),
      };
    }

    if (campaignData.audienceMode === AUDIENCE_MODE.EXCEPT) {
      const memberKeys = buildContactIdentityKeySet(allExcludedContacts, getContactIdentityKeys);
      const filteredPool = applyClientContactFilters(pool, filters);
      const primary = enrichContactsWithCampaignHistory(
        applyClientContactFilters(allExcludedContacts, filters),
        pool,
      );
      const secondary = filterContactsExcludingKeys(filteredPool, memberKeys, getContactIdentityKeys);
      return {
        primary,
        secondary,
        primarySectionTitle: ft('wontReceiveSection'),
        secondarySectionTitle: ft('allOtherContactsSection'),
      };
    }

    return {
      primary: [],
      secondary: [],
      primarySectionTitle: '',
      secondarySectionTitle: '',
    };
  }, [
    campaignData.audienceMode,
    allIncludedContacts,
    allExcludedContacts,
    contacts,
    searchResults,
    isApiSearchActive,
    searchQuery,
    tagSearch,
    ft,
  ]);

  const focusUsesServerContactPagination =
    isFilteredAudiencePreviousCampaign(campaignData.audienceMode, campaignData.previousCampaignId)
      ? Boolean(campaignData.previousCampaignId) && !searchQuery.trim() && !tagSearch.trim()
      : Boolean(searchQuery.trim())
        ? false
        : campaignData.audienceMode === AUDIENCE_MODE.ALL
          || campaignData.audienceMode === AUDIENCE_MODE.CUSTOM_FILTER
          || (!campaignData.activeGroupId && !tagSearch.trim());

  const isServerAudienceListPagination =
    campaignData.audienceMode === AUDIENCE_MODE.ALL
    || (
      campaignData.audienceMode === AUDIENCE_MODE.CUSTOM_FILTER
      && !isFilteredAudiencePreviousCampaign(campaignData.audienceMode, campaignData.previousCampaignId)
    );

  const focusContactPagination = isFilteredAudiencePreviousCampaign(
    campaignData.audienceMode,
    campaignData.previousCampaignId,
  )
    ? previousCampaignPagination
    : isServerAudienceListPagination
      ? filteredAudiencePagination
      : contactPagination;
  const focusContactCurrentPage = isFilteredAudiencePreviousCampaign(
    campaignData.audienceMode,
    campaignData.previousCampaignId,
  )
    ? previousCampaignCurrentPage
    : isServerAudienceListPagination
      ? filteredAudienceCurrentPage
      : contactCurrentPage;
  const focusContactsPageLoading = contactsPageLoading
    || allExcludedLoading
    || allIncludedLoading
    || previousCampaignPageLoading
    || previousCampaignLoading
    || (isServerAudienceListPagination && filterSourceLoading);

  const handlePrimaryMembershipToggle = async (contact) => {
    if (campaignData.audienceMode === AUDIENCE_MODE.EXCEPT) {
      const key = getExcludedListActionKey(contact);
      setMembershipActionKey(key);
      await handleIncludeContact(contact);
      setMembershipActionKey(null);
      return;
    }
    if (campaignData.audienceMode === AUDIENCE_MODE.ONLY_THESE) {
      const key = getIncludeListActionKey(contact);
      setMembershipActionKey(key);
      await handleRemoveFromOnlySendTo(contact);
      setMembershipActionKey(null);
    }
  };

  const handleSecondaryMembershipToggle = async (contact) => {
    if (campaignData.audienceMode === AUDIENCE_MODE.EXCEPT) {
      const key = getContactExcludeActionKey(contact);
      setMembershipActionKey(key);
      await handleExcludeContact(contact);
      setMembershipActionKey(null);
      return;
    }
    if (campaignData.audienceMode === AUDIENCE_MODE.ONLY_THESE) {
      const key = getContactExcludeActionKey(contact);
      setMembershipActionKey(key);
      await handleOnlySendToContact(contact);
      setMembershipActionKey(null);
    }
  };

  const resolveCampaignMembers = async () => {
    const fetchRawAudienceMembers = async () => {
      if (campaignData.audienceMode === AUDIENCE_MODE.CUSTOM_FILTER) {
      if (campaignData.selectedContacts.length > 0) {
        return campaignData.selectedContacts;
      }

      if (isFilteredAudiencePreviousCampaign(campaignData.audienceMode, campaignData.previousCampaignId)) {
        if (!campaignData.previousCampaignId) return [];
        const rows = await fetchAllPaginatedContactRows(
          (pageIndex) => marketingService.getCampaignContacts(
            campaignData.previousCampaignId,
            pageIndex,
            CAMPAIGN_CONTACTS_PAGE_LIMIT,
          ),
          normalizeContactApiRow,
        );
        return rows.map((contact) => buildCampaignMember(contact));
      }

      // Empty selection is only "all matching" after an explicit Select All / confirm.
      if (!treatEmptyCustomFilterAsFullAudience) {
        return [];
      }

      const source = await fetchAllFilteredAudienceContacts(
        campaignData.audienceFilters,
        appliedFilteredContactNumberRef.current,
        appliedExcludeCampaignIdsRef.current,
        appliedIncludeCampaignIdsRef.current,
      );
      const members = source.map((contact) => buildCampaignMember(contact));
      if (filteredAudienceExcludedContacts.length === 0) {
        return members;
      }
      return members.filter((member) =>
        !filteredAudienceExcludedContacts.some((excluded) =>
          selectedMemberMatchesContact(excluded, {
            id: member.member_id,
            member_id: member.member_id,
            contact_id: member.member_id,
            contact_number: member.contact_number,
            mobile: member.mobile,
          }),
        ),
      );
    }

    if (campaignData.audienceMode === AUDIENCE_MODE.ONLY_THESE) {
      const source = allIncludedContacts.length > 0
        ? allIncludedContacts
        : await fetchAllPaginatedContactRows(
          (pageIndex) => marketingService.getContactsToIncludeList(pageIndex, CAMPAIGN_CONTACTS_PAGE_LIMIT),
          normalizeIncludedContactApiRow,
        );
      return source.map((contact) => buildCampaignMember(contact));
    }

    if (campaignData.audienceMode === AUDIENCE_MODE.EXCEPT) {
      const [allContactRows, allExcludedRows] = await Promise.all([
        fetchAllContactsForCampaign(),
        allExcludedContacts.length > 0
          ? Promise.resolve(allExcludedContacts)
          : fetchAllPaginatedContactRows(
            (pageIndex) => marketingService.getContactsToExcludeList(pageIndex, CAMPAIGN_CONTACTS_PAGE_LIMIT),
            normalizeExcludedContactApiRow,
          ),
      ]);
      const excludedKeys = buildContactIdentityKeySet(allExcludedRows, getContactIdentityKeys);
      return allContactRows
        .filter((contact) => !getContactIdentityKeys(contact).some((key) => excludedKeys.has(key)))
        .map((contact) => buildCampaignMember(contact));
    }

    if (campaignData.selectedContacts.length > 0) {
      return campaignData.selectedContacts;
    }

    if (treatEmptyAllContactsAsFullAudience) {
      const allContactRows = await fetchAllFilteredAudienceContacts(
        campaignData.audienceFilters,
        appliedFilteredContactNumberRef.current,
        [],
      );
      const members = allContactRows.map((contact) => buildCampaignMember(contact));
      if (filteredAudienceExcludedContacts.length === 0) {
        return members;
      }
      return members.filter((member) =>
        !filteredAudienceExcludedContacts.some((excluded) =>
          selectedMemberMatchesContact(excluded, {
            id: member.member_id,
            member_id: member.member_id,
            contact_id: member.member_id,
            contact_number: member.contact_number,
            mobile: member.mobile,
          }),
        ),
      );
    }

      return [];
    };

    const raw = await fetchRawAudienceMembers();
    const consentMode = campaignData.consentMode || 'normal';
    const eligible = (Array.isArray(raw) ? raw : []).filter((m) => {
      const source = resolveContactForMember(m.member_id) || m;
      return isContactEligibleForConsentMode(source, consentMode);
    });

    const stripped = raw.length - eligible.length;
    if (stripped > 0) {
      if (consentMode === 'consent') {
        toast.warning(`${stripped} contact(s) were excluded because they are not pending consent.`);
      } else {
        toast.warning(`${stripped} contact(s) were excluded because they have not opted in.`);
      }
    }

    return eligible;
  };

  const toggleContact = async (contact) => {
    if (selectionActionLoading) return;

    if (!isContactEligibleForConsentMode(contact, campaignData.consentMode)) {
      const optState = getContactOptInState(contact);
      if (optState === 'opted_out') {
        toast.error('This contact has opted out and cannot be added to any campaign.');
      } else if (campaignData.consentMode === 'consent') {
        toast.warning('This contact has already consented and does not need a consent request.');
      } else {
        toast.warning('This contact has not opted in yet. Switch to "Gather Consent" mode to request consent.');
      }
      return;
    }

    const shouldResolveImplicitAllSelection =
      campaignData.audienceMode === AUDIENCE_MODE.ALL
      && campaignData.selectedContacts.length === 0
      && isImplicitAllContactsSelected;

    const shouldResolveImplicitFilteredSelection =
      campaignData.audienceMode === AUDIENCE_MODE.CUSTOM_FILTER
      && !isFilteredAudiencePreviousCampaign(campaignData.audienceMode, campaignData.previousCampaignId)
      && campaignData.selectedContacts.length === 0
      && isImplicitFilteredAudienceSelected;

    if (shouldResolveImplicitAllSelection || shouldResolveImplicitFilteredSelection) {
      // Instant toggle via exclusion set — same behavior for All Contacts + Filtered Audience.
      if (shouldResolveImplicitAllSelection) {
        setConfirmedAllContactsAudience(false);
      } else {
        setConfirmedFilteredAudience(false);
      }
      const alreadyExcluded = filteredAudienceExcludedContacts.some((excluded) =>
        selectedMemberMatchesContact(excluded, contact),
      );
      if (alreadyExcluded) {
        setFilteredAudienceExcludedContacts((prev) =>
          removeContactFromSelectedMembers(prev, contact),
        );
      } else {
        setFilteredAudienceExcludedContacts((prev) =>
          upsertContactInSelectedMembers(prev, contact),
        );
      }
      return;
    }

    // Compact mode (focus closed): implicit all/filtered selected via confirmed flags.
    // Toggle via exclusion set WITHOUT clearing confirmed flags — the confirmed
    // "all selected" state persists, and the excluded contact's checkbox unchecks.
    const shouldCompactImplicitAll =
      campaignData.audienceMode === AUDIENCE_MODE.ALL
      && campaignData.selectedContacts.length === 0
      && compactImplicitAllSelected;

    const shouldCompactImplicitFiltered =
      campaignData.audienceMode === AUDIENCE_MODE.CUSTOM_FILTER
      && !isFilteredAudiencePreviousCampaign(campaignData.audienceMode, campaignData.previousCampaignId)
      && campaignData.selectedContacts.length === 0
      && treatEmptyCustomFilterAsFullAudience;

    if (shouldCompactImplicitAll || shouldCompactImplicitFiltered) {
      const alreadyExcluded = filteredAudienceExcludedContacts.some((excluded) =>
        selectedMemberMatchesContact(excluded, contact),
      );
      if (alreadyExcluded) {
        setFilteredAudienceExcludedContacts((prev) =>
          removeContactFromSelectedMembers(prev, contact),
        );
      } else {
        setFilteredAudienceExcludedContacts((prev) =>
          upsertContactInSelectedMembers(prev, contact),
        );
      }
      return;
    }

    const isSelected = campaignData.selectedContacts.some((selected) =>
      selectedMemberMatchesContact(selected, contact),
    );

    setConfirmedAllContactsAudience(false);
    setConfirmedFilteredAudience(false);

    if (isSelected) {
      const nextSelected = removeContactFromSelectedMembers(campaignData.selectedContacts, contact);
      // Keep empty selection explicit so UI does not snap back to "implicit all".
      if (nextSelected.length === 0) {
        if (campaignData.audienceMode === AUDIENCE_MODE.ALL) {
          setAllContactsClearedInFocus(true);
          setFilteredAudienceExcludedContacts([]);
        }
        if (campaignData.audienceMode === AUDIENCE_MODE.CUSTOM_FILTER) {
          setFilterAudienceClearedInFocus(true);
          setFilteredAudienceExcludedContacts([]);
        }
      }
      setCampaignData((prev) => ({
        ...prev,
        selectedContacts: nextSelected,
      }));
      return;
    }

    setCampaignData((prev) => ({
      ...prev,
      selectedContacts: upsertContactInSelectedMembers(prev.selectedContacts, contact),
    }));
  };

  const handleSelectAllVisibleContacts = async () => {
    if (selectionActionLoading || areAllMatchingContactsSelected) return;
    if (filterSourceLoading || filteredPreviousCampaignApplying) return;

    const isPreviousCampaignMode = isFilteredAudiencePreviousCampaign(
      campaignData.audienceMode,
      campaignData.previousCampaignId,
    );
    const isServerListMode =
      campaignData.audienceMode === AUDIENCE_MODE.ALL
      || (
        campaignData.audienceMode === AUDIENCE_MODE.CUSTOM_FILTER
        && !isPreviousCampaignMode
      );

    // Implicit server list with exclusions: Select All just clears exclusions.
    if (
      isServerListMode
      && (isImplicitAllContactsSelected || isImplicitFilteredAudienceSelected)
    ) {
      if (campaignData.audienceMode === AUDIENCE_MODE.ALL) {
        setConfirmedAllContactsAudience(false);
        setAllContactsClearedInFocus(false);
      } else {
        setConfirmedFilteredAudience(false);
        setFilterAudienceClearedInFocus(false);
      }
      setFilteredAudienceExcludedContacts([]);
      return;
    }

    if (isImplicitAudienceSelected) return;

    try {
      setSelectionActionLoading(true);

      if (isServerListMode) {
        // While searching, Select All selects the current searchContact results.
        if (searchQuery.trim()) {
          if (campaignData.audienceMode === AUDIENCE_MODE.ALL) {
            setConfirmedAllContactsAudience(false);
            setAllContactsClearedInFocus(true);
          } else {
            setConfirmedFilteredAudience(false);
            setFilterAudienceClearedInFocus(true);
          }
          setFilteredAudienceExcludedContacts([]);
          setCampaignData((prev) => ({
            ...prev,
            selectedContacts: searchResults.map((row) => buildCampaignMember(row)),
          }));
          return;
        }

        // Restore "all matching selected" instantly.
        if (campaignData.audienceMode === AUDIENCE_MODE.ALL) {
          setConfirmedAllContactsAudience(false);
          setAllContactsClearedInFocus(false);
        } else {
          setConfirmedFilteredAudience(false);
          setFilterAudienceClearedInFocus(false);
        }
        setFilteredAudienceExcludedContacts([]);
        setCampaignData((prev) => ({
          ...prev,
          selectedContacts: [],
        }));
        return;
      }

      if (isPreviousCampaignMode) {
        if (!campaignData.previousCampaignId) return;
        const rows = await fetchAllPaginatedContactRows(
          (pageIndex) => marketingService.getCampaignContacts(
            campaignData.previousCampaignId,
            pageIndex,
            CAMPAIGN_CONTACTS_PAGE_LIMIT,
          ),
          normalizeContactApiRow,
        );
        setFilterAudienceClearedInFocus(false);
        setCampaignData((prev) => ({
          ...prev,
          selectedContacts: rows.map((row) => buildCampaignMember(row)),
        }));
        return;
      }

      const source = filteredContacts;
      setConfirmedAllContactsAudience(false);
      setAllContactsClearedInFocus(true);
      setCampaignData((prev) => {
        const existingKeys = buildContactIdentityKeySet(prev.selectedContacts, getContactIdentityKeys);
        const merged = [...prev.selectedContacts];
        source.forEach((row) => {
          if (!isContactEligibleForConsentMode(row, campaignData.consentMode)) return;
          const keys = getContactIdentityKeys(row);
          if (keys.some((key) => existingKeys.has(key))) return;
          const member = buildCampaignMember(row);
          if (!String(member.member_id ?? '').trim() && !String(member.contact_number ?? '').trim()) {
            return;
          }
          merged.push(member);
          keys.forEach((key) => existingKeys.add(key));
        });
        return { ...prev, selectedContacts: merged };
      });
    } catch (error) {
      console.error('Select all contacts failed:', error);
      toast.error(ft('updateContactSelectionFailed'));
    } finally {
      setSelectionActionLoading(false);
    }
  };

  const handleSelectAllOnPage = async () => {
    if (selectionActionLoading) return;
    if (filterSourceLoading || filteredPreviousCampaignApplying) return;

    const isPreviousCampaignMode = isFilteredAudiencePreviousCampaign(
      campaignData.audienceMode,
      campaignData.previousCampaignId,
    );
    const isServerListMode =
      campaignData.audienceMode === AUDIENCE_MODE.ALL
      || (
        campaignData.audienceMode === AUDIENCE_MODE.CUSTOM_FILTER
        && !isPreviousCampaignMode
      );

    // Contacts currently visible on the focused page (current page only).
    const pageContacts = isPreviousCampaignMode
      ? focusPreviousCampaignContacts
      : isServerListMode
        ? (campaignData.audienceMode === AUDIENCE_MODE.ALL
            ? focusAllModeContacts
            : focusCustomFilterContacts)
        : filteredContacts;

    if (!pageContacts || pageContacts.length === 0) return;

    try {
      setSelectionActionLoading(true);

      // Leave implicit "all selected" mode — we only want this page's contacts.
      if (isServerListMode) {
        if (campaignData.audienceMode === AUDIENCE_MODE.ALL) {
          setConfirmedAllContactsAudience(false);
          setAllContactsClearedInFocus(true);
        } else {
          setConfirmedFilteredAudience(false);
          setFilterAudienceClearedInFocus(true);
        }
        setFilteredAudienceExcludedContacts([]);
      } else if (isPreviousCampaignMode) {
        setFilterAudienceClearedInFocus(false);
      }

      setCampaignData((prev) => {
        const existingKeys = buildContactIdentityKeySet(prev.selectedContacts, getContactIdentityKeys);
        const merged = [...prev.selectedContacts];
        pageContacts.forEach((row) => {
          if (!isContactEligibleForConsentMode(row, campaignData.consentMode)) return;
          const keys = getContactIdentityKeys(row);
          if (keys.some((key) => existingKeys.has(key))) return;
          const member = buildCampaignMember(row);
          if (!String(member.member_id ?? '').trim() && !String(member.contact_number ?? '').trim()) {
            return;
          }
          merged.push(member);
          keys.forEach((key) => existingKeys.add(key));
        });
        return { ...prev, selectedContacts: merged };
      });
    } catch (error) {
      console.error('Select all on page failed:', error);
      toast.error(ft('updateContactSelectionFailed'));
    } finally {
      setSelectionActionLoading(false);
    }
  };

  const handleClearSelectedContacts = () => {
    setCampaignData((prev) => ({ ...prev, selectedContacts: [] }));
    setConfirmedAllContactsAudience(false);
    setConfirmedFilteredAudience(false);
    // Keep configured — empty selection is still a deliberate audience choice.

    if (audienceFocusOpen && campaignData.audienceMode === AUDIENCE_MODE.ALL) {
      setAllContactsClearedInFocus(true);
    }

    if (
      audienceFocusOpen
      && campaignData.audienceMode === AUDIENCE_MODE.CUSTOM_FILTER
    ) {
      // Covers both filtered criteria and previous-campaign list selection.
      setFilterAudienceClearedInFocus(true);
      setFilteredAudienceExcludedContacts([]);
    }

    if (!audienceFocusOpen) {
      // Compact mode: clear exclusions added via compact implicit toggle so
      // they don't persist as stale state after the audience is cleared.
      setFilteredAudienceExcludedContacts([]);
    }
  };

  const handleActiveGroupChange = (groupId) => {
    setCampaignData((prev) => ({ ...prev, activeGroupId: groupId }));
  };

  const handleGroupSelect = (group) => {
    const isSelected = campaignData.selectedGroupIds.includes(group.id);
    if (isSelected) {
        setCampaignData(prev => ({
            ...prev,
            selectedGroupIds: prev.selectedGroupIds.filter(id => id !== group.id)
        }));
        // Optional: Remove contacts belonging only to this group? Usually API handles groups.
    } else {
        setCampaignData(prev => ({
            ...prev,
            selectedGroupIds: [...prev.selectedGroupIds, group.id]
        }));
        // Fetch group members or mark group for selection
    }
  };

  const handleCreateGroup = async () => {
    // Conflict Check: Duplicate NamePrevention (Step 3 doc behavior)
    if (groups.some(g => (g.group_name || g.audienceGroupName || g.audience_group_name || g.name || '').toLowerCase() === newGroupName.trim().toLowerCase())) {
        toast.error(ft('groupNameExists'));
        return;
    }

    if (!newGroupName.trim()) {
        toast.warning(ft('groupNameRequired'));
        return;
    }
    if (campaignData.selectedContacts.length === 0) {
        toast.warning(ft('selectContactsForGroup'));
        return;
    }

    try {
        setIsCreatingGroup(true);
        const payload = {
            audienceGroupName: newGroupName.trim(),
            members: campaignData.selectedContacts
        };
        const res = await marketingService.createAudienceGroup(payload);
        if (res.responseCode === '00') {
            toast.success(ft('groupCreated'));
            // Chain Reaction: Refresh groups list
            const groupRes = await marketingService.getAudienceGroups();
            if (groupRes?.data) setGroups(groupRes.data);
            
            setNewGroupName('');
        } else {
            toast.error(res.responseMessage || ft('groupCreateFailed'));
        }
    } catch {
        toast.error(ft('groupCreateError'));
    } finally {
        setIsCreatingGroup(false);
    }
  };

  const readFileAsDataURL = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error || new Error('Could not read file'));
      reader.readAsDataURL(file);
    });

  const uploadExcelFile = async (file) => {
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.xlsx') && !lower.endsWith('.xls')) {
      toast.warning(ft('excelInvalidFile'));
      return;
    }
    if (!campaignData.templateId || !selectedTemplate) {
      toast.warning(ft('excelTemplateRequired'));
      return;
    }
    setExcelUploading(true);
    setCampaignData((prev) => ({ ...prev, bulkExcelUpload: null }));
    try {
      const file_data = await readFileAsDataURL(file);
      const { ok, status, data } = await uploadExcelDataUrl(file_data);
      if (isB2bUploadSuccess({ ok, data })) {
        const mapped = tryMapUploadResponseToContacts(data);
        setCampaignData((prev) => ({
          ...prev,
          bulkExcelUpload: { fileName: file.name, response: data },
          ...(mapped ? { selectedContacts: mapped } : {}),
        }));
        toast.success(getB2bUploadMessage(data) || ft('excelUploaded'));
      } else {
        const msg =
          getB2bUploadMessage(data) ||
          (typeof status === 'number' ? ft('excelUploadFailedStatus', { status }) : ft('excelUploadFailed'));
        toast.error(msg);
      }
    } catch (e) {
      console.error(e);
      toast.error(e?.message || ft('excelUploadFailed'));
    } finally {
      setExcelUploading(false);
    }
  };

  const renderStep2 = () => {
    const isContacts = campaignData.audienceInputMode === 'audience';
    const modeToggle = (
      <div className="flex items-center gap-1.5 bg-[#f0f2f5] rounded-full p-1 border border-[#e9edef]" role="tablist" data-tour="cc-mode-toggle">
        <button type="button" role="tab" aria-selected={isContacts}
          onClick={() => setCampaignData((prev) => ({ ...prev, audienceInputMode: 'audience', bulkExcelUpload: null }))}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all ${isContacts ? 'bg-[#1d4ed8] text-white shadow-sm' : 'text-[#667781] hover:text-[#111b21]'}`}
        ><Users size={12} /> {ft('audienceInputModeContacts')}</button>
        <span className="text-[10px] font-medium text-[#8696a0]">{ft('orDivider')}</span>
        <button type="button" role="tab" aria-selected={!isContacts}
          onClick={() => setCampaignData((prev) => ({ ...prev, audienceInputMode: 'excel' }))}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all ${!isContacts ? 'bg-[#1d4ed8] text-white shadow-sm' : 'text-[#667781] hover:text-[#111b21]'}`}
        ><FileSpreadsheet size={12} /> {ft('audienceInputModeExcel')}</button>
      </div>
    );

    return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="h-full min-h-0 flex flex-col" data-tour="cc-contacts">
      <StepCard
        stepLabel={ft('stepLabel2')}
        title={
          !isContacts ? (
            ft('uploadAudienceList')
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              <span>{ft('chooseYourAudience')}</span>
              {pendingConsentCount > 0 && (
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-medium text-amber-800">
                    <ShieldAlert size={12} className="text-amber-600 shrink-0" />
                    Consent needed for {pendingConsentCount} {pendingConsentCount === 1 ? 'contact' : 'contacts'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenAskConsent(pendingConsentContacts)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white text-[11px] font-semibold shadow-xs transition-colors cursor-pointer"
                  >
                    <ShieldCheck size={12} />
                    <span>Get Consent</span>
                  </button>
                </div>
              )}
            </div>
          )
        }
        icon={isContacts ? Users : FileSpreadsheet}
        className="flex-1 min-h-0"
        scrollBody={!isContacts}
        headerRight={
          <div className="flex items-center gap-2">
            <CampaignTourHelpButton stepKey={createCampaignHelpStep.CONTACTS} setCurrentStep={setCurrentStep} />
            {modeToggle}
            <CampaignTourHelpButton stepKey={createCampaignHelpStep.MODE_TOGGLE} setCurrentStep={setCurrentStep} />
          </div>
        }
        noPad
        footer={
          isContacts && usesServerContactPagination ? (
            <CampaignAudiencePagination
              currentPage={contactCurrentPage}
              totalPages={contactPagination.totalPages}
              totalItems={contactPagination.totalItems}
              pageSize={CAMPAIGN_CONTACTS_PAGE_LIMIT}
              loading={contactsPageLoading}
              onPageChange={handleContactPageChange}
            />
          ) : isContacts && isApiSearchActive && !searchLoading && filteredContacts.length > 0 ? (
            <div className="shrink-0 border-t border-[#e9edef] bg-[#f8fafc] px-3 py-2.5 shadow-[0_-4px_12px_rgba(11,20,26,0.04)]">
              <p className="text-[10px] sm:text-[11px] font-medium text-[#667781] text-center sm:text-left">
                {filteredContacts.length === 1
                  ? ft('foundContactsForQuery', { count: filteredContacts.length, query: searchQuery.trim() })
                  : ft('foundContactsForQueryPlural', { count: filteredContacts.length, query: searchQuery.trim() })}
              </p>
            </div>
          ) : null
        }
      >
        {isContacts ? (
          <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
            <CampaignAudienceFullScreenCta
              selectedCount={compactAudienceDisplayCount}
              recipientLabel={compactAudienceDisplayLabel}
              showClear={compactAudienceDisplayCount > 0}
              onOpen={handleOpenAudienceFocus}
              onClearSelection={handleClearSelectedContacts}
            />
            <CampaignContactPickerList
              contacts={filteredContacts}
              selectedContacts={campaignData.selectedContacts}
              onToggleContact={toggleContact}
              contactsPageLoading={contactsPageLoading}
              searchLoading={searchLoading}
              isApiSearchActive={isApiSearchActive}
              searchQuery={searchQuery}
              variant="compact"
              selectionOptions={compactContactSelectionOptions}
              emptyMessage={ft('openFullScreenAudience')}
              showCampaignHistoryColumns
              scrollContainerRef={campaignStepScrollRef}
              consentMode={campaignData.consentMode || 'normal'}
              onAskConsent={(contact) => handleOpenAskConsent([contact])}
            />
          </div>
        ) : (
          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-4 p-3.5 bg-[#f7f8fa] rounded-xl border border-[#e9edef]">
              <div>
                <p className="text-[12px] font-semibold text-[#111b21]">{ft('excelDownloadSampleStepTitle')}</p>
                <p className="text-[10px] text-[#667781] mt-0.5">{ft('excelDownloadSampleHint')}</p>
                <div className="flex items-center gap-1 flex-wrap mt-1.5">
                  {bulkExcelSpec.columns.map((col) => (
                    <span key={col} className="px-1.5 py-0.5 rounded bg-white border border-[#e9edef] text-[9px] font-semibold text-[#1e40af]">{col}</span>
                  ))}
                </div>
              </div>
              <button type="button" onClick={handleDownloadBulkRecipientSample} disabled={!campaignData.templateId || !selectedTemplate} className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 bg-[#1d4ed8] hover:bg-[#1e40af] text-white rounded-lg text-[11px] font-semibold disabled:opacity-40">
                <Download size={13} /> {ft('download')}
              </button>
            </div>

            <input ref={excelFileInputRef} type="file" accept=".xlsx,.xls,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="sr-only" aria-hidden tabIndex={-1} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void uploadExcelFile(f); }} />
            <div
              role="button" tabIndex={0} aria-label={ft('excelUpload')}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); excelFileInputRef.current?.click(); }}}
              onDragEnter={(e) => { e.preventDefault(); e.stopPropagation(); setExcelDragOver(true); }}
              onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setExcelDragOver(true); }}
              onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setExcelDragOver(false); }}
              onDrop={(e) => { e.preventDefault(); e.stopPropagation(); setExcelDragOver(false); const f = e.dataTransfer?.files?.[0]; if (f) void uploadExcelFile(f); }}
              className={`relative rounded-xl border-2 border-dashed transition-all duration-200 ${excelDragOver ? 'border-[#1d4ed8] bg-[#dbeafe]/50 ring-4 ring-[#1d4ed8]/10' : 'border-[#e9edef] bg-[#f7f8fa] hover:border-[#93c5fd] hover:bg-white'} ${excelUploading ? 'pointer-events-none opacity-70' : ''}`}
            >
              <div className="flex flex-col items-center gap-2 px-6 py-8 text-center">
                {excelUploading ? (
                  <>
                    <Loader2 className="h-7 w-7 text-[#1d4ed8] animate-spin" />
                    <p className="text-[12px] font-semibold text-[#111b21]">{ft('excelUploading')}</p>
                  </>
                ) : (
                  <>
                    <div className="w-10 h-10 rounded-xl bg-[#1d4ed8] text-white flex items-center justify-center">
                      <UploadCloud size={20} />
                    </div>
                    <p className="text-[12px] font-semibold text-[#111b21]">{ft('excelDropZoneTitle')}</p>
                    <p className="text-[10px] text-[#8696a0]">{ft('excelFileTypes')}</p>
                    <button type="button" onClick={() => excelFileInputRef.current?.click()} disabled={!campaignData.templateId || !selectedTemplate} className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1d4ed8] hover:bg-[#1e40af] text-white rounded-lg text-[11px] font-semibold disabled:opacity-40">
                      <FileSpreadsheet size={13} /> {ft('browseFiles')}
                    </button>
                  </>
                )}
              </div>
            </div>

            {campaignData.bulkExcelUpload?.fileName && (
              <div className="flex items-center justify-between gap-3 p-3 bg-[#dbeafe] rounded-xl border border-[#93c5fd]">
                <div className="flex min-w-0 items-center gap-2">
                  <CheckCircle2 size={15} className="text-[#1e40af] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold text-[#1e40af] uppercase tracking-wider">{ft('uploaded')}</p>
                    <p className="truncate text-[11px] font-semibold text-[#111b21]">{campaignData.bulkExcelUpload.fileName}</p>
                  </div>
                </div>
                <button type="button" onClick={() => setCampaignData((prev) => ({ ...prev, bulkExcelUpload: null }))} className="shrink-0 px-2.5 py-1 text-[10px] font-semibold text-[#667781] hover:text-[#e53935] bg-white rounded-md border border-[#e9edef]">{ft('remove')}</button>
              </div>
            )}

            <div className="flex items-start gap-2 text-[10px] text-[#1e40af] leading-relaxed p-3 bg-[#dbeafe]/30 rounded-lg">
              <Info size={12} className="shrink-0 mt-0.5" />
              <p>
                {ft('excelHintNumber')}
                {bulkExcelSpec.totalVarColumns > 0 ? (
                  bulkExcelSpec.bodyUsesNamed
                    ? ft('excelHintNamedColumns', { columns: bulkExcelSpec.varHeaders.join(', ') })
                    : ft('excelHintPositionalVars', { count: bulkExcelSpec.totalVarColumns })
                ) : (
                  ft('excelHintNoVariables')
                )}
              </p>
            </div>
          </div>
        )}
      </StepCard>
    </motion.div>
    );
  };

  // Step 3: Schedule
  const todayStr = new Date().toISOString().slice(0, 10);
  const isSendNow = campaignData.scheduleType === 'one-time';
  // Task #24: portfolio-level daily-limit usage for the review progress bar.
  const quotaUsed = typeof messagingQuota?.usedRecipients === 'number' ? messagingQuota.usedRecipients : null;
  const quotaCap = (typeof messagingQuota?.effectiveDailyLimit === 'number' && messagingQuota.effectiveDailyLimit) || messagingQuota?.limit || null;
  const quotaPct = quotaUsed !== null && quotaCap ? Math.min(100, Math.round((quotaUsed / quotaCap) * 100)) : null;
  const quotaBarClass = quotaPct === null ? '' : quotaPct >= 90 ? 'bg-rose-500' : quotaPct >= 70 ? 'bg-amber-500' : 'bg-emerald-500';

  // ── Messaging limits (per-contact frequency cap + quiet hours) ──────────
  const isMarketingTemplate = useMemo(
    () => String(selectedTemplate?.category || 'MARKETING').toUpperCase() === 'MARKETING',
    [selectedTemplate?.category],
  );

  const quietHours = messagingSettings?.quietHoursEnabled ? messagingSettings : null;

  // End of the quiet window when the chosen send moment falls inside it (backend holds delivery until then).
  const quietHoursConflictEnd = useMemo(() => {
    if (!quietHours) return null;
    // Backend enforces quiet hours in Asia/Kolkata — check "send now" against IST wall-clock.
    const candidate = isSendNow
      ? new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false })
      : campaignData.startTime;
    return isWithinQuietHours(candidate, quietHours.quietHoursStart, quietHours.quietHoursEnd)
      ? quietHours.quietHoursEnd
      : null;
  }, [quietHours, isSendNow, campaignData.startTime]);

  // Preview how many resolved recipients already hit the weekly cap (informational — backend enforces).
  useEffect(() => {
    if (currentStep !== 5) return undefined;
    if (launchRecipientCount <= 0) return undefined;

    const cacheKey = [
      launchRecipientCount,
      messagingSettings?.weeklyLimit,
      campaignData.consentMode,
      isMarketingTemplate,
      campaignData.audienceMode,
      campaignData.audienceInputMode,
      campaignData.previousCampaignId,
      campaignData.selectedContacts.length,
      campaignData.bulkExcelUpload?.fileName,
    ].join(':');
    if (capExclusionKeyRef.current === cacheKey) return undefined;
    capExclusionKeyRef.current = cacheKey;

    let cancelled = false;
    (async () => {
      if (!messagingSettings?.frequencyCapEnabled || !isMarketingTemplate) {
        if (!cancelled) setCapExclusion({ count: 0, loading: false });
        return;
      }
      setCapExclusion((prev) => ({ ...prev, loading: true }));
      try {
        const members = await resolveCampaignMembers();
        if (cancelled) return;
        if (!members.length) {
          setCapExclusion({ count: 0, loading: false });
          return;
        }
        const res = await marketingService.getFrequencyCapExclusions(members, 'MARKETING');
        if (!cancelled) setCapExclusion({ count: parseCapExclusionCount(res), loading: false });
      } catch (error) {
        console.warn('Frequency-cap preview failed:', error);
        if (!cancelled) setCapExclusion({ count: 0, loading: false, error: true });
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, messagingSettings, isMarketingTemplate, launchRecipientCount]);

  const renderStep3 = () => (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="h-full flex flex-col" data-tour="cc-schedule">
      <StepCard
        stepLabel={ft('stepLabel3')}
        title={ft('chooseDeliveryTime')}
        icon={Calendar}
        className="flex-1"
        headerRight={<CampaignTourHelpButton stepKey={createCampaignHelpStep.SCHEDULE} setCurrentStep={setCurrentStep} />}
      >
        <div className="space-y-5">
          {messagingQuota?.warmup?.isWarmupActive && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3">
              <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-600" />
              <p className="text-[11px] leading-relaxed text-amber-800">
                {ft('warmupScheduleHint', { limit: messagingQuota.warmup.warmupDailyLimit ?? messagingQuota.effectiveDailyLimit ?? '—' })}
              </p>
            </div>
          )}
          {/* Option cards */}
          <div className="flex items-center justify-between mb-1">
            <p className="text-[10px] font-semibold text-[#667781] uppercase tracking-wider">{ft('chooseOne')}</p>
            <CampaignTourHelpButton stepKey={createCampaignHelpStep.SCHEDULE_OPTIONS} setCurrentStep={setCurrentStep} />
          </div>
          <div className="grid grid-cols-2 gap-3" data-tour="cc-schedule-options">
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setCampaignData({...campaignData, scheduleType: 'one-time', instant: 'Y', startDate: now.toISOString().slice(0, 10), startTime: now.toTimeString().slice(0, 5)});
              }}
              className={`relative p-4 rounded-xl border-2 text-left transition-all ${
                isSendNow
                  ? 'border-[#1d4ed8] bg-[#eff6ff] shadow-sm'
                  : 'border-[#e9edef] bg-white hover:border-[#93c5fd]'
              }`}
            >
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${isSendNow ? 'bg-[#1d4ed8] text-white' : 'bg-[#f0f2f5] text-[#8696a0]'}`}>
                <Send size={16} />
              </div>
              <p className={`text-[13px] font-bold ${isSendNow ? 'text-[#1d4ed8]' : 'text-[#111b21]'}`}>{ft('sendNow')}</p>
              <p className="text-[11px] text-[#667781] mt-0.5">{ft('sendNowHint')}</p>
              {isSendNow && (
                <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-[#1d4ed8] text-white flex items-center justify-center">
                  <Check size={12} strokeWidth={3} />
                </div>
              )}
            </button>

            <button
              type="button"
              onClick={() => setCampaignData({...campaignData, scheduleType: 'recurring', instant: 'N', startDate: todayStr, startTime: '09:00'})}
              className={`relative p-4 rounded-xl border-2 text-left transition-all ${
                !isSendNow
                  ? 'border-[#1d4ed8] bg-[#eff6ff] shadow-sm'
                  : 'border-[#e9edef] bg-white hover:border-[#93c5fd]'
              }`}
            >
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${!isSendNow ? 'bg-[#1d4ed8] text-white' : 'bg-[#f0f2f5] text-[#8696a0]'}`}>
                <Clock size={16} />
              </div>
              <p className={`text-[13px] font-bold ${!isSendNow ? 'text-[#1d4ed8]' : 'text-[#111b21]'}`}>{ft('scheduleForLater')}</p>
              <p className="text-[11px] text-[#667781] mt-0.5">{ft('scheduleForLaterHint')}</p>
              {!isSendNow && (
                <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-[#1d4ed8] text-white flex items-center justify-center">
                  <Check size={12} strokeWidth={3} />
                </div>
              )}
            </button>
          </div>

          {/* Send Now confirmation */}
          {isSendNow && (
            <div className="flex items-center gap-3 p-4 bg-[#dcfce7] rounded-xl border border-[#86efac] animate-in fade-in duration-300">
              <div className="w-10 h-10 rounded-full bg-[#22c55e] text-white flex items-center justify-center shrink-0">
                <CheckCircle2 size={20} />
              </div>
              <div>
                <p className="text-[13px] font-bold text-[#15803d]">{ft('readyToSendImmediately')}</p>
                <p className="text-[11px] text-[#16a34a] mt-0.5">{ft('readyToSendImmediatelyHint')}</p>
              </div>
            </div>
          )}

          {/* Schedule for Later — date/time pickers */}
          {!isSendNow && (
            <div className="p-4 bg-[#f7f8fa] rounded-xl border border-[#e9edef] space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <p className="text-[11px] font-semibold text-[#111b21] flex items-center gap-2">
                <Calendar size={14} className="text-[#1d4ed8]" /> {ft('selectDateAndTime')}
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold text-[#667781] uppercase tracking-wider">{ft('dateLabel')}</label>
                  <div className="relative">
                    <input
                      type="date"
                      min={todayStr}
                      value={campaignData.startDate}
                      onChange={(e) => setCampaignData({...campaignData, startDate: e.target.value})}
                      className="w-full p-2.5 pr-10 bg-white border border-[#e9edef] rounded-lg text-[12px] font-semibold text-[#111b21] focus:border-[#1d4ed8] outline-none transition-all cursor-pointer"
                    />
                    <Calendar size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8696a0] pointer-events-none" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold text-[#667781] uppercase tracking-wider">{ft('timeLabel')}</label>
                  <div className="relative">
                    <input
                      type="time"
                      value={campaignData.startTime}
                      onChange={(e) => setCampaignData({...campaignData, startTime: e.target.value})}
                      className="w-full p-2.5 pr-10 bg-white border border-[#e9edef] rounded-lg text-[12px] font-semibold text-[#111b21] focus:border-[#1d4ed8] outline-none transition-all cursor-pointer"
                    />
                    <Clock size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8696a0] pointer-events-none" />
                  </div>
                </div>
              </div>
              {campaignData.startDate && campaignData.startTime && (
                <div className="flex items-center gap-2 p-3 bg-[#dbeafe] rounded-lg border border-[#93c5fd]">
                  <Clock size={13} className="text-[#1e40af] shrink-0" />
                  <p className="text-[11px] font-semibold text-[#1e40af]">
                    Scheduled for {new Date(`${campaignData.startDate}T${campaignData.startTime}`).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Quiet hours notice — policy is tenant-wide, configured in Messaging Settings */}
          {quietHours && (
            quietHoursConflictEnd ? (
              <div className="flex items-center gap-3 p-3.5 bg-[#fef3c7] rounded-xl border border-[#fde68a] animate-in fade-in duration-300">
                <div className="w-10 h-10 rounded-full bg-amber-400/20 text-amber-600 flex items-center justify-center shrink-0">
                  <Moon size={18} />
                </div>
                <div>
                  <p className="text-[13px] font-bold text-[#92400e]">
                    {isSendNow ? ft('quietHoursNowTitle') : ft('quietHoursScheduledTitle')}
                  </p>
                  <p className="text-[11px] text-[#a16207] mt-0.5">
                    {ft('quietHoursConflictHint', { end: formatQuietTime(quietHoursConflictEnd) })}
                  </p>
                </div>
              </div>
            ) : (
              <p className="flex items-center gap-1.5 text-[10px] font-medium text-[#8696a0]">
                <Moon size={11} />
                {ft('quietHoursApply', {
                  start: formatQuietTime(quietHours.quietHoursStart),
                  end: formatQuietTime(quietHours.quietHoursEnd),
                })}
              </p>
            )
          )}
        </div>
      </StepCard>
    </motion.div>
  );

  // Step 4: Testing
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const handleSendTest = async () => {
      const countryCode = sanitizeDigits(campaignData.testCountryCode) || DEFAULT_COUNTRY_CODE;
      const contactNumber = sanitizeDigits(campaignData.testNumber);
      if (!contactNumber) {
          toast.error(ft('testNumberRequired'));
          return;
      }
      if (!campaignData.templateId) {
          toast.error(ft('selectTemplateFirst'));
          return;
      }

      try {
          setIsTesting(true);

          const { fullMobile: contactNo } = normalizePhoneE164(campaignData.testNumber, countryCode);

          const {
            headerParams: finalHParams,
            bodyParams: finalBParams,
            buttonParams: finalButtonParams,
            requiresMediaHeader,
            requiresButtonUrlParams,
          } = buildExecuteTemplateParams(
            selectedTemplate,
            campaignData.headerParams,
            campaignData.bodyParams,
            campaignData.buttonParams,
          );

          if (requiresMediaHeader && finalHParams.length === 0) {
            toast.error(
              ft('testHeaderMediaRequired')
            );
            return;
          }

          if (requiresButtonUrlParams) {
            const missingBtn = finalButtonParams.findIndex((p) => !p);
            if (missingBtn >= 0) {
              toast.error(ft('testDynamicUrlRequired'));
              return;
            }
          }

          const payload = {
              userid: getUserIdFromToken(),
              templateName: selectedTemplate.name,
              languageCode: selectedTemplate?.language || campaignData.languageCode || 'en_US',
              messaging_product: "whatsapp",
              contacts: [contactNo],
              headerParams: finalHParams,
              bodyParams: finalBParams,
              buttonParams: finalButtonParams,
              footerParams: [],
              templateId: campaignData.templateId,
              channel: "Whatsapp"
          };
          
          const res = await marketingService.testCampaign(payload);
          if (res.responseCode === '00' || res.status === 'success') {
              setTestResult({ success: true, message: ft('testSent') });
          } else {
              setTestResult({ success: false, message: res.responseMessage || ft('testSendFailed') });
          }
      } catch (err) {
          console.error("Test send failed", err);
          setTestResult({ success: false, message: ft('testSendError') });
      } finally {
          setIsTesting(false);
      }
  };

  const renderStep4 = () => (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="h-full flex flex-col" data-tour="cc-testing">
      <StepCard
        stepLabel={ft('stepLabel4')}
        title={ft('previewOnYourPhone')}
        icon={Smartphone}
        className="flex-1"
        headerRight={<CampaignTourHelpButton stepKey={createCampaignHelpStep.TESTING} setCurrentStep={setCurrentStep} />}
      >
        <div className="space-y-4">
          {/* Friendly explainer */}
          <div className="flex items-center gap-3 p-3.5 bg-[#eff6ff] rounded-xl border border-[#bfdbfe]">
            <div className="w-9 h-9 rounded-lg bg-[#1d4ed8] text-white flex items-center justify-center shrink-0">
              <Smartphone size={18} />
            </div>
            <div>
              <p className="text-[12px] font-bold text-[#1e40af]">{ft('previewOnWhatsApp')}</p>
              <p className="text-[11px] text-[#3b82f6] mt-0.5">{ft('previewOnWhatsAppHint')}</p>
            </div>
          </div>

          {/* Input + send button in one row */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-semibold text-[#667781] uppercase tracking-wider">{ft('yourWhatsAppNumber')}</label>
            <div className="flex items-center gap-2">
              <div className="flex items-stretch rounded-lg border border-[#e9edef] bg-white overflow-hidden shrink-0 focus-within:border-[#1d4ed8] transition-colors">
                <select
                  value={campaignData.testCountryCode}
                  onChange={(e) => setCampaignData({ ...campaignData, testCountryCode: e.target.value })}
                  className="h-full w-[78px] cursor-pointer appearance-none bg-[#f8fafc] px-2 py-2.5 text-[12px] font-semibold text-[#1e40af] outline-none border-r border-[#e9edef]"
                  aria-label={ft('countryCode')}
                >
                  {COUNTRY_CODES.map(({ code, name }) => (
                    <option key={code} value={code} className="text-[#111b21]">
                      +{code} — {name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="relative flex-1">
                <Smartphone className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8696a0]" size={14} />
                <input
                  type="tel"
                  inputMode="numeric"
                  value={campaignData.testNumber}
                  onChange={(e) => setCampaignData({ ...campaignData, testNumber: e.target.value })}
                  placeholder={ft('testMobilePlaceholder')}
                  className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#e9edef] rounded-lg text-[12px] text-[#111b21] placeholder:text-[#8696a0] outline-none focus:border-[#1d4ed8] transition-colors"
                />
              </div>
              <button
                type="button"
                onClick={handleSendTest}
                disabled={isTesting || !sanitizeDigits(campaignData.testNumber)}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-[#1d4ed8] hover:bg-[#1e40af] text-white rounded-lg text-[11px] font-semibold transition-colors disabled:opacity-40 shrink-0"
              >
                {isTesting ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                {isTesting ? ft('sendingTest') : ft('sendTest')}
              </button>
            </div>
            <p className="text-[10px] text-[#8696a0] flex items-center gap-1"><Info size={10} /> {ft('testNumberHint')}</p>
          </div>

          {/* Optional — skip hint */}
          <div className="flex items-center gap-2 p-2.5 bg-[#f7f8fa] rounded-lg border border-[#e9edef]">
            <Info size={12} className="text-[#8696a0] shrink-0" />
            <p className="text-[11px] text-[#667781]">{ft('testMessageHint')}</p>
          </div>
        </div>
      </StepCard>
    </motion.div>
  );

  // Step 5: Launch
  const [nameError, setNameError] = useState('');

  const resolveContactForMember = (memberId) => {
    const id = String(memberId);
    const pools = [
      ...contacts,
      ...searchResults,
      ...groups.flatMap((g) => (Array.isArray(g.members) ? g.members : [])),
    ];
    return pools.find((c) => String(c?.id ?? c?.member_id) === id);
  };

  const handleLaunch = async () => {
      if (!campaignData.name) {
          toast.warning(ft('campaignNameRequired'));
          return;
      }
      if (allCampaignNames.includes(campaignData.name.toLowerCase())) {
          toast.error(ft('campaignNameExists'));
          return;
      }
      if (!getStepReadiness(2).ready) {
          toast.warning(getStepReadiness(2).hint || ft('stepTwoIncomplete'));
          return;
      }

      if (selectedTemplate) {
        const {
          requiresMediaHeader,
          requiresButtonUrlParams,
          headerParams: checkH,
          buttonParams: checkB,
        } = buildExecuteTemplateParams(
          selectedTemplate,
          campaignData.headerParams,
          campaignData.bodyParams,
          campaignData.buttonParams,
        );
        if (requiresMediaHeader && checkH.length === 0) {
          toast.warning(ft('mediaRequired'));
          return;
        }
        if (requiresButtonUrlParams && checkB.some((p) => !p)) {
          toast.warning(ft('buttonLinksRequiredBeforeLaunch'));
          return;
        }
      }

      try {
          setIsSubmitting(true);

          const resolvedMembers = await resolveCampaignMembers();
          if (!resolvedMembers.length) {
            toast.warning(ft('noRecipientsFound'));
            return;
          }
          
          // Formatted as YYYY-MM-DD HH:MM:SS as per Step 1 doc
          const now = new Date();
          const effectiveStartDate = campaignData.startDate || now.toISOString().slice(0, 10);
          const effectiveStartTime = campaignData.startTime || now.toTimeString().slice(0, 5);
          const formattedStartTime = `${effectiveStartDate} ${effectiveStartTime}:00`;
          const formattedEndTime = campaignData.scheduleType === 'recurring' 
            ? `${campaignData.endDate || effectiveStartDate} ${campaignData.endTime || effectiveStartTime}:00` 
            : `${effectiveStartDate} ${effectiveStartTime}:00`;

          const payload = {
              campaignName: campaignData.name.trim().replace(/\s+/g, '_'),
              purpose: campaignData.purpose,
              startTime: formattedStartTime,
              endTime: formattedEndTime,
              // Convert to minutes: value * multiplier as per Step 3 doc
              interval: campaignData.scheduleType === 'recurring' 
                ? (campaignData.frequencyValue * campaignData.frequencyUnit) 
                : 1440,
              channel: "Whatsapp",
              language_code: selectedTemplate?.language || campaignData.languageCode || 'en_US',
              members: resolvedMembers.map((m) => {
                const source = resolveContactForMember(m.member_id) || m;
                return {
                  member_id: m.member_id,
                  name: m.name,
                  mobile: formatCampaignMemberMobile(source),
                };
              }),
              template: campaignData.templateName,
              template_category: selectedTemplate?.category || 'MARKETING',
              templateMetaId: campaignData.templateMetaId,
              headerParams: campaignData.headerParams,
              bodyParams: (campaignData.bodyParams || []).map((p) => String(p || '').trim() || 'User'),
              buttonParams: campaignData.buttonParams,
              instant: campaignData.instant
          };

          const res = await marketingService.createCampaign(payload);
          if (res.responseCode === '00') {
              toast.success(ft('launchSuccess'));
              setTimeout(() => navigate('/dashboard/campaign/list'), 2000);
          } else {
              toast.error(res.responseMessage || ft('launchFailed'));
          }
      } catch {
          toast.error(ft('launchError'));
      } finally {
          setIsSubmitting(false);
      }
  };

  const renderStep5 = () => (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="h-full flex flex-col" data-tour="cc-launch">
      <StepCard
        stepLabel={ft('stepLabel5')}
        title={ft('almostDone')}
        icon={Send}
        className="flex-1"
        headerRight={<CampaignTourHelpButton stepKey={createCampaignHelpStep.LAUNCH} setCurrentStep={setCurrentStep} />}
      >
        <div className="space-y-4">
          {/* Campaign name */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-[#111b21]">{ft('campaignNameLabel')}</label>
            <input
              type="text"
              value={campaignData.name}
              onChange={(e) => { setCampaignData({...campaignData, name: e.target.value}); setNameError(allCampaignNames.includes(e.target.value.toLowerCase()) ? ft('nameAlreadyTaken') : ''); }}
              placeholder={ft('campaignNameExamplePlaceholder')}
              className={`w-full px-3 py-2.5 bg-white border rounded-lg text-[12px] text-[#111b21] placeholder:text-[#8696a0] outline-none focus:bg-white transition-colors ${nameError ? 'border-[#e53935] ring-2 ring-[#e53935]/10' : 'border-[#e9edef] focus:border-[#1d4ed8]'}`}
            />
            {nameError && <p className="text-[10px] text-[#e53935] font-semibold flex items-center gap-1"><AlertCircle size={10} /> {nameError}</p>}
          </div>

          {/* Divider */}
          <div className="border-t border-[#e9edef]" />

          {/* Summary */}
          <div className="space-y-2.5">
            <p className="text-[10px] font-semibold text-[#667781] uppercase tracking-wider">{ft('summary')}</p>
            <div className="rounded-lg border border-[#e9edef] divide-y divide-[#f0f2f5] overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2 bg-white">
                <span className="text-[11px] text-[#667781] flex items-center gap-1.5"><Layout size={12} className="text-[#8696a0]" /> {ft('summaryMessageTemplate')}</span>
                <span className="text-[11px] font-semibold text-[#111b21] truncate max-w-[180px]">{campaignData.templateName || '—'}</span>
              </div>
              <div className="flex items-center justify-between px-3 py-2 bg-white">
                <span className="text-[11px] text-[#667781] flex items-center gap-1.5"><Users size={12} className="text-[#8696a0]" /> {ft('summaryRecipients')}</span>
                <span className="text-[11px] font-semibold text-[#111b21]">
                  {launchRecipientCount === 1
                    ? ft('summaryContactsCount', { count: launchRecipientCount })
                    : ft('summaryContactsCountPlural', { count: launchRecipientCount })}
                </span>
              </div>
              <div className="px-3 py-2 bg-white">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-[#667781] flex items-center gap-1.5"><Megaphone size={12} className="text-[#8696a0]" /> {ft('summaryDailyQuota')}</span>
                  <span className={`text-[11px] font-semibold ${messagingQuota?.remainingAllowance !== null && messagingQuota?.remainingAllowance !== undefined && launchRecipientCount > messagingQuota.remainingAllowance ? 'text-amber-700' : 'text-[#111b21]'}`}>
                    {quotaUsed !== null && quotaCap
                      ? ft('summaryQuotaUsed', { used: quotaUsed.toLocaleString(), limit: quotaCap.toLocaleString() })
                      : (messagingQuota?.remainingAllowance !== null && messagingQuota?.remainingAllowance !== undefined
                        ? messagingQuota.remainingAllowance.toLocaleString()
                        : '—')}
                  </span>
                </div>
                {quotaPct !== null && (
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${quotaBarClass}`} style={{ width: `${quotaPct}%` }} />
                  </div>
                )}
              </div>
              {messagingSettings?.frequencyCapEnabled && isMarketingTemplate && (
                <div className="flex items-center justify-between px-3 py-2 bg-white">
                  <span className="text-[11px] text-[#667781] flex items-center gap-1.5">
                    <ShieldCheck size={12} className="text-[#8696a0]" /> {ft('summaryWeeklyLimit')}
                  </span>
                  {capExclusion.loading ? (
                    <span className="text-[11px] font-semibold text-[#8696a0] flex items-center gap-1">
                      <Loader2 size={11} className="animate-spin" /> {ft('checkingLimits')}
                    </span>
                  ) : capExclusion.error ? (
                    <span className="text-[11px] font-medium text-[#8696a0]">{ft('limitsUnavailable')}</span>
                  ) : capExclusion.count > 0 ? (
                    <span
                      className="text-[11px] font-semibold text-amber-700 flex items-center gap-1"
                      title={ft('summarySkippedHint')}
                    >
                      <AlertCircle size={11} />
                      {ft(capExclusion.count === 1 ? 'summarySkippedCount' : 'summarySkippedCountPlural', { count: capExclusion.count })}
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold text-[#15803d]">{ft('summaryNoSkips')}</span>
                  )}
                </div>
              )}
              {!capExclusion.loading && capExclusion.count > 0 && (
                <div className="flex items-center justify-between px-3 py-2 bg-[#fffbeb]">
                  <span className="text-[11px] text-[#92400e] flex items-center gap-1.5">
                    <Users size={12} className="text-amber-600" /> {ft('summaryYouReach')}
                  </span>
                  <span className="text-[11px] font-bold text-[#92400e]">
                    {Math.max(0, launchRecipientCount - capExclusion.count)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between px-3 py-2 bg-white">
                <span className="text-[11px] text-[#667781] flex items-center gap-1.5"><Clock size={12} className="text-[#8696a0]" /> {ft('summaryDelivery')}</span>
                <span className="text-[11px] font-semibold text-[#111b21]">
                  {campaignData.scheduleType === 'one-time'
                    ? ft('sendNow')
                    : ft('summaryDeliveryScheduled', {
                        when: new Date(`${campaignData.startDate}T${campaignData.startTime}`).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
                      })}
                </span>
              </div>
            </div>
            {messagingQuota?.remainingAllowance !== null && messagingQuota?.remainingAllowance !== undefined && launchRecipientCount > messagingQuota.remainingAllowance && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3">
                <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-600" />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-amber-900">{ft('quotaWarningTitle')}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-amber-800">
                    {ft('quotaWarningBody', { audience: launchRecipientCount.toLocaleString(), remaining: messagingQuota.remainingAllowance.toLocaleString() })}
                  </p>
                </div>
              </div>
            )}
            {messagingSettings && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/campaign/settings')}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1d4ed8] hover:text-[#1e40af] hover:underline"
                >
                  <ShieldCheck size={11} /> {ft('manageLimits')} <ChevronRight size={11} />
                </button>
              </div>
            )}
          </div>

          {/* Plan & billing — temporarily hidden
          <div className="border-t border-[#e9edef]" />

          <CampaignBillingPreview
            recipientCount={launchRecipientCount}
            excelFileName={
              campaignData.audienceInputMode === 'excel'
                ? campaignData.bulkExcelUpload?.fileName || ''
                : ''
            }
          />

          <div className="border-t border-[#e9edef]" />
          */}

          {/* Divider */}
          <div className="border-t border-[#e9edef]" />

          {/* Objective — optional radio selection */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <p className="text-[10px] font-semibold text-[#667781] uppercase tracking-wider">{ft('objective')}</p>
              <span className="text-[9px] text-[#8696a0] font-medium">{ft('optional')}</span>
            </div>
            <div className="flex items-center gap-4">
              <label
                onClick={() => setCampaignData({...campaignData, purpose: '2'})}
                className="flex items-center gap-2 cursor-pointer group"
              >
                <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${campaignData.purpose === '2' ? 'border-[#1d4ed8]' : 'border-[#d1d5db] group-hover:border-[#93c5fd]'}`}>
                  {campaignData.purpose === '2' && <div className="w-2 h-2 rounded-full bg-[#1d4ed8]" />}
                </div>
                <span className={`text-[11px] font-semibold ${campaignData.purpose === '2' ? 'text-[#1d4ed8]' : 'text-[#667781]'}`}>{ft('objectiveAwareness')}</span>
              </label>
              <label
                onClick={() => setCampaignData({...campaignData, purpose: '1'})}
                className="flex items-center gap-2 cursor-pointer group"
              >
                <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${campaignData.purpose === '1' ? 'border-[#1d4ed8]' : 'border-[#d1d5db] group-hover:border-[#93c5fd]'}`}>
                  {campaignData.purpose === '1' && <div className="w-2 h-2 rounded-full bg-[#1d4ed8]" />}
                </div>
                <span className={`text-[11px] font-semibold ${campaignData.purpose === '1' ? 'text-[#1d4ed8]' : 'text-[#667781]'}`}>{ft('objectiveLeadGeneration')}</span>
              </label>
            </div>
          </div>
        </div>
      </StepCard>
    </motion.div>
  );

  const getStepReadiness = (stepNum) => {
    switch (stepNum) {
      case 1: return {
        ready: !!campaignData.templateId,
        hint: ft('readinessHintPickMessage'),
        label: ft('readinessLabelStep1')
      };
      case 2: {
        if (campaignData.audienceInputMode !== 'audience') {
          return { ready: !!campaignData.bulkExcelUpload?.fileName, hint: ft('readinessHintUploadContactList'), label: ft('readinessLabelStep2') };
        }
        if (campaignData.selectedContacts.length > 0) {
          return {
            ready: true,
            hint: '',
            label: ft('readinessLabelStep2'),
          };
        }
        if (campaignData.audienceMode === AUDIENCE_MODE.CUSTOM_FILTER) {
          if (isFilteredAudiencePreviousCampaign(campaignData.audienceMode, campaignData.previousCampaignId)) {
            return {
              ready: audienceFocusConfigured
                && Boolean(campaignData.previousCampaignId)
                && campaignData.selectedContacts.length > 0,
              hint: ft('readinessHintSelectPreviousInFiltered'),
              label: ft('readinessLabelStep2'),
            };
          }
          return {
            ready: audienceFocusConfigured
              && (campaignData.selectedContacts.length > 0 || treatEmptyCustomFilterAsFullAudience)
              && launchRecipientCount > 0,
            hint: !audienceFocusConfigured
              ? ft('openFullScreenAudience')
              : customFilterMatchedTotal === 0
                ? ft('readinessHintNoContactsAdjust')
                : launchRecipientCount === 0
                  ? ft('readinessHintSelectInFullscreen')
                  : campaignData.selectedContacts.length === 0 && !treatEmptyCustomFilterAsFullAudience
                    ? ft('readinessHintSelectInFullscreen')
                    : '',
            label: ft('readinessLabelStep2'),
          };
        }
        if (campaignData.audienceMode === AUDIENCE_MODE.ONLY_THESE) {
          return {
            ready: audienceFocusConfigured && onlySendToPagination.totalItems > 0,
            hint: ft('readinessHintAddOnlyInclude'),
            label: ft('readinessLabelStep2'),
          };
        }
        if (campaignData.audienceMode === AUDIENCE_MODE.EXCEPT) {
          const recipientCount = Math.max(0, contactPagination.totalItems - excludedPagination.totalItems);
          return {
            ready: audienceFocusConfigured && contactPagination.totalItems > 0 && recipientCount > 0,
            hint: recipientCount > 0 ? '' : ft('readinessHintExcludeFewer'),
            label: ft('readinessLabelStep2'),
          };
        }
        return {
          ready: (campaignData.selectedContacts.length > 0 || confirmedAllContactsAudience)
            && launchRecipientCount > 0,
          hint: campaignData.selectedContacts.length === 0 && !confirmedAllContactsAudience
            ? ft('openFullScreenAudience')
            : launchRecipientCount === 0
              ? ft('readinessHintExcludeFewer')
              : '',
          label: ft('readinessLabelStep2'),
        };
      }
      case 3: return { ready: true, hint: '', label: ft('readinessLabelStep3') };
      case 4: return { ready: true, hint: '', label: ft('readinessLabelStep4') };
      case 5: return {
        ready: !!campaignData.name && !nameError,
        hint: !campaignData.name ? ft('readinessHintGiveNameToLaunch') : ft('readinessHintFixNameToLaunch'),
        label: ft('readinessLabelStep5')
      };
      default: return { ready: true, hint: '', label: '' };
    }
  };

  const stepReadiness = useMemo(() => getStepReadiness(currentStep),
    [currentStep, campaignData.templateId, campaignData.audienceInputMode, campaignData.audienceMode, campaignData.audienceFilters, campaignData.previousCampaignId, campaignData.selectedContacts.length, campaignData.bulkExcelUpload?.fileName, campaignData.name, nameError, contactPagination.totalItems, excludedPagination.totalItems, onlySendToPagination.totalItems, confirmedAllContactsAudience, confirmedFilteredAudience, audienceFocusConfigured, customFilterMatchedTotal, treatEmptyCustomFilterAsFullAudience, launchRecipientCount, filteredAudienceExcludedContacts.length]);

  const handleStepClick = (targetStep) => {
    if (targetStep === currentStep) return;
    if (targetStep < currentStep) { setCurrentStep(targetStep); return; }
    for (let s = 1; s < targetStep; s++) {
      const check = getStepReadiness(s);
      if (!check.ready) {
        toast.warning(
          <div className="flex flex-col gap-0.5">
            <span className="font-bold text-[12px]">{ft('completeStepFirst', { label: check.label })}</span>
            <span className="text-[11px] opacity-80">{check.hint}</span>
          </div>,
          { icon: '⚠️', duration: 3500 }
        );
        setCurrentStep(s);
        return;
      }
    }
    setCurrentStep(targetStep);
  };

  return (
    <>
    <PageWrapper
      title={t('marketing.createCampaignTitle')}
      subtitle={ft('stepOf', { current: currentStep, total: steps.length, title: steps[currentStep - 1]?.title || '' })}
      icon={Send}
      headerRight={
        <ActionBtn
          type="button"
          onClick={() => startFullCreateCampaignTour({ setCurrentStep, t })}
          title={t('createCampaignTour.guidedTourTitle')}
        >
          <Sparkles size={16} />
        </ActionBtn>
      }
      contentClass="overflow-hidden"
    >
      <div className="flex h-full overflow-hidden">
        {/* ── FORM AREA ───────────────────────────────────────────────── */}
        <div className="flex-1 flex flex-col overflow-hidden relative">
          {/* Stepper */}
          <div className="flex shrink-0 items-center border-b border-[#e9edef] bg-white px-4 py-2.5 gap-3 min-h-[72px]" data-tour="cc-stepper">
            <div className="flex min-w-0 flex-1 items-start">
              {steps.map((step, idx) => {
                const stepReadiness = getStepReadiness(step.id);
                const done = stepReadiness.ready && currentStep > step.id;
                const active = currentStep === step.id;
                return (
                  <div key={step.id} className="flex flex-col items-center flex-1">
                    <div className="flex items-center w-full">
                      {/* Left connector — invisible spacer for first step to keep circle centered */}
                      <div className={`flex-1 h-0.5 rounded transition-colors ${idx === 0 ? 'bg-transparent' : (currentStep >= step.id ? 'bg-[#22c55e]' : 'bg-[#e9edef]')}`} />
                      <button onClick={() => handleStepClick(step.id)} className="shrink-0 flex items-center justify-center group" title={step.title}>
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold transition-all border-2 ${
                          done
                            ? 'bg-[#dcfce7] border-[#22c55e] text-[#16a34a]'
                            : active
                              ? 'bg-[#1d4ed8] border-[#1d4ed8] text-white scale-110 shadow-sm shadow-[#1d4ed8]/30'
                              : 'bg-white border-[#e9edef] text-[#aebac1]'
                        }`}>
                          {done ? <Check size={14} strokeWidth={3} /> : React.createElement(step.icon, { size: 12 })}
                        </div>
                      </button>
                      {/* Right connector — invisible spacer for last step to keep circle centered */}
                      <div className={`flex-1 h-0.5 rounded transition-colors ${idx === steps.length - 1 ? 'bg-transparent' : (done ? 'bg-[#22c55e]' : 'bg-[#e9edef]')}`} />
                    </div>
                    {/* Labels below the circle */}
                    <button onClick={() => handleStepClick(step.id)} className="mt-1 flex flex-col items-center" title={step.title}>
                      <span className={`text-[8px] font-bold uppercase tracking-wide leading-none ${
                        active ? 'text-[#1d4ed8]' : 'text-[#667781]'
                      }`}>Step {step.id}</span>
                      <span className={`hidden sm:block text-[9px] font-semibold leading-none whitespace-nowrap mt-0.5 ${
                        active ? 'text-[#1d4ed8]' : 'text-[#667781]'
                      }`}>{step.title}</span>
                    </button>
                  </div>
                );
              })}
            </div>
            <CampaignTourHelpButton stepKey={createCampaignHelpStep.STEPPER} setCurrentStep={setCurrentStep} />
          </div>

          {/* Step content */}
          <div ref={campaignStepScrollRef} className="flex-1 min-h-0 overflow-y-auto p-4 pb-24">
            {isLoading ? (
              <div className="bg-white rounded-2xl border border-[#e9edef] shadow-[0_1px_3px_rgba(11,20,26,0.08)] flex flex-col overflow-hidden h-full">
                {/* Skeleton header */}
                <div className="px-4 py-3 border-b border-[#e9edef]">
                  <div className="flex items-center gap-2.5">
                    <Skeleton className="w-8 h-8" rounded="md" />
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <Skeleton className="h-3 w-16" rounded="sm" />
                        <Skeleton className="h-3 w-12" rounded="full" />
                        <Skeleton className="h-4 w-36" rounded="sm" />
                      </div>
                      <Skeleton className="h-2.5 w-48" rounded="sm" />
                    </div>
                    <Skeleton className="h-7 w-20" rounded="md" />
                  </div>
                </div>
                {/* Skeleton search bar */}
                <div className="px-4 py-2.5 border-b border-[#e9edef] bg-[#f7f8fa]">
                  <Skeleton className="h-8 w-full" rounded="md" />
                </div>
                {/* Skeleton template list rows */}
                <div className="flex-1 divide-y divide-[#f0f2f5] p-0">
                  {[88, 72, 96, 64, 80].map((w, i) => (
                    <div key={i} className="px-4 py-3 flex items-center gap-3">
                      <Skeleton className="w-8 h-8 shrink-0" rounded="md" />
                      <div className="flex-1 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <Skeleton className="h-3" rounded="sm" style={{ width: `${w}%` }} />
                          <Skeleton className="h-3 w-12 shrink-0" rounded="sm" />
                        </div>
                        <Skeleton className="h-2.5 w-[60%]" rounded="sm" />
                      </div>
                      <Skeleton className="w-4 h-4 shrink-0" rounded="sm" />
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <AnimatePresence mode="wait">
                <div key={currentStep} className={currentStep === 2 && campaignData.audienceInputMode === 'excel' ? 'h-full min-h-0 flex flex-col' : ''}>
                  {currentStep === 1 && renderStep1()}
                  {currentStep === 2 && renderStep2()}
                  {currentStep === 3 && renderStep3()}
                  {currentStep === 4 && renderStep4()}
                  {currentStep === 5 && renderStep5()}
                </div>
              </AnimatePresence>
            )}
          </div>

          {!isLoading && !audienceFocusOpen && (
            <FloatingNav
              currentStep={currentStep}
              steps={steps}
              onBack={handleBack}
              onNext={handleNext}
              onLaunch={handleLaunch}
              isSubmitting={isSubmitting}
              launchDisabled={isSubmitting || !!nameError || !campaignData.name}
              stepReady={stepReadiness.ready}
              stepHint={stepReadiness.hint}
            />
          )}
        </div>

        {/* ── LIVE PREVIEW (WhatsApp-style rail) ─────────────────────── */}
        <div className="flex w-[min(100%,300px)] shrink-0 flex-col overflow-hidden border-l border-[#e9edef] bg-[#f8fafc] lg:w-[340px]" data-tour="cc-preview">
          <div
            className="flex shrink-0 items-center border-b border-[#e9edef] px-4 py-2.5 gap-2 min-h-[72px]"
            style={{
              background: 'linear-gradient(to bottom, #f8fafc, #f1f5f9)',
              boxShadow: '0 1px 4px rgba(30,64,175,0.06)',
            }}
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold leading-tight text-[#111b21]">{ft('templatePreview')}</p>
              <p className="mt-0.5 truncate text-[11px] leading-tight text-[#667781]">{ft('previewHint')}</p>
            </div>
            <CampaignTourHelpButton stepKey={createCampaignHelpStep.PREVIEW} setCurrentStep={setCurrentStep} />
          </div>
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-3 py-4">
            <WhatsAppMockup
              template={selectedTemplate}
              bodyParams={campaignData.bodyParams}
              headerParams={campaignData.headerParams}
            />
          </div>
        </div>
      </div>
    </PageWrapper>

    <CampaignAudienceFocusMode
      open={audienceFocusOpen}
      onClose={handleAudienceFocusClose}
      groups={groups}
      activeGroupId={campaignData.activeGroupId}
      onActiveGroupChange={handleActiveGroupChange}
      searchQuery={searchQuery}
      onSearchQueryChange={setSearchQuery}
      tagSearch={tagSearch}
      onTagSearchChange={setTagSearch}
      isApiSearchActive={isApiSearchActive}
      searchLoading={searchLoading}
      audienceMode={campaignData.audienceMode}
      onAudienceModeChange={handleAudienceModeChange}
      audienceSummary={focusAudienceSummary}
      recipientCount={focusAudienceSummary.recipientCount}
      selectedCount={
        isImplicitAudienceSelected
          ? serverAudienceEffectiveSelectedCount
          : campaignData.selectedContacts.length
      }
      excludedTotal={excludedPagination.totalItems}
      includedTotal={onlySendToPagination.totalItems}
      filteredTotal={focusServerListMatchedTotal}
      pastCampaigns={pastCampaigns}
      previousCampaignId={campaignData.previousCampaignId}
      onClearPreviousCampaign={handleClearPreviousCampaignSelection}
      previousCampaignLoading={previousCampaignLoading}
      filteredPreviousCampaignIds={filteredPreviousCampaignIds}
      filteredPreviousCampaignAction={filteredPreviousCampaignAction}
      filteredPreviousCampaignApplying={filteredPreviousCampaignApplying}
      onApplyFilteredPreviousCampaigns={handleApplyFilteredPreviousCampaigns}
      allModeContacts={focusAllModeContacts}
      customFilterContacts={focusCustomFilterContacts}
      previousCampaignContacts={focusPreviousCampaignContacts}
      mergedPrimaryContacts={focusMergedLists.primary}
      mergedSecondaryContacts={focusMergedLists.secondary}
      primarySectionTitle={focusMergedLists.primarySectionTitle}
      secondarySectionTitle={focusMergedLists.secondarySectionTitle}
      onPrimaryMembershipToggle={handlePrimaryMembershipToggle}
      onSecondaryMembershipToggle={handleSecondaryMembershipToggle}
      membershipActionKey={membershipActionKey}
      membershipLoading={Boolean(membershipActionKey)}
      contactsPageLoading={
        focusContactsPageLoading
        || selectionActionLoading
        || filteredPreviousCampaignApplying
      }
      contactCurrentPage={focusContactCurrentPage}
      contactPagination={focusContactPagination}
      pageSize={isServerAudienceListPagination ? FILTERED_AUDIENCE_PAGE_LIMIT : CAMPAIGN_CONTACTS_PAGE_LIMIT}
      onPageChange={handleFocusPageChange}
      usesServerContactPagination={focusUsesServerContactPagination}
      selectedContacts={campaignData.selectedContacts}
      onToggleContact={toggleContact}
      contactSelectionOptions={focusContactSelectionOptions}
      onSelectAllVisible={handleSelectAllVisibleContacts}
      onSelectAllOnPage={handleSelectAllOnPage}
      onClearSelection={handleClearSelectedContacts}
      newGroupName={newGroupName}
      onNewGroupNameChange={setNewGroupName}
      onCreateGroup={handleCreateGroup}
      isCreatingGroup={isCreatingGroup}
      emptyMessage={ft('tryDifferentSearch')}
      implicitAllSelected={isImplicitAudienceSelected}
      showClearSelection={canClearAudienceSelection}
      allMatchingSelected={areAllMatchingContactsSelected}
      selectionActionLoading={
        selectionActionLoading
        || filterSourceLoading
        || filteredPreviousCampaignApplying
      }
      audienceFilters={campaignData.audienceFilters}
      onAudienceFiltersApply={handleAudienceFiltersApply}
      filterSourceLoading={filterSourceLoading}
      audienceTagOptions={audienceTagOptions}
      audienceTagsLoading={audienceTagsLoading}
      consentMode={campaignData.consentMode || 'normal'}
      onAskConsent={(contact) => handleOpenAskConsent([contact])}
    />

    <AnimatePresence>
      {tenantMediaPreview ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[120] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tenant-media-preview-title"
          onClick={() => setTenantMediaPreview(null)}
        >
          <div className="absolute inset-0 bg-[#111b21]/50 backdrop-blur-sm" aria-hidden />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 flex w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-[0_20px_50px_-12px_rgba(15,23,42,0.35)]"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#e9edef] px-4 py-3">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#667781]">{ft('mediaLibraryPreview')}</p>
                <h2
                  id="tenant-media-preview-title"
                  className="truncate text-[13px] font-semibold text-[#111b21]"
                  title={tenantMediaPreview.label}
                >
                  {tenantMediaPreview.label}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setTenantMediaPreview(null)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#667781] transition-colors hover:bg-[#f1f5f9] hover:text-[#111b21]"
                aria-label={ft('closePreview')}
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex max-h-[min(70vh,520px)] items-center justify-center bg-[#f8fafc] p-4">
              <img
                src={tenantMediaPreview.url}
                alt={tenantMediaPreview.label}
                className="max-h-[min(60vh,480px)] w-full rounded-xl object-contain"
              />
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-[#e9edef] bg-white px-4 py-3">
              <button
                type="button"
                onClick={() => setTenantMediaPreview(null)}
                className="rounded-lg border border-[#e9edef] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#54656f] transition-colors hover:border-[#cbd5e1] hover:text-[#111b21]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  handleSelectTenantMedia(tenantMediaPreview.url);
                  setTenantMediaPreview(null);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[#1d4ed8] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#1e40af]"
              >
                <Check size={13} />
                {ft('useThisImage')}
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
      {hoveredPreviewTemplate && (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          style={{
            position: 'fixed',
            top: Math.min(previewMousePos.y + 15, window.innerHeight - 420),
            left: Math.min(previewMousePos.x + 15, window.innerWidth - 300),
            zIndex: 1000,
          }}
          className="pointer-events-none w-[min(100vw-24px,300px)] overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-2xl"
        >
          <div className="bg-[#1e3a8a] p-3 text-white">
            <div className="flex items-center gap-2">
              <Layout size={14} />
              <p className="text-[12px] font-bold">{t('whatsappLogs.messagePreview')}</p>
            </div>
            <p className="truncate text-[10px] text-white/70">{hoveredPreviewTemplate.name}</p>
          </div>
          <div className="bg-[#f8fafc] p-3">
            <WhatsAppTemplateMessagePreview template={hoveredPreviewTemplate} compact />
          </div>
        </motion.div>
      )}
    </AnimatePresence>

    <Modal
      open={!!testResult}
      onClose={() => setTestResult(null)}
      title={testResult?.success ? ft('testSent') || "Test Message Sent" : ft('testSendFailed') || "Test Message Failed"}
      size="sm"
    >
      <div className="p-6 flex flex-col items-center justify-center text-center">
        {testResult?.success ? (
          <CheckCircle2 size={48} className="text-emerald-500 mb-4" />
        ) : (
          <AlertCircle size={48} className="text-red-500 mb-4" />
        )}
        <p className="text-sm font-medium text-gray-900">{testResult?.message}</p>
        <button
          onClick={() => setTestResult(null)}
          className="mt-6 w-full rounded-xl bg-[#1d4ed8] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1e40af]"
        >
          {ft('closePreview') || "Close"}
        </button>
      </div>
    </Modal>
    </>
  );
};

export default CreateCampaign;
