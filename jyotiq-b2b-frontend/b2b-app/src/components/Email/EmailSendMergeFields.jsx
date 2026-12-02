import React from 'react';
import { Braces } from 'lucide-react';
import { useLanguage } from '../../i18n';
import { highlightEmailVariables } from './emailUtils';

function interpolate(template, vars = {}) {
  let text = String(template || '');
  Object.entries(vars).forEach(([key, value]) => {
    text = text.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), String(value));
  });
  return text;
}

const inputClass =
  'w-full h-10 px-3 bg-white border border-[#e9edef] rounded-lg text-[13px] text-[#111b21] outline-none transition-colors focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#bfdbfe]/60';

function friendlyVariableLabel(name) {
  return String(name || '')
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

/**
 * Merge-field inputs for send flow.
 * @param {{
 *   variableNames: string[],
 *   values: Record<string, string>,
 *   onChange: (name: string, value: string) => void,
 *   subject?: string,
 * }} props
 */
export default function EmailSendMergeFields({
  variableNames,
  values,
  onChange,
  subject,
  showSubjectPreview = true,
}) {
  const { t } = useLanguage();

  if (!variableNames.length) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 rounded-lg border border-[#bfdbfe] bg-gradient-to-r from-[#eff6ff] to-[#f8fafc] px-3 py-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1d4ed8] text-white">
          <Braces size={14} aria-hidden />
        </span>
        <p className="text-[12px] leading-snug text-[#1e40af]">
          {interpolate(t('email.sendMergeFieldsBanner'), { count: String(variableNames.length) })}
        </p>
      </div>

      {showSubjectPreview && subject ? (
        <div className="rounded-xl border border-[#e9edef] bg-[#fafbfc] px-3 py-2.5">
          <p className="text-[11px] font-medium text-[#667781]">{t('email.sendSubjectPreview')}</p>
          <p className="mt-1 text-[13px] leading-relaxed text-[#111b21]">
            {highlightEmailVariables(subject)}
          </p>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {variableNames.map((name) => {
          const label = friendlyVariableLabel(name);
          return (
            <div
              key={name}
              className="rounded-xl border border-[#e9edef] bg-white p-3 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-shadow focus-within:border-[#93c5fd] focus-within:shadow-[0_0_0_3px_rgba(191,219,254,0.45)]"
            >
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <code className="rounded-md bg-[#dbeafe] px-2 py-0.5 text-[11px] font-semibold text-[#1e40af]">
                  {`{{${name}}}`}
                </code>
                <span className="text-[11px] text-[#667781]">{label}</span>
              </div>
              <input
                id={`send-var-${name}`}
                type="text"
                value={values[name] ?? ''}
                onChange={(e) => onChange(name, e.target.value)}
                placeholder={interpolate(t('email.mergeFieldPlaceholder'), { name: label })}
                className={inputClass}
                autoComplete="off"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
