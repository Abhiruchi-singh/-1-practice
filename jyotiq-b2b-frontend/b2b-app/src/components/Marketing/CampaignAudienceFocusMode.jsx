import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../i18n';
import {
  CampaignAudienceFilterPanel,
  CampaignAudienceFocusHeader,
  CampaignAudienceFocusSidebar,
  CampaignAudienceFocusToolbar,
  CampaignAudienceMergedContactList,
  CampaignContactPickerList,
  CampaignMembershipPreviousCampaignPanel,
  CampaignPreviousCampaignEmptyState,
} from './campaignAudiencePickerUi';
import {
  AUDIENCE_MODE,
  MEMBERSHIP_CAMPAIGN_ACTION,
  hasActiveAudienceFilters,
  isFilteredAudiencePreviousCampaign,
} from './campaignAudienceUtils';

/**
 * Fullscreen audience picker — left modes, wide middle panel,
 * previous-campaign Include/Exclude rail only on Filtered Audience.
 */
export default function CampaignAudienceFocusMode({
  open,
  onClose,
  groups,
  activeGroupId,
  onActiveGroupChange,
  searchQuery,
  onSearchQueryChange,
  tagSearch,
  onTagSearchChange,
  isApiSearchActive,
  searchLoading,
  audienceMode,
  onAudienceModeChange,
  audienceSummary,
  recipientCount,
  selectedCount,
  excludedTotal,
  includedTotal,
  filteredTotal = 0,
  pastCampaigns,
  previousCampaignId,
  onClearPreviousCampaign,
  previousCampaignLoading,
  filteredPreviousCampaignIds = [],
  filteredPreviousCampaignAction = MEMBERSHIP_CAMPAIGN_ACTION.INCLUDE,
  filteredPreviousCampaignApplying = false,
  onApplyFilteredPreviousCampaigns,
  allModeContacts,
  customFilterContacts = [],
  previousCampaignContacts,
  mergedPrimaryContacts,
  mergedSecondaryContacts,
  primarySectionTitle,
  secondarySectionTitle,
  onPrimaryMembershipToggle,
  onSecondaryMembershipToggle,
  membershipActionKey,
  membershipLoading,
  contactsPageLoading,
  contactCurrentPage,
  contactPagination,
  pageSize,
  onPageChange,
  usesServerContactPagination,
  selectedContacts,
  onToggleContact,
  contactSelectionOptions = null,
  onSelectAllVisible,
  onSelectAllOnPage,
  onClearSelection,
  newGroupName,
  onNewGroupNameChange,
  onCreateGroup,
  isCreatingGroup,
  emptyMessage,
  implicitAllSelected = false,
  showClearSelection = false,
  allMatchingSelected = false,
  selectionActionLoading = false,
  audienceFilters,
  onAudienceFiltersApply,
  filterSourceLoading = false,
  audienceTagOptions = [],
  audienceTagsLoading = false,
  consentMode = 'normal',
  onAskConsent,
}) {
  const { t } = useLanguage();
  const ft = useCallback((key, vars) => {
    const fullKey = `marketing.createCampaignForm.${key}`;
    let text = t(fullKey);
    if (typeof text !== 'string' || text === fullKey) {
      text = key;
    }
    if (vars && typeof text === 'string') {
      Object.entries(vars).forEach(([name, value]) => {
        text = text.replace(new RegExp(`\\{\\{${name}\\}\\}`, 'g'), String(value));
      });
    }
    return text;
  }, [t]);
  const focusContactScrollRef = useRef(null);
  const [focusContactScrollEl, setFocusContactScrollEl] = useState(null);

  useEffect(() => {
    if (!open) setFocusContactScrollEl(null);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (filteredPreviousCampaignApplying) return;
      onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose, filteredPreviousCampaignApplying]);

  if (!open || typeof document === 'undefined') return null;

  const isAllMode = audienceMode === AUDIENCE_MODE.ALL;
  const isMergedMode = audienceMode === AUDIENCE_MODE.EXCEPT || audienceMode === AUDIENCE_MODE.ONLY_THESE;
  const isCustomFilterMode = audienceMode === AUDIENCE_MODE.CUSTOM_FILTER;
  const isUsingPreviousCampaign = isFilteredAudiencePreviousCampaign(audienceMode, previousCampaignId);
  /** All Contacts + Filtered Audience (non–previous-campaign) share the server filter panel. */
  const showServerFilterPanel = (isAllMode || isCustomFilterMode) && !isUsingPreviousCampaign;
  const hasFilteredPreviousCampaignFilter = (filteredPreviousCampaignIds || []).length > 0;

  const flatContacts = isCustomFilterMode
    ? (isUsingPreviousCampaign ? previousCampaignContacts : customFilterContacts)
    : allModeContacts;

  const listMatchedTotal = showServerFilterPanel
    ? filteredTotal
    : isMergedMode
      ? mergedPrimaryContacts.length + mergedSecondaryContacts.length
      : flatContacts.length;

  const filteredCount = listMatchedTotal;

  const customFilterEmptyMessage = isUsingPreviousCampaign
    ? ft('selectCampaignToLoadContacts')
    : filterSourceLoading
      ? ft('loadingContacts')
      : filteredCount === 0 && (hasActiveAudienceFilters(audienceFilters) || Boolean(String(searchQuery || '').trim()))
        ? ft('noContactsMatchCurrentFilters')
        : ft('noContactsFound');

  const listEmptyMessage = showServerFilterPanel
    ? customFilterEmptyMessage
    : emptyMessage;

  const disableApiSearch = showServerFilterPanel;
  const showPreviousCampaignEmpty = isCustomFilterMode
    && isUsingPreviousCampaign
    && !previousCampaignId;
  const showCampaignHistoryColumns =
    audienceMode === AUDIENCE_MODE.ALL
    || audienceMode === AUDIENCE_MODE.EXCEPT
    || audienceMode === AUDIENCE_MODE.ONLY_THESE
    || isCustomFilterMode;

  const shell = (
    <div
      className="fixed inset-0 z-[90] flex flex-col bg-white"
      role="dialog"
      aria-modal="true"
      aria-label={ft('expandedAudienceSelection')}
    >
      <CampaignAudienceFocusHeader
        recipientCount={recipientCount}
        onClose={onClose}
        closeDisabled={filteredPreviousCampaignApplying}
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <CampaignAudienceFocusSidebar
          audienceMode={audienceMode}
          onAudienceModeChange={(nextMode) => {
            if (filteredPreviousCampaignApplying) return;
            onAudienceModeChange?.(nextMode);
          }}
          excludedTotal={excludedTotal}
          includedTotal={includedTotal}
          filteredTotal={filteredTotal}
          audienceSummary={audienceSummary}
        />

        <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
          <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-[#f0f2f5]">
            <CampaignAudienceFocusToolbar
              groups={groups}
              activeGroupId={activeGroupId}
              onActiveGroupChange={onActiveGroupChange}
              searchQuery={searchQuery}
              onSearchQueryChange={onSearchQueryChange}
              tagSearch={tagSearch}
              onTagSearchChange={onTagSearchChange}
              isApiSearchActive={isApiSearchActive && !disableApiSearch}
              searchLoading={searchLoading}
              filteredCount={filteredCount}
              onSelectAllVisible={onSelectAllVisible}
              onSelectAllOnPage={onSelectAllOnPage}
              onClearSelection={onClearSelection}
              newGroupName={newGroupName}
              onNewGroupNameChange={onNewGroupNameChange}
              onCreateGroup={onCreateGroup}
              isCreatingGroup={isCreatingGroup}
              usesServerContactPagination={usesServerContactPagination}
              contactCurrentPage={contactCurrentPage}
              contactPagination={contactPagination}
              pageSize={pageSize}
              contactsPageLoading={contactsPageLoading}
              onPageChange={onPageChange}
              audienceMode={audienceMode}
              previousCampaignId={previousCampaignId}
              selectedCount={selectedCount}
              showClearSelection={showClearSelection}
              isImplicitAudienceSelected={implicitAllSelected}
              allMatchingSelected={allMatchingSelected}
              selectionActionLoading={selectionActionLoading}
            />

            {showServerFilterPanel ? (
              <CampaignAudienceFilterPanel
                variant="focus"
                autoApply
                filters={audienceFilters}
                onApplyFilters={onAudienceFiltersApply}
                searchQuery={searchQuery}
                onSearchQueryChange={onSearchQueryChange}
                matchedCount={listMatchedTotal}
                loading={filterSourceLoading && !String(searchQuery || '').trim()}
                searchLoading={searchLoading}
                tagOptions={audienceTagOptions}
                tagsLoading={audienceTagsLoading}
                contactListScrollContainerRef={focusContactScrollRef}
                onContactListScrollContainerRef={setFocusContactScrollEl}
              >
                <CampaignContactPickerList
                  contacts={flatContacts}
                  selectedContacts={selectedContacts}
                  onToggleContact={onToggleContact}
                  selectionOptions={contactSelectionOptions}
                  contactsPageLoading={
                    contactsPageLoading
                    || (String(searchQuery || '').trim() ? searchLoading : filterSourceLoading)
                  }
                  searchLoading={false}
                  isApiSearchActive={false}
                  searchQuery={searchQuery}
                  variant="focus"
                  implicitAllSelected={implicitAllSelected && !contactSelectionOptions}
                  emptyMessage={
                    String(searchQuery || '').trim() && !searchLoading && flatContacts.length === 0
                      ? ft('noContactsMatchSearch', { query: String(searchQuery || '').trim() })
                      : listEmptyMessage
                  }
                  showCampaignHistoryColumns={showCampaignHistoryColumns}
                  scrollContainerRef={focusContactScrollRef}
                  scrollContainerEl={focusContactScrollEl}
                  alwaysShowHorizontalScroll
                  consentMode={consentMode}
                  onAskConsent={onAskConsent}
                />
              </CampaignAudienceFilterPanel>
            ) : (
              <div
                ref={(node) => {
                  focusContactScrollRef.current = node;
                  setFocusContactScrollEl(node);
                }}
                className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden bg-white"
              >
                {isMergedMode ? (
                  <CampaignAudienceMergedContactList
                    audienceMode={audienceMode}
                    primaryContacts={mergedPrimaryContacts}
                    secondaryContacts={mergedSecondaryContacts}
                    primarySectionTitle={primarySectionTitle}
                    secondarySectionTitle={secondarySectionTitle}
                    onPrimaryMembershipToggle={onPrimaryMembershipToggle}
                    onSecondaryMembershipToggle={onSecondaryMembershipToggle}
                    membershipActionKey={membershipActionKey}
                    membershipLoading={membershipLoading}
                    contactsPageLoading={contactsPageLoading}
                    searchLoading={searchLoading}
                    isApiSearchActive={isApiSearchActive}
                    searchQuery={searchQuery}
                    emptyMessage={emptyMessage}
                    showCampaignHistoryColumns={showCampaignHistoryColumns}
                    scrollContainerRef={focusContactScrollRef}
                    scrollContainerEl={focusContactScrollEl}
                    alwaysShowHorizontalScroll
                    consentMode={consentMode}
                    onAskConsent={onAskConsent}
                  />
                ) : showPreviousCampaignEmpty ? (
                  <CampaignPreviousCampaignEmptyState />
                ) : (
                  <CampaignContactPickerList
                    contacts={flatContacts}
                    selectedContacts={selectedContacts}
                    onToggleContact={onToggleContact}
                    selectionOptions={contactSelectionOptions}
                    contactsPageLoading={
                      contactsPageLoading
                      || previousCampaignLoading
                    }
                    searchLoading={searchLoading && !disableApiSearch}
                    isApiSearchActive={isApiSearchActive && !disableApiSearch}
                    searchQuery={searchQuery}
                    variant="focus"
                    implicitAllSelected={implicitAllSelected && !contactSelectionOptions}
                    emptyMessage={listEmptyMessage}
                    showCampaignHistoryColumns={showCampaignHistoryColumns}
                    scrollContainerRef={focusContactScrollRef}
                    scrollContainerEl={focusContactScrollEl}
                    alwaysShowHorizontalScroll={isCustomFilterMode}
                    consentMode={consentMode}
                    onAskConsent={onAskConsent}
                  />
                )}
              </div>
            )}
          </div>

          {isCustomFilterMode ? (
            <CampaignMembershipPreviousCampaignPanel
              campaigns={pastCampaigns}
              applying={filteredPreviousCampaignApplying}
              loading={previousCampaignLoading}
              onApply={onApplyFilteredPreviousCampaigns}
              onClearPreviousCampaign={onClearPreviousCampaign}
              showClearPreviousCampaign={hasFilteredPreviousCampaignFilter || Boolean(previousCampaignId)}
              appliedCampaignIds={filteredPreviousCampaignIds}
              appliedAction={filteredPreviousCampaignAction}
            />
          ) : null}
        </div>
      </div>
    </div>
  );

  return createPortal(shell, document.body);
}
