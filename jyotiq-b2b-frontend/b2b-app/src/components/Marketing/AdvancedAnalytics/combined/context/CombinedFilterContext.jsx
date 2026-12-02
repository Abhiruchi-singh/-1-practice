import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAnalyticsContext } from '../../context/AnalyticsContext.jsx';
import { clearCombinedAnalyticsCache } from '../hooks/useCombinedAnalyticsData.js';

const CombinedFilterContext = createContext(null);

export function CombinedFilterProvider({ children }) {
  const { setTemplateId } = useAnalyticsContext();
  const [campaignId, setCampaignId] = useState('');
  const [templateFilterId, setTemplateFilterId] = useState('');
  const [audienceSegmentId, setAudienceSegmentId] = useState('');
  const [contactId, setContactId] = useState('');
  const [groupId, setGroupId] = useState('');

  useEffect(() => {
    setTemplateId(templateFilterId || '');
  }, [templateFilterId, setTemplateId]);

  const updateFilter = useCallback((setter) => (value) => {
    clearCombinedAnalyticsCache();
    setter(value);
  }, []);

  const applyFilterSnapshot = useCallback((snapshot = {}) => {
    setCampaignId(snapshot.campaignId || '');
    setTemplateFilterId(snapshot.templateFilterId || '');
    setAudienceSegmentId(snapshot.audienceSegmentId || '');
    setContactId(snapshot.contactId || '');
    setGroupId(snapshot.groupId || '');
  }, []);

  const value = useMemo(
    () => ({
      campaignId,
      setCampaignId: updateFilter(setCampaignId),
      templateFilterId,
      setTemplateFilterId: updateFilter(setTemplateFilterId),
      audienceSegmentId,
      setAudienceSegmentId: updateFilter(setAudienceSegmentId),
      contactId,
      setContactId: updateFilter(setContactId),
      groupId,
      setGroupId: updateFilter(setGroupId),
      applyFilterSnapshot,
    }),
    [
      campaignId,
      templateFilterId,
      audienceSegmentId,
      contactId,
      groupId,
      updateFilter,
      applyFilterSnapshot,
    ],
  );

  return (
    <CombinedFilterContext.Provider value={value}>
      {children}
    </CombinedFilterContext.Provider>
  );
}

export function useCombinedFilters() {
  const ctx = useContext(CombinedFilterContext);
  if (!ctx) {
    throw new Error('useCombinedFilters must be used within CombinedFilterProvider');
  }
  return ctx;
}

export default CombinedFilterContext;
