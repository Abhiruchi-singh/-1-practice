import React, { useMemo, useState } from 'react';
import CombinedFilterDropdown from './CombinedFilterDropdown.jsx';
import CombinedSaveViewMenu from './CombinedSaveViewMenu.jsx';
import { useCombinedFilters } from '../context/CombinedFilterContext.jsx';
import { useCombinedFilterOptions } from '../hooks/useCombinedFilterOptions.js';
import { useAnalyticsContext } from '../../context/AnalyticsContext.jsx';

const ALL_FILTERS = ['campaign', 'template', 'audience', 'contact', 'group', 'saveView'];

export default function CombinedAnalyticsFilters({
  disabled = false,
  onNotify,
  campaigns = [],
  templates = [],
  include = ALL_FILTERS,
}) {
  const [openMenuId, setOpenMenuId] = useState(null);
  const { tx, channel } = useAnalyticsContext();
  const show = (key) => include.includes(key);

  const {
    campaignId,
    setCampaignId,
    templateFilterId,
    setTemplateFilterId,
    audienceSegmentId,
    setAudienceSegmentId,
    contactId,
    setContactId,
    groupId,
    setGroupId,
  } = useCombinedFilters();

  const { options, loading } = useCombinedFilterOptions();
  const filtersDisabled = disabled || loading;
  const selectedChannel = String(channel || '').toUpperCase();
  const channelOptions = useMemo(() => {
    const mergeUnique = (primary, fallback) => {
      const merged = new Map();
      [...primary, ...fallback].forEach((option) => {
        if (option.value) merged.set(String(option.value), option);
      });
      return [...merged.values()];
    };
    const responseCampaigns = campaigns.map((row) => ({
      value: String(row.campaign_id ?? ''),
      label: row.campaign_name || `Campaign ${row.campaign_id}`,
      channel: String(row.channel || '').toUpperCase(),
    }));
    const responseTemplates = templates.map((row) => ({
      value: String(row.template_id ?? ''),
      label: String(row.template_id ?? ''),
      channel: String(row.channel || '').toUpperCase(),
    }));
    if (campaignId && !responseCampaigns.some((option) => option.value === String(campaignId))) {
      responseCampaigns.push({ value: String(campaignId), label: `Campaign ${campaignId}`, channel: selectedChannel });
    }
    if (templateFilterId && !responseTemplates.some((option) => option.value === String(templateFilterId))) {
      responseTemplates.push({ value: String(templateFilterId), label: String(templateFilterId), channel: selectedChannel });
    }
    const filterChannel = (list) => selectedChannel
      ? list.filter((option) => !option.channel || option.channel === selectedChannel)
      : list;
    return {
      campaigns: filterChannel(mergeUnique(responseCampaigns, options.campaigns)),
      templates: filterChannel(mergeUnique(responseTemplates, options.templates)),
    };
  }, [campaignId, campaigns, templateFilterId, templates, options.campaigns, options.templates, selectedChannel]);

  const handleCampaignChange = (value) => {
    setCampaignId(value);
    if (value) setTemplateFilterId('');
  };
  const handleTemplateChange = (value) => {
    setTemplateFilterId(value);
    if (value) setCampaignId('');
  };

  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
      {show('campaign') && (
        <CombinedFilterDropdown
          menuId="filter-campaign"
          openMenuId={openMenuId}
          setOpenMenuId={setOpenMenuId}
          label={tx('filterCampaign', 'Campaign')}
          value={campaignId}
          options={channelOptions.campaigns}
          onChange={handleCampaignChange}
          disabled={filtersDisabled}
          placeholder={tx('filterAllCampaigns', 'All Campaigns')}
        />
      )}
      {show('template') && (
        <CombinedFilterDropdown
          menuId="filter-template"
          openMenuId={openMenuId}
          setOpenMenuId={setOpenMenuId}
          label={tx('filterTemplate', 'Template')}
          value={templateFilterId}
          options={channelOptions.templates}
          onChange={handleTemplateChange}
          disabled={filtersDisabled}
          placeholder={tx('filterAllTemplates', 'All Templates')}
        />
      )}
      {show('audience') && (
        <CombinedFilterDropdown
          menuId="filter-audience"
          openMenuId={openMenuId}
          setOpenMenuId={setOpenMenuId}
          label={tx('filterAudience', 'Audience')}
          value={audienceSegmentId}
          options={options.audienceSegments}
          onChange={setAudienceSegmentId}
          disabled={filtersDisabled}
          placeholder={tx('filterAllSegments', 'All Segments')}
        />
      )}
      {show('contact') && (
        <CombinedFilterDropdown
          menuId="filter-contact"
          openMenuId={openMenuId}
          setOpenMenuId={setOpenMenuId}
          label={tx('filterContact', 'Contact')}
          value={contactId}
          options={options.contacts}
          onChange={setContactId}
          disabled={filtersDisabled}
          placeholder={tx('filterAllContacts', 'All Contacts')}
        />
      )}
      {show('group') && (
        <CombinedFilterDropdown
          menuId="filter-group"
          openMenuId={openMenuId}
          setOpenMenuId={setOpenMenuId}
          label={tx('filterGroup', 'Group')}
          value={groupId}
          options={options.groups}
          onChange={setGroupId}
          disabled={filtersDisabled}
          placeholder={tx('filterAllGroups', 'All Groups')}
        />
      )}
      {show('saveView') && (
        <CombinedSaveViewMenu
          disabled={filtersDisabled}
          onNotify={onNotify}
          openMenuId={openMenuId}
          setOpenMenuId={setOpenMenuId}
        />
      )}
    </div>
  );
}
