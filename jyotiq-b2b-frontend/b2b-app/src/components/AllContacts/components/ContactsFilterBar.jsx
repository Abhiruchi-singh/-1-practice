import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Download, Filter, RotateCcw, Settings2 } from 'lucide-react';
import ContactsFilterDropdown from './ContactsFilterDropdown';
import MessageLogDateRangePicker from '../../Marketing/MessageLogDateRangePicker';
import { toISODateLocal } from '../../Catalogue3/OfferDatePicker.jsx';
import { useLanguage } from '../../../i18n';
import {
  AGE_RANGE_OPTIONS,
  DATE_ADDED_PRESETS,
  DEFAULT_CONTACT_FILTERS,
  MAX_TAG_FILTER_SELECTIONS,
  hasActiveContactFilters,
} from '../utils/contactFilters';
import { formatAllContactsText } from '../utils/allContactsText';
import { getAudienceGroupName } from '../utils/audienceGroupUtils';
import { getCampaignDisplayName, getCampaignIdValue } from '../../Marketing/campaignAudienceUtils';

const STATUS_OPTIONS = ['all', 'active', 'inactive'];

const ContactsFilterBar = ({
  filters = DEFAULT_CONTACT_FILTERS,
  onFiltersChange,
  groups = [],
  campaigns = [],
  tagOptions = [],
  tagsLoading = false,
  cityOptions = [],
  statusCounts = { all: 0, active: 0, inactive: 0 },
  matchedCount = 0,
  onExport,
  onOpenColumns,
  exportDisabled = false,
  filtersLoading = false,
}) => {
  const { t, language } = useLanguage();
  const ac = (key, replacements = {}) => formatAllContactsText(t, key, replacements);
  const [filtersExpanded, setFiltersExpanded] = useState(true);

  const hasActiveFilters = hasActiveContactFilters(filters);

  const dateLocale = useMemo(() => {
    const map = { en: 'en-IN', hi: 'hi-IN', pt: 'pt-BR', es: 'es-ES' };
    return map[language] || 'en-IN';
  }, [language]);

  const updateFilter = (key, value) => {
    onFiltersChange?.({ ...filters, [key]: value });
  };

  const handleResetFilters = () => {
    if (!hasActiveFilters || filtersLoading) return;
    onFiltersChange?.({ ...DEFAULT_CONTACT_FILTERS });
  };

  const handleToggleFilters = () => {
    setFiltersExpanded((prev) => !prev);
  };

  const handleDateAddedPresetChange = (value) => {
    if (value === 'custom') {
      const today = new Date();
      const fromDate = new Date(today);
      fromDate.setDate(fromDate.getDate() - 29);
      onFiltersChange?.({
        ...filters,
        dateAdded: 'custom',
        dateAddedFrom: filters.dateAddedFrom || toISODateLocal(fromDate),
        dateAddedTo: filters.dateAddedTo || toISODateLocal(today),
      });
      return;
    }
    updateFilter('dateAdded', value);
  };

  const handleCustomDateRangeChange = ({ from, to }) => {
    onFiltersChange?.({
      ...filters,
      dateAdded: 'custom',
      dateAddedFrom: from,
      dateAddedTo: to,
    });
  };

  const groupOptions = useMemo(() => [
    { value: '', label: ac('filterBar.allGroups') },
    ...groups.map((group) => ({
      value: String(group.id),
      label: getAudienceGroupName(group),
    })),
  ], [groups, ac]);

  const campaignOptions = useMemo(() => [
    { value: '', label: ac('filterBar.allCampaigns') },
    ...campaigns.map((campaign) => ({
      value: getCampaignIdValue(campaign),
      label: getCampaignDisplayName(campaign),
    })),
  ], [campaigns, ac]);

  const tagDropdownOptions = useMemo(() => [
    { value: '', label: ac('filterBar.allTags') },
    ...tagOptions.map((tag) => ({ value: tag, label: tag })),
  ], [tagOptions, ac]);

  const selectedTags = Array.isArray(filters.tags)
    ? filters.tags.slice(0, MAX_TAG_FILTER_SELECTIONS)
    : [];

  const formatTagsSelectedLabel = (values) => {
    if (!values?.length) return ac('filterBar.allTags');
    if (values.length === 1) return values[0];
    return ac('filterBar.tagsSelected', { count: values.length });
  };

  const handleTagsChange = (nextTags) => {
    const normalized = (Array.isArray(nextTags) ? nextTags : [])
      .map((tag) => String(tag ?? '').trim())
      .filter(Boolean)
      .slice(0, MAX_TAG_FILTER_SELECTIONS);
    updateFilter('tags', normalized);
  };

  const genderOptions = useMemo(() => [
    { value: 'All', label: ac('filterBar.allGender') },
    { value: 'Male', label: t('allContacts.genderMale') },
    { value: 'Female', label: t('allContacts.genderFemale') },
    { value: 'Other', label: t('allContacts.genderOther') },
  ], [t, ac]);

  const cityDropdownOptions = useMemo(() => [
    { value: '', label: ac('filterBar.allCities') },
    ...cityOptions.map((city) => ({ value: city, label: city })),
  ], [cityOptions, ac]);

  const ageOptions = useMemo(() => [
    { value: 'all', label: ac('filterBar.allAges') },
    ...AGE_RANGE_OPTIONS.filter((item) => item.value !== 'all').map((item) => ({
      value: item.value,
      label: ac(`filterBar.age.${item.value}`),
    })),
  ], [ac]);

  const dateAddedOptions = useMemo(() =>
    DATE_ADDED_PRESETS.map((preset) => ({
      value: preset,
      label: ac(`filterBar.dateAdded.${preset}`),
    })),
  [ac]);

  const statusLabels = {
    all: ac('filterBar.statusAll'),
    active: ac('filterBar.statusActive'),
    inactive: ac('filterBar.statusInactive'),
  };

  const filterItemClass =
    'min-w-0 flex-1 basis-[calc(50%-0.375rem)] sm:basis-[calc(25%-0.4375rem)] lg:basis-0';

  return (
    <div className="rounded-lg border border-[#e9edef] bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-[#f0f2f5] px-3 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[#e9edef] bg-[#f8fafc] px-2.5 py-1 text-[11px] font-semibold text-[#475569]">
            <Filter size={12} aria-hidden />
            {ac('filterBar.filtersLabel')}
          </span>
          <button
            type="button"
            onClick={handleResetFilters}
            disabled={!hasActiveFilters || filtersLoading}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1d4ed8] underline underline-offset-2 transition-colors hover:text-[#1e40af] disabled:cursor-not-allowed disabled:no-underline disabled:text-[#94a3b8]"
          >
            <RotateCcw size={11} aria-hidden />
            {ac('filterBar.reset')}
          </button>
        </div>

        <button
          type="button"
          onClick={handleToggleFilters}
          className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#1d4ed8] transition-colors hover:text-[#1e40af]"
          aria-expanded={filtersExpanded}
        >
          {filtersExpanded ? ac('filterBar.hideFilters') : ac('filterBar.showFilters')}
          {filtersExpanded ? <ChevronUp size={14} aria-hidden /> : <ChevronDown size={14} aria-hidden />}
        </button>
      </div>

      {filtersExpanded && (
        <>
          <div className="flex flex-wrap gap-1.5 p-2 lg:flex-nowrap">
            <ContactsFilterDropdown
              label={ac('filterBar.group')}
              value={filters.groupId || ''}
              options={groupOptions}
              onChange={(value) => updateFilter('groupId', value)}
              disabled={filtersLoading}
              className={filterItemClass}
            />
            <ContactsFilterDropdown
              label={ac('filterBar.campaign')}
              value={filters.campaignId || ''}
              options={campaignOptions}
              onChange={(value) => updateFilter('campaignId', value)}
              disabled={filtersLoading}
              className={filterItemClass}
            />
            <ContactsFilterDropdown
              label={t('allContacts.tags')}
              value={selectedTags}
              options={tagDropdownOptions}
              onChange={handleTagsChange}
              multiple
              maxSelections={MAX_TAG_FILTER_SELECTIONS}
              emptyLabel={ac('filterBar.allTags')}
              formatSelectedLabel={formatTagsSelectedLabel}
              maxReachedHint={ac('filterBar.tagsMaxHint', { max: MAX_TAG_FILTER_SELECTIONS })}
              disabled={filtersLoading || tagsLoading}
              className={filterItemClass}
            />
            <ContactsFilterDropdown
              label={t('allContacts.gender')}
              value={filters.gender || 'All'}
              options={genderOptions}
              onChange={(value) => updateFilter('gender', value)}
              disabled={filtersLoading}
              className={filterItemClass}
            />
            <ContactsFilterDropdown
              label={ac('filterBar.city')}
              value={filters.city || ''}
              options={cityDropdownOptions}
              onChange={(value) => updateFilter('city', value)}
              disabled={filtersLoading}
              className={filterItemClass}
            />
            <ContactsFilterDropdown
              label={ac('filterBar.ageLabel')}
              value={filters.ageRange || 'all'}
              options={ageOptions}
              onChange={(value) => updateFilter('ageRange', value)}
              disabled={filtersLoading}
              className={filterItemClass}
            />
            <ContactsFilterDropdown
              label={ac('filterBar.dateAddedLabel')}
              value={filters.dateAdded || 'anytime'}
              options={dateAddedOptions}
              onChange={handleDateAddedPresetChange}
              showCalendarIcon
              disabled={filtersLoading}
              className={filterItemClass}
            />
          </div>

          {filters.dateAdded === 'custom' && (
            <div className="flex items-center border-t border-[#f0f2f5] px-2 py-2">
              <MessageLogDateRangePicker
                from={filters.dateAddedFrom || toISODateLocal(new Date(Date.now() - 29 * 24 * 60 * 60 * 1000))}
                to={filters.dateAddedTo || toISODateLocal(new Date())}
                onRangeChange={handleCustomDateRangeChange}
                dateLocale={dateLocale}
                ariaLabel={ac('filterBar.dateRangeAria')}
                labelTabFrom={ac('filterBar.dateFrom')}
                labelTabTo={ac('filterBar.dateTo')}
                labelPrevMonth={ac('filterBar.datePrevMonth')}
                labelNextMonth={ac('filterBar.dateNextMonth')}
                variant="soft"
              />
            </div>
          )}
        </>
      )}

      <div className={`flex flex-col gap-2 px-2 py-2 sm:flex-row sm:items-center sm:justify-between ${filtersExpanded ? 'border-t border-[#f0f2f5]' : ''}`}>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-medium text-[#8696a0] shrink-0">{ac('filterBar.statusLabel')}</span>
          {STATUS_OPTIONS.map((status) => {
            const active = (filters.status || 'all') === status;
            const count = statusCounts[status] ?? 0;
            const isActiveStatus = status === 'active';
            const isInactiveStatus = status === 'inactive';

            return (
              <button
                key={status}
                type="button"
                onClick={() => updateFilter('status', status)}
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-semibold transition-colors ${
                  active
                    ? status === 'all'
                      ? 'border-[#93c5fd] bg-[#eff6ff] text-[#1e40af]'
                      : isActiveStatus
                        ? 'border-[#86efac] bg-[#f0fdf4] text-[#15803d]'
                        : 'border-[#fecaca] bg-[#fef2f2] text-[#dc2626]'
                    : 'border-[#e9edef] bg-white text-[#667781] hover:bg-[#f8fafc]'
                }`}
              >
                {isActiveStatus && (
                  <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" aria-hidden />
                )}
                {isInactiveStatus && (
                  <span className="h-1.5 w-1.5 rounded-full bg-[#ef4444]" aria-hidden />
                )}
                {statusLabels[status]} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <p className="text-[10px] font-medium text-[#8696a0] whitespace-nowrap">
            {ac('filterBar.contactsFound', {
              count: matchedCount,
              countSuffix: matchedCount === 1 ? '' : 's',
            })}
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onExport}
              disabled={exportDisabled || matchedCount === 0}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#e9edef] bg-white px-2 text-[10px] font-semibold text-[#667781] transition-colors hover:bg-[#f8fafc] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download size={12} aria-hidden />
              {ac('filterBar.export')}
            </button>
            <button
              type="button"
              onClick={onOpenColumns}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#e9edef] bg-white px-2 text-[10px] font-semibold text-[#667781] transition-colors hover:bg-[#f8fafc]"
            >
              <Settings2 size={12} aria-hidden />
              {ac('filterBar.columns')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactsFilterBar;
