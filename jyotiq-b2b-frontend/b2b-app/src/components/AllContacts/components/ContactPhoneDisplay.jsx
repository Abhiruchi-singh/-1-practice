import { Phone } from 'lucide-react';
import { resolveContactCountryCode } from '../../../constants/countryCodes';

const ContactPhoneDisplay = ({ contact }) => {
  const countryCode = contact.country_code || contact.countryCode || resolveContactCountryCode(contact);
  const phoneNumber = contact.contact_number?.trim();

  if (!phoneNumber) {
    return <span className="text-[12px] text-[#94a3b8]">—</span>;
  }

  return (
    <div className="inline-flex items-center gap-1.5 min-w-0 max-w-full rounded-lg border border-[#e9edef] bg-[#f8fafc] px-2.5 py-1">
      <Phone size={11} className="text-[#94a3b8] shrink-0" aria-hidden />
      <span className="shrink-0 text-[11px] font-semibold text-[#1d4ed8] tabular-nums">
        +{countryCode}
      </span>
      <span className="h-3 w-px shrink-0 bg-[#dbeafe]" aria-hidden />
      <span className="truncate text-[12px] font-medium text-[#111b21] tabular-nums tracking-wide">
        {phoneNumber}
      </span>
    </div>
  );
};

const formatContactPhoneTitle = (contact) => {
  const countryCode = contact.country_code || contact.countryCode || resolveContactCountryCode(contact);
  const phoneNumber = contact.contact_number?.trim();
  if (!phoneNumber) return undefined;
  return `+${countryCode} ${phoneNumber}`;
};

export { ContactPhoneDisplay, formatContactPhoneTitle };
