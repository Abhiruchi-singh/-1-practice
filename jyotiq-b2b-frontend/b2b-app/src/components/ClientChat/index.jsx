import React, { useState, useEffect, useRef, useMemo, useCallback, Suspense, lazy } from 'react';
import PageWrapper from '../Layout/PageWrapper';
import {
    Calendar as CalendarIcon, CheckCircle2, Banknote, Users, User, Loader2,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../i18n';
import bookingService from '../../services/bookingService';
import chatService from '../../services/chatService';
import marketingService from '../../services/marketingService';
import ChannelSwitcher from './components/ChannelSwitcher';
import './clientChatLayout.css';
import { useFillAvailableHeight } from './hooks/useFillAvailableHeight';
import {
    matchesInboxFilter,
    buildInboxFilterCounts,
} from '../../utils/whatsappInboxContact';
import {
    extractContactApiRows,
    getAudienceGroupName,
    isActiveAudienceGroup,
    isContactApiSuccess,
} from '../AllContacts/utils/audienceGroupUtils';
import {
    collectCampaignNumericIds,
    getCampaignDisplayName,
    getCampaignIdValue,
    parseCampaignsApiList,
    sortCampaignsByDateDesc,
} from '../Marketing/campaignAudienceUtils';
import {
    extractCampaignContactRows,
    mapCampaignRowsToInboxContacts,
    mapContactApiRowsToInboxContacts,
} from './utils/campaignInboxContacts';
import { buildCampaignDeliveryStatusCounts } from './components/ContactCampaignStatusFilterRow';
import { enrichCampaignContacts } from '../AllContacts/utils/campaignContactUtils';
import { normalizeContact } from '../AllContacts/utils/contactNormalize';
import CreateGroupWizard from '../AllContacts/components/CreateGroupWizard';
import tenantService from '../../services/tenantService';
import userAssignmentService from '../../services/userAssignmentService';
import { useFeedbackPopup } from '../shared/feedbackPopup';
import { getAuthItem } from '../../utils/authSessionStorage.js';
import { usePrmotoWebSocket } from '../../hooks/usePrmotoWebSocket';
import {
    unlockMessageNotificationSound,
    playNewMessageNotificationSound,
} from '../../utils/messageNotificationSound';
import {
    resolveIncomingMessageNotification,
    isMessageStatusWebSocketEvent,
} from '../../utils/whatsappWebSocketEvent';
import {
    applyIncomingMessageToContacts,
    mergeContactsOnRefresh,
} from '../../utils/whatsappContactList';
import { splitPhoneDigits } from '../../constants/countryCodes';
import fetchAstrologerUsers from './utils/fetchAstrologerUsers';
import {
    normalizePrmotoContact,
    mapContactToSelectedClient,
    getContactAssignmentKeys,
    findContactByPhoneOrId,
} from './utils/contactHelpers';
import {
    PLATFORM_TABS,
    CONTACTS_SIDEBAR_WIDTH,
    NOT_IN_ANY_CAMPAIGN_FILTER,
    NOT_IN_ANY_CAMPAIGN_PAGE_SIZE,
} from './constants';
import { CLIENT_CHAT_PATH, buildClientChatUrl } from './routes';
import TabLoader from './components/TabLoader';
import AddCustomerModal from './modals/AddCustomerModal';
import RequestReviewModal from './modals/RequestReviewModal';
import DeployTemplateModal from './modals/DeployTemplateModal';

const CustomersTab = lazy(() => import('./tabs/CustomersTab'));
const BookingsTab = lazy(() => import('./tabs/BookingsTab'));
const DelegationTab = lazy(() => import('./tabs/DelegationTab'));

const ClientChatPage = () => {
    const { t } = useLanguage();
    const popup = useFeedbackPopup();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [bookingsData, setBookingsData] = useState(null);
    const [usersData, setUsersData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchByTab, setSearchByTab] = useState({
        customers: '',
        bookings: '',
        delegation: '',
    });
    const [assignmentFilter, setAssignmentFilter] = useState('all');
    const [inboxFilter, setInboxFilter] = useState('all');
    const [bookingStatusFilter, setBookingStatusFilter] = useState('all');
    const [activePlatform, setActivePlatform] = useState('whatsapp');

    const [selectedClient, setSelectedClient] = useState(null);
    const [showInfo, setShowInfo] = useState(false);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [teamMembers, setTeamMembers] = useState([]);
    const [isRequestReviewOpen, setIsRequestReviewOpen] = useState(false);
    const [isDeployTemplateOpen, setIsDeployTemplateOpen] = useState(false);
    const [assignments, setAssignments] = useState({});
    const [isAssigningContact, setIsAssigningContact] = useState(false);
    const [contacts, setContacts] = useState([]);
    const [contactsLoading, setContactsLoading] = useState(false);
    const [contactsError, setContactsError] = useState(null);
    const [audienceGroups, setAudienceGroups] = useState([]);
    const [audienceGroupsLoading, setAudienceGroupsLoading] = useState(false);
    const [audienceGroupsError, setAudienceGroupsError] = useState(null);
    const [selectedAudienceGroupId, setSelectedAudienceGroupId] = useState(null);
    const [groupMembers, setGroupMembers] = useState([]);
    const [groupMembersLoading, setGroupMembersLoading] = useState(false);
    const [campaigns, setCampaigns] = useState([]);
    const [campaignsLoading, setCampaignsLoading] = useState(false);
    const [campaignsError, setCampaignsError] = useState(null);
    const [selectedCampaignId, setSelectedCampaignId] = useState(null);
    const [campaignMembers, setCampaignMembers] = useState([]);
    const [campaignMembersLoading, setCampaignMembersLoading] = useState(false);
    const [allTabCampaignId, setAllTabCampaignId] = useState('');
    const [allTabCampaignStatus, setAllTabCampaignStatus] = useState('');
    const [allTabCampaignMembers, setAllTabCampaignMembers] = useState([]);
    const [allTabCampaignMembersLoading, setAllTabCampaignMembersLoading] = useState(false);
    const [allTabNotInAnyPageIndex, setAllTabNotInAnyPageIndex] = useState(1);
    const [hasMoreAllTabNotInAny, setHasMoreAllTabNotInAny] = useState(false);
    const [showCreateGroupWizard, setShowCreateGroupWizard] = useState(false);
    const [groupCreating, setGroupCreating] = useState(false);
    const [wizardContacts, setWizardContacts] = useState([]);
    const [wizardContactsLoading, setWizardContactsLoading] = useState(false);
    const [wizardSelectedCampaignId, setWizardSelectedCampaignId] = useState('');
    const [wizardCampaignContacts, setWizardCampaignContacts] = useState([]);
    const [wizardCampaignContactsLoading, setWizardCampaignContactsLoading] = useState(false);
    const [wizardCampaignsLoading, setWizardCampaignsLoading] = useState(false);
    const [contactPageIndex, setContactPageIndex] = useState(1);
    const [hasMoreContacts, setHasMoreContacts] = useState(true);
    const contactsContainerRef = useRef(null);
    const loadContactsRef = useRef(() => {});
    const chatSocketRefreshRef = useRef(() => {});
    const chatStatusUpdateRef = useRef(() => {});
    const sendCustomMessageRef = useRef(null);
    const notInAnyFetchGenRef = useRef(0);
    const [chatSessionInactive, setChatSessionInactive] = useState(false);
    const contactsRef = useRef([]);
    const selectedClientRef = useRef(null);
    const [phoneNumberId, setPhoneNumberId] = useState(null);
    contactsRef.current = contacts;
    selectedClientRef.current = selectedClient;
    const validTabs = ['customers', 'bookings', 'delegation'];
    const requestedTab = searchParams.get('tab');
    const activeTab = validTabs.includes(requestedTab) ? requestedTab : 'customers';
    const pendingContactPhone = searchParams.get('contact');
    const pendingContactId = searchParams.get('contactId');
    const pendingContactName = searchParams.get('name');
    const handledDeepLinkRef = useRef(null);
    const activeTabLabel = activeTab === 'customers'
        ? t('booking.customerChatsTitle')
        : activeTab === 'bookings'
            ? t('booking.bookingsTitle')
            : t('booking.delegationsTitle');
    const ActiveTabIcon = activeTab === 'customers' ? Users : activeTab === 'bookings' ? CalendarIcon : User;
    const activeTabCaption = activeTab === 'customers'
        ? t('booking.customerChatsSubtitle')
        : activeTab === 'bookings'
            ? t('booking.bookingsSubtitle')
            : t('booking.delegationsSubtitle');
    const currentSearchQuery = searchByTab[activeTab] || '';
    const searchPlaceholder = activeTab === 'customers'
        ? t('booking.searchCustomersPlaceholder')
        : activeTab === 'bookings'
            ? t('booking.searchBookingsPlaceholder')
            : t('booking.searchDelegationsPlaceholder');

    useEffect(() => {
        if (requestedTab === 'customers') {
            navigate(CLIENT_CHAT_PATH, { replace: true });
        }
    }, [requestedTab, navigate]);

    useEffect(() => {
        const handler = () => setIsRequestReviewOpen(true);
        window.addEventListener('OPEN_REQUEST_REVIEW', handler);
        return () => window.removeEventListener('OPEN_REQUEST_REVIEW', handler);
    }, []);

    useEffect(() => {
        const fetchPhoneNumberId = async () => {
            try {
                const res = await marketingService.getWhatsappNumbers();
                const numbers = res?.response || res?.data || [];
                const list = Array.isArray(numbers) ? numbers : [];
                if (list.length > 0 && list[0].phone_no_id) {
                    setPhoneNumberId(String(list[0].phone_no_id));
                }
            } catch (err) {
                console.error('[ClientChat] Failed to fetch WhatsApp number for WebSocket', err);
            }
        };
        fetchPhoneNumberId();
    }, []);

    useEffect(() => {
        const fetchTeam = async () => {
            try {
                const business = JSON.parse(getAuthItem('business') || '{}');
                const tenantId = business.id || 1;
                const response = await tenantService.getTenantUsers(tenantId);
                if (response?.data) {
                    setTeamMembers(response.data.map(u => ({ id: u.id, name: u.full_name, avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.id}` })));
                }
            } catch (err) { console.error("Team fetch failed", err); }
        };
        fetchTeam();
    }, []);

    const setAssignmentForContact = useCallback((contact, agent) => {
        const keys = getContactAssignmentKeys(contact);
        if (!keys.length) return;
        setAssignments((prev) => {
            const next = { ...prev };
            keys.forEach((key) => {
                next[key] = agent;
            });
            return next;
        });
    }, []);

    const refreshAssignmentsFromApi = useCallback(async () => {
        if (!teamMembers.length || !contacts.length) return;
        try {
            const phoneToContact = new Map();
            contacts.forEach((c) => {
                getContactAssignmentKeys(c).forEach((key) => {
                    if (!phoneToContact.has(key)) phoneToContact.set(key, c);
                });
            });

            const next = {};
            await Promise.all(
                teamMembers.map(async (member) => {
                    const res = await userAssignmentService.getAssignedClients(member.id);
                    if (res == null) return;
                    const list = userAssignmentService.extractAssignedClientList(res);
                    for (const row of list) {
                        const num = userAssignmentService.normalizeClientNumberValue(
                            row.clientNumber ?? row.client_number ?? row.mobile ?? row.mobile_no ?? row.phone,
                        );
                        if (!num) continue;
                        const contact =
                            phoneToContact.get(num) ??
                            phoneToContact.get(num.slice(-10));
                        if (!contact) continue;
                        getContactAssignmentKeys(contact).forEach((key) => {
                            next[key] = member;
                        });
                    }
                }),
            );
            setAssignments(next);
        } catch (err) {
            console.error('[ClientChat] refresh assignments', err);
        }
    }, [teamMembers, contacts]);

    useEffect(() => {
        refreshAssignmentsFromApi();
    }, [refreshAssignmentsFromApi]);

    const handleAssignAgent = async (activeChat, agent) => {
        if (!activeChat || !agent?.id) return;

        const contactRecord = contacts.find(
            (c) => String(c.id) === String(activeChat.id) || c.mobile === activeChat.mobile,
        ) || {
            id: activeChat.id,
            mobile: activeChat.mobile,
            contact_number: activeChat.contact_number ?? activeChat.mobile,
            country_code: activeChat.country_code,
            name: activeChat.name,
        };

        const clientNumber = userAssignmentService.clientNumberFromContact(contactRecord);
        if (!clientNumber) {
            popup.error(t('clientChat.assignNeedPhone'));
            return;
        }

        const clientName = (activeChat.name || t('clientChat.clientFallback')).trim() || t('clientChat.clientFallback');

        setIsAssigningContact(true);
        try {
            const res = await userAssignmentService.assignClients(agent.id, [
                { clientNumber, clientName },
            ]);
            if (res == null) return;

            if (!userAssignmentService.isAssignClientsSuccess(res)) {
                const msg = res.responseMessage || res.message || res.error || t('clientChat.assignFailed');
                popup.error(typeof msg === 'string' ? msg : t('clientChat.assignFailed'));
                return;
            }

            setAssignmentForContact(contactRecord, agent);
            setContacts((prev) =>
                prev.map((c) => {
                    const keys = getContactAssignmentKeys(c);
                    const matchKeys = getContactAssignmentKeys(contactRecord);
                    if (!keys.some((k) => matchKeys.includes(k))) return c;
                    return { ...c, assigned_user: agent.name };
                }),
            );
            popup.success(t('clientChat.assignedTo').replace('{name}', agent.name.split(' ')[0]));
            await refreshAssignmentsFromApi();
        } catch (err) {
            console.error('[ClientChat] assign-clients', err);
            popup.error(err?.message || t('clientChat.assignRequestFailed'));
        } finally {
            setIsAssigningContact(false);
        }
    };

    useEffect(() => {
        const load = async () => {
            try {
                setLoading(true);
                const bookingsRes = await bookingService.fetchAppointments();
                if (bookingsRes.status === 0) setBookingsData(bookingsRes.data);
            } catch (err) {
                setError(t('clientChat.systemSyncFailed'));
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    useEffect(() => {
        const loadUsers = async () => {
            try {
                const usersRes = await fetchAstrologerUsers(167);
                if (usersRes.status === 0) setUsersData(usersRes.data);
            } catch (err) {
                console.error('Astrologer users fetch failed', err);
            }
        };
        loadUsers();
    }, []);

    const loadContacts = async (page = 1) => {
        const CONTACTS_PAGE_SIZE = 50;
        try {
            if (page === 1) setContactsLoading(true);
            setContactsError(null);
            const data = await chatService.fetchContacts(page, CONTACTS_PAGE_SIZE);
            const success =
                data?.responseCode === '00' ||
                data?.success === true ||
                Array.isArray(data?.data);
            if (!success) {
                setContactsError(data?.responseMessage || t('clientChat.loadContactsFailedShort'));
                if (page === 1) setContacts([]);
                setHasMoreContacts(false);
                return;
            }
            const raw = Array.isArray(data?.data)
                ? data.data
                : Array.isArray(data?.contacts)
                    ? data.contacts
                    : [];
            const normalized = raw.map(normalizePrmotoContact).filter((c) => c.id != null);
            setContacts((prev) => (
                page === 1
                    ? mergeContactsOnRefresh(prev, normalized)
                    : [...prev, ...normalized]
            ));
            setHasMoreContacts(normalized.length >= CONTACTS_PAGE_SIZE);
            setContactPageIndex(page);
        } catch (err) {
            console.error('Contacts fetch failed', err);
            setContactsError(t('clientChat.loadContactsFailed'));
            if (page === 1) setContacts([]);
            setHasMoreContacts(false);
        } finally {
            setContactsLoading(false);
        }
    };

    loadContactsRef.current = loadContacts;

    useEffect(() => {
        if (activeTab !== 'customers' || activePlatform !== 'whatsapp') return undefined;
        return unlockMessageNotificationSound();
    }, [activeTab, activePlatform]);

    usePrmotoWebSocket({
        phoneNumberId,
        enabled: activeTab === 'customers' && activePlatform === 'whatsapp' && Boolean(phoneNumberId),
        onMessage: (data) => {
            if (isMessageStatusWebSocketEvent(data)) {
                chatStatusUpdateRef.current(data);
                return;
            }
            
            // setContacts((prev) => applyIncomingMessageToContacts(prev, data, {
            //     activeContact: selectedClientRef.current,
            // }));

            const notification = resolveIncomingMessageNotification(data, {
                activeContact: selectedClientRef.current,
                contacts: contactsRef.current,
            });
            if (notification) {
                playNewMessageNotificationSound();
                popup.info(notification.message);
            }
            loadContactsRef.current(1);
            chatSocketRefreshRef.current();
        },
    });

    useEffect(() => {
        loadContacts(1);
    }, []);

    const loadAudienceGroups = useCallback(async () => {
        try {
            setAudienceGroupsLoading(true);
            setAudienceGroupsError(null);
            const res = await marketingService.getContactAudienceGroups({
                pageIndex: 1,
                recordPerPage: 1000,
                status: 'Y',
            });
            const rows = extractContactApiRows(res);
            setAudienceGroups(Array.isArray(rows) ? rows.filter(isActiveAudienceGroup) : []);
        } catch (err) {
            console.error('[ClientChat] audience groups fetch failed', err);
            setAudienceGroups([]);
            setAudienceGroupsError(t('clientChat.loadGroupsFailed'));
        } finally {
            setAudienceGroupsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (inboxFilter !== 'groups') {
            setSelectedAudienceGroupId(null);
            setGroupMembers([]);
            return;
        }
        loadAudienceGroups();
    }, [inboxFilter, loadAudienceGroups]);

    useEffect(() => {
        if (inboxFilter !== 'groups' || !selectedAudienceGroupId) {
            setGroupMembers([]);
            return undefined;
        }

        let cancelled = false;
        (async () => {
            try {
                setGroupMembersLoading(true);
                const res = await marketingService.getContactAudienceGroupContacts({
                    groupId: selectedAudienceGroupId,
                    pageIndex: 1,
                    recordPerPage: 500,
                });
                if (cancelled) return;
                if (!isContactApiSuccess(res)) {
                    setGroupMembers([]);
                    return;
                }
                const rows = extractContactApiRows(res);
                const normalized = (Array.isArray(rows) ? rows : [])
                    .map(normalizePrmotoContact)
                    .filter((c) => c.id != null);
                setGroupMembers(normalized);
            } catch (err) {
                console.error('[ClientChat] group members fetch failed', err);
                if (!cancelled) setGroupMembers([]);
            } finally {
                if (!cancelled) setGroupMembersLoading(false);
            }
        })();

        return () => { cancelled = true; };
    }, [inboxFilter, selectedAudienceGroupId]);

    const loadCampaigns = useCallback(async () => {
        try {
            setCampaignsLoading(true);
            setCampaignsError(null);
            const res = await marketingService.getCampaigns();
            const list = parseCampaignsApiList(res);
            setCampaigns(sortCampaignsByDateDesc(list));
        } catch (err) {
            console.error('[ClientChat] campaigns fetch failed', err);
            setCampaigns([]);
            setCampaignsError(t('clientChat.loadCampaignsFailed'));
        } finally {
            setCampaignsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (inboxFilter !== 'campaigns') {
            setSelectedCampaignId(null);
            setCampaignMembers([]);
        }
        if (inboxFilter !== 'all') {
            setAllTabCampaignId('');
            setAllTabCampaignStatus('');
            setAllTabCampaignMembers([]);
        }
        if (inboxFilter === 'campaigns' || inboxFilter === 'all') {
            loadCampaigns();
        }
    }, [inboxFilter, loadCampaigns]);

    useEffect(() => {
        if (inboxFilter !== 'campaigns' || !selectedCampaignId) {
            setCampaignMembers([]);
            return undefined;
        }

        let cancelled = false;
        (async () => {
            try {
                setCampaignMembersLoading(true);
                const res = await marketingService.getCampaignContacts(selectedCampaignId, 1, 500);
                if (cancelled) return;
                const rows = extractCampaignContactRows(res);
                const mapped = mapCampaignRowsToInboxContacts(rows, contactsRef.current);
                setCampaignMembers(mapped);
            } catch (err) {
                console.error('[ClientChat] campaign contacts fetch failed', err);
                if (!cancelled) setCampaignMembers([]);
            } finally {
                if (!cancelled) setCampaignMembersLoading(false);
            }
        })();

        return () => { cancelled = true; };
    }, [inboxFilter, selectedCampaignId, contacts]);

    const loadNotInAnyCampaignContacts = useCallback(async (page = 1, { append = false } = {}) => {
        if (campaignsLoading) {
            setAllTabCampaignMembersLoading(true);
            return;
        }
        if (campaignsError) {
            setAllTabCampaignMembers([]);
            setHasMoreAllTabNotInAny(false);
            setAllTabCampaignMembersLoading(false);
            return;
        }

        const fetchGen = ++notInAnyFetchGenRef.current;
        const isCurrent = () => fetchGen === notInAnyFetchGenRef.current;

        try {
            setAllTabCampaignMembersLoading(true);
            const excludeCampaignIds = collectCampaignNumericIds(campaigns);
            const filters = excludeCampaignIds.length > 0
                ? { excludeCampaignIds }
                : null;
            const res = await marketingService.getContactsV2(
                page,
                NOT_IN_ANY_CAMPAIGN_PAGE_SIZE,
                filters,
            );
            if (!isCurrent()) return;
            if (res?.responseCode && res.responseCode !== '00') {
                if (!append) setAllTabCampaignMembers([]);
                setHasMoreAllTabNotInAny(false);
                return;
            }
            const rows = extractContactApiRows(res);
            const mapped = mapContactApiRowsToInboxContacts(rows, contactsRef.current);
            if (!isCurrent()) return;
            setAllTabCampaignMembers((prev) => {
                if (!append) return mapped;
                const seen = new Set(prev.map((c) => String(c.id)));
                return [...prev, ...mapped.filter((c) => !seen.has(String(c.id)))];
            });
            const totalPages = Number(res?.metadata?.pagination?.totalPages);
            const hasMore = Number.isFinite(totalPages) && totalPages > 0
                ? page < totalPages
                : mapped.length >= NOT_IN_ANY_CAMPAIGN_PAGE_SIZE;
            setHasMoreAllTabNotInAny(hasMore);
            setAllTabNotInAnyPageIndex(page);
        } catch (err) {
            if (!isCurrent()) return;
            console.error('[ClientChat] not-in-any campaign contacts fetch failed', err);
            if (!append) setAllTabCampaignMembers([]);
            setHasMoreAllTabNotInAny(false);
        } finally {
            if (isCurrent()) setAllTabCampaignMembersLoading(false);
        }
    }, [campaigns, campaignsLoading, campaignsError]);

    // Specific campaign on All tab (unchanged path).
    useEffect(() => {
        if (
            inboxFilter !== 'all'
            || !allTabCampaignId
            || allTabCampaignId === NOT_IN_ANY_CAMPAIGN_FILTER
        ) {
            if (inboxFilter !== 'all' || !allTabCampaignId) {
                notInAnyFetchGenRef.current += 1;
                setAllTabCampaignMembers([]);
                setAllTabNotInAnyPageIndex(1);
                setHasMoreAllTabNotInAny(false);
            }
            return undefined;
        }

        // Invalidate any in-flight not-in-any request when switching to a specific campaign.
        notInAnyFetchGenRef.current += 1;

        let cancelled = false;
        (async () => {
            try {
                setAllTabCampaignMembersLoading(true);
                const res = await marketingService.getCampaignContacts(allTabCampaignId, 1, 500);
                if (cancelled) return;
                const rows = extractCampaignContactRows(res);
                const mapped = mapCampaignRowsToInboxContacts(rows, contactsRef.current);
                setAllTabCampaignMembers(mapped);
            } catch (err) {
                console.error('[ClientChat] all-tab campaign contacts fetch failed', err);
                if (!cancelled) setAllTabCampaignMembers([]);
            } finally {
                if (!cancelled) setAllTabCampaignMembersLoading(false);
            }
        })();

        return () => { cancelled = true; };
    }, [inboxFilter, allTabCampaignId, contacts]);

    // Not-part-of-any-campaign: page 1 on select; further pages via scroll.
    useEffect(() => {
        if (inboxFilter !== 'all' || allTabCampaignId !== NOT_IN_ANY_CAMPAIGN_FILTER) {
            return undefined;
        }
        setAllTabNotInAnyPageIndex(1);
        setHasMoreAllTabNotInAny(false);
        setAllTabCampaignMembers([]);
        loadNotInAnyCampaignContacts(1, { append: false });
        return () => {
            notInAnyFetchGenRef.current += 1;
        };
    }, [inboxFilter, allTabCampaignId, loadNotInAnyCampaignContacts]);

    const handleAllTabCampaignChange = useCallback((campaignId) => {
        notInAnyFetchGenRef.current += 1;
        setAllTabCampaignId(campaignId ? String(campaignId) : '');
        setAllTabCampaignStatus('');
        setAllTabCampaignMembers([]);
        setAllTabNotInAnyPageIndex(1);
        setHasMoreAllTabNotInAny(false);
        setSelectedClient(null);
    }, []);

    const handleAllTabCampaignStatusChange = useCallback((status) => {
        setAllTabCampaignStatus(status ? String(status).toLowerCase() : '');
    }, []);

    const handleSelectCampaign = useCallback((campaign) => {
        const campaignId = getCampaignIdValue(campaign);
        if (!campaignId) return;
        setSelectedCampaignId(campaignId);
        setSelectedClient(null);
    }, []);

    const handleBackToCampaigns = useCallback(() => {
        setSelectedCampaignId(null);
        setSelectedClient(null);
        setCampaignMembers([]);
    }, []);

    const handleSelectAudienceGroup = useCallback((group) => {
        const groupId = group?.id ?? group?.groupId;
        if (groupId == null) return;
        setSelectedAudienceGroupId(groupId);
        setSelectedClient(null);
    }, []);

    const handleBackToAudienceGroups = useCallback(() => {
        setSelectedAudienceGroupId(null);
        setSelectedClient(null);
        setGroupMembers([]);
    }, []);

    const loadWizardContacts = useCallback(async () => {
        try {
            const res = await marketingService.getContacts(1, 500).catch(() => null);
            const raw = res?.data || res?.response?.data || res?.response || [];
            setWizardContacts(Array.isArray(raw) ? raw.map(normalizeContact) : []);
        } catch {
            setWizardContacts([]);
        }
    }, []);

    const resetWizardCampaignState = useCallback(() => {
        setWizardSelectedCampaignId('');
        setWizardCampaignContacts([]);
        setWizardCampaignContactsLoading(false);
    }, []);

    const openCreateGroupWizard = useCallback(async () => {
        setShowCreateGroupWizard(true);
        resetWizardCampaignState();

        const tasks = [];
        if (wizardContacts.length === 0) {
            setWizardContactsLoading(true);
            tasks.push(
                loadWizardContacts().finally(() => setWizardContactsLoading(false)),
            );
        }
        if (campaigns.length === 0) {
            setWizardCampaignsLoading(true);
            tasks.push(
                loadCampaigns().finally(() => setWizardCampaignsLoading(false)),
            );
        }
        await Promise.all(tasks);
    }, [
        wizardContacts.length,
        campaigns.length,
        loadWizardContacts,
        loadCampaigns,
        resetWizardCampaignState,
    ]);

    const handleWizardCampaignChange = useCallback((campaignId) => {
        setWizardSelectedCampaignId(campaignId ? String(campaignId) : '');
    }, []);

    useEffect(() => {
        if (!showCreateGroupWizard || !wizardSelectedCampaignId) {
            setWizardCampaignContacts([]);
            return undefined;
        }

        let cancelled = false;
        (async () => {
            try {
                setWizardCampaignContactsLoading(true);
                const res = await marketingService.getCampaignContacts(
                    wizardSelectedCampaignId,
                    1,
                    500,
                );
                if (cancelled) return;
                const rows = extractCampaignContactRows(res);
                const pool = wizardContacts.length > 0 ? wizardContacts : contacts;
                setWizardCampaignContacts(enrichCampaignContacts(rows, pool));
            } catch (err) {
                console.error('[ClientChat] wizard campaign contacts fetch failed', err);
                if (!cancelled) setWizardCampaignContacts([]);
            } finally {
                if (!cancelled) setWizardCampaignContactsLoading(false);
            }
        })();

        return () => { cancelled = true; };
    }, [showCreateGroupWizard, wizardSelectedCampaignId, wizardContacts, contacts]);

    const handleCreateAudienceGroup = useCallback(async ({ groupName, description, memberIds }) => {
        const name = groupName?.trim();
        if (!name) {
            popup.error(t('clientChat.groupNameRequired'));
            return;
        }
        if (!memberIds?.length) {
            popup.error(t('clientChat.selectAtLeastOneContact'));
            return;
        }
        const nameLower = name.toLowerCase();
        if (audienceGroups.some((g) => getAudienceGroupName(g).trim().toLowerCase() === nameLower)) {
            popup.warning(t('clientChat.groupAlreadyExists').replace('{name}', name));
            return;
        }
        try {
            setGroupCreating(true);
            const res = await marketingService.createContactAudienceGroup({
                groupName: name,
                description: description?.trim() || '',
                members: memberIds.map((contactId) => ({ contactId })),
            });
            if (isContactApiSuccess(res)) {
                popup.success(t('clientChat.groupCreated'));
                setShowCreateGroupWizard(false);
                resetWizardCampaignState();
                await loadAudienceGroups();
            } else {
                popup.error(res?.responseMessage || t('clientChat.groupCreateFailed'));
            }
        } catch {
            popup.error(t('clientChat.groupCreateFailed'));
        } finally {
            setGroupCreating(false);
        }
    }, [audienceGroups, loadAudienceGroups, resetWizardCampaignState, popup, t]);

    const selectedAudienceGroupName = useMemo(() => {
        if (!selectedAudienceGroupId) return '';
        const group = audienceGroups.find(
            (g) => String(g?.id ?? g?.groupId) === String(selectedAudienceGroupId),
        );
        return group ? getAudienceGroupName(group) : '';
    }, [audienceGroups, selectedAudienceGroupId]);

    const selectedCampaignName = useMemo(() => {
        if (!selectedCampaignId) return '';
        const campaign = campaigns.find(
            (c) => String(getCampaignIdValue(c)) === String(selectedCampaignId),
        );
        return campaign ? getCampaignDisplayName(campaign) : '';
    }, [campaigns, selectedCampaignId]);

    const filteredCampaigns = useMemo(() => {
        const q = currentSearchQuery.trim().toLowerCase();
        if (!q) return campaigns;
        return campaigns.filter((c) =>
            getCampaignDisplayName(c).toLowerCase().includes(q),
        );
    }, [campaigns, currentSearchQuery]);

    useEffect(() => {
        if (activeTab !== 'customers') return;
        if (!pendingContactPhone && !pendingContactId) return;

        const openKey = `${pendingContactId || ''}|${pendingContactPhone || ''}`;
        if (handledDeepLinkRef.current === openKey) return;
        if (contactsLoading && contacts.length === 0) return;

        const matchedContact = findContactByPhoneOrId(contacts, {
            contactId: pendingContactId,
            phone: pendingContactPhone,
        });

        if (matchedContact) {
            setContacts((prev) =>
                prev.map((c) => (c.id === matchedContact.id ? { ...c, unread_count: 0 } : c)),
            );
            setSelectedClient(mapContactToSelectedClient(matchedContact));
        } else {
            const { countryCode, localNumber } = splitPhoneDigits(pendingContactPhone);
            const syntheticContact = normalizePrmotoContact({
                id: pendingContactId || pendingContactPhone,
                contact_id: pendingContactId,
                contact_number: localNumber || pendingContactPhone,
                country_code: countryCode,
                contact_name: pendingContactName,
                name: pendingContactName,
            });
            setSelectedClient(mapContactToSelectedClient(syntheticContact));
        }

        handledDeepLinkRef.current = openKey;
        navigate(CLIENT_CHAT_PATH, { replace: true });
    }, [
        activeTab,
        contacts,
        contactsLoading,
        navigate,
        pendingContactId,
        pendingContactName,
        pendingContactPhone,
    ]);

    const handleSelectContact = (contact) => {
        setContacts((prev) =>
            prev.map((c) => (c.id === contact.id ? { ...c, unread_count: 0 } : c)),
        );
        setSelectedClient(mapContactToSelectedClient(contact));
    };

    const handleContactScroll = (e) => {
        const { scrollTop, scrollHeight, clientHeight } = e.target;
        if (scrollHeight - scrollTop > clientHeight + 80) return;

        // Not-in-any filter uses v2 getContacts pages — do not page the inbox list.
        if (inboxFilter === 'all' && allTabCampaignId === NOT_IN_ANY_CAMPAIGN_FILTER) {
            if (!allTabCampaignMembersLoading && hasMoreAllTabNotInAny) {
                loadNotInAnyCampaignContacts(allTabNotInAnyPageIndex + 1, { append: true });
            }
            return;
        }

        if (!contactsLoading && hasMoreContacts) {
            loadContacts(contactPageIndex + 1);
        }
    };

    const webBookings = useMemo(() => bookingsData?.bookings?.web_consultation_bookings || [], [bookingsData]);
    const users = useMemo(() => usersData?.users || [], [usersData]);

    const filteredUsers = useMemo(() =>
        users.filter(u => {
            const matchesSearch = u.name.toLowerCase().includes(currentSearchQuery.toLowerCase()) ||
                u.email.toLowerCase().includes(currentSearchQuery.toLowerCase()) ||
                u.mobile_no.includes(currentSearchQuery);
            
            const isAssigned = !!assignments[u.user_id || u.mobile_no];
            const matchesFilter = assignmentFilter === 'all' || 
                (assignmentFilter === 'assigned' && isAssigned) || 
                (assignmentFilter === 'unassigned' && !isAssigned);
            
            return matchesSearch && matchesFilter;
        }), [users, currentSearchQuery, assignmentFilter, assignments]);

    const filteredAudienceGroups = useMemo(() => {
        const q = currentSearchQuery.trim().toLowerCase();
        if (!q) return audienceGroups;
        return audienceGroups.filter((g) =>
            getAudienceGroupName(g).toLowerCase().includes(q),
        );
    }, [audienceGroups, currentSearchQuery]);

    const chatContactPool = useMemo(() => {
        if (inboxFilter === 'groups' && selectedAudienceGroupId && groupMembers.length > 0) {
            return groupMembers;
        }
        if (inboxFilter === 'campaigns' && selectedCampaignId && campaignMembers.length > 0) {
            return campaignMembers;
        }
        if (inboxFilter === 'all' && allTabCampaignId && allTabCampaignMembers.length > 0) {
            return allTabCampaignMembers;
        }
        return contacts;
    }, [
        inboxFilter,
        selectedAudienceGroupId,
        groupMembers,
        selectedCampaignId,
        campaignMembers,
        allTabCampaignId,
        allTabCampaignMembers,
        contacts,
    ]);

    const allTabCampaignStatusCounts = useMemo(
        () => buildCampaignDeliveryStatusCounts(allTabCampaignMembers),
        [allTabCampaignMembers],
    );

    const filteredContacts = useMemo(() => {
        const q = currentSearchQuery.trim().toLowerCase();
        const statusFilter = allTabCampaignStatus.trim().toLowerCase();
        const source =
            inboxFilter === 'groups' && selectedAudienceGroupId
                ? groupMembers
                : inboxFilter === 'campaigns' && selectedCampaignId
                    ? campaignMembers
                    : inboxFilter === 'all' && allTabCampaignId
                        ? allTabCampaignMembers
                        : contacts;

        return source.filter((c) => {
            const matchesSearch =
                !q ||
                c.name.toLowerCase().includes(q) ||
                (c.email || '').toLowerCase().includes(q) ||
                c.mobile.includes(currentSearchQuery.trim());
            if (
                inboxFilter === 'groups'
                || (inboxFilter === 'campaigns' && selectedCampaignId)
                || (inboxFilter === 'all' && allTabCampaignId)
            ) {
                if (
                    inboxFilter === 'all'
                    && allTabCampaignId
                    && allTabCampaignId !== NOT_IN_ANY_CAMPAIGN_FILTER
                    && statusFilter
                ) {
                    const campaignStatus = String(c.campaign_status ?? '').trim().toLowerCase();
                    return matchesSearch && campaignStatus === statusFilter;
                }
                return matchesSearch;
            }
            const matchesInbox = matchesInboxFilter(c, inboxFilter, { assignments });
            return matchesSearch && matchesInbox;
        });
    }, [
        contacts,
        groupMembers,
        campaignMembers,
        allTabCampaignMembers,
        currentSearchQuery,
        inboxFilter,
        selectedAudienceGroupId,
        selectedCampaignId,
        allTabCampaignId,
        allTabCampaignStatus,
        assignments,
    ]);

    const inboxFilterCounts = useMemo(
        () => ({
            ...buildInboxFilterCounts(contacts, assignments),
            groups: audienceGroups.length,
            campaigns: campaigns.length,
        }),
        [contacts, assignments, audienceGroups.length, campaigns.length],
    );

    const inboxEmptyMessage = useMemo(() => {
        if (inboxFilter === 'groups') {
            if (selectedAudienceGroupId) return t('clientChat.emptyNoGroupMembers');
            return t('clientChat.emptyNoGroups');
        }
        if (inboxFilter === 'campaigns') {
            if (selectedCampaignId) return t('clientChat.emptyNoCampaignContacts');
            return t('clientChat.emptyNoCampaigns');
        }
        if (inboxFilter === 'all' && allTabCampaignId === NOT_IN_ANY_CAMPAIGN_FILTER) {
            if (campaignsError) return t('clientChat.loadCampaignsFailed');
            return t('clientChat.emptyNoUncampaignedContacts');
        }
        if (inboxFilter === 'all' && allTabCampaignId) return t('clientChat.emptyNoCampaignContacts');
        if (inboxFilter === 'unread') return t('clientChat.emptyNoUnread');
        if (inboxFilter === 'assigned') return t('clientChat.emptyNoAssigned');
        return t('clientChat.emptyNoClients');
    }, [inboxFilter, selectedAudienceGroupId, selectedCampaignId, allTabCampaignId, campaignsError, t]);

    const filteredBookings = useMemo(() =>
        webBookings.filter((b) => {
            const matchesSearch =
                b.name?.toLowerCase().includes(currentSearchQuery.toLowerCase()) ||
                b.service_name?.toLowerCase().includes(currentSearchQuery.toLowerCase());

            if (!matchesSearch) return false;

            if (bookingStatusFilter === 'all') return true;
            if (bookingStatusFilter === 'pending') return b.is_completed === 'pending' && !(b.paid_status === null && !b.donation);
            if (bookingStatusFilter === 'completed') return b.is_completed === 'completed';
            if (bookingStatusFilter === 'incomplete') return b.paid_status === null && !b.donation;
            return true;
        }), [webBookings, currentSearchQuery, bookingStatusFilter]);

    const handleMarkComplete = async (booking) => {
        try {
            const res = await bookingService.updateBookingStatus({ order_id: booking.topup_order_id, user_id: booking.user_id, service_type: 'consultancy', service_id: booking.service_id, astrologer_id: 167, status: 'done', mode: 'online', duration: 90 });
            if (res.status === 0) popup.success(t('clientChat.bookingMarkedCompleted'));
        } catch { popup.error(t('clientChat.systemUpdateFailed')); }
    };

    const stats = useMemo(() => {
        const totalRevenue = webBookings.reduce((s, b) => (b.paid_status === null && !b.donation) ? s : s + (parseFloat(b.price) || 0), 0);
        return [
            { label: t('clientChat.totalClients'), value: contacts.length > 0 ? contacts.length : (usersData?.total_users ?? '—'), icon: Users,        accent: 'blue'   },
            { label: t('booking.activeBookings'),  value: webBookings.filter(b => b.is_completed === 'pending').length,     icon: CalendarIcon,  accent: 'brand'  },
            { label: t('booking.completedSessions'), value: webBookings.filter(b => b.is_completed === 'completed').length,   icon: CheckCircle2,  accent: 'brand'  },
            { label: t('booking.totalRevenue'),    value: `₹${totalRevenue.toLocaleString()}`,                              icon: Banknote,      accent: 'amber'  },
        ];
    }, [usersData, webBookings, contacts.length, t]);

    const isCustomersTab = activeTab === 'customers';
    const pageFillRef = useFillAvailableHeight();

    const customersChannelSwitcher = useMemo(
        () => (
            <ChannelSwitcher
                variant="header"
                platformTabs={PLATFORM_TABS}
                activePlatform={activePlatform}
                onPlatformChange={setActivePlatform}
                assignmentFilter={assignmentFilter}
                onAssignmentFilterChange={setAssignmentFilter}
            />
        ),
        [activePlatform, assignmentFilter],
    );

    return (
        <PageWrapper
            title={activeTabLabel}
            subtitle={activeTabCaption}
            icon={ActiveTabIcon}
            searchQuery={isCustomersTab ? undefined : currentSearchQuery}
            onSearchChange={
                isCustomersTab
                    ? undefined
                    : (v) => setSearchByTab((prev) => ({ ...prev, [activeTab]: v }))
            }
            searchPlaceholder={searchPlaceholder}
            contentClass=""
            headerAfterTitle={isCustomersTab ? customersChannelSwitcher : undefined}
            headerSplitWidth={isCustomersTab ? CONTACTS_SIDEBAR_WIDTH : undefined}
        >
            <div className="cc-page" ref={pageFillRef}>
                <div className="cc-page__body">
                {loading && activeTab === 'bookings' ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-white/60 backdrop-blur-sm z-50">
                        <Loader2 className="animate-spin text-[#1d4ed8]" size={32} />
                        <p className="text-[11px] font-medium text-[#667781] animate-pulse">{t('clientChat.syncingData')}</p>
                    </div>
                ) : activeTab === 'customers' ? (
                    <Suspense fallback={<TabLoader />}>
                        <CustomersTab
                            currentSearchQuery={currentSearchQuery}
                            searchPlaceholder={searchPlaceholder}
                            setSearchByTab={setSearchByTab}
                            inboxFilter={inboxFilter}
                            setInboxFilter={setInboxFilter}
                            inboxFilterCounts={inboxFilterCounts}
                            contactsContainerRef={contactsContainerRef}
                            handleContactScroll={handleContactScroll}
                            contactsLoading={contactsLoading}
                            contacts={contacts}
                            contactsError={contactsError}
                            loadContacts={loadContacts}
                            filteredContacts={filteredContacts}
                            selectedClient={selectedClient}
                            handleSelectContact={handleSelectContact}
                            inboxEmptyMessage={inboxEmptyMessage}
                            showInfo={showInfo}
                            setShowInfo={setShowInfo}
                            teamMembers={teamMembers}
                            assignments={assignments}
                            handleAssignAgent={handleAssignAgent}
                            isAssigningContact={isAssigningContact}
                            setIsDeployTemplateOpen={setIsDeployTemplateOpen}
                            sendCustomMessageRef={sendCustomMessageRef}
                            onSessionInactiveChange={setChatSessionInactive}
                            chatSocketRefreshRef={chatSocketRefreshRef}
                            chatStatusUpdateRef={chatStatusUpdateRef}
                            webBookings={webBookings}
                            audienceGroups={filteredAudienceGroups}
                            audienceGroupsLoading={audienceGroupsLoading}
                            audienceGroupsError={audienceGroupsError}
                            onRetryAudienceGroups={loadAudienceGroups}
                            selectedAudienceGroupId={selectedAudienceGroupId}
                            selectedAudienceGroupName={selectedAudienceGroupName}
                            onSelectAudienceGroup={handleSelectAudienceGroup}
                            onBackToAudienceGroups={handleBackToAudienceGroups}
                            groupMembersLoading={groupMembersLoading}
                            onOpenCreateGroup={openCreateGroupWizard}
                            chatContactPool={chatContactPool}
                            campaigns={filteredCampaigns}
                            campaignOptions={campaigns}
                            campaignsLoading={campaignsLoading}
                            campaignsError={campaignsError}
                            onRetryCampaigns={loadCampaigns}
                            selectedCampaignId={selectedCampaignId}
                            selectedCampaignName={selectedCampaignName}
                            onSelectCampaign={handleSelectCampaign}
                            onBackToCampaigns={handleBackToCampaigns}
                            campaignMembersLoading={campaignMembersLoading}
                            allTabCampaignId={allTabCampaignId}
                            onAllTabCampaignChange={handleAllTabCampaignChange}
                            allTabCampaignStatus={allTabCampaignStatus}
                            onAllTabCampaignStatusChange={handleAllTabCampaignStatusChange}
                            allTabCampaignStatusCounts={allTabCampaignStatusCounts}
                            allTabCampaignMembersLoading={allTabCampaignMembersLoading}
                            phoneNumberId={phoneNumberId}
                        />
                    </Suspense>
                ) : activeTab === 'bookings' ? (
                    <Suspense fallback={<TabLoader />}>
                        <BookingsTab
                            filteredBookings={filteredBookings}
                            stats={stats}
                            bookingStatusFilter={bookingStatusFilter}
                            setBookingStatusFilter={setBookingStatusFilter}
                            navigate={navigate}
                            handleMarkComplete={handleMarkComplete}
                        />
                    </Suspense>
                ) : (
                    <Suspense fallback={<TabLoader />}>
                        <DelegationTab
                            users={users}
                            searchQuery={currentSearchQuery}
                        />
                    </Suspense>
                )}
                </div>
                <nav className="cc-mobile-tabs" aria-label={t('clientChat.mobileNavAria', 'Client chat sections')}>
                    {[
                        { id: 'customers', label: t('booking.customerChatsTitle'), icon: Users },
                        { id: 'bookings', label: t('booking.bookingsTitle'), icon: CalendarIcon },
                        { id: 'delegation', label: t('booking.delegationsTitle'), icon: User },
                    ].map(({ id, label, icon }) => {
                        const isActive = activeTab === id;
                        return (
                            <button
                                key={id}
                                type="button"
                                onClick={() => navigate(buildClientChatUrl(id))}
                                aria-current={isActive ? 'page' : undefined}
                                className={`flex flex-1 min-w-0 flex-col items-center justify-center gap-0.5 px-1 py-2 text-[10px] font-semibold transition-colors ${
                                    isActive ? 'text-[#1d4ed8]' : 'text-[#667781] hover:text-[#111b21]'
                                }`}
                            >
                                {React.createElement(icon, { size: 18, strokeWidth: isActive ? 2.4 : 2 })}
                                <span className="truncate max-w-full">{label}</span>
                            </button>
                        );
                    })}
                </nav>
            </div>

            <AddCustomerModal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} />
            <RequestReviewModal 
                isOpen={isRequestReviewOpen} 
                onClose={() => setIsRequestReviewOpen(false)} 
                user={selectedClient} 
            />

            <DeployTemplateModal
                isOpen={isDeployTemplateOpen}
                onClose={() => setIsDeployTemplateOpen(false)}
                user={selectedClient}
                isSessionInactive={chatSessionInactive}
                onSendCustomMessage={async (text) => {
                    if (typeof sendCustomMessageRef.current !== 'function') {
                        return false;
                    }
                    return sendCustomMessageRef.current(text);
                }}
            />

            {showCreateGroupWizard && (
                <CreateGroupWizard
                    contacts={wizardContacts}
                    contactsLoading={wizardContactsLoading}
                    campaigns={campaigns}
                    campaignsLoading={wizardCampaignsLoading || campaignsLoading}
                    selectedCampaignId={wizardSelectedCampaignId}
                    onCampaignChange={handleWizardCampaignChange}
                    campaignContacts={wizardCampaignContacts}
                    campaignContactsLoading={wizardCampaignContactsLoading}
                    initialSelected={[]}
                    initialStep={1}
                    creating={groupCreating}
                    onCancel={() => {
                        if (!groupCreating) {
                            setShowCreateGroupWizard(false);
                            resetWizardCampaignState();
                        }
                    }}
                    onCreate={handleCreateAudienceGroup}
                />
            )}
        </PageWrapper>
    );
};

export default ClientChatPage;
