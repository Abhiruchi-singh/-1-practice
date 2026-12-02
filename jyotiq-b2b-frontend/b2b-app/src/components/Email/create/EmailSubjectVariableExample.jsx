import { ArrowDown, Mail } from 'lucide-react';
import { MESSAGE_VARIABLE_HIGHLIGHT_CLASS } from '../../Marketing/messagePlaceholderHighlight.jsx';
import { useLanguage } from '../../../i18n';

function VariableToken({ children }) {
  return <span className={MESSAGE_VARIABLE_HIGHLIGHT_CLASS}>{children}</span>;
}

function InboxSubjectLine({ children, label }) {
  return (
    <div className="rounded-lg border border-[#e9edef] bg-white px-3 py-2.5 shadow-sm">
      <p className="mb-1 text-[9px] font-semibold text-[#8696a0]">{label}</p>
      <p className="text-[13px] font-semibold leading-snug text-[#111b21]">{children}</p>
    </div>
  );
}

/** Visual guide — variables in the email subject line only. */
export default function EmailSubjectVariableExample() {
  const { t } = useLanguage();

  const examples = [
    { id: 'rahul', name: 'Rahul', order: '#1042' },
    { id: 'priya', name: 'Priya', order: '#2091' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 rounded-xl border border-[#bfdbfe] bg-[#eff6ff] px-3 py-2.5 text-[12px] leading-relaxed text-[#1e40af]">
        <Mail size={16} className="mt-0.5 shrink-0" aria-hidden />
        <p>{t('email.subjectGuideInboxNote')}</p>
      </div>

      <div className="rounded-xl border-2 border-[#c7d2fe] bg-gradient-to-br from-[#eff6ff] to-white p-4">
        <div className="mb-2 flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1d4ed8] text-[11px] font-bold text-white">
            1
          </span>
          <p className="text-[13px] font-semibold text-[#1e3a8a]">{t('email.subjectGuideStep1Title')}</p>
        </div>
        <p className="rounded-lg bg-white px-3 py-2.5 text-[14px] font-medium leading-relaxed text-[#0f172a] shadow-sm ring-1 ring-[#e2e8f0]">
          {t('email.subjectGuideStep1Before')}
          <VariableToken>{'{{name}}'}</VariableToken>
          {t('email.subjectGuideStep1Middle')}
          <VariableToken>{'{{order_id}}'}</VariableToken>
          {t('email.subjectGuideStep1After')}
        </p>
        <p className="mt-2 text-[11px] leading-relaxed text-[#64748b]">
          {t('email.subjectGuideStep1Hint')}
        </p>
      </div>

      <div className="flex flex-col items-center gap-1 text-[#94a3b8]" aria-hidden>
        <ArrowDown size={22} strokeWidth={2.5} />
        <span className="text-[11px] font-medium text-[#64748b]">{t('email.subjectGuideWhenSend')}</span>
      </div>

      <div className="rounded-xl border-2 border-[#bbf7d0] bg-gradient-to-br from-[#f0fdf4] to-white p-4">
        <div className="mb-3 flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#16a34a] text-[11px] font-bold text-white">
            2
          </span>
          <p className="text-[13px] font-semibold text-[#166534]">{t('email.subjectGuideStep2Title')}</p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {examples.map((row) => (
            <InboxSubjectLine key={row.id} label={row.name}>
              <>
                {t('email.subjectGuideStep1Before')}
                <span className="text-[#15803d] font-semibold">{row.name}</span>
                {t('email.subjectGuideStep1Middle')}
                <span className="text-[#0369a1] font-semibold">{row.order}</span>
                {t('email.subjectGuideStep1After')}
              </>
            </InboxSubjectLine>
          ))}
        </div>
      </div>
    </div>
  );
}
