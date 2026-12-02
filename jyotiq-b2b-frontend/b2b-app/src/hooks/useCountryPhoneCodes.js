import { useEffect, useState } from 'react';
import { COUNTRY_CODES, mapApiCountryToPhoneCode } from '../constants/countryCodes';
import { getAllCountries } from '../services/userService';
import { enrichCountryPhoneOption } from '../utils/countryDisplay';

let cachedCountries = null;
let fetchPromise = null;

const loadCountries = async () => {
  if (cachedCountries) return cachedCountries;

  if (!fetchPromise) {
    fetchPromise = getAllCountries()
      .then((rows) => {
        const mapped = rows
          .map(mapApiCountryToPhoneCode)
          .map(enrichCountryPhoneOption)
          .filter((item) => item.code);
        cachedCountries = mapped.length > 0 ? mapped : null;
        return cachedCountries;
      })
      .catch((error) => {
        console.error('Failed to load country phone codes:', error);
        return null;
      })
      .finally(() => {
        fetchPromise = null;
      });
  }

  return fetchPromise;
};

/**
 * Country dialing codes for phone inputs — fetched from /users/getAllContries with static fallback.
 */
export function useCountryPhoneCodes() {
  const [countries, setCountries] = useState(
    () => (cachedCountries || COUNTRY_CODES).map(enrichCountryPhoneOption),
  );
  const [loading, setLoading] = useState(!cachedCountries);

  useEffect(() => {
    let cancelled = false;

    loadCountries().then((apiCountries) => {
      if (cancelled) return;
      if (apiCountries?.length) {
        setCountries(apiCountries);
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return { countries, loading };
}
