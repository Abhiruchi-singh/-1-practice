import marketingService from '../../../services/marketingService';
import { isAddMemberApiSuccess } from './audienceGroupUtils';

/**
 * Add multiple contacts to a group — one API call per contact (backend contract).
 * Returns counts for user feedback.
 */
export const addContactsToAudienceGroup = async ({ groupId, contactIds = [] }) => {
  const uniqueIds = [...new Set(contactIds.filter(Boolean))];
  if (!groupId || uniqueIds.length === 0) {
    return { added: 0, skipped: 0, failed: 0, errors: [] };
  }

  let added = 0;
  let skipped = 0;
  let failed = 0;
  const errors = [];

  for (const contactId of uniqueIds) {
    try {
      const res = await marketingService.addContactToAudienceGroup({ groupId, contactId });
      if (isAddMemberApiSuccess(res)) {
        if (res?.responseCode === '01') skipped += 1;
        else added += 1;
      } else {
        failed += 1;
        if (res?.responseMessage) errors.push(res.responseMessage);
      }
    } catch {
      failed += 1;
      errors.push('Network error while adding a contact');
    }
  }

  return { added, skipped, failed, errors };
};
