import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, Trash2, Mail, Eye, X, Send, Pencil } from 'lucide-react';
import SubPageWrapper from '../ui/SubPageWrapper';
import { StatCard, StatCardRow, Skeleton } from '../ui';
import { useToast } from '../shared/Toast';
import { useLanguage } from '../../i18n';
import emailService, {
  getTemplateId,
  getTemplateName,
  getTemplateSubject,
  getTemplateVariables,
  normalizeEmailTemplateList,
} from '../../services/emailService';
import { highlightEmailVariables } from './emailUtils';
import EmailSection from './EmailSection';

/** Full HTML documents render correctly in an isolated iframe (not inside a styled div). */
function buildEmailPreviewSrcDoc(html) {
  const trimmed = String(html ?? '').trim();
  if (!trimmed) return '';
  const isFullDocument = /<!DOCTYPE\s+html/i.test(trimmed) || /<html[\s>]/i.test(trimmed);
  if (isFullDocument) return trimmed;
  return `<!DOCTYPE html><html><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /></head><body style="margin:0;padding:0;">${trimmed}</body></html>`;
}

function EmailTemplateHtmlPreview({ html, title }) {
  const srcDoc = buildEmailPreviewSrcDoc(html);

  const handleLoad = (event) => {
    const iframe = event.currentTarget;
    try {
      const doc = iframe.contentDocument;
      const height = doc?.documentElement?.scrollHeight ?? doc?.body?.scrollHeight;
      if (height) {
        const maxHeight = Math.min(window.innerHeight * 0.62, 720);
        iframe.style.height = `${Math.min(height + 16, maxHeight)}px`;
      }
    } catch {
      // Cross-origin guard — keep default height
    }
  };

  if (!srcDoc) {
    return (
      <p className="py-8 text-center text-[12px] text-[#667781]">
        No email body available for this template.
      </p>
    );
  }

  return (
    <iframe
      title={title}
      srcDoc={srcDoc}
      onLoad={handleLoad}
      sandbox="allow-same-origin"
      className="block w-full min-h-[360px] border-0 bg-[#f5f7fb]"
      style={{ height: 'min(62vh, 720px)' }}
    />
  );
}

function TemplatePreviewModal({ template, onClose, onDelete, isDeleting, onSend, onEdit }) {
  const { t } = useLanguage();
  const name = getTemplateName(template);
  const id = getTemplateId(template);
  const subject = getTemplateSubject(template);
  const bodyHtml = String(template?.bodyHtml ?? template?.body_html ?? '').trim();
  const vars = getTemplateVariables(template);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#111b21]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 10 }}
        className="relative w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-[0_20px_50px_-12px_rgba(15,23,42,0.35)] border border-[#e9edef] flex flex-col max-h-[min(92vh,820px)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative shrink-0 bg-gradient-to-br from-[#1e40af] to-[#0f172a] px-3.5 pt-3.5 pb-3 text-white">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full text-white/80 hover:bg-white/15 hover:text-white"
            aria-label={t('common.close')}
          >
            <X size={16} />
          </button>
          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[#bfdbfe]">
            {t('email.previewLabel')}
          </p>
          <h2 className="mt-0.5 pr-8 text-[14px] font-semibold leading-snug text-white">{name}</h2>
          {id != null && (
            <p className="mt-1 text-[10px] text-white/80">
              {t('email.templateId')}: {id}
            </p>
          )}
          {subject && (
            <div className="mt-2.5 pt-2.5 border-t border-white/15">
              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[#bfdbfe] mb-1">
                {t('email.fieldSubject')}
              </p>
              <p className="text-[12px] leading-relaxed text-white/95">
                {highlightEmailVariables(subject, 'dark')}
              </p>
            </div>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-3 space-y-2.5 bg-[#f0f2f5]">
          <EmailSection title={t('email.sectionBody')} contentClassName="p-0">
            <div className="overflow-hidden rounded-lg border border-[#e9edef] bg-white">
              <EmailTemplateHtmlPreview html={bodyHtml} title={name} />
            </div>
          </EmailSection>
          {vars.length > 0 && (
            <div className="rounded-lg border border-[#bfdbfe] bg-[#eff6ff] px-2.5 py-2">
              <p className="text-[9px] font-semibold uppercase tracking-wide text-[#1e40af]">
                {t('email.sectionVariables')}
              </p>
              <p className="mt-1 text-[10px] text-[#1e3a8a]">
                {vars.map((v) => `{{${v}}}`).join(', ')}
              </p>
            </div>
          )}
        </div>

        <div className="shrink-0 flex items-center gap-2 border-t border-[#e9edef] bg-[#fafbfc] p-2.5">
          <button
            type="button"
            onClick={() => onEdit(template)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#bfdbfe] text-[#1e40af] hover:bg-[#eff6ff]"
            title={t('email.editTemplate')}
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            onClick={() => onSend(template)}
            className="flex-1 h-9 rounded-xl bg-[#1d4ed8] text-white text-[11px] font-semibold hover:bg-[#1e40af] flex items-center justify-center gap-1.5"
          >
            <Send size={14} />
            {t('email.sendWithTemplate')}
          </button>
          <button
            type="button"
            onClick={() => onDelete(template)}
            disabled={isDeleting}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
            title={t('email.deleteTemplate')}
          >
            {isDeleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

export default function EmailTemplateList() {
  const { t } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();
  const { searchQuery = '', refreshToken = 0 } = useOutletContext() || {};

  const [loading, setLoading] = useState(true);
  const [templates, setTemplates] = useState([]);
  const [selected, setSelected] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadTemplates = useCallback(async () => {
    try {
      setLoading(true);
      const res = await emailService.listEmailTemplates();
      setTemplates(normalizeEmailTemplateList(res));
    } catch (err) {
      toast.error(err?.message || t('email.loadError'));
      setTemplates([]);
    } finally {
      setLoading(false);
    }
  }, [toast, t]);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates, refreshToken]);

  const handleDelete = async (template) => {
    const id = getTemplateId(template);
    const name = getTemplateName(template);
    if (id == null) {
      toast.error(t('email.deleteError'));
      return;
    }
    if (!window.confirm(`${t('email.deleteConfirm')} "${name}"?`)) return;

    try {
      setDeletingId(id);
      await emailService.deleteEmailTemplate(id);
      toast.success(t('email.deleteSuccess'));
      setSelected(null);
      await loadTemplates();
    } catch (err) {
      toast.error(err?.message || t('email.deleteError'));
    } finally {
      setDeletingId(null);
    }
  };

  const handleSendNavigate = (template) => {
    const id = getTemplateId(template);
    setSelected(null);
    navigate('/dashboard/email/send', { state: { templateId: id } });
  };

  const handleEditNavigate = (template) => {
    const id = getTemplateId(template);
    if (id == null) {
      toast.error(t('email.loadTemplateError'));
      return;
    }
    setSelected(null);
    navigate(`/dashboard/email/edit/${id}`);
  };

  const filtered = useMemo(() => {
    const term = String(searchQuery || '').toLowerCase().trim();
    if (!term) return templates;
    return templates.filter((tpl) => {
      const name = getTemplateName(tpl).toLowerCase();
      const subject = String(tpl?.subject || '').toLowerCase();
      const id = String(getTemplateId(tpl) ?? '');
      return name.includes(term) || subject.includes(term) || id.includes(term);
    });
  }, [templates, searchQuery]);

  const stats = useMemo(
    () => ({
      total: templates.length,
      withVars: templates.filter((t) => Array.isArray(t.variables) && t.variables.length > 0).length,
    }),
    [templates],
  );

  return (
    <SubPageWrapper>
      <div className="flex flex-col gap-3">
        <StatCardRow>
          <StatCard label={t('email.statTotal')} value={stats.total} icon={Mail} />
          <StatCard label={t('email.statWithVariables')} value={stats.withVars} icon={Mail} />
        </StatCardRow>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-[200px] w-full" rounded="2xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmailSection title={t('email.emptyTitle')} subtitle={t('email.emptySubtitle')}>
            <button
              type="button"
              onClick={() => navigate('/dashboard/email/create')}
              className="mt-1 h-9 px-4 rounded-full bg-[#1d4ed8] text-white text-[12px] font-semibold hover:bg-[#1e40af]"
            >
              {t('email.navCreate')}
            </button>
          </EmailSection>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {filtered.map((template) => {
              const id = getTemplateId(template);
              const name = getTemplateName(template);
              return (
                <motion.article
                  key={id ?? name}
                  layout
                  className="bg-white rounded-xl border border-[#e9edef] p-3 flex flex-col gap-2 hover:border-[#bfdbfe] transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[13px] font-semibold text-[#111b21] truncate" title={name}>
                        {name}
                      </h3>
                      <p className="text-[10px] text-[#8696a0] mt-0.5 truncate">
                        {highlightEmailVariables(template?.subject)}
                      </p>
                    </div>
                    {id != null && (
                      <span className="shrink-0 text-[9px] font-medium text-[#667781] bg-[#f0f2f5] px-1.5 py-0.5 rounded">
                        #{id}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-auto pt-1">
                    <button
                      type="button"
                      onClick={() => setSelected(template)}
                      className="flex-1 min-w-[88px] h-8 rounded-lg border border-[#e9edef] text-[11px] font-semibold text-[#54656f] hover:bg-[#f0f2f5] flex items-center justify-center gap-1"
                    >
                      <Eye size={13} />
                      {t('email.preview')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEditNavigate(template)}
                      className="flex-1 min-w-[88px] h-8 rounded-lg border border-[#bfdbfe] bg-[#eff6ff] text-[#1e40af] text-[11px] font-semibold hover:bg-[#dbeafe] flex items-center justify-center gap-1"
                    >
                      <Pencil size={13} />
                      {t('email.editTemplate')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSendNavigate(template)}
                      className="flex-1 min-w-[88px] h-8 rounded-lg bg-[#dbeafe] text-[#1e40af] text-[11px] font-semibold hover:bg-[#bfdbfe] flex items-center justify-center gap-1"
                    >
                      <Send size={13} />
                      {t('email.send')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(template)}
                      disabled={deletingId === id}
                      className="h-8 w-8 shrink-0 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 flex items-center justify-center disabled:opacity-50"
                      title={t('email.deleteTemplate')}
                    >
                      {deletingId === id ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Trash2 size={13} />
                      )}
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>

      <AnimatePresence>
        {selected && (
          <TemplatePreviewModal
            template={selected}
            onClose={() => setSelected(null)}
            onDelete={handleDelete}
            isDeleting={deletingId === getTemplateId(selected)}
            onSend={handleSendNavigate}
            onEdit={handleEditNavigate}
          />
        )}
      </AnimatePresence>
    </SubPageWrapper>
  );
}
