import { useEffect } from 'react';
import { MapPin, Building2, Globe, Hash, Radar } from 'lucide-react';
import Button from '../../ui/Button';
import { useCountryPhoneCodes } from '../../../hooks/useCountryPhoneCodes';
import { SEARCH_LIMIT_OPTIONS, DEFAULT_COUNTRY_ISO } from '../constants/searchForm';
import CountryIsoSelect from './CountryIsoSelect';
import BusinessTypeSelect from './BusinessTypeSelect';
import LocationAutocomplete from './LocationAutocomplete';
import RadiusSelect from './RadiusSelect';

const FieldLabel = ({ icon: Icon, children }) => (
  <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#667781]">
    <Icon size={12} className="text-[#8696a0]" aria-hidden />
    {children}
  </label>
);

const selectClass =
  'w-full h-10 px-3 text-[13px] text-[#111b21] bg-white border border-[#e9edef] rounded-lg outline-none transition-colors focus:border-[#93c5fd] focus:ring-2 focus:ring-[#dbeafe] placeholder:text-[#94a3b8] appearance-none cursor-pointer disabled:cursor-wait disabled:opacity-70';

const SearchForm = ({
  form,
  onChange,
  onLocationSelect,
  onSubmit,
  loading,
  defaultCountryIso = DEFAULT_COUNTRY_ISO,
  t,
  getBusinessTypeLabel,
}) => {
  const { countries, loading: countriesLoading } = useCountryPhoneCodes();

  const countrySelectLoading = countriesLoading
    && countries.filter((country) => country.isoCode).length === 0;

  const preferredCountry = String(defaultCountryIso || DEFAULT_COUNTRY_ISO).toLowerCase();

  useEffect(() => {
    const countryOptions = countries
      .filter((country) => country.isoCode)
      .map((country) => String(country.isoCode).toLowerCase());
    if (!countryOptions.length) return;
    if (!countryOptions.includes(form.country)) {
      const preferred = countryOptions.includes(preferredCountry)
        ? preferredCountry
        : countryOptions[0];
      onChange('country', preferred);
    }
  }, [countries, form.country, onChange, preferredCountry]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="overflow-hidden rounded-xl border border-[#e9edef] bg-white shadow-sm"
    >
      <div className="space-y-4 px-4 py-4 sm:px-5 sm:py-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel icon={MapPin}>
              {t('addressLabel')}
            </FieldLabel>
            <LocationAutocomplete
              value={form.address}
              onChange={(address) => onChange('address', address)}
              onSelect={onLocationSelect}
              placeholder={t('addressPlaceholder')}
              searchingLabel={t('locationSearching')}
              noResultsLabel={t('noLocationsFound')}
              searchFailedLabel={t('locationSearchFailed')}
              required
            />
          </div>

          <div>
            <FieldLabel icon={Building2}>
              {t('entityLabel')}
            </FieldLabel>
            <BusinessTypeSelect
              value={form.entity}
              onChange={(entity) => onChange('entity', entity)}
              placeholder={t('entityPlaceholder')}
              panelTitle={t('entityPanelTitle')}
              customOptionLabel={t('entityCustomOption')}
              customInputPlaceholder={t('entityCustomPlaceholder')}
              customHint={t('entityCustomHint')}
              backToListLabel={t('entityBackToList')}
              allTypesOptionLabel={t('allBusinessTypes')}
              allTypesOptionHint={t('allBusinessTypesHint')}
              getTypeLabel={getBusinessTypeLabel}
            />
          </div>

          <div>
            <FieldLabel icon={Globe}>
              {t('countryLabel')}
            </FieldLabel>
            <CountryIsoSelect
              value={form.country}
              onChange={(country) => onChange('country', country)}
              countries={countries}
              loading={countriesLoading}
              placeholder={t('countryPlaceholder')}
              searchPlaceholder={t('countrySearchPlaceholder')}
              loadingLabel={t('loadingCountries')}
              emptyLabel={t('noCountriesFound')}
              panelTitle={t('countryPanelTitle')}
              clearSearchLabel={t('countryClearSearch')}
            />
          </div>

          <div>
            <FieldLabel icon={Hash}>
              {t('limitLabel')}
            </FieldLabel>
            <select
              value={form.limit}
              onChange={(e) => onChange('limit', Number(e.target.value))}
              className={selectClass}
            >
              {SEARCH_LIMIT_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <FieldLabel icon={Radar}>
              {t('radiusLabel')}
            </FieldLabel>
            <RadiusSelect
              value={form.radius}
              onChange={(radius) => onChange('radius', radius)}
              getLabel={(key) => t(key)}
              hint={t('radiusHint')}
            />
          </div>
        </div>

        <div className="flex items-center justify-end border-t border-[#f0f2f5] pt-4">
          <Button type="submit" loading={loading} disabled={loading || countrySelectLoading}>
            {t('searchButton')}
          </Button>
        </div>
      </div>
    </form>
  );
};

export default SearchForm;
