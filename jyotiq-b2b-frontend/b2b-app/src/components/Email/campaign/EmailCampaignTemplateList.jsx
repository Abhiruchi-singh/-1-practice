import React, { useMemo } from 'react';
import { Braces, ChevronRight, Layout, Loader2, Mail, Search } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import {
  getTemplateId,
  getTemplateName,
  getTemplateSubject,
  getTemplateVariables,
} from '../../../services/emailService';

/**
 * WhatsApp-style template list for email campaign step 1 (rows + chevron).
 * Search is rendered in the parent StepCard searchBar.
 */
export default function EmailCampaignTemplateList({
  templates,
  searchQuery = '',
  onSelect,
  loading,
}) {
  const { t } = useLanguage();

  const filtered = useMemo(() => {
    const q = String(searchQuery || '').trim().toLowerCase();
    if (!q) return templates;
    return templates.filter((tpl) => {
      const name = getTemplateName(tpl).toLowerCase();
      const subject = getTemplateSubject(tpl).toLowerCase();
      return name.includes(q) || subject.includes(q);
    });
  }, [templates, searchQuery]);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-14 text-[13px] text-[#667781]">
        <Loader2 size={20} className="animate-spin text-[#1d4ed8]" />
        {t('email.loadingTemplates')}
      </div>
    );
  }

  if (!templates.length) {
    return (
      <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
        <Mail size={28} className="mb-2 text-[#e9edef]" aria-hidden />
        <p className="text-[12px] font-semibold text-[#667781]">{t('email.emptyTitle')}</p>
        <p className="mt-1 text-[11px] text-[#8696a0]">{t('email.emptySubtitle')}</p>
      </div>
    );
  }

  if (!filtered.length) {
    return (
      <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
        <Search size={24} className="mb-2 text-[#e9edef]" aria-hidden />
        <p className="text-[12px] font-semibold text-[#667781]">{t('email.sendNoTemplatesMatch')}</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-[#f0f2f5]" role="listbox" aria-label={t('email.sectionTemplate')}>
      {filtered.map((tpl) => {
        const id = getTemplateId(tpl);
        const name = getTemplateName(tpl);
        const subject = getTemplateSubject(tpl);
        const varCount = getTemplateVariables(tpl).length;
        const subjectPreview =
          subject.length > 72 ? `${subject.slice(0, 72)}…` : subject;

        return (
          <button
            key={id}
            type="button"
            role="option"
            onClick={() => onSelect(String(id))}
            className="group flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-[#eff6ff]"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#bfdbfe] bg-[#dbeafe] text-[#1e40af]">
              <Layout size={14} aria-hidden />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <p className="truncate text-[12px] font-semibold text-[#111b21] transition-colors group-hover:text-[#1d4ed8]">
                  {name}
                </p>
                {varCount > 0 ? (
                  <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-[#f0f2f5] px-1.5 py-0.5 text-[9px] font-medium text-[#1e40af]">
                    <Braces size={9} aria-hidden />
                    {varCount} {t('email.variablesShort')}
                  </span>
                ) : (
                  <span className="shrink-0 rounded bg-[#f0f2f5] px-1.5 py-0.5 text-[9px] font-medium text-[#8696a0]">
                    {t('email.campaign.noVariables', 'No variables')}
                  </span>
                )}
              </div>
              {subjectPreview ? (
                <p className="mt-0.5 truncate text-[10px] leading-snug text-[#8696a0]">
                  {subjectPreview}
                </p>
              ) : (
                <p className="mt-0.5 text-[10px] italic text-[#8696a0]">
                  {t('email.previewEmptySubject')}
                </p>
              )}
            </div>
            <ChevronRight
              size={14}
              className="shrink-0 text-[#e9edef] transition-colors group-hover:text-[#1d4ed8]"
              aria-hidden
            />
          </button>
        );
      })}
    </div>
  );
}
