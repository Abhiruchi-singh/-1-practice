import React, { useMemo, useState } from 'react';
import { Check, Loader2, Mail, Search } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import {
  getTemplateId,
  getTemplateName,
  getTemplateSubject,
  getTemplateVariables,
} from '../../../services/emailService';
import { highlightEmailVariables } from '../emailUtils';

const listItemBase =
  'flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#93c5fd] focus-visible:ring-offset-1';

export default function EmailTemplatePickerList({
  templates,
  selectedId,
  onSelect,
  loading,
}) {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return templates;
    return templates.filter((tpl) => {
      const name = getTemplateName(tpl).toLowerCase();
      const subject = getTemplateSubject(tpl).toLowerCase();
      return name.includes(q) || subject.includes(q);
    });
  }, [templates, query]);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-12 text-[13px] text-[#667781]">
        <Loader2 size={20} className="animate-spin text-[#1d4ed8]" />
        {t('email.loadingTemplates')}
      </div>
    );
  }

  if (!templates.length) {
    return (
      <div className="rounded-xl border border-dashed border-[#e9edef] bg-[#fafbfc] px-4 py-10 text-center">
        <Mail size={28} className="mx-auto mb-2 text-[#94a3b8]" aria-hidden />
        <p className="text-[13px] font-medium text-[#54656f]">{t('email.emptyTitle')}</p>
        <p className="mt-1 text-[12px] text-[#667781]">{t('email.emptySubtitle')}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <Search
          size={15}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8696a0]"
          aria-hidden
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('email.sendSearchTemplates')}
          className="h-10 w-full rounded-lg border border-[#e9edef] bg-[#f0f2f5] pl-9 pr-3 text-[13px] text-[#111b21] outline-none focus:border-[#1d4ed8] focus:bg-white"
        />
      </div>

      <div
        className="max-h-[min(50vh,420px)] overflow-y-auto custom-scrollbar rounded-xl border border-[#e9edef] bg-[#fafbfc] p-1.5 sm:grid sm:grid-cols-2 sm:gap-1.5 sm:max-h-none sm:overflow-visible"
        role="listbox"
        aria-label={t('email.sectionTemplate')}
      >
        {filtered.length === 0 ? (
          <p className="px-3 py-6 text-center text-[12px] text-[#667781]">{t('email.sendNoTemplatesMatch')}</p>
        ) : (
          filtered.map((tpl) => {
            const id = getTemplateId(tpl);
            const isSelected = String(selectedId) === String(id);
            const vars = getTemplateVariables(tpl);
            const subject = getTemplateSubject(tpl);

            return (
              <button
                key={id}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => onSelect(String(id))}
                className={`${listItemBase} mb-1 last:mb-0 ${
                  isSelected
                    ? 'border-[#1d4ed8] bg-[#eff6ff] shadow-sm'
                    : 'border-transparent bg-white hover:border-[#e9edef] hover:bg-white'
                }`}
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                    isSelected ? 'bg-[#1d4ed8] text-white' : 'bg-[#dbeafe] text-[#1e40af]'
                  }`}
                >
                  <Mail size={18} aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-[#111b21]">
                    {getTemplateName(tpl)}
                  </p>
                  {subject ? (
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#667781]">
                      {highlightEmailVariables(subject)}
                    </p>
                  ) : (
                    <p className="mt-0.5 text-[11px] italic text-[#8696a0]">
                      {t('email.previewEmptySubject')}
                    </p>
                  )}
                  {vars.length > 0 ? (
                    <span className="mt-1.5 inline-flex rounded-full bg-[#dbeafe] px-2 py-0.5 text-[10px] font-semibold text-[#1d4ed8]">
                      {vars.length} {t('email.variablesShort')}
                    </span>
                  ) : null}
                </div>
                {isSelected ? (
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1d4ed8] text-white">
                    <Check size={14} strokeWidth={3} aria-hidden />
                  </span>
                ) : null}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
