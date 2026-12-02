import { useEffect, useState } from 'react';
import marketingService from '../../../../../services/marketingService.js';
import {
  extractContactApiRows,
  getAudienceGroupName,
  isActiveAudienceGroup,
} from '../../../../AllContacts/utils/audienceGroupUtils.js';
import {
  getCampaignDisplayName,
  getCampaignIdValue,
  parseCampaignsApiList,
} from '../../../campaignAudienceUtils.js';

function parseAudienceSegments(res) {
  const raw = res?.data || res?.response?.data || res?.response || [];
  if (!Array.isArray(raw)) return [];
  return raw
    .map((row) => ({
      value: String(row?.id ?? row?.groupId ?? ''),
      label: String(
        row?.groupName
        || row?.group_name
        || row?.audience_group_name
        || row?.name
        || '',
      ).trim(),
    }))
    .filter((opt) => opt.value && opt.label);
}

function parseContactGroups(res) {
  const rows = extractContactApiRows(res);
  return rows
    .filter(isActiveAudienceGroup)
    .map((row) => ({
      value: String(row?.id ?? row?.groupId ?? ''),
      label: getAudienceGroupName(row),
    }))
    .filter((opt) => opt.value && opt.label);
}

function parseContacts(res) {
  const raw = res?.data || res?.response?.data || res?.response || [];
  if (!Array.isArray(raw)) return [];
  return raw
    .map((row) => {
      const id = row?.contact_id ?? row?.contactId ?? row?.id;
      const name = row?.contact_name || row?.contactName || row?.name || 'Contact';
      const phone = row?.contact_number || row?.contactNumber || row?.mobile || '';
      const label = phone ? `${name} (${phone})` : name;
      return { value: String(id ?? ''), label: String(label).trim() };
    })
    .filter((opt) => opt.value);
}

function parseTemplates(res) {
  const rows = res?.response?.data || res?.data || [];
  return (Array.isArray(rows) ? rows : [])
    .map((row) => {
      const value = String(row?.name ?? row?.template_id ?? row?.id ?? '');
      return {
        value,
        label: value,
        channel: String(row?.channel ?? 'WHATSAPP').toUpperCase(),
      };
    })
    .filter((opt) => opt.value);
}

function parseCampaigns(res) {
  return parseCampaignsApiList(res)
    .map((row) => ({
      value: getCampaignIdValue(row),
      label: getCampaignDisplayName(row),
      channel: String(row?.channel ?? row?.campaignChannel ?? '').toUpperCase(),
    }))
    .filter((opt) => opt.value && opt.label);
}

export function useCombinedFilterOptions() {
  const [options, setOptions] = useState({
    campaigns: [],
    templates: [],
    audienceSegments: [],
    contacts: [],
    groups: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    Promise.allSettled([
      marketingService.getCampaigns(),
      marketingService.fetchTemplatesList(),
      marketingService.getAudienceGroups(),
      marketingService.getContacts(1, 500),
      marketingService.getContactAudienceGroups({
        pageIndex: 1,
        recordPerPage: 500,
        status: 'Y',
      }),
    ])
      .then((results) => {
        if (cancelled) return;
        const value = (index) => results[index]?.status === 'fulfilled' ? results[index].value : null;
        const nextOptions = {
          campaigns: parseCampaigns(value(0)),
          templates: parseTemplates(value(1)),
          audienceSegments: parseAudienceSegments(value(2)),
          contacts: parseContacts(value(3)),
          groups: parseContactGroups(value(4)),
        };
        setOptions(nextOptions);
        if (results.every((result) => result.status === 'rejected')) {
          setError('Unable to load filter options');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('Unable to load filter options');
          setOptions({
            campaigns: [],
            templates: [],
            audienceSegments: [],
            contacts: [],
            groups: [],
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return { options, loading, error };
}
