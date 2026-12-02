/** flagcdn.com supports most ISO 3166-1 alpha-2 codes (lowercase). */
export const getCountryFlagSrc = (isoCode) => {
  const code = String(isoCode ?? '').trim().toLowerCase();
  if (!code || code.length !== 2) return null;
  return `https://flagcdn.com/w40/${code}.png`;
};

export const getCountryOptionKey = (item) =>
  item.id ?? item.isoCode ?? `${item.code}-${item.name}`;

/** Match country name, ISO code, or dialing code (with or without +). */
export const filterCountryPhoneOptions = (countries, query) => {
  const q = String(query ?? '').trim().toLowerCase();
  if (!q) return countries;

  const digits = q.replace(/\D/g, '');

  return countries.filter((item) => {
    const name = String(item.name ?? '').toLowerCase();
    const iso = String(item.isoCode ?? '').toLowerCase();
    const code = String(item.code ?? '');
    if (name.includes(q)) return true;
    if (iso && iso.includes(q)) return true;
    if (digits && code.startsWith(digits)) return true;
    if (q.startsWith('+') && code.startsWith(q.slice(1).replace(/\D/g, ''))) return true;
    return false;
  });
};

/** ISO codes for static fallback list (no API). */
const STATIC_ISO_BY_NAME = {
  India: 'IN',
  'US / Canada': 'US',
  'United Kingdom': 'GB',
  UAE: 'AE',
  'Saudi Arabia': 'SA',
  Qatar: 'QA',
  Kuwait: 'KW',
  Oman: 'OM',
  Bahrain: 'BH',
  Australia: 'AU',
  'New Zealand': 'NZ',
  Singapore: 'SG',
  Malaysia: 'MY',
  Indonesia: 'ID',
  Philippines: 'PH',
  Thailand: 'TH',
  Vietnam: 'VN',
  Japan: 'JP',
  'South Korea': 'KR',
  China: 'CN',
  'Hong Kong': 'HK',
  Germany: 'DE',
  France: 'FR',
  Italy: 'IT',
  Spain: 'ES',
  Netherlands: 'NL',
  Belgium: 'BE',
  Switzerland: 'CH',
  Sweden: 'SE',
  Norway: 'NO',
  Denmark: 'DK',
  Poland: 'PL',
  Portugal: 'PT',
  Ireland: 'IE',
  'South Africa': 'ZA',
  Nigeria: 'NG',
  Kenya: 'KE',
  Egypt: 'EG',
  Brazil: 'BR',
  Mexico: 'MX',
  Argentina: 'AR',
  Colombia: 'CO',
  Pakistan: 'PK',
  Bangladesh: 'BD',
  'Sri Lanka': 'LK',
  Nepal: 'NP',
};

export const enrichCountryPhoneOption = (item) => {
  if (item?.isoCode) return item;
  const isoCode = STATIC_ISO_BY_NAME[item?.name];
  return isoCode ? { ...item, isoCode } : item;
};
