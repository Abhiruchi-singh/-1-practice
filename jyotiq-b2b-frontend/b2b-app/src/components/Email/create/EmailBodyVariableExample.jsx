import { ArrowDown, FileText } from 'lucide-react';
import { MESSAGE_VARIABLE_HIGHLIGHT_CLASS } from '../../Marketing/messagePlaceholderHighlight.jsx';
import { useLanguage } from '../../../i18n';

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

function EmailBodyPreview({ label, name, city }) {
  return (
    <div className="rounded-lg border border-[#86efac] bg-white px-3 py-3 shadow-sm">
      <p className="mb-2 text-[10px] font-semibold text-[#166534]">{label}</p>
      <p className="text-[13px] leading-relaxed text-[#111b21]">
        Hi <NameHighlight>{name}</NameHighlight>, we have a special offer for customers in{' '}
        <CityHighlight>{city}</CityHighlight> this week. Open this email to see the details.
      </p>
    </div>
  );
}

/** Visual guide — variables in the email message body. */
export default function EmailBodyVariableExample() {
  const { t } = useLanguage();

  const recipients = [
    { id: 'rahul', name: 'Rahul', city: 'Mumbai' },
    { id: 'priya', name: 'Priya', city: 'Delhi' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 rounded-xl border border-[#bfdbfe] bg-[#eff6ff] px-3 py-2.5 text-[12px] leading-relaxed text-[#1e40af]">
        <FileText size={16} className="mt-0.5 shrink-0" aria-hidden />
        <p>{t('email.bodyGuideNote')}</p>
      </div>

      <div className="rounded-xl border-2 border-[#c7d2fe] bg-gradient-to-br from-[#eff6ff] to-white p-4">
        <div className="mb-2 flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1d4ed8] text-[11px] font-bold text-white">
            1
          </span>
          <p className="text-[13px] font-semibold text-[#1e3a8a]">{t('email.bodyGuideStep1Title')}</p>
        </div>
        <p className="rounded-lg bg-white px-3 py-2.5 text-[14px] font-medium leading-relaxed text-[#0f172a] shadow-sm ring-1 ring-[#e2e8f0]">
          Hi <VariableToken>{'{{name}}'}</VariableToken>, we have a special offer for customers in{' '}
          <VariableToken>{'{{city}}'}</VariableToken> this week. Open this email to see the details.
        </p>
        <p className="mt-2 text-[11px] leading-relaxed text-[#64748b]">{t('email.bodyGuideStep1Hint')}</p>
      </div>

      <div className="flex flex-col items-center gap-1 text-[#94a3b8]" aria-hidden>
        <ArrowDown size={22} strokeWidth={2.5} />
        <span className="text-[11px] font-medium text-[#64748b]">{t('email.bodyGuideWhenSend')}</span>
      </div>

      <div className="rounded-xl border-2 border-[#bbf7d0] bg-gradient-to-br from-[#f0fdf4] to-white p-4">
        <div className="mb-3 flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#16a34a] text-[11px] font-bold text-white">
            2
          </span>
          <p className="text-[13px] font-semibold text-[#166534]">{t('email.bodyGuideStep2Title')}</p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {recipients.map((row) => (
            <EmailBodyPreview key={row.id} label={row.name} name={row.name} city={row.city} />
          ))}
        </div>
      </div>
    </div>
  );
}
