import { ArrowDown, Sparkles, X } from 'lucide-react';
import { MESSAGE_VARIABLE_HIGHLIGHT_CLASS } from './messagePlaceholderHighlight.jsx';
import { useLanguage } from '../../i18n';

const CUSTOMER_EXAMPLES = [
  { id: 'rahul', name: 'Rahul', city: 'Mumbai' },
  { id: 'priya', name: 'Priya', city: 'Delhi' },
  { id: 'amit', name: 'Amit', city: 'Bangalore' },
];

function VariableToken({ children }) {
  return <span className={MESSAGE_VARIABLE_HIGHLIGHT_CLASS}>{children}</span>;
}

function NameHighlight({ children }) {
  return (
    <span className="rounded-md bg-[#dcfce7] px-1 py-px font-semibold text-[#15803d]">{children}</span>
  );
}

function CityHighlight({ children }) {
  return (
    <span className="rounded-md bg-[#e0f2fe] px-1 py-px font-semibold text-[#0369a1]">{children}</span>
  );
}

function PersonalisedLine({ name, city, lineTemplate }) {
  const tokens = [];
  const re = /\{name\}|\{city\}/g;
  let lastIndex = 0;
  let match;
  const src = String(lineTemplate || '');
  while ((match = re.exec(src)) !== null) {
    if (match.index > lastIndex) tokens.push({ type: 'text', value: src.slice(lastIndex, match.index) });
    tokens.push({ type: match[0] === '{name}' ? 'name' : 'city' });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < src.length) tokens.push({ type: 'text', value: src.slice(lastIndex) });

  return (
    <p className="text-[13px] font-medium leading-snug text-[#14532d]">
      {tokens.map((token, idx) => {
        if (token.type === 'name') return <NameHighlight key={idx}>{name}</NameHighlight>;
        if (token.type === 'city') return <CityHighlight key={idx}>{city}</CityHighlight>;
        return <span key={idx}>{token.value}</span>;
      })}
    </p>
  );
}

/** Visual example: two variables, three personalised outcomes. */
export function VariableExampleBlock({ className = '' }) {
  const { t } = useLanguage();
  const ft = (key) => t(`marketing.createTemplateForm.${key}`);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="rounded-xl border-2 border-[#c7d2fe] bg-gradient-to-br from-[#eff6ff] to-white p-4">
        <div className="mb-2 flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1d4ed8] text-[11px] font-bold text-white">
            1
          </span>
          <p className="text-[13px] font-semibold text-[#1e3a8a]">{ft('varGuideStep1')}</p>
        </div>
        <p className="rounded-lg bg-white px-3 py-2.5 text-[14px] font-medium leading-relaxed text-[#0f172a] shadow-sm ring-1 ring-[#e2e8f0]">
          Hi <VariableToken>{'{{name}}'}</VariableToken>, special offer for customers in{' '}
          <VariableToken>{'{{city}}'}</VariableToken>!
        </p>
        <p className="mt-2 text-[11px] leading-relaxed text-[#64748b]">{ft('varGuideStep1Hint')}</p>
      </div>

      <div className="flex flex-col items-center gap-1 text-[#94a3b8]" aria-hidden>
        <ArrowDown size={22} strokeWidth={2.5} />
        <span className="text-[11px] font-medium text-[#64748b]">{ft('varGuideWhenSend')}</span>
      </div>

      <div className="rounded-xl border-2 border-[#bbf7d0] bg-gradient-to-br from-[#f0fdf4] to-white p-4">
        <div className="mb-3 flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#16a34a] text-[11px] font-bold text-white">
            2
          </span>
          <p className="text-[13px] font-semibold text-[#166534]">{ft('varGuideStep2')}</p>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {CUSTOMER_EXAMPLES.map((customer) => (
            <div
              key={customer.id}
              className="rounded-lg border border-[#86efac] bg-white px-3 py-3 shadow-sm"
            >
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-[#166534]">
                {customer.name}
              </p>
              <PersonalisedLine
                name={customer.name}
                city={customer.city}
                lineTemplate={ft('varGuideExampleLine')}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-2 rounded-lg bg-[#f8fafc] px-3 py-2.5 text-[11px] text-[#475569]">
        <span className="inline-flex items-center gap-1.5">
          <span className={`${MESSAGE_VARIABLE_HIGHLIGHT_CLASS} text-[10px]`}>{'{{name}}'}</span>
          <span>{ft('varGuideBlankHint')}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <NameHighlight>Rahul</NameHighlight>
          <span>{ft('varGuideFillsName')}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <CityHighlight>Mumbai</CityHighlight>
          <span>{ft('varGuideFillsCity')}</span>
        </span>
      </div>
    </div>
  );
}

/**
 * Help dialog — opened from “How to use variable?” next to + Variable.
 * @param {{ isOpen: boolean, onClose: () => void, onAddVariable?: () => void }} props
 */
export function TemplateVariableGuideModal({ isOpen, onClose, onAddVariable }) {
  const { t } = useLanguage();
  const ft = (key) => t(`marketing.createTemplateForm.${key}`);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-3 sm:p-6"
      role="presentation"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
        aria-label={ft('varGuideClose')}
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="variable-guide-title"
        className="relative z-[201] flex max-h-[min(92vh,720px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#f0f2f5] px-5 py-4 sm:px-6">
          <div>
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <h2 id="variable-guide-title" className="text-[17px] font-semibold text-[#111b21] sm:text-[18px]">
                {ft('varGuideTitle')}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#1d4ed8] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                <Sparkles size={11} />
                {ft('varGuideAdvanced')}
              </span>
            </div>
            <p className="max-w-lg text-[13px] leading-relaxed text-[#667781]">
              {ft('varGuideSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-lg p-1.5 text-[#667781] hover:bg-[#f0f2f5]"
            aria-label={ft('varGuideClose')}
          >
            <X size={20} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          <VariableExampleBlock />
        </div>

        <div className="flex flex-col gap-2 border-t border-[#f0f2f5] p-4 sm:flex-row sm:justify-end sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#e9edef] px-5 py-2.5 text-[13px] font-medium text-[#667781] hover:bg-[#f0f2f5] sm:min-w-[120px]"
          >
            {ft('varGuideGotIt')}
          </button>
          {onAddVariable ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onAddVariable();
              }}
              className="rounded-xl bg-[#1d4ed8] px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-[#1e40af] sm:min-w-[140px]"
            >
              {ft('varGuideAddPlaceholder')}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
