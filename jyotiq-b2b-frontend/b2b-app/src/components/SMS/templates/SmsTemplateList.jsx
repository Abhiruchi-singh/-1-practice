import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Download,
  Eye,
  FileSpreadsheet,
  Hash,
  Layout,
  Loader2,
  MessageSquare,
  ShieldCheck,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import SubPageWrapper from '../../ui/SubPageWrapper';
import { StatCard, StatCardRow } from '../../ui';
import { useToast } from '../../shared/Toast';
import { useLanguage } from '../../../i18n';
import EmailSection from '../../Email/EmailSection';
import {
  bulkImportSmsTemplates,
  deleteSmsTemplate,
  getSmsTemplateId,
  getSmsTemplateName,
  listSmsTemplates,
  normalizeSmsTemplateList,
} from '../../../services/smsService';
import {
  downloadSmsTemplateSampleExcel,
  parseSmsTemplatesFromExcelFile,
} from '../../../utils/smsTemplateExcel';
import SmsTemplatePreviewModal from './SmsTemplatePreviewModal';
import SmsTemplateMessagePreview from './SmsTemplateMessagePreview';

const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatMessageType = (value) =>
  String(value || 'DLT')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());

function SmsImportTemplatesModal({ open, onClose, onImported }) {
  const { t } = useLanguage();
  const toast = useToast();
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    if (!open) {
      setFile(null);
      setImporting(false);
      setDragOver(false);
    }
  }, [open]);

  const handleImport = async () => {
    if (!file) return;
    try {
      setImporting(true);
      const templates = await parseSmsTemplatesFromExcelFile(file);
      const res = await bulkImportSmsTemplates(templates);
      const inserted = res?.response?.inserted_count ?? templates.length;
      const skipped = res?.response?.skipped_count ?? 0;
      toast.success(
        `${t('sms.templates.importSuccess')} (${t('sms.templates.insertedCount')}: ${inserted}, ${t('sms.templates.skippedCount')}: ${skipped})`,
      );
      onImported?.();
      onClose();
    } catch (err) {
      toast.error(err?.message || t('sms.templates.importError'));
    } finally {
      setImporting(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111b21]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 10 }}
        className="relative flex w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-[0_20px_50px_-12px_rgba(15,23,42,0.35)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative shrink-0 bg-gradient-to-br from-[#1e40af] to-[#0f172a] px-4 py-4 text-white">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full text-white/80 hover:bg-white/15"
            aria-label={t('common.close')}
          >
            <X size={16} />
          </button>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#bfdbfe]">
            {t('sms.templates.importTemplates')}
          </p>
          <h2 className="mt-1 pr-8 text-[15px] font-semibold text-white">{t('sms.templates.importTitle')}</h2>
          <p className="mt-1 text-[12px] text-white/80">{t('sms.templates.importSubtitle')}</p>
        </div>

        <div className="space-y-4 p-4">
          <button
            type="button"
            onClick={downloadSmsTemplateSampleExcel}
            className="inline-flex items-center gap-2 rounded-xl border border-[#bfdbfe] bg-[#eff6ff] px-3 py-2 text-[12px] font-semibold text-[#1e40af] hover:bg-[#dbeafe]"
          >
            <Download size={14} />
            {t('sms.templates.downloadSample')}
          </button>

          <div
            role="button"
            tabIndex={0}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const nextFile = e.dataTransfer.files?.[0];
              if (nextFile) setFile(nextFile);
            }}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
            }}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
              dragOver
                ? 'border-[#1d4ed8] bg-[#eff6ff]'
                : 'border-[#e9edef] bg-[#f8fafc] hover:border-[#bfdbfe] hover:bg-[#fafbfc]'
            }`}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eff6ff] text-[#1d4ed8]">
              <UploadCloud size={24} />
            </div>
            <p className="mt-3 text-[13px] font-semibold text-[#111b21]">{t('sms.templates.dragDrop')}</p>
            <p className="mt-1 text-[11px] text-[#667781]">{t('sms.templates.supportedFormats')}</p>
            {file && (
              <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#bfdbfe] bg-white px-3 py-1.5 text-[11px] font-medium text-[#1e40af] shadow-sm">
                <FileSpreadsheet size={14} />
                {file.name}
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#e9edef] bg-[#fafbfc] px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            disabled={importing}
            className="h-9 rounded-xl border border-[#e9edef] px-4 text-[12px] font-semibold text-[#475569] hover:bg-white disabled:opacity-50"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={handleImport}
            disabled={!file || importing}
            className="inline-flex h-9 items-center gap-2 rounded-xl bg-[#1d4ed8] px-4 text-[12px] font-semibold text-white hover:bg-[#1e40af] disabled:opacity-50"
          >
            {importing ? <Loader2 size={14} className="animate-spin" /> : <UploadCloud size={14} />}
            {importing ? t('sms.templates.importing') : t('sms.templates.importTemplates')}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export default function SmsTemplateList() {
  const { t } = useLanguage();
  const toast = useToast();
  const {
    searchQuery = '',
    refreshToken = 0,
    openBulkImport = false,
    setOpenBulkImport,
  } = useOutletContext() || {};

  const [loading, setLoading] = useState(true);
  const [templates, setTemplates] = useState([]);
  const [selected, setSelected] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [hoveredPreview, setHoveredPreview] = useState(null);
  const [previewMousePos, setPreviewMousePos] = useState({ x: 0, y: 0 });

  const loadTemplates = useCallback(async () => {
    try {
      setLoading(true);
      const res = await listSmsTemplates();
      setTemplates(normalizeSmsTemplateList(res));
    } catch (err) {
      // Get/list failures: show empty state only — no toast (empty lists are not errors).
      console.error('Error fetching SMS templates:', err);
      setTemplates([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates, refreshToken]);

  const handleDelete = async (template) => {
    const id = getSmsTemplateId(template);
    const name = getSmsTemplateName(template);
    if (id == null) {
      toast.error(t('sms.templates.deleteError'));
      return;
    }
    if (!window.confirm(`${t('sms.templates.deleteConfirm')} "${name}"?`)) return;

    try {
      setDeletingId(id);
      await deleteSmsTemplate(id);
      toast.success(t('sms.templates.deleteSuccess'));
      setSelected(null);
      await loadTemplates();
    } catch (err) {
      toast.error(err?.message || t('sms.templates.deleteError'));
    } finally {
      setDeletingId(null);
    }
  };

  const filtered = useMemo(() => {
    const term = String(searchQuery || '').toLowerCase().trim();
    if (!term) return templates;
    return templates.filter((tpl) => {
      const name = getSmsTemplateName(tpl).toLowerCase();
      const message = String(tpl?.message || '').toLowerCase();
      const dltId = String(tpl?.dltTemplateId || '').toLowerCase();
      const id = String(getSmsTemplateId(tpl) ?? '');
      return name.includes(term) || message.includes(term) || dltId.includes(term) || id.includes(term);
    });
  }, [templates, searchQuery]);

  const stats = useMemo(
    () => ({
      total: templates.length,
      dltApproved: templates.filter((tpl) => tpl.dltTemplateId).length,
      withVariables: templates.filter((tpl) => Array.isArray(tpl.variables) && tpl.variables.length > 0).length,
    }),
    [templates],
  );

  const listCountLabel = t('sms.templates.listCount').replace('{count}', String(filtered.length));

  return (
    <SubPageWrapper innerClassName="space-y-3">
      <StatCardRow>
        <StatCard label={t('sms.templates.total')} value={stats.total} icon={MessageSquare} accent="brand" />
        <StatCard label={t('sms.templates.dltApproved')} value={stats.dltApproved} icon={ShieldCheck} accent="blue" />
        <StatCard label={t('sms.templates.variables')} value={stats.withVariables} icon={Hash} accent="amber" />
      </StatCardRow>

      <div className="rounded-2xl border border-[#e9edef] bg-white p-3.5 shadow-sm">
        <div className="flex items-center gap-2 text-[#667781]">
          <MessageSquare size={18} className="shrink-0 text-[#1d4ed8]" />
          <p className="text-[12px] font-medium">{t('sms.templates.subtitle')}</p>
          <span className="ml-auto text-[11px] text-[#8696a0]">{listCountLabel}</span>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#e9edef] bg-white py-24">
          <Loader2 size={32} className="mb-3 animate-spin text-[#1d4ed8]" />
          <p className="text-[12px] font-medium text-[#667781]">{t('common.loading')}</p>
        </div>
      ) : filtered.length === 0 ? (
        <EmailSection title={t('sms.templates.emptyTitle')} subtitle={t('sms.templates.emptySubtitle')}>
          <button
            type="button"
            onClick={() => setOpenBulkImport?.(true)}
            className="mt-1 inline-flex h-9 items-center gap-2 rounded-full bg-[#1d4ed8] px-4 text-[12px] font-semibold text-white hover:bg-[#1e40af]"
          >
            <UploadCloud size={14} />
            {t('sms.templates.importTemplates')}
          </button>
        </EmailSection>
      ) : (
        <div
          className="overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-sm"
          onMouseMove={(e) => setPreviewMousePos({ x: e.clientX, y: e.clientY })}
        >
          <div className="hidden border-b border-[#e9edef] bg-[#f8fafc] px-4 py-2.5 sm:grid sm:grid-cols-[36px_minmax(160px,1.2fr)_minmax(120px,1fr)_100px_90px_120px_140px] sm:items-center sm:gap-3">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">#</span>
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
              {t('sms.templates.colName')}
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
              {t('sms.templates.colDltId')}
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
              {t('sms.templates.colType')}
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
              {t('sms.templates.colVariables')}
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
              {t('sms.templates.colCreated')}
            </span>
            <span className="text-right text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">
              {t('sms.templates.colActions')}
            </span>
          </div>

          <div className="divide-y divide-[#f0f2f5]">
            {filtered.map((template, index) => {
              const id = getSmsTemplateId(template);
              const name = getSmsTemplateName(template);
              const varCount = Array.isArray(template.variables) ? template.variables.length : 0;
              const isDeleting = deletingId === id;

              return (
                <div
                  key={id ?? `${name}-${index}`}
                  className="group flex flex-col gap-3 px-4 py-3 transition-colors hover:bg-[#f8fafc] sm:grid sm:grid-cols-[36px_minmax(160px,1.2fr)_minmax(120px,1fr)_100px_90px_120px_140px] sm:items-center sm:gap-3"
                >
                  <span className="hidden text-[11px] font-semibold tabular-nums text-[#94a3b8] sm:block">
                    {index + 1}
                  </span>

                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8]">
                      <Layout size={15} strokeWidth={2.25} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-[#111b21] group-hover:text-[#1d4ed8]">
                        {name}
                      </p>
                      {id != null && (
                        <p className="mt-0.5 text-[10px] font-medium text-[#8696a0]">
                          {t('sms.templates.idLabel')} {id}
                        </p>
                      )}
                    </div>
                  </div>

                  <p className="truncate text-[11px] font-medium text-[#54656f] sm:col-start-auto" title={template.dltTemplateId || ''}>
                    <span className="mr-1 text-[10px] font-semibold uppercase text-[#8696a0] sm:hidden">
                      {t('sms.templates.colDltId')}:
                    </span>
                    {template.dltTemplateId || '—'}
                  </p>

                  <span className="inline-flex w-fit rounded-full border border-[#bfdbfe] bg-[#eff6ff] px-2 py-0.5 text-[10px] font-semibold text-[#1e40af]">
                    {formatMessageType(template.messageType)}
                  </span>

                  <span className="text-[11px] font-medium text-[#667781]">
                    {varCount > 0 ? varCount : t('sms.templates.noVariables')}
                  </span>

                  <p className="text-[11px] font-medium text-[#8696a0]">{formatDateTime(template.createdAt)}</p>

                  <div className="flex items-center justify-start gap-1.5 sm:justify-end">
                    <button
                      type="button"
                      onClick={() => setSelected(template)}
                      onMouseEnter={() => setHoveredPreview(template)}
                      onMouseLeave={() => setHoveredPreview(null)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#e9edef] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#54656f] transition-colors hover:border-[#bfdbfe] hover:bg-[#eff6ff] hover:text-[#1d4ed8]"
                    >
                      <Eye size={14} />
                      {t('sms.templates.preview')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(template)}
                      disabled={isDeleting}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-50"
                      title={t('sms.templates.deleteConfirm')}
                    >
                      {isDeleting ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <AnimatePresence>
        {selected && (
          <SmsTemplatePreviewModal
            template={selected}
            onClose={() => setSelected(null)}
            onDelete={handleDelete}
            isDeleting={deletingId === getSmsTemplateId(selected)}
            hideSend
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {hoveredPreview && !selected && (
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
                <MessageSquare size={14} />
                <p className="text-[12px] font-bold">{t('sms.templates.preview')}</p>
              </div>
              <p className="truncate text-[10px] text-white/70">{getSmsTemplateName(hoveredPreview)}</p>
            </div>
            <div className="bg-[#f8fafc] p-3">
              <SmsTemplateMessagePreview template={hoveredPreview} compact />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <SmsImportTemplatesModal
        open={openBulkImport}
        onClose={() => setOpenBulkImport?.(false)}
        onImported={loadTemplates}
      />
    </SubPageWrapper>
  );
}
