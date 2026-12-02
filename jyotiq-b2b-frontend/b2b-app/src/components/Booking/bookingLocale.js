const BOOKING_DATE_LOCALE_BY_LANG = {
  en: 'en-IN',
  hi: 'hi-IN',
  pt: 'pt-BR',
  es: 'es-ES',
};

export function bookingDateLocale(lang) {
  return BOOKING_DATE_LOCALE_BY_LANG[lang] || BOOKING_DATE_LOCALE_BY_LANG.en;
}

export function formatBookingDateLabel(dateYmd, lang) {
  const [y, m, d] = dateYmd.split('-').map(Number);
  if (!y || !m || !d) return dateYmd;
  return new Date(y, m - 1, d).toLocaleDateString(bookingDateLocale(lang), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatBookingMonthLabel(year, month, lang) {
  return new Date(year, month).toLocaleDateString(bookingDateLocale(lang), {
    month: 'long',
    year: 'numeric',
  });
}

export function formatBookingPrice(price, currencyCode, lang, fallbackCurrency = 'INR') {
  const locale = bookingDateLocale(lang);
  const code = (currencyCode || fallbackCurrency || 'INR').toUpperCase();
  const value = Number(price || 0);
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    const symbols = { INR: '₹', USD: '$', EUR: '€', GBP: '£', BRL: 'R$' };
    return `${symbols[code] || `${code} `}${value.toLocaleString(locale, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })}`;
  }
}
