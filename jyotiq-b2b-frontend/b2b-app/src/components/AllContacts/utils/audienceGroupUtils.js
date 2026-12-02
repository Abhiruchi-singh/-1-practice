/** Display name for an audience group row from Contact v1.0 APIs. */
export const getAudienceGroupName = (group) =>
  group?.audience_group_name
  || group?.audienceGroupName
  || group?.groupName
  || group?.group_name
  || group?.name
  || '';

/** Member count from list API (`total_contacts`) or legacy embedded `members`. */
export const getAudienceGroupMemberCount = (group) => {
  if (group == null) return 0;
  const total = group.total_contacts ?? group.totalContacts;
  if (total != null && total !== '') {
    const parsed = Number(total);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return Array.isArray(group.members) ? group.members.length : 0;
};

export const extractContactApiRows = (response) => {
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.response?.data)) return response.response.data;
  if (Array.isArray(response?.response)) return response.response;
  return [];
};

export const isContactApiSuccess = (response) =>
  response?.responseCode === '00' || response?.responseCode === 0;

/** addContactToAudienceGroup may return 01 when contact is already in the group. */
export const isAddMemberApiSuccess = (response) =>
  isContactApiSuccess(response) || response?.responseCode === '01';

export const isActiveAudienceGroup = (group) =>
  group?.is_archived !== 1 && group?.is_archived !== '1' && group?.isArchived !== 1;

export const getAudienceGroupDescription = (group) =>
  group?.description || group?.groupDescription || '';

export const buildUpdateAudienceGroupPayload = (group, { groupName, description }) => ({
  groupId: group?.id ?? group?.groupId,
  groupName: groupName?.trim() || getAudienceGroupName(group),
  description: description?.trim() ?? getAudienceGroupDescription(group),
  groupType: group?.group_type || group?.groupType || 'static',
  targetChannels: group?.target_channels || group?.targetChannels || undefined,
  whatsappGroupId: group?.whatsapp_group_id || group?.whatsappGroupId || undefined,
  broadcastLabel: group?.broadcast_label || group?.broadcastLabel || undefined,
  filterCriteria: group?.filter_criteria || group?.filterCriteria || undefined,
  tags: group?.tags || undefined,
  color: group?.color || undefined,
  icon: group?.icon || undefined,
  isArchived: group?.is_archived ?? group?.isArchived ?? 0,
  isDefault: group?.is_default ?? group?.isDefault ?? 0,
  visibility: group?.visibility || 'private',
  status: group?.status || 'Y',
});
