import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Grid,
  List,
  Loader2,
  Trash2,
  ShieldCheck,
  ClipboardList,
  MessageSquare,
  Sparkles,
  FilePlus,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import marketingService from '../../services/marketingService';
import PageWrapper, { ActionBtn } from '../Layout/PageWrapper';
import { StatCard, StatCardRow } from '../ui';
import TemplateListSkeleton from './TemplateListSkeleton';
import WhatsAppTemplateMessagePreview from './WhatsAppTemplateMessagePreview';
import { isConsentTemplate } from './templateComplianceUtils';
import { useLanguage } from '../../i18n';

const VIEW_REVIEW_BTN_CLASS =
  'inline-flex h-7 px-2 shrink-0 items-center justify-center rounded-lg border border-[#dbe4e7] bg-white text-[#667781] text-[10px] font-semibold transition-colors hover:bg-[#f0f2f5]';

function fillI18n(str, vars = {}) {
  return Object.entries(vars).reduce(
    (out, [k, v]) => out.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v ?? '')),
    String(str ?? ''),
  );
}

const STATUS_LABEL_KEYS = {
  APPROVED: 'whatsappTemplates.statusApproved',
  PENDING: 'whatsappTemplates.statusPending',
  REJECTED: 'whatsappTemplates.statusRejected',
  PAUSED: 'whatsappTemplates.statusPaused',
  DISABLED: 'whatsappTemplates.statusDisabled',
};

/** Matches create-template FormSection chrome (compact). */
function ListSection({ title, subtitle, children, className = '' }) {
  return (
    <section className={`bg-white rounded-xl border border-[#e9edef] overflow-hidden ${className}`.trim()}>
      {(title || subtitle) && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 px-2.5 py-1.5 border-b border-[#f0f2f5] bg-[#fafbfc]">
          {title ? (
            <h3 className="text-[12px] font-semibold text-[#111b21] truncate">{title}</h3>
          ) : null}
          {subtitle ? (
            <p className="text-[10px] text-[#667781] leading-snug w-full">{subtitle}</p>
          ) : null}
        </div>
      )}
      <div className="p-2.5">{children}</div>
    </section>
  );
}

function parseTemplateComponents(componentsRaw, labels = {}) {
  try {
    const comps = typeof componentsRaw === 'string' ? JSON.parse(componentsRaw) : componentsRaw;
    if (!Array.isArray(comps)) {
      return { body: labels.invalidStructure, footer: null, buttons: [], header: null };
    }
    const bodyComp = comps.find((c) => c.type === 'BODY');
    const body = bodyComp?.named_text || bodyComp?.text || labels.noMessageContent;
    const footer = comps.find((c) => c.type === 'FOOTER')?.text;
    const buttons = comps.find((c) => c.type === 'BUTTONS')?.buttons || [];
    const header = comps.find((c) => c.type === 'HEADER') || null;
    return { body, footer, buttons, header, comps };
  } catch {
    return { body: labels.contentParseError, footer: null, buttons: [], header: null, comps: [] };
  }
}

function highlightVariables(text) {
  if (!text) return '';
  const parts = text.split(/(\{\{\d+\}\}|\{\{[a-z][a-z0-9_]*\}\})/gi);
  return parts.map((part, i) => {
    if (/^\{\{(\d+|[a-z][a-z0-9_]*)\}\}$/i.test(part)) {
      return (
        <span key={i} className="text-[#1e40af] font-semibold bg-[#dbeafe] px-0.5 rounded">
          {part}
        </span>
      );
    }
    return part;
  });
}

function translatedStatus(status, t) {
  if (!status) return '—';
  const key = STATUS_LABEL_KEYS[status];
  return key ? t(key) : status;
}

function StatusBadge({ status }) {
  const { t } = useLanguage();
  const approved = status === 'APPROVED';
  return (
    <span
      className={`shrink-0 px-2 py-0.5 rounded-full text-[9px] font-semibold uppercase tracking-wide ${
        approved ? 'bg-[#dbeafe] text-[#1e40af]' : 'bg-amber-50 text-amber-800 border border-amber-200/80'
      }`}
    >
      {translatedStatus(status, t)}
    </span>
  );
}

function ModalStatusBadge({ status }) {
  const { t } = useLanguage();
  const approved = status === 'APPROVED';
  return (
    <span
      className={`inline-flex shrink-0 rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${
        approved
          ? 'bg-white/20 text-white ring-1 ring-white/25'
          : 'border border-amber-200/60 bg-amber-400/20 text-amber-100'
      }`}
    >
      {translatedStatus(status, t)}
    </span>
  );
}

function TemplateReviewModal({ template, onClose, onDelete, isDeleting }) {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const isApproved = template.status === 'APPROVED';
  const isRejected = template.status === 'REJECTED';
  const rawReason = template.rejected_reason || template.rejectedReason || null;
  const rejectionReason = typeof rawReason === 'string' && rawReason.trim() ? rawReason : null;
  const idSuffix = String(template.id || template.templateId || '')
    .slice(-8)
    .toUpperCase();
  const hasVariables = Array.isArray(template.variables) && template.variables.length > 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="template-review-title"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-[#111b21]/45 backdrop-blur-sm" aria-hidden />
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 12 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex max-h-[min(90vh,680px)] w-full max-w-[360px] flex-col overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-[0_20px_50px_-12px_rgba(15,23,42,0.35)]"
      >
        <div className="relative shrink-0 bg-gradient-to-br from-[#1e40af] to-[#0f172a] px-3.5 pb-3 pt-3.5 text-white">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white"
            aria-label={t('whatsappTemplates.close')}
          >
            <X size={18} />
          </button>

          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[#93c5fd]">
            {t('whatsappLogs.templatePreviewHeading')}
          </p>
          <h2
            id="template-review-title"
            className="mt-0.5 pr-9 text-[14px] font-semibold leading-snug text-white"
            title={template.name}
          >
            {template.name}
          </h2>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {isConsentTemplate(template) && (
              <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold bg-amber-400/25 text-amber-200 border border-amber-300/40">
                <ShieldCheck size={11} className="text-amber-300" />
                Consent Template
              </span>
            )}
            <ModalStatusBadge status={template.status} />
            <span className="text-[10px] text-white/70">{template.category || 'MARKETING'}</span>
            <span className="text-[10px] text-white/40">·</span>
            <span className="text-[10px] text-white/70">{template.language || '—'}</span>
            {idSuffix ? (
              <>
                <span className="text-[10px] text-white/40">·</span>
                <span className="text-[10px] text-white/70">
                  {fillI18n(t('whatsappTemplates.idLabel'), { id: idSuffix })}
                </span>
              </>
            ) : null}
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#f8fafc]">
          <div className="flex min-h-0 flex-1 justify-center overflow-hidden px-3 py-3">
            <WhatsAppTemplateMessagePreview template={template} scrollable />
          </div>

          {hasVariables ? (
            <div className="shrink-0 border-t border-[#e9edef] bg-white px-3 py-2.5">
              <p className="text-[9px] font-semibold uppercase tracking-wide text-[#1e40af]">
                {t('whatsappTemplates.variables')}
              </p>
              <p className="mt-1 text-[10px] font-medium text-[#1e3a8a]">
                {template.variables.map((v) => `{{${v}}}`).join(', ')}
              </p>
            </div>
          ) : null}

          {isRejected && (
            <div className="shrink-0 border-t border-[#fecaca] bg-rose-50 px-3 py-2.5">
              <p className="text-[9px] font-semibold uppercase tracking-wide text-rose-700">
                {t('whatsappTemplates.rejectionReason')}
              </p>
              <p className="mt-1 text-[10px] font-medium leading-snug text-rose-800">
                {rejectionReason || t('whatsappTemplates.rejectedGenericHint')}
              </p>
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2 border-t border-[#e9edef] bg-[#fafbfc] p-2.5">
          <button
            type="button"
            onClick={() => {
              if (isApproved || isRejected) {
                navigate(`/dashboard/template/create?edit=${template.id || template.templateId}`);
              } else {
                onClose();
              }
            }}
            className={`h-9 flex-1 rounded-xl text-[11px] font-semibold transition-colors ${
              isApproved || isRejected
                ? 'bg-[#1d4ed8] text-white hover:bg-[#1e40af]'
                : 'border border-[#e9edef] bg-white text-[#667781] hover:bg-[#f0f2f5]'
            }`}
          >
            {isApproved
              ? t('whatsappTemplates.editTemplate')
              : isRejected
                ? t('whatsappTemplates.resubmitTemplate')
                : t('whatsappTemplates.close')}
          </button>
          <button
            type="button"
            onClick={() => onDelete(template)}
            disabled={isDeleting}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
            title={t('whatsappTemplates.deleteTemplate')}
          >
            {isDeleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

const TemplateStatus = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [whatsappNumbers, setWhatsappNumbers] = useState([]);
  const [selectedNumber, setSelectedNumber] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('NEWEST');

  const hasMultipleSenders = whatsappNumbers.length > 1;

  const fetchInitialInfo = async () => {
    try {
      setLoading(true);
      const res = await marketingService.getWhatsappNumbers();
      const numbers = res?.data || res?.response || [];
      setWhatsappNumbers(Array.isArray(numbers) ? numbers : []);

      if (numbers.length > 0) {
        setSelectedNumber(numbers[0].phone_no_id);
      }
      await loadTemplates();
    } catch (err) {
      console.error('Number fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadTemplates = async () => {
    try {
      setLoading(true);
      const res = await marketingService.fetchTemplatesList();
      if (res?.responseCode !== '00') {
        console.error('Template list:', res?.responseMessage || 'Request failed');
        setTemplates([]);
        return;
      }
      const templateList = res?.response?.data;
      setTemplates(Array.isArray(templateList) ? templateList : []);
    } catch (err) {
      console.error('Template load error:', err);
      setTemplates([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialInfo();
  }, []);

  const handleDeleteTemplate = async (template) => {
    if (
      !window.confirm(
        fillI18n(t('whatsappTemplates.deleteConfirm'), { name: template.name }),
      )
    ) {
      return;
    }
    try {
      setIsDeleting(template.id || template.templateId);
      let res = await marketingService.deleteTemplate(template.name, selectedNumber);
      if (res.responseCode !== '00') {
        res = await marketingService.deleteTemplate(template.id || template.templateId, selectedNumber);
      }
      if (res.responseCode === '00') {
        alert(t('whatsappTemplates.deleteSuccess'));
        setSelectedTemplate(null);
        loadTemplates();
      } else {
        alert(res.responseMessage || t('whatsappTemplates.deleteFailed'));
      }
    } catch {
      alert(t('whatsappTemplates.operationFailed'));
    } finally {
      setIsDeleting(null);
    }
  };

  const consentCount = useMemo(
    () => templates.filter(isConsentTemplate).length,
    [templates],
  );

  const filteredTemplates = useMemo(() => {
    let result = [...templates];
    
    if (statusFilter === 'CONSENT') {
      result = result.filter(isConsentTemplate);
    } else if (statusFilter !== 'ALL') {
      result = result.filter((tpl) => tpl.status === statusFilter);
    }

    const term = searchQuery.toLowerCase().trim();
    if (term) {
      result = result.filter(
        (template) =>
          template.name?.toLowerCase().includes(term) ||
          template.category?.toLowerCase().includes(term) ||
          template.status?.toLowerCase().includes(term),
      );
    }
    
    result.sort((a, b) => {
      if (sortBy === 'A_Z') {
        return (a.name || '').localeCompare(b.name || '');
      }
      const idA = String(a.id || a.templateId || '');
      const idB = String(b.id || b.templateId || '');
      if (sortBy === 'OLDEST') return idA.localeCompare(idB, undefined, { numeric: true });
      return idB.localeCompare(idA, undefined, { numeric: true });
    });

    return result;
  }, [templates, searchQuery, statusFilter, sortBy]);

  const stats = useMemo(
    () => ({
      total: templates.length,
      approved: templates.filter((tpl) => tpl.status === 'APPROVED').length,
      pending: templates.filter((tpl) => tpl.status === 'PENDING').length,
    }),
    [templates],
  );

  const parseLabels = {
    invalidStructure: t('whatsappTemplates.invalidStructure'),
    noMessageContent: t('whatsappTemplates.noMessageContent'),
    contentParseError: t('whatsappTemplates.contentParseError'),
  };

  const pageSubtitle = hasMultipleSenders
    ? t('whatsappTemplates.pageSubtitleWithSender')
    : t('whatsappTemplates.pageSubtitle');

  return (
    <PageWrapper
      title={t('marketing.templateTitle')}
      subtitle={pageSubtitle}
      icon={FilePlus}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder={t('common.searchPlaceholder')}
      contentClass="overflow-hidden"
      headerRight={
        <>
          <ActionBtn onClick={() => setViewMode('grid')} active={viewMode === 'grid'} title={t('whatsappTemplates.gridView')}>
            <Grid size={16} />
          </ActionBtn>
          <ActionBtn onClick={() => setViewMode('table')} active={viewMode === 'table'} title={t('whatsappTemplates.listView')}>
            <List size={16} />
          </ActionBtn>
        </>
      }
    >
      <div className="flex h-full min-h-0 flex-col overflow-hidden">
        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar bg-[#f0f2f5] p-3">
          <div className="mx-auto w-full max-w-[1500px] flex flex-col gap-3">
            {hasMultipleSenders && (
              <ListSection
                title={t('whatsappTemplates.senderTitle')}
                subtitle={t('whatsappTemplates.senderSubtitle')}
              >
                <label htmlFor="template-sender-select" className="sr-only">
                  {t('whatsappTemplates.senderSelectLabel')}
                </label>
                <select
                  id="template-sender-select"
                  value={selectedNumber}
                  onChange={(e) => setSelectedNumber(e.target.value)}
                  className="w-full h-9 px-2.5 bg-[#f0f2f5] border border-transparent rounded-lg text-[12px] text-[#111b21] outline-none focus:border-[#1d4ed8] focus:bg-white transition-colors"
                >
                  {whatsappNumbers.map((num) => (
                    <option key={num.phone_no_id} value={num.phone_no_id}>
                      {num.display_phone_number || num.phone_no || num.phone_no_id}
                    </option>
                  ))}
                </select>
              </ListSection>
            )}

            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => navigate('/dashboard/template/create')}
                className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-xl border border-dashed border-[#93c5fd] bg-[#eff6ff]/60 hover:bg-[#eff6ff] hover:border-[#1d4ed8] text-[#1e40af] text-[12px] font-semibold transition-colors"
              >
                <Plus size={15} strokeWidth={2.5} />
                {t('whatsappTemplates.createTemplate')}
              </button>
            </div>

            {loading ? (
              <TemplateListSkeleton viewMode={viewMode} />
            ) : (
              <>
            <StatCardRow columns={3}>
              <StatCard embedded icon={ClipboardList} label={t('whatsappTemplates.statTotal')} value={stats.total} accent="brand" />
              <StatCard embedded icon={ShieldCheck} label={t('whatsappTemplates.statApproved')} value={stats.approved} accent="blue" />
              <StatCard embedded icon={MessageSquare} label={t('whatsappTemplates.statPending')} value={stats.pending} accent="amber" />
            </StatCardRow>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-1 mb-2">
              <div className="flex items-center gap-1.5 p-1 bg-[#f0f2f5] rounded-lg w-max overflow-x-auto">
                {[
                  { id: 'ALL', label: t('common.all') || 'All' },
                  { id: 'APPROVED', label: translatedStatus('APPROVED', t) },
                  { id: 'PENDING', label: translatedStatus('PENDING', t) },
                  { id: 'REJECTED', label: translatedStatus('REJECTED', t) },
                  {
                    id: 'CONSENT',
                    label: (
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldCheck size={13} className="text-amber-600 shrink-0" />
                        <span>Consent</span>
                        <span
                          className={`px-1.5 py-0.2 rounded-full text-[9px] font-bold ${
                            statusFilter === 'CONSENT'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-[#e2e8f0] text-[#475569]'
                          }`}
                        >
                          {consentCount}
                        </span>
                      </span>
                    ),
                  },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setStatusFilter(tab.id)}
                    className={`px-3 py-1.5 text-[11px] font-semibold rounded-md transition-colors flex items-center ${
                      statusFilter === tab.id 
                        ? 'bg-white text-[#111b21] shadow-sm' 
                        : 'text-[#667781] hover:text-[#111b21]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium text-[#667781]">Sort by:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="h-8 px-2.5 bg-white border border-[#e9edef] rounded-lg text-[11px] font-medium text-[#111b21] outline-none focus:border-[#1d4ed8]"
                >
                  <option value="NEWEST">Newest First</option>
                  <option value="OLDEST">Oldest First</option>
                  <option value="A_Z">A-Z</option>
                </select>
              </div>
            </div>

            {filteredTemplates.length === 0 ? (
              <div className="bg-white rounded-xl border border-dashed border-[#d1d7db] py-16 flex flex-col items-center justify-center text-center px-4">
                <div className="w-11 h-11 bg-[#f0f2f5] rounded-xl flex items-center justify-center text-[#8696a0] mb-3">
                  <Sparkles size={20} />
                </div>
                <p className="text-[#111b21] text-[13px] font-semibold">{t('whatsappTemplates.emptyTitle')}</p>
                <p className="text-[11px] text-[#667781] mt-1 max-w-xs">
                  {t('whatsappTemplates.emptyHint')}
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/template/create')}
                  className="mt-4 inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-xl border border-dashed border-[#93c5fd] bg-[#eff6ff]/60 hover:bg-[#eff6ff] hover:border-[#1d4ed8] text-[#1e40af] text-[12px] font-semibold transition-colors"
                >
                  <Plus size={15} strokeWidth={2.5} />
                  {t('whatsappTemplates.createTemplate')}
                </button>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {filteredTemplates.map((template, idx) => {
                    const { body, footer, buttons } = parseTemplateComponents(template.components, parseLabels);
                    const isApproved = template.status === 'APPROVED';
                    const templateKey = template.id || template.templateId || template.name || String(idx);
                    const templateIdText = String(template.id || template.templateId || '')
                      .slice(-6)
                      .toUpperCase();
                    const deleting =
                      isDeleting === (template.id || template.templateId);

                    return (
                      <article
                        key={templateKey}
                        className="bg-white rounded-xl border border-[#e9edef] hover:border-[#93c5fd] hover:shadow-[0_6px_20px_-12px_rgba(29,78,216,0.35)] transition-all p-3 flex flex-col"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p
                              className="text-[12px] font-semibold text-[#111b21] truncate"
                              title={template.name}
                            >
                              {template.name}
                            </p>
                            <p className="text-[9px] text-[#8696a0] mt-0.5">
                              {fillI18n(t('whatsappTemplates.idShort'), {
                                id: templateIdText || t('whatsappTemplates.na'),
                              })}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {isConsentTemplate(template) && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                <ShieldCheck size={10} className="text-amber-700" />
                                Consent
                              </span>
                            )}
                            <StatusBadge status={template.status} />
                          </div>
                        </div>

                        <div className="mt-2.5 bg-[#f0f2f5] rounded-lg border border-[#e9edef] p-2.5 min-h-[88px] flex flex-col">
                          <p className="text-[11px] leading-relaxed text-[#111b21] line-clamp-3 flex-1">
                            {highlightVariables(body)}
                          </p>
                          {footer && (
                            <p className="text-[9px] text-[#667781] mt-1.5 pt-1.5 border-t border-[#dbe4e7] line-clamp-1">
                              {footer}
                            </p>
                          )}
                          {buttons.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {buttons.slice(0, 2).map((btn, i) => (
                                <span
                                  key={i}
                                  className="px-1.5 py-0.5 rounded-md bg-white border border-[#dbe4e7] text-[9px] text-[#1e40af] font-semibold truncate max-w-[96px]"
                                >
                                  {btn.text}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-[#667781]">
                          <span className="truncate">
                            <span className="font-medium text-[#111b21]">{template.category || '—'}</span>
                          </span>
                          <span className="shrink-0">{template.language || '—'}</span>
                        </div>

                        <div className="mt-2.5 flex items-center gap-1.5">
                          {isApproved ? (
                            <button
                              type="button"
                              onClick={() => navigate('/dashboard/campaign/create', { state: { prefillTemplateId: template.id || template.templateId } })}
                              className="flex-1 h-8 rounded-lg bg-[#1d4ed8] text-white hover:bg-[#1e40af] text-[11px] font-semibold transition-colors"
                            >
                              {'Use in Campaign'}
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => setSelectedTemplate(template)}
                            className={`h-8 rounded-lg text-[11px] font-semibold transition-colors ${
                              isApproved 
                                ? 'px-3 border border-[#dbe4e7] bg-white text-[#667781] hover:bg-[#f0f2f5]' 
                                : 'flex-1 bg-[#dbeafe] text-[#1e40af] hover:bg-[#bfdbfe]'
                            }`}
                          >
                            {isApproved ? ('Preview') : t('whatsappTemplates.review')}
                          </button>
                          <button
                            type="button"
                            disabled={deleting}
                            onClick={() => handleDeleteTemplate(template)}
                            className="w-8 h-8 rounded-lg border border-rose-100 text-rose-500 hover:bg-rose-50 transition-colors flex items-center justify-center disabled:opacity-60 shrink-0"
                            title={t('whatsappTemplates.deleteTemplate')}
                          >
                            {deleting ? (
                              <Loader2 size={13} className="animate-spin" />
                            ) : (
                              <Trash2 size={13} />
                            )}
                          </button>
                        </div>
                      </article>
                    );
                  })}
              </div>
            ) : (
              <ListSection
                title={t('whatsappTemplates.allTemplates')}
                subtitle={fillI18n(t('whatsappTemplates.shownCount'), {
                  count: filteredTemplates.length,
                })}
              >
                <div className="overflow-x-auto -mx-2.5 -mb-2.5">
                  <table className="w-full min-w-[640px] table-fixed border-collapse text-left">
                    <colgroup>
                      <col className="w-[36%]" />
                      <col className="w-[14%]" />
                      <col className="w-[18%]" />
                      <col className="w-[10%]" />
                      <col className="w-[22%]" />
                    </colgroup>
                    <thead>
                      <tr className="border-b border-[#f0f2f5] bg-[#fafbfc]">
                        {[
                          t('whatsappTemplates.colName'),
                          t('whatsappTemplates.colStatus'),
                          t('whatsappTemplates.colCategory'),
                          t('whatsappTemplates.colLang'),
                          t('whatsappTemplates.colActions'),
                        ].map((heading, i) => (
                          <th
                            key={heading}
                            scope="col"
                            className={`px-3 py-2.5 text-[9px] font-semibold text-[#8696a0] uppercase tracking-[0.12em] whitespace-nowrap ${
                              i === 4 ? 'text-right' : 'text-left'
                            }`}
                          >
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f0f2f5]">
                      {filteredTemplates.map((template, idx) => {
                        const isApproved = template.status === 'APPROVED';
                        const deleting = isDeleting === (template.id || template.templateId);
                        return (
                          <tr
                            key={template.id || template.templateId || template.name || String(idx)}
                            className="text-[11px] hover:bg-[#fafbfc] transition-colors"
                          >
                            <td className="px-3 py-2.5 align-middle">
                              <div className="min-w-0">
                                <p className="text-[#111b21] font-semibold truncate" title={template.name}>
                                  {template.name}
                                </p>
                                <p className="text-[9px] text-[#8696a0] mt-0.5 line-clamp-1">
                                  {parseTemplateComponents(template.components, parseLabels).body}
                                </p>
                              </div>
                            </td>
                            <td className="px-3 py-2.5 align-middle whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                {isConsentTemplate(template) && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                    <ShieldCheck size={10} className="text-amber-700" />
                                    Consent
                                  </span>
                                )}
                                <StatusBadge status={template.status} />
                              </div>
                            </td>
                            <td className="px-3 py-2.5 align-middle">
                              <span className="text-[#3b4a54] truncate block" title={template.category || '—'}>
                                {template.category || '—'}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 align-middle whitespace-nowrap">
                              <span className="text-[#3b4a54]">{template.language || '—'}</span>
                            </td>
                            <td className="px-3 py-2.5 align-middle">
                              <div className="flex items-center justify-end gap-1">
                                {isApproved ? (
                                  <button
                                    type="button"
                                    onClick={() => navigate('/dashboard/campaign/create', { state: { prefillTemplateId: template.id || template.templateId } })}
                                    className="inline-flex h-7 px-2 shrink-0 items-center justify-center rounded-lg bg-[#1d4ed8] text-white text-[10px] font-semibold transition-colors hover:bg-[#1e40af]"
                                  >
                                    {t('whatsappTemplates.useTemplate') || 'Use'}
                                  </button>
                                ) : null}
                                <button
                                  type="button"
                                  onClick={() => setSelectedTemplate(template)}
                                  className={isApproved ? VIEW_REVIEW_BTN_CLASS : VIEW_REVIEW_BTN_CLASS.replace('border-[#dbe4e7] bg-white text-[#667781]', 'border-[#93c5fd] bg-[#dbeafe] text-[#1e40af]')}
                                >
                                  {isApproved ? ( 'Preview') : t('whatsappTemplates.review')}
                                </button>
                                <button
                                  type="button"
                                  disabled={deleting}
                                  onClick={() => handleDeleteTemplate(template)}
                                  className="w-7 h-7 shrink-0 rounded-lg border border-rose-100 text-rose-500 hover:bg-rose-50 flex items-center justify-center disabled:opacity-60"
                                  title={t('whatsappTemplates.deleteTemplate')}
                                >
                                  {deleting ? (
                                    <Loader2 size={12} className="animate-spin" />
                                  ) : (
                                    <Trash2 size={12} />
                                  )}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </ListSection>
            )}
              </>
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {selectedTemplate && (
          <TemplateReviewModal
            template={selectedTemplate}
            onClose={() => setSelectedTemplate(null)}
            onDelete={handleDeleteTemplate}
            isDeleting={isDeleting === (selectedTemplate.id || selectedTemplate.templateId)}
          />
        )}
      </AnimatePresence>
    </PageWrapper>
  );
};

export default TemplateStatus;
