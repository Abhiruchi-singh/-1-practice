import { useMemo } from 'react';
import { useCountryPhoneCodes } from '../../../hooks/useCountryPhoneCodes';
import CountryPhoneCodeSelect from '../../shared/CountryPhoneCodeSelect';

const PhoneNumberField = ({
  countryCode,
  onCountryCodeChange,
  phone,
  onPhoneChange,
  compact = false,
  embedded = false,
  plain = false,
  hideCountryFlag = false,
  placeholder = 'Mobile number',
}) => {
  const { countries, loading } = useCountryPhoneCodes();

  const countryOptions = useMemo(() => {
    if (!countryCode || countries.some((item) => item.code === countryCode)) {
      return countries;
    }
    return [{ id: `selected-${countryCode}`, code: countryCode, name: `Code ${countryCode}` }, ...countries];
  }, [countries, countryCode]);

  const shellClass = plain
    ? 'flex h-10 items-stretch overflow-hidden rounded-lg border border-[#e2e8f0] bg-white shadow-[inset_0_1px_2px_rgba(15,23,42,0.03)] transition-all focus-within:border-[#1d4ed8] focus-within:ring-2 focus-within:ring-[#1d4ed8]/10'
    : embedded
      ? `flex items-stretch overflow-hidden border border-[#e8edf2] bg-[#fafbfc] shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] transition-all focus-within:border-[#93c5fd] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#1d4ed8]/10 ${compact ? 'rounded-lg' : 'rounded-xl'}`
      : compact
        ? 'flex items-stretch rounded-lg border border-[#e9edef] bg-white focus-within:border-[#1d4ed8] focus-within:ring-2 focus-within:ring-[#1d4ed8]/10 transition-all'
        : 'flex items-stretch rounded-xl border border-[#cbd5e1] bg-white focus-within:border-[#1d4ed8] focus-within:ring-2 focus-within:ring-[#1d4ed8]/15 transition-all';

  const codeSelectClass = plain
    ? 'shrink-0 border-r border-[#e2e8f0] !min-h-0 h-10 bg-transparent hover:bg-[#f8fafc] px-2'
    : embedded
      ? 'shrink-0 border-r border-[#eef2f6] bg-gradient-to-b from-[#f8fafc] to-[#f1f5f9]'
      : `shrink-0 border-r border-[#e2e8f0] ${compact ? 'rounded-l-lg' : 'rounded-l-xl'}`;

  const inputClass = plain
    ? 'flex-1 min-w-0 bg-transparent text-[13px] text-[#111827] placeholder:text-[#94a3b8] outline-none px-3'
    : embedded
      ? `flex-1 min-w-0 bg-transparent text-[13px] text-[#0f172a] placeholder:text-[#94a3b8] outline-none ${compact ? 'px-3 py-2' : 'px-3 py-2.5'}`
      : `flex-1 min-w-0 bg-transparent text-[13px] text-[#111b21] placeholder:text-[#94a3b8] outline-none ${
          compact ? 'rounded-r-lg px-3 py-2' : 'rounded-r-xl px-3.5 py-2.5'
        }`;

  return (
    <div className={shellClass}>
      <CountryPhoneCodeSelect
        value={countryCode}
        onChange={onCountryCodeChange}
        countries={countryOptions}
        loading={loading}
        hideCountryFlag={hideCountryFlag}
        className={codeSelectClass}
      />
      <input
        type="tel"
        inputMode="numeric"
        value={phone}
        onChange={(e) => onPhoneChange(e.target.value)}
        placeholder={placeholder}
        className={inputClass}
      />
    </div>
  );
};

export default PhoneNumberField;
