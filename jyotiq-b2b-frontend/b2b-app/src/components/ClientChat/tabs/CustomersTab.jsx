import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, Users, Loader2, X, Plus } from 'lucide-react';
import SearchField from '../../ui/SearchField';
import ContactInboxFilters from '../components/ContactInboxFilters';
import ContactListItem from '../components/ContactListItem';
import ContactAudienceGroupList from '../components/ContactAudienceGroupList';
import ContactCampaignList from '../components/ContactCampaignList';
import ContactCampaignFilterRow from '../components/ContactCampaignFilterRow';
import ContactCampaignStatusFilterRow from '../components/ContactCampaignStatusFilterRow';
import ChatPanel from '../components/ChatPanel';
import ContactInfoPanel from '../components/ContactInfoPanel';
import { NOT_IN_ANY_CAMPAIGN_FILTER } from '../constants';
import { useLanguage } from '../../../i18n';

const MotionDiv = motion.div;

const CustomersTab = ({
    currentSearchQuery,
    searchPlaceholder,
    setSearchByTab,
    inboxFilter,
    setInboxFilter,
    inboxFilterCounts,
    contactsContainerRef,
    handleContactScroll,
    contactsLoading,
    contactsError,
    loadContacts,
    filteredContacts,
    selectedClient,
    handleSelectContact,
    inboxEmptyMessage,
    showInfo,
    setShowInfo,
    teamMembers,
    assignments,
    handleAssignAgent,
    isAssigningContact,
    setIsDeployTemplateOpen,
    sendCustomMessageRef,
    onSessionInactiveChange,
    chatSocketRefreshRef,
    chatStatusUpdateRef,
    webBookings,
    audienceGroups,
    audienceGroupsLoading,
    audienceGroupsError,
    onRetryAudienceGroups,
    selectedAudienceGroupId,
    selectedAudienceGroupName,
    onSelectAudienceGroup,
    onBackToAudienceGroups,
    groupMembersLoading,
    onOpenCreateGroup,
    campaigns,
    campaignOptions = [],
    campaignsLoading,
    campaignsError,
    onRetryCampaigns,
    selectedCampaignId,
    selectedCampaignName,
    onSelectCampaign,
    onBackToCampaigns,
    campaignMembersLoading,
    allTabCampaignId,
    onAllTabCampaignChange,
    allTabCampaignStatus = '',
    onAllTabCampaignStatusChange,
    allTabCampaignStatusCounts,
    allTabCampaignMembersLoading,
    chatContactPool,
    phoneNumberId,
}) => {
    const { t } = useLanguage();
    // Tablet master-detail: show chat when a contact is selected unless user tapped back.
    const [tabletListMode, setTabletListMode] = useState(false);
    const selectedContactId = selectedClient?.user_id ?? selectedClient?.id ?? null;
    const [trackedContactId, setTrackedContactId] = useState(selectedContactId);
    if (selectedContactId !== trackedContactId) {
        setTrackedContactId(selectedContactId);
        setTabletListMode(false);
    }
    const isTabletChatOpen = Boolean(selectedContactId) && !tabletListMode;

    const isAllTab = inboxFilter === 'all';
    const isAllTabCampaignFiltered = isAllTab && Boolean(allTabCampaignId);
    const isAllTabSpecificCampaign = isAllTabCampaignFiltered
        && allTabCampaignId !== NOT_IN_ANY_CAMPAIGN_FILTER;
    const isGroupsBrowse = inboxFilter === 'groups' && !selectedAudienceGroupId;
    const isGroupMembersView = inboxFilter === 'groups' && selectedAudienceGroupId;
    const isGroupsMode = inboxFilter === 'groups';
    const isCampaignsBrowse = inboxFilter === 'campaigns' && !selectedCampaignId;
    const isCampaignMembersView = inboxFilter === 'campaigns' && selectedCampaignId;
    const isCampaignsMode = inboxFilter === 'campaigns';
    const isBrowseList = isGroupsBrowse || isCampaignsBrowse;

    const listLoading = isGroupsBrowse
        ? audienceGroupsLoading
        : isGroupMembersView
            ? groupMembersLoading
            : isCampaignsBrowse
                ? campaignsLoading
                : isCampaignMembersView
                    ? campaignMembersLoading
                    : isAllTabCampaignFiltered
                        ? allTabCampaignMembersLoading
                        : contactsLoading;

    const searchPlaceholderResolved = isGroupsBrowse
        ? t('clientChat.searchGroups')
        : isCampaignsBrowse
            ? t('clientChat.searchCampaigns')
            : searchPlaceholder;

    const openContactChat = (contact) => {
        handleSelectContact(contact);
        setTabletListMode(false);
    };

    const handleTabletBack = () => {
        setTabletListMode(true);
        setShowInfo(false);
    };

    return (
    <div className="cc-workspace">
        <div
            className={`cc-contacts group/sidebar ${
                isTabletChatOpen ? 'cc-contacts--chat-open' : ''
            }`}
        >
            <div className="cc-contacts__toolbar">
                <div className="px-3 pt-3 pb-2">
                    <SearchField
                        value={currentSearchQuery}
                        onChange={(v) =>
                            setSearchByTab((prev) => ({ ...prev, customers: v }))
                        }
                        placeholder={searchPlaceholderResolved}
                    />
                </div>
                <ContactInboxFilters
                    value={inboxFilter}
                    onChange={setInboxFilter}
                    counts={inboxFilterCounts}
                />
                {isAllTab && (
                    <ContactCampaignFilterRow
                        campaigns={campaignOptions}
                        loading={campaignsLoading}
                        value={allTabCampaignId}
                        onChange={onAllTabCampaignChange}
                    />
                )}
                {isAllTabSpecificCampaign && (
                    <ContactCampaignStatusFilterRow
                        value={allTabCampaignStatus}
                        onChange={onAllTabCampaignStatusChange}
                        counts={allTabCampaignStatusCounts}
                    />
                )}
                {isGroupsMode && (
                    <div className="flex items-center gap-1 px-3 py-2 bg-[#eff6ff] border-t border-[#dbeafe] min-w-0">
                        {isGroupMembersView && selectedAudienceGroupName ? (
                            <>
                                <button
                                    type="button"
                                    onClick={onBackToAudienceGroups}
                                    className="inline-flex items-center gap-0.5 shrink-0 text-[11px] font-semibold text-[#1e40af] hover:text-[#1d4ed8] transition-colors"
                                >
                                    <ChevronLeft size={14} strokeWidth={2.5} />
                                    <span>{t('clientChat.allGroups')}</span>
                                </button>
                                <span className="text-[#93c5fd] shrink-0 text-[11px]" aria-hidden="true">·</span>
                                <span className="text-[12px] font-semibold text-[#111b21] truncate min-w-0 flex-1">
                                    {selectedAudienceGroupName}
                                </span>
                            </>
                        ) : (
                            <>
                                <span className="text-[12px] font-semibold text-[#111b21] truncate min-w-0 flex-1">
                                    {t('clientChat.allGroups')}
                                </span>
                                <button
                                    type="button"
                                    onClick={onOpenCreateGroup}
                                    className="inline-flex items-center gap-1 shrink-0 text-[11px] font-semibold text-[#1e40af] hover:text-[#1d4ed8] transition-colors"
                                >
                                    <Plus size={14} strokeWidth={2.5} />
                                    <span>{t('clientChat.createGroup')}</span>
                                </button>
                            </>
                        )}
                    </div>
                )}
                {isCampaignsMode && (
                    <div className="flex items-center gap-1 px-3 py-2 bg-[#f5f3ff] border-t border-[#ddd6fe] min-w-0">
                        {isCampaignMembersView && selectedCampaignName ? (
                            <>
                                <button
                                    type="button"
                                    onClick={onBackToCampaigns}
                                    className="inline-flex items-center gap-0.5 shrink-0 text-[11px] font-semibold text-[#7c3aed] hover:text-[#6d28d9] transition-colors"
                                >
                                    <ChevronLeft size={14} strokeWidth={2.5} />
                                    <span>{t('clientChat.allCampaigns')}</span>
                                </button>
                                <span className="text-[#c4b5fd] shrink-0 text-[11px]" aria-hidden="true">·</span>
                                <span className="text-[12px] font-semibold text-[#111b21] truncate min-w-0 flex-1">
                                    {selectedCampaignName}
                                </span>
                            </>
                        ) : (
                            <span className="text-[12px] font-semibold text-[#111b21] truncate min-w-0 flex-1">
                                {t('clientChat.allCampaigns')}
                            </span>
                        )}
                    </div>
                )}
            </div>
            <div
                ref={isBrowseList ? undefined : contactsContainerRef}
                onScroll={isBrowseList ? undefined : handleContactScroll}
                className="cc-contacts__list custom-scrollbar"
            >
                {isGroupsBrowse ? (
                    <ContactAudienceGroupList
                        groups={audienceGroups}
                        loading={audienceGroupsLoading}
                        error={audienceGroupsError}
                        onRetry={onRetryAudienceGroups}
                        selectedGroupId={selectedAudienceGroupId}
                        onSelectGroup={onSelectAudienceGroup}
                    />
                ) : isCampaignsBrowse ? (
                    <ContactCampaignList
                        campaigns={campaigns}
                        loading={campaignsLoading}
                        error={campaignsError}
                        onRetry={onRetryCampaigns}
                        selectedCampaignId={selectedCampaignId}
                        onSelectCampaign={onSelectCampaign}
                    />
                ) : listLoading && filteredContacts.length === 0 ? (
                    <MotionDiv layout className="flex flex-col items-center justify-center py-20 gap-3">
                        <Loader2 className="animate-spin text-[#1d4ed8]" size={24} />
                        <p className="text-[10px] font-bold text-[#8696a0] uppercase tracking-widest">{t('clientChat.loadingContacts')}</p>
                    </MotionDiv>
                ) : contactsError && filteredContacts.length === 0 && !isGroupMembersView && !isCampaignMembersView && !isAllTabCampaignFiltered ? (
                    <div className="p-8 text-center py-20">
                        <Users className="mx-auto text-[#e9edef] mb-3" size={48} strokeWidth={1} />
                        <p className="text-[10px] font-bold text-[#8696a0] uppercase tracking-widest mb-3">{contactsError}</p>
                        <button
                            type="button"
                            onClick={() => loadContacts(1)}
                            className="text-[10px] font-semibold text-[#1e40af] hover:underline"
                        >
                            {t('clientChat.retry')}
                        </button>
                    </div>
                ) : filteredContacts.length > 0 ? (
                    filteredContacts.map((contact) => (
                        <ContactListItem
                            key={contact.id}
                            contact={contact}
                            isActive={selectedClient?.user_id === contact.id}
                            onClick={() => openContactChat(contact)}
                        />
                    ))
                ) : (
                    <MotionDiv layout className="p-8 text-center py-20">
                        <Users className="mx-auto text-[#e9edef] mb-3" size={48} strokeWidth={1} />
                        <p className="text-[10px] font-bold text-[#8696a0] uppercase tracking-widest">{inboxEmptyMessage}</p>
                    </MotionDiv>
                )}
                {listLoading && filteredContacts.length > 0 && !isBrowseList && (
                    <div className="flex justify-center py-3">
                        <Loader2 className="animate-spin text-[#1d4ed8]" size={18} />
                    </div>
                )}
            </div>
        </div>

        <div className={`cc-chat ${isTabletChatOpen ? 'cc-chat--open' : ''}`}>
            <div className="cc-chat-fill">
                <ChatPanel
                    initialContact={selectedClient}
                    contactPool={chatContactPool}
                    onToggleInfo={() => setShowInfo(!showInfo)}
                    isInfoOpen={showInfo}
                    onBack={handleTabletBack}
                    showBackButton={isTabletChatOpen}
                    teamMembers={teamMembers}
                    assignments={assignments}
                    onAssign={handleAssignAgent}
                    isAssigning={isAssigningContact}
                    onDeployTemplate={() => setIsDeployTemplateOpen(true)}
                    phoneNumberId={phoneNumberId}
                    socketRefreshRef={chatSocketRefreshRef}
                    messageStatusUpdateRef={chatStatusUpdateRef}
                    sendCustomMessageRef={sendCustomMessageRef}
                    onSessionInactiveChange={onSessionInactiveChange}
                />
            </div>

            <AnimatePresence>
                {showInfo && selectedClient && (
                    <MotionDiv
                        initial={{ opacity: 0, x: 24 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 24 }}
                        className="absolute right-0 top-0 w-full max-w-none lg:max-w-[360px] h-full z-50 bg-white border-l border-[#e9edef] overflow-hidden flex flex-col"
                    >
                        <div className="flex-1 min-h-0 overflow-hidden">
                            <ContactInfoPanel
                                user={selectedClient}
                                bookings={webBookings}
                                onClose={() => setShowInfo(false)}
                            />
                        </div>
                        <button
                            onClick={() => setShowInfo(false)}
                            className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center bg-[#f0f2f5] text-[#667781] hover:bg-[#e9edef] hover:text-[#111b21] rounded-lg transition-all z-[100] border border-[#e9edef]"
                            aria-label={t('clientChat.closeProfileAria')}
                        >
                            <X size={16} strokeWidth={2.5} />
                        </button>
                    </MotionDiv>
                )}
            </AnimatePresence>
        </div>
    </div>
    );
};

export default CustomersTab;
