import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  UserPlus,
  Search,
  Plus,
  Loader2,
  ArrowUpDown,
  Upload,
  Pencil,
  ChevronLeft,
  Menu,
  X,
} from 'lucide-react';
import marketingService from '../../services/marketingService';
import PageWrapper from '../Layout/PageWrapper';
import { Skeleton } from '../ui/Skeleton';
import { useLanguage } from '../../i18n';
import { useFeedbackPopup } from '../shared/feedbackPopup';
import { CONTACTS_PAGE_LIMIT, SELECTION_CONTACTS_LIMIT } from './constants/pagination';
import { parseContactsPagination, getContactSerialNumber } from './utils/pagination';
import { normalizeContact } from './utils/contactNormalize';
import {
  enrichCampaignContacts,
  extractCampaignContactRows,
} from './utils/campaignContactUtils';
import { enrichSearchResults } from './utils/contactSearch';
import {
  contactToFormData,
  buildEditContactPayload,
} from './utils/contactForm';
import {
  TAB_CONTENT_PADDING,
  CONTACTS_TABLE_PANEL_CLASS,
} from './constants/layoutClasses';
import { ALL_CONTACTS_COLUMNS, CONTACT_TABLE_GRID } from './constants/contactColumns';
import SidebarNavBtn from './components/SidebarNavBtn';
import BulkSelectionBar from './components/BulkSelectionBar';
import AllContactsTable from './components/AllContactsTable';
import ContactsFilterBar from './components/ContactsFilterBar';
import { ContactsColumnsModal, loadVisibleColumnIds, saveVisibleColumnIds } from './components/ContactsColumnsModal';
import ContactRow from './components/ContactRow';
import ContactsPagination from './components/ContactsPagination';
import {
  extractContactApiRows,
  getAudienceGroupMemberCount,
  getAudienceGroupName,
  getAudienceGroupDescription,
  isContactApiSuccess,
  isActiveAudienceGroup,
  buildUpdateAudienceGroupPayload,
} from './utils/audienceGroupUtils';
import { addContactsToAudienceGroup } from './utils/audienceGroupMembers';
import EditGroupModal from './components/EditGroupModal';
import GroupPickerModal from './components/GroupPickerModal';
import CreateGroupWizard from './components/CreateGroupWizard';
import AddContactView from './views/AddContactView';
import BulkUploadView from './views/BulkUploadView';
import CreateListView from './views/CreateListView';
import EditContactView from './views/EditContactView';
import { formatAllContactsText } from './utils/allContactsText';
import {
  DEFAULT_CONTACT_FILTERS,
  applyContactFilters,
  collectFilterOptions,
  computeStatusCounts,
  extractContactIdsFromApiRows,
  hasActiveContactFilters,
  mergeTagOptions,
} from './utils/contactFilters';
import { exportContactsToCsv } from './utils/exportContacts';
import { parseAudienceTagsApiResponse } from '../Marketing/campaignAudienceUtils';

const ContactListSkeleton = () => {
  return (
    <div className="flex flex-col gap-0 animate-in fade-in duration-300">
      {Array.from({ length: 15 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 py-3 border-b border-[#f0f2f5] px-6">
          <Skeleton className="w-10 h-10 shrink-0" rounded="full" />
          <div className="flex flex-col gap-2 flex-1">
            <Skeleton className="h-4 w-48" rounded="sm" />
            <Skeleton className="h-3 w-32" rounded="sm" />
          </div>
          <div className="hidden md:flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-32" rounded="sm" />
          </div>
          <div className="hidden lg:flex shrink-0">
             <Skeleton className="h-6 w-16" rounded="full" />
          </div>
        </div>
      ))}
    </div>
  );
};

const AllContactsPage = () => {
  const { t } = useLanguage();
  const popup = useFeedbackPopup();
  const ac = useCallback((key, replacements = {}) => formatAllContactsText(t, key, replacements), [t]);
  const [contacts, setContacts]           = useState([]);
  const [selectionContacts, setSelectionContacts] = useState([]);
  const [groups, setGroups]               = useState([]);
  const [groupContacts, setGroupContacts] = useState([]);
  const [groupContactsLoading, setGroupContactsLoading] = useState(false);
  const [groupCurrentPage, setGroupCurrentPage] = useState(1);
  const [groupPagination, setGroupPagination] = useState({
    totalItems: 0,
    currentPage: 1,
    recordPerPage: CONTACTS_PAGE_LIMIT,
    totalPages: 1,
  });
  const [loading, setLoading]             = useState(true);
  const [pageLoading, setPageLoading]     = useState(false);
  const [currentPage, setCurrentPage]     = useState(1);
  const [pagination, setPagination]     = useState({
    totalItems: 0,
    currentPage: 1,
    recordPerPage: CONTACTS_PAGE_LIMIT,
    totalPages: 1,
  });
  const [viewMode, setViewMode]           = useState('all');
  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [searchQuery, setSearchQuery]     = useState('');
  const [groupSearchQuery, setGroupSearchQuery] = useState('');
  const [selectedContacts, setSelectedContacts] = useState([]);
  const [sortConfig, setSortConfig]       = useState({ key: 'contact_name', direction: 'asc' });
  const [showCreateGroupWizard, setShowCreateGroupWizard] = useState(false);
  const [wizardInitialStep, setWizardInitialStep] = useState(1);
  const [wizardInitialSelected, setWizardInitialSelected] = useState([]);
  const [selectionContactsLoading, setSelectionContactsLoading] = useState(false);
  const [showEditGroupModal, setShowEditGroupModal] = useState(false);
  const [groupSaving, setGroupSaving] = useState(false);
  const [groupCreating, setGroupCreating] = useState(false);
  const [groupArchiving, setGroupArchiving] = useState(false);
  const [showAddMembersModal, setShowAddMembersModal] = useState(false);
  const [showGroupPickerModal, setShowGroupPickerModal] = useState(false);
  const [addingMembersLoading, setAddingMembersLoading] = useState(false);
  const [bulkActionLoading, setBulkActionLoading] = useState(false);
  const [contactFilters, setContactFilters] = useState(DEFAULT_CONTACT_FILTERS);
  const [campaigns, setCampaigns] = useState([]);
  const [filterPool, setFilterPool] = useState([]);
  const [filterPoolLoading, setFilterPoolLoading] = useState(false);
  const [groupMemberIds, setGroupMemberIds] = useState(null);
  const [campaignContactRows, setCampaignContactRows] = useState([]);
  const [campaignContactsLoading, setCampaignContactsLoading] = useState(false);
  const [membershipLoading, setMembershipLoading] = useState(false);
  const [apiTagOptions, setApiTagOptions] = useState([]);
  const [tagsLoading, setTagsLoading] = useState(false);
  const tagsRequestRef = useRef(0);
  const [filteredPage, setFilteredPage] = useState(1);
  const [visibleColumnIds, setVisibleColumnIds] = useState(loadVisibleColumnIds);
  const [showColumnsModal, setShowColumnsModal] = useState(false);

  useEffect(() => {
    if (!visibleColumnIds.includes('opt_in')) {
      const next = [...visibleColumnIds];
      const phoneIdx = next.indexOf('contact_number');
      if (phoneIdx !== -1) next.splice(phoneIdx + 1, 0, 'opt_in');
      else next.push('opt_in');
      setVisibleColumnIds(next);
      saveVisibleColumnIds(next);
    }
  }, [visibleColumnIds]);
  const [showEditModal, setShowEditModal] = useState(false);
  const [activeContact, setActiveContact] = useState(null);
  const [removingContactId, setRemovingContactId] = useState(null);
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const searchRequestRef = useRef(0);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const mainScrollRef = useRef(null);

  const fetchGroups = async () => {
    const groupsRes = await marketingService.getContactAudienceGroups({
      pageIndex: 1,
      recordPerPage: 1000,
      status: 'Y',
    });
    const groupsData = extractContactApiRows(groupsRes);
    setGroups(Array.isArray(groupsData) ? groupsData.filter(isActiveAudienceGroup) : []);
  };

  const fetchCampaigns = async () => {
    try {
      const res = await marketingService.getCampaigns();
      const rows = res?.data || res?.response?.data || res?.response || [];
      setCampaigns(Array.isArray(rows) ? rows : []);
    } catch {
      setCampaigns([]);
    }
  };

  /** POST /Campaign/v1.0/getTags — tenant-wide tag options for filters + contact forms. */
  const fetchTags = async () => {
    const requestId = tagsRequestRef.current + 1;
    tagsRequestRef.current = requestId;
    try {
      setTagsLoading(true);
      const res = await marketingService.getTags();
      if (requestId !== tagsRequestRef.current) return [];

      if (res?.responseCode != null && !isContactApiSuccess(res)) {
        throw new Error(res?.responseMessage || 'Failed to load tags');
      }

      const tags = parseAudienceTagsApiResponse(res);
      setApiTagOptions(tags);
      return tags;
    } catch (error) {
      if (requestId !== tagsRequestRef.current) return [];
      console.error('Contact tags fetch error:', error);
      // Soft-fail: keep prior API tags; page-local tags from contacts still fill the gap.
      return [];
    } finally {
      if (requestId === tagsRequestRef.current) {
        setTagsLoading(false);
      }
    }
  };

  const loadFilterPool = async () => {
    try {
      setFilterPoolLoading(true);
      const res = await marketingService.getContacts(1, CONTACTS_PAGE_LIMIT).catch(() => null);
      const raw = res?.data || res?.response?.data || res?.response || [];
      setFilterPool(Array.isArray(raw) ? raw.map(normalizeContact) : []);
    } catch {
      setFilterPool([]);
    } finally {
      setFilterPoolLoading(false);
    }
  };

  const loadGroupMemberIds = async (groupId) => {
    if (!groupId) {
      setGroupMemberIds(null);
      return;
    }
    try {
      setMembershipLoading(true);
      const res = await marketingService.getContactAudienceGroupContacts({
        groupId,
        pageIndex: 1,
        recordPerPage: SELECTION_CONTACTS_LIMIT,
      });
      const rows = extractContactApiRows(res);
      setGroupMemberIds(extractContactIdsFromApiRows(rows));
    } catch {
      setGroupMemberIds(new Set());
    } finally {
      setMembershipLoading(false);
    }
  };

  const loadCampaignContacts = async (campaignId) => {
    if (!campaignId) {
      setCampaignContactRows([]);
      return;
    }

    try {
      setCampaignContactsLoading(true);
      const res = await marketingService.getCampaignContacts(
        campaignId,
        1,
        SELECTION_CONTACTS_LIMIT,
      );
      const rows = extractCampaignContactRows(res);
      if (res?.responseCode && res.responseCode !== '00') {
        popup.error(res?.responseMessage || ac('toastLoadCampaignContactsFailed'));
        setCampaignContactRows([]);
        return;
      }
      setCampaignContactRows(rows);
    } catch (error) {
      console.error('Campaign contacts fetch error:', error);
      popup.error(ac('toastLoadCampaignContactsFailed'));
      setCampaignContactRows([]);
    } finally {
      setCampaignContactsLoading(false);
    }
  };

  const fetchGroupContacts = async (groupId, pageIndex = 1) => {
    if (!groupId) {
      setGroupContacts([]);
      return;
    }

    try {
      setGroupContactsLoading(true);
      const res = await marketingService.getContactAudienceGroupContacts({
        groupId,
        pageIndex,
        recordPerPage: CONTACTS_PAGE_LIMIT,
      });

      if (isContactApiSuccess(res)) {
        const rows = extractContactApiRows(res);
        setGroupContacts(Array.isArray(rows) ? rows.map(normalizeContact) : []);
        setGroupPagination(parseContactsPagination(res?.metadata, pageIndex, CONTACTS_PAGE_LIMIT));
        setGroupCurrentPage(pageIndex);
      } else {
        setGroupContacts([]);
        setGroupPagination({
          totalItems: 0,
          currentPage: 1,
          recordPerPage: CONTACTS_PAGE_LIMIT,
          totalPages: 1,
        });
        if (res?.responseMessage) popup.error(res.responseMessage);
      }
    } catch (error) {
      console.error('Group contacts fetch error:', error);
      setGroupContacts([]);
      popup.error(ac('toastLoadGroupFailed'));
    } finally {
      setGroupContactsLoading(false);
    }
  };

  const applyContactsResponse = (resolved, pageIndex) => {
    const contactsData = resolved?.data || resolved?.response?.data || resolved?.response || [];
    const normalized = Array.isArray(contactsData) ? contactsData.map(normalizeContact) : [];
    const paginationMeta = parseContactsPagination(resolved?.metadata, pageIndex, CONTACTS_PAGE_LIMIT);
    setContacts(normalized);
    setPagination(paginationMeta);
    setCurrentPage(pageIndex);
    return normalized;
  };

  const fetchContactsPage = async (pageIndex = 1) => {
    const contactsRes = await marketingService.getContacts(pageIndex, CONTACTS_PAGE_LIMIT).catch(() => null);
    if (contactsRes?.data || contactsRes?.response?.data || contactsRes?.response) {
      return applyContactsResponse(contactsRes, pageIndex);
    }
    const fallback = await marketingService.getAllContacts().catch(() => ({ data: [] }));
    return applyContactsResponse(fallback, pageIndex);
  };

  const fetchData = async (pageIndex = 1) => {
    try {
      setLoading(true);
      await Promise.all([
        fetchContactsPage(pageIndex),
        fetchGroups(),
        fetchCampaigns(),
        fetchTags(),
      ]);
    } catch (error) {
      console.error('Fetch error:', error);
      popup.error(ac('toastLoadContactsFailed'));
      setContacts([]);
    } finally {
      setLoading(false);
      setPageLoading(false);
    }
  };

  const loadSelectionContacts = async () => {
    try {
      const res = await marketingService.getContacts(1, SELECTION_CONTACTS_LIMIT).catch(() => null);
      const raw = res?.data || res?.response?.data || res?.response || [];
      setSelectionContacts(Array.isArray(raw) ? raw.map(normalizeContact) : []);
    } catch {
      setSelectionContacts([]);
    }
  };

  const openCreateGroupWizard = async ({ initialStep = 1, initialSelected = [] } = {}) => {
    setWizardInitialStep(initialStep);
    setWizardInitialSelected(initialSelected);
    setShowCreateGroupWizard(true);
    if (selectionContacts.length === 0) {
      setSelectionContactsLoading(true);
      try {
        await loadSelectionContacts();
      } finally {
        setSelectionContactsLoading(false);
      }
    }
  };

  const handlePageChange = async (page) => {
    const nextPage = Math.max(1, Math.min(page, pagination.totalPages));
    if (nextPage === currentPage || pageLoading) return;
    try {
      setPageLoading(true);
      await fetchContactsPage(nextPage);
    } catch (error) {
      console.error('Page change error:', error);
      popup.error(ac('toastLoadPageFailed'));
    } finally {
      setPageLoading(false);
    }
  };

  useEffect(() => { fetchData(1); }, []);

  useEffect(() => {
    if (viewMode !== 'all') return;
    if (!hasActiveContactFilters(contactFilters)) return;
    if (filterPool.length > 0) return;
    loadFilterPool();
  }, [viewMode, contactFilters, filterPool.length]);

  useEffect(() => {
    loadGroupMemberIds(contactFilters.groupId);
  }, [contactFilters.groupId]);

  useEffect(() => {
    loadCampaignContacts(contactFilters.campaignId);
  }, [contactFilters.campaignId]);

  useEffect(() => {
    setFilteredPage(1);
  }, [contactFilters, searchQuery, viewMode, selectedGroupId]);

  useEffect(() => {
    if (viewMode === 'group' && selectedGroupId) {
      setGroupCurrentPage(1);
      fetchGroupContacts(selectedGroupId, 1);
      return;
    }
    setGroupContacts([]);
    setGroupContactsLoading(false);
  }, [viewMode, selectedGroupId]);

  useEffect(() => {
    if (viewMode !== 'all') {
      setSearchResults([]);
      setSearchLoading(false);
      return undefined;
    }

    const query = searchQuery.trim();
    if (!query) {
      setSearchResults([]);
      setSearchLoading(false);
      return undefined;
    }

    const timer = setTimeout(async () => {
      const requestId = ++searchRequestRef.current;
      try {
        setSearchLoading(true);
        const res = await marketingService.searchContacts(query);
        if (requestId !== searchRequestRef.current) return;

        if (res?.responseCode === '00') {
          const raw = res?.data || res?.response?.data || res?.response || [];
          const enriched = await enrichSearchResults(Array.isArray(raw) ? raw : []);
          if (requestId !== searchRequestRef.current) return;
          setSearchResults(enriched);
        } else {
          setSearchResults([]);
          if (res?.responseMessage) popup.error(res.responseMessage);
        }
      } catch (error) {
        console.error('Contact search error:', error);
        if (requestId === searchRequestRef.current) {
          setSearchResults([]);
          popup.error(ac('toastSearchFailed'));
        }
      } finally {
        if (requestId === searchRequestRef.current) setSearchLoading(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [searchQuery, viewMode]);

  const filterOptionsSource = filterPool.length > 0 ? filterPool : contacts;
  const { tags: pageLocalTags, cities: availableCities } = useMemo(
    () => collectFilterOptions(filterOptionsSource),
    [filterOptionsSource],
  );
  // Prefer tenant tags from getTags; merge page-local tags so brand-new values still appear.
  const availableTags = useMemo(
    () => mergeTagOptions(apiTagOptions, pageLocalTags),
    [apiTagOptions, pageLocalTags],
  );

  const isCampaignFilterActive = Boolean(contactFilters.campaignId);

  const campaignContacts = useMemo(() => {
    if (!isCampaignFilterActive || campaignContactRows.length === 0) return [];
    const pool = filterPool.length > 0 ? filterPool : contacts;
    return enrichCampaignContacts(campaignContactRows, pool);
  }, [isCampaignFilterActive, campaignContactRows, filterPool, contacts]);

  const membershipContext = useMemo(() => ({
    groupMemberIds,
  }), [groupMemberIds]);

  const filteredContactsAll = useMemo(() => {
    const isApiSearchActive = viewMode === 'all' && searchQuery.trim().length > 0;
    const hasBarFilters = hasActiveContactFilters(contactFilters);
    const needsFilterPool = viewMode === 'all' && !isApiSearchActive && !isCampaignFilterActive
      && (hasBarFilters || contactFilters.groupId);

    let result = isApiSearchActive
      ? [...searchResults]
      : viewMode === 'group' && selectedGroupId
        ? [...groupContacts]
        : isCampaignFilterActive
          ? [...campaignContacts]
          : needsFilterPool
            ? [...(filterPool.length > 0 ? filterPool : contacts)]
            : [...contacts];

    if (!isApiSearchActive && searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (c) =>
          c.contact_name.toLowerCase().includes(q) ||
          c.contact_number.includes(q) ||
          c.contact_email.toLowerCase().includes(q),
      );
    }

    if (viewMode === 'all' && !isApiSearchActive) {
      result = applyContactFilters(result, contactFilters, membershipContext);
    } else if (viewMode === 'group') {
      const { status, ...groupLocalFilters } = contactFilters;
      result = applyContactFilters(result, { ...DEFAULT_CONTACT_FILTERS, ...groupLocalFilters, status }, membershipContext);
    }

    result.sort((a, b) => {
      const valA = (a[sortConfig.key] || '').toString().toLowerCase();
      const valB = (b[sortConfig.key] || '').toString().toLowerCase();
      return sortConfig.direction === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
    });
    return result;
  }, [
    contacts,
    searchResults,
    groupContacts,
    filterPool,
    viewMode,
    selectedGroupId,
    searchQuery,
    sortConfig,
    contactFilters,
    membershipContext,
    campaignContacts,
    isCampaignFilterActive,
  ]);

  const isApiSearchActive = viewMode === 'all' && searchQuery.trim().length > 0;
  const hasBarFilters = hasActiveContactFilters(contactFilters);
  const usesClientPagination = viewMode === 'all' && !isApiSearchActive
    && (isCampaignFilterActive || hasBarFilters || contactFilters.groupId);

  const filteredContacts = useMemo(() => {
    if (!usesClientPagination) return filteredContactsAll;
    const start = (filteredPage - 1) * CONTACTS_PAGE_LIMIT;
    return filteredContactsAll.slice(start, start + CONTACTS_PAGE_LIMIT);
  }, [filteredContactsAll, usesClientPagination, filteredPage]);

  const statusCounts = useMemo(() => {
    const isApiSearchActive = viewMode === 'all' && searchQuery.trim().length > 0;
    const needsFilterPool = viewMode === 'all' && !isApiSearchActive && !isCampaignFilterActive
      && (hasActiveContactFilters(contactFilters) || contactFilters.groupId);

    const source = isApiSearchActive
      ? searchResults
      : viewMode === 'group' && selectedGroupId
        ? groupContacts
        : isCampaignFilterActive
          ? campaignContacts
          : needsFilterPool
            ? (filterPool.length > 0 ? filterPool : contacts)
            : contacts;

    let base = [...source];

    if (!isApiSearchActive && searchQuery) {
      const q = searchQuery.toLowerCase();
      base = base.filter(
        (c) =>
          c.contact_name.toLowerCase().includes(q) ||
          c.contact_number.includes(q) ||
          c.contact_email.toLowerCase().includes(q),
      );
    }

    const counts = computeStatusCounts(base, contactFilters, membershipContext);

    const isDefaultListView = viewMode === 'all'
      && !isApiSearchActive
      && !searchQuery.trim()
      && !isCampaignFilterActive
      && !needsFilterPool;
    const totalItems = pagination.totalItems || 0;

    if (isDefaultListView && totalItems > counts.all) {
      if (counts.all > 0) {
        return {
          all: totalItems,
          active: Math.round((counts.active / counts.all) * totalItems),
          inactive: Math.round((counts.inactive / counts.all) * totalItems),
        };
      }
      return { all: totalItems, active: totalItems, inactive: 0 };
    }

    return counts;
  }, [
    contacts,
    searchResults,
    groupContacts,
    filterPool,
    viewMode,
    selectedGroupId,
    searchQuery,
    contactFilters,
    membershipContext,
    isCampaignFilterActive,
    campaignContacts,
    pagination.totalItems,
  ]);

  const visibleColumns = useMemo(() => {
    const ids = visibleColumnIds.includes('opt_in')
      ? visibleColumnIds
      : (() => {
          const next = [...visibleColumnIds];
          const phoneIdx = next.indexOf('contact_number');
          if (phoneIdx !== -1) next.splice(phoneIdx + 1, 0, 'opt_in');
          else next.push('opt_in');
          return next;
        })();
    return ALL_CONTACTS_COLUMNS.filter((column) => ids.includes(column.id));
  }, [visibleColumnIds]);

  const handleExportContacts = () => {
    exportContactsToCsv(
      filteredContactsAll,
      visibleColumns,
      'contacts.csv',
      (column) => (column.labelKey ? ac(column.labelKey) : column.label || column.id),
    );
    popup.success(ac('filterBar.exportSuccess'));
  };

  const matchedCount = useMemo(() => {
    if (isApiSearchActive || searchQuery.trim()) return filteredContactsAll.length;
    if (isCampaignFilterActive || hasBarFilters || contactFilters.groupId) {
      return filteredContactsAll.length;
    }
    return pagination.totalItems || contacts.length;
  }, [
    isApiSearchActive,
    searchQuery,
    hasBarFilters,
    contactFilters.groupId,
    isCampaignFilterActive,
    filteredContactsAll.length,
    pagination.totalItems,
    contacts.length,
  ]);

  const handleFilteredPageChange = async (page) => {
    const totalPages = Math.max(1, Math.ceil(filteredContactsAll.length / CONTACTS_PAGE_LIMIT));
    const nextPage = Math.max(1, Math.min(page, totalPages));
    if (nextPage === filteredPage) return;
    setFilteredPage(nextPage);
  };

  const handleSelectContact = (id) =>
    setSelectedContacts((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));

  const handleAddTagToContact = async (contact, tag) => {
    try {
      const updatedTags = [...(contact.tags || []), tag];
      const formData = contactToFormData({ ...contact, tags: updatedTags });
      const res = await marketingService.editContact(buildEditContactPayload(contact.id, formData));
      if (res.responseCode === '00') { popup.success(ac('toastTagAssigned')); fetchData(currentPage); }
      else popup.error(res.responseMessage || ac('toastTagFailed'));
    } catch { popup.error(ac('toastTagFailed')); }
  };

  const handleEditContact = async (updatedData) => {
    try {
      const res = await marketingService.editContact(updatedData);
      if (res.responseCode === '00') {
        popup.success(ac('toastContactUpdated'));
        setShowEditModal(false);
        setActiveContact(null);
        fetchData(currentPage);
      } else {
        popup.error(res.responseMessage || res.message || ac('toastUpdateFailed'));
      }
    } catch { popup.error(ac('toastUpdateFailed')); }
  };

  const handleGroupPageChange = async (page) => {
    const nextPage = Math.max(1, Math.min(page, groupPagination.totalPages));
    if (!selectedGroupId || nextPage === groupCurrentPage || groupContactsLoading) return;
    await fetchGroupContacts(selectedGroupId, nextPage);
  };

  const handleRemoveFromGroup = async (contact) => {
    if (!selectedGroupId) return;

    const contactId = contact?.id;
    if (!contactId) {
      popup.error(ac('toastRemoveContactFailed'));
      return;
    }

    try {
      setRemovingContactId(contactId);
      const res = await marketingService.removeContactFromAudienceGroupContact({
        groupId: selectedGroupId,
        contactId,
      });
      if (isContactApiSuccess(res)) {
        popup.success(ac('toastRemovedFromGroup'));
        setSelectedContacts((prev) => prev.filter((id) => id !== contactId));
        await Promise.all([
          fetchGroupContacts(selectedGroupId, groupCurrentPage),
          fetchGroups(),
        ]);
      } else {
        popup.error(res.responseMessage || ac('toastRemoveFromGroupFailed'));
      }
    } catch {
      popup.error(ac('toastRemoveFromGroupFailed'));
    } finally {
      setRemovingContactId(null);
    }
  };

  const handleBulkRemoveFromGroup = async () => {
    if (!selectedGroupId || selectedContacts.length === 0) return;
    const count = selectedContacts.length;
    const countSuffix = count === 1 ? '' : 's';
    if (!window.confirm(ac('bulkBar.removeConfirm', { count, countSuffix }))) return;

    try {
      setBulkActionLoading(true);
      let removed = 0;
      let failed = 0;

      for (const contactId of selectedContacts) {
        try {
          const res = await marketingService.removeContactFromAudienceGroupContact({
            groupId: selectedGroupId,
            contactId,
          });
          if (isContactApiSuccess(res)) removed += 1;
          else failed += 1;
        } catch {
          failed += 1;
        }
      }

      if (removed > 0) {
        popup.success(ac('toastRemovedFromGroup'));
        setSelectedContacts([]);
        await refreshGroupView();
      }
      if (failed > 0) {
        popup.error(ac('toastRemoveFromGroupFailed'));
      }
    } finally {
      setBulkActionLoading(false);
    }
  };

  const handleCreateGroup = async (groupName, memberIds, description = '') => {
    const name = groupName.trim();
    if (!name) return popup.error(ac('toastGroupNameRequired'));
    const nameLower = name.toLowerCase();
    if (groups.some((g) => getAudienceGroupName(g).trim().toLowerCase() === nameLower)) {
      popup.warning(ac('toastGroupExists', { name }));
      return;
    }
    if (memberIds.length === 0) return popup.error(ac('toastSelectContact'));
    try {
      setGroupCreating(true);
      const res = await marketingService.createContactAudienceGroup({
        groupName: name,
        description: description.trim(),
        members: memberIds.map((contactId) => ({ contactId })),
      });
      if (isContactApiSuccess(res)) {
        popup.success(ac('toastGroupCreated'));
        setSelectedContacts([]);
        setShowCreateGroupWizard(false);
        setWizardInitialSelected([]);
        setViewMode('all');
        await fetchGroups();
        fetchData(currentPage);
      } else {
        popup.error(res.responseMessage || ac('toastGroupCreateFailed'));
      }
    } catch { popup.error(ac('toastGroupCreateFailed')); }
    finally { setGroupCreating(false); }
  };

  const refreshGroupView = async () => {
    await fetchGroups();
    if (selectedGroupId && viewMode === 'group') {
      await fetchGroupContacts(selectedGroupId, groupCurrentPage);
    }
  };

  const handleAddMembersToGroup = async (groupId, contactIds) => {
    if (!groupId || contactIds.length === 0) return;
    try {
      setAddingMembersLoading(true);
      const result = await addContactsToAudienceGroup({ groupId, contactIds });
      const { added, skipped, failed } = result;

      if (added > 0 || skipped > 0) {
        const parts = [];
        if (added > 0) parts.push(ac('toastMembersAdded', { added }));
        if (skipped > 0) parts.push(ac('toastMembersSkipped', { skipped }));
        popup.success(parts.join(', '));
      }
      if (failed > 0) {
        popup.error(ac('toastMembersFailed', {
          failed,
          failedSuffix: failed === 1 ? '' : 's',
        }));
      }
      if (added === 0 && skipped === 0 && failed > 0) return;

      setSelectedContacts([]);
      setShowAddMembersModal(false);
      setShowGroupPickerModal(false);
      await refreshGroupView();
    } catch {
      popup.error(ac('toastAddMembersFailed'));
    } finally {
      setAddingMembersLoading(false);
    }
  };

  const handleUpdateGroup = async ({ groupName, description }) => {
    if (!activeGroup) return;
    const trimmedName = groupName.trim();
    if (!trimmedName) return popup.error(ac('toastGroupNameRequired'));

    try {
      setGroupSaving(true);
      const payload = buildUpdateAudienceGroupPayload(activeGroup, {
        groupName: trimmedName,
        description,
      });
      const res = await marketingService.updateContactAudienceGroup(payload);
      if (isContactApiSuccess(res)) {
        popup.success(ac('toastGroupUpdated'));
        setShowEditGroupModal(false);
        await fetchGroups();
      } else {
        popup.error(res.responseMessage || ac('toastGroupUpdateFailed'));
      }
    } catch {
      popup.error(ac('toastGroupUpdateFailed'));
    } finally {
      setGroupSaving(false);
    }
  };

  const handleArchiveGroup = async (group) => {
    if (!group) return;
    const name = getAudienceGroupName(group);
    if (!window.confirm(ac('archiveConfirm', { name }))) {
      return;
    }

    try {
      setGroupArchiving(true);
      const payload = {
        ...buildUpdateAudienceGroupPayload(group, {
          groupName: getAudienceGroupName(group),
          description: getAudienceGroupDescription(group),
        }),
        isArchived: 1,
      };
      const res = await marketingService.updateContactAudienceGroup(payload);
      if (isContactApiSuccess(res)) {
        popup.success(ac('toastGroupArchived'));
        setShowEditGroupModal(false);
        if (selectedGroupId === group.id) {
          setSelectedGroupId(null);
          setViewMode('all');
        }
        await fetchGroups();
      } else {
        popup.error(res.responseMessage || ac('toastGroupArchiveFailed'));
      }
    } catch {
      popup.error(ac('toastGroupArchiveFailed'));
    } finally {
      setGroupArchiving(false);
    }
  };

  const openAddMembersModal = async () => {
    if (!selectedGroupId) return;
    if (selectionContacts.length === 0) await loadSelectionContacts();
    setShowAddMembersModal(true);
  };

  const filteredGroups = groups.filter((g) =>
    getAudienceGroupName(g).toLowerCase().includes(groupSearchQuery.toLowerCase()),
  );

  const isGroupView = viewMode === 'group' && selectedGroupId != null;
  const activeGroup = isGroupView ? groups.find((g) => g.id === selectedGroupId) : null;
  const usesPaginatedSerial = viewMode === 'all' && !isApiSearchActive && !usesClientPagination;
  const usesGroupPaginatedSerial = isGroupView && !searchQuery.trim();
  const groupMemberExcludeIds = useMemo(
    () => groupContacts.map((c) => c.id),
    [groupContacts],
  );
  const addMembersPool = selectionContacts.length > 0 ? selectionContacts : contacts;

  const handleBackFromGroup = () => {
    setViewMode('all');
    setSelectedGroupId(null);
  };

  const pageSubtitle = useMemo(() => {
    if (loading) return t('marketing.loading');
    if (isGroupView && activeGroup) {
      return ac('breadcrumbGroup', {
        allContacts: t('allContacts.allContactsNav'),
        groupName: getAudienceGroupName(activeGroup),
      });
    }
    if (viewMode === 'add') return t('allContacts.pageSubtitleAddContact');
    if (viewMode === 'bulk-upload') return t('allContacts.pageSubtitleBulkUpload');
    return ac('pageSubtitleDefault', {
      contactCount: pagination.totalItems,
      groupCount: groups.length,
    });
  }, [loading, isGroupView, activeGroup, viewMode, pagination.totalItems, groups.length, t, ac]);

  const groupBackToolbar = isGroupView ? (
    <button
      type="button"
      onClick={handleBackFromGroup}
      className="inline-flex sm:hidden items-center gap-1 h-9 px-2.5 -ml-1 rounded-lg text-[12px] font-semibold text-[#1e40af] hover:bg-[#eff6ff] transition-colors shrink-0"
      aria-label={t('allContacts.backToAllContacts')}
    >
      <ChevronLeft size={18} />
      <span className="max-w-[120px] truncate">{t('allContacts.backToAllContacts')}</span>
    </button>
  ) : null;

  const renderSidebar = () => (
    <>
      {/* Nav links */}
      <div className="p-3 space-y-1 border-b border-[#e9edef] shrink-0">
        <SidebarNavBtn
          active={viewMode === 'all'}
          onClick={() => { setViewMode('all'); setSelectedGroupId(null); setMobileSidebarOpen(false); }}
          icon={<Users size={16} />}
          label={t('allContacts.allContactsNav')}
          count={pagination.totalItems}
        />
        <SidebarNavBtn
          active={viewMode === 'add'}
          onClick={() => { setViewMode('add'); setSelectedGroupId(null); setMobileSidebarOpen(false); }}
          icon={<UserPlus size={16} />}
          label={t('allContacts.addContact')}
        />
        <SidebarNavBtn
          active={viewMode === 'bulk-upload'}
          onClick={() => { setViewMode('bulk-upload'); setSelectedGroupId(null); setMobileSidebarOpen(false); }}
          icon={<Upload size={16} />}
          label={t('allContacts.bulkUploadNav')}
        />
      </div>

      {/* Groups section */}
      <div className="flex flex-col flex-1 overflow-hidden min-h-0 p-3">
        <div className="flex items-center justify-between px-1.5 mb-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#667781]">{t('allContacts.groups')}</p>
          <span className="text-[10px] font-semibold text-[#1e40af] bg-[#dbeafe] px-2 py-0.5 rounded-full">
            {filteredGroups.length}
          </span>
        </div>

        <button
          type="button"
          onClick={() => { openCreateGroupWizard({ initialStep: 1, initialSelected: [] }); setMobileSidebarOpen(false); }}
          className="w-full flex items-center justify-center gap-1.5 h-9 mb-2.5 rounded-xl border border-dashed border-[#93c5fd] bg-[#eff6ff]/60 hover:bg-[#eff6ff] hover:border-[#1d4ed8] text-[#1e40af] text-[12px] font-semibold transition-colors"
        >
          <Plus size={15} strokeWidth={2.5} />
          {t('allContacts.createGroup')}
        </button>

        {/* Group search */}
        <div className="relative mb-2">
          <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#aebac1]" />
          <input
            type="text"
            placeholder={t('allContacts.searchGroupsPlaceholder')}
            value={groupSearchQuery}
            onChange={(e) => setGroupSearchQuery(e.target.value)}
            className="w-full pl-8 pr-2 py-2 bg-[#f0f2f5] rounded-xl border border-[#e9edef] text-[12px] text-[#111b21] placeholder:text-[#aebac1] outline-none focus:ring-2 ring-[#1d4ed8]/20"
          />
        </div>

        <div className="flex-1 overflow-y-auto space-y-1">
          {filteredGroups.map((group) => {
            const name = getAudienceGroupName(group);
            const count = getAudienceGroupMemberCount(group);
            const active = viewMode === 'group' && selectedGroupId === group.id;
            return (
              <button
                key={group.id}
                onClick={() => { setSelectedGroupId(group.id); setViewMode('group'); setMobileSidebarOpen(false); }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors text-left ${
                  active
                    ? 'bg-[#f0f2f5]'
                    : 'hover:bg-[#f7f8fa]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Users size={13} className={active ? 'text-[#1e40af] shrink-0' : 'text-[#aebac1] shrink-0'} />
                  <span className={`text-[12px] font-medium truncate ${active ? 'text-[#1e40af]' : 'text-[#111b21]'}`}>
                    {name}
                  </span>
                </div>
                <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full shrink-0 ml-1 ${
                  active ? 'bg-[#1e40af] text-white' : 'bg-[#e9edef] text-[#667781]'
                }`}>{count}</span>
              </button>
            );
          })}
          {filteredGroups.length === 0 && (
            <p className="text-[11px] text-[#aebac1] text-center py-8 border border-dashed border-[#e2e8f0] rounded-xl bg-[#f8fafc]">
              {t('allContacts.noGroupsYet')}
            </p>
          )}
        </div>
      </div>
    </>
  );

  return (
    <PageWrapper
      title={t('marketing.audienceTitle')}
      subtitle={pageSubtitle}
      icon={Users}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder={t('common.searchPlaceholder')}
      headerToolbar={groupBackToolbar}
      contentClass="overflow-hidden"
      headerBeforeTitle={
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(true)}
          className="lg:hidden mr-2 p-1.5 text-slate-500 hover:text-slate-800 transition-colors"
          aria-label="Open Sidebar"
        >
          <Menu size={20} />
        </button>
      }
    >
      <AnimatePresence>
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-[100] flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileSidebarOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', bounce: 0, duration: 0.3 }}
              className="relative w-[280px] max-w-[calc(100vw-3rem)] bg-white shadow-2xl flex flex-col h-full overflow-hidden"
            >
              <div className="flex items-center justify-between p-3 border-b border-[#e9edef] shrink-0">
                <div className="flex items-center gap-2 text-[#111b21]">
                  <Users size={18} className="text-[#1d4ed8]" />
                  <span className="font-semibold text-[14px]">{t('marketing.audienceTitle')}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 transition-colors rounded-lg hover:bg-slate-100"
                >
                  <X size={18} />
                </button>
              </div>
              {renderSidebar()}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* ── Bulk selection bar ─────────────────────────────────────────── */}
      <AnimatePresence>
        {selectedContacts.length > 0 && viewMode !== 'bulk-upload' && !showCreateGroupWizard && !showGroupPickerModal && !showAddMembersModal && (
          <BulkSelectionBar
            count={selectedContacts.length}
            loading={addingMembersLoading || bulkActionLoading}
            groupsAvailable={groups.length > 0}
            isGroupView={isGroupView}
            groupName={activeGroup ? getAudienceGroupName(activeGroup) : ''}
            onAddToGroup={() => setShowGroupPickerModal(true)}
            onCreateGroup={() => openCreateGroupWizard({ initialStep: 2, initialSelected: selectedContacts })}
            onRemoveFromGroup={isGroupView ? handleBulkRemoveFromGroup : undefined}
            onDeselect={() => setSelectedContacts([])}
          />
        )}
      </AnimatePresence>

      {/* ── Main layout: sidebar + content ──────────────────────────────── */}
      <div className="flex flex-col lg:flex-row h-full overflow-hidden bg-[#f0f2f5]">

        {/* ── DESKTOP LEFT SIDEBAR ────────────────────────────────────────────── */}
        <div className="hidden lg:flex w-[300px] shrink-0 bg-white border-r border-[#e9edef] flex-col overflow-hidden shadow-[1px_0_4px_rgba(0,0,0,0.06)]">
          {renderSidebar()}
        </div>

        {/* ── MAIN CONTENT ────────────────────────────────────────────── */}
        <div className="flex-1 flex flex-col overflow-hidden min-h-0 bg-[#f0f2f5]">
          {viewMode === 'all' && !loading && (
            <div className={`shrink-0 ${TAB_CONTENT_PADDING} pb-0`}>
              <ContactsFilterBar
                filters={contactFilters}
                onFiltersChange={setContactFilters}
                groups={groups}
                campaigns={campaigns}
                tagOptions={availableTags}
                tagsLoading={tagsLoading}
                cityOptions={availableCities}
                statusCounts={statusCounts}
                matchedCount={matchedCount}
                onExport={handleExportContacts}
                onOpenColumns={() => setShowColumnsModal(true)}
                exportDisabled={filterPoolLoading || membershipLoading || campaignContactsLoading}
                filtersLoading={filterPoolLoading || membershipLoading || campaignContactsLoading}
              />
            </div>
          )}

          {/* Content body */}
          <div ref={mainScrollRef} className={`flex-1 overflow-y-auto min-h-0 ${TAB_CONTENT_PADDING} ${viewMode === 'all' && !loading ? 'pt-2' : ''}`}>
            {loading ? (
              <ContactListSkeleton />
            ) : viewMode === 'add' ? (
              <div className="w-full h-full min-h-0">
                <AddContactView
                  suggestedTags={availableTags}
                  onCancel={() => setViewMode('all')}
                  onSuccess={() => {
                    setSearchQuery('');
                    setSearchResults([]);
                    setViewMode('all');
                    fetchData(1);
                  }}
                />
              </div>
            ) : viewMode === 'bulk-upload' ? (
              <div className="w-full h-full min-h-0">
                <BulkUploadView onCancel={() => setViewMode('all')} onSuccess={() => { setViewMode('all'); fetchData(1); }} />
              </div>
            ) : searchLoading && isApiSearchActive ? (
              <ContactListSkeleton />
            ) : groupContactsLoading && isGroupView ? (
              <ContactListSkeleton />
            ) : campaignContactsLoading && isCampaignFilterActive ? (
              <ContactListSkeleton />
            ) : filteredContacts.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-4 p-10">
                <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center shadow-sm">
                  <Search size={28} className="text-[#aebac1]" />
                </div>
                <div className="text-center">
                  <p className="text-[15px] font-semibold text-[#111b21]">{t('allContacts.noContactsFound')}</p>
                  <p className="text-[13px] text-[#667781] mt-1">
                    {isApiSearchActive
                      ? ac('noSearchMatches', { query: searchQuery.trim() })
                      : t('allContacts.adjustFilters')}
                  </p>
                </div>
              </div>
            ) : (
              <div className={CONTACTS_TABLE_PANEL_CLASS}>
                {isGroupView && activeGroup && (
                  <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#dbeafe] bg-[#eff6ff]">
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold text-[#1e40af] uppercase tracking-wide">{t('allContacts.groupLabel')}</p>
                      <p className="text-[14px] font-semibold text-[#111b21] truncate">
                        {getAudienceGroupName(activeGroup)}
                      </p>
                      {getAudienceGroupDescription(activeGroup) && (
                        <p className="text-[12px] text-[#667781] mt-0.5 truncate">
                          {getAudienceGroupDescription(activeGroup)}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] font-semibold text-[#1e40af] bg-white border border-[#93c5fd] px-2.5 py-1 rounded-full">
                        {(() => {
                          const count = getAudienceGroupMemberCount(activeGroup) || groupPagination.totalItems || filteredContacts.length;
                          return count === 1
                            ? t('allContacts.membersCountOne')
                            : ac('membersCount', { count });
                        })()}
                      </span>
                      <button
                        type="button"
                        onClick={openAddMembersModal}
                        disabled={addingMembersLoading}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[11px] font-semibold text-[#1e40af] bg-white border border-[#93c5fd] hover:bg-[#dbeafe] transition-colors disabled:opacity-50"
                      >
                        <UserPlus size={13} />
                        {t('allContacts.addMembers')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowEditGroupModal(true)}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[11px] font-semibold text-[#667781] bg-white border border-[#e9edef] hover:bg-[#f0f2f5] transition-colors"
                      >
                        <Pencil size={13} />
                        {t('allContacts.edit')}
                      </button>
                    </div>
                  </div>
                )}

                <div className="relative flex-1 min-h-0">
                  {(pageLoading || searchLoading || groupContactsLoading || campaignContactsLoading) && (
                    <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/70 backdrop-blur-[1px]">
                      <Loader2 size={24} className="text-[#1d4ed8] animate-spin" />
                    </div>
                  )}

                  {isGroupView ? (
                    <div className="w-full overflow-x-auto">
                      <div className="min-w-[720px]">
                        <div className={`${CONTACT_TABLE_GRID} border-b border-[#e9edef] bg-[#f8fafc] px-4 py-2.5`}>
                          <p className="text-[11px] font-semibold text-[#667781] text-center">#</p>
                          <div aria-hidden />
                          <p className="text-[11px] font-semibold text-[#667781]">{ac('table.conversation')}</p>
                          <p className="text-[11px] font-semibold text-[#667781] flex items-center gap-1">
                            <button onClick={() => setSortConfig({ key: 'contact_name', direction: sortConfig.direction === 'asc' ? 'desc' : 'asc' })} className="flex items-center gap-1 hover:text-[#111b21] transition-colors">
                              {ac('table.name')} <ArrowUpDown size={10} />
                            </button>
                          </p>
                          <p className="text-[11px] font-semibold text-[#667781]">{ac('table.phoneNumber')}</p>
                          <p className="text-[11px] font-semibold text-[#667781]">{ac('table.tags')}</p>
                          <p className="text-[11px] font-semibold text-[#667781]">{ac('table.actions')}</p>
                        </div>

                        <AnimatePresence mode="popLayout">
                          {filteredContacts.map((contact, index) => (
                            <ContactRow
                              key={contact.id}
                              contact={contact}
                              serialNumber={getContactSerialNumber(
                                index,
                                groupCurrentPage,
                                CONTACTS_PAGE_LIMIT,
                                usesGroupPaginatedSerial,
                              )}
                              selected={selectedContacts.includes(contact.id)}
                              onSelect={() => handleSelectContact(contact.id)}
                              onEdit={() => { setActiveContact(contact); setShowEditModal(true); }}
                              onAddTag={(tag) => handleAddTagToContact(contact, tag)}
                              onRemoveFromGroup={() => handleRemoveFromGroup(contact)}
                              removingFromGroup={removingContactId === contact.id}
                            />
                          ))}
                        </AnimatePresence>
                      </div>
                    </div>
                  ) : (
                    <AllContactsTable
                      scrollContainerRef={mainScrollRef}
                      contacts={filteredContacts}
                      currentPage={usesClientPagination ? filteredPage : currentPage}
                      pageSize={CONTACTS_PAGE_LIMIT}
                      usePaginatedSerial={usesPaginatedSerial}
                      visibleColumns={visibleColumns}
                      selectedIds={selectedContacts}
                      onSort={(key) => setSortConfig({
                        key,
                        direction: sortConfig.key === key && sortConfig.direction === 'asc' ? 'desc' : 'asc',
                      })}
                      onSelect={handleSelectContact}
                      onEdit={(contact) => { setActiveContact(contact); setShowEditModal(true); }}
                    />
                  )}
                </div>

                {viewMode === 'all' && !isApiSearchActive && usesClientPagination && (
                  <ContactsPagination
                    currentPage={filteredPage}
                    totalPages={Math.max(1, Math.ceil(filteredContactsAll.length / CONTACTS_PAGE_LIMIT))}
                    totalItems={filteredContactsAll.length}
                    pageSize={CONTACTS_PAGE_LIMIT}
                    loading={filterPoolLoading || membershipLoading || campaignContactsLoading}
                    onPageChange={handleFilteredPageChange}
                  />
                )}

                {viewMode === 'all' && !isApiSearchActive && !usesClientPagination && (
                  <ContactsPagination
                    currentPage={currentPage}
                    totalPages={pagination.totalPages}
                    totalItems={pagination.totalItems}
                    pageSize={CONTACTS_PAGE_LIMIT}
                    loading={pageLoading}
                    onPageChange={handlePageChange}
                  />
                )}

                {isGroupView && !groupContactsLoading && groupPagination.totalItems > 0 && (
                  <ContactsPagination
                    currentPage={groupCurrentPage}
                    totalPages={groupPagination.totalPages}
                    totalItems={groupPagination.totalItems}
                    pageSize={CONTACTS_PAGE_LIMIT}
                    loading={groupContactsLoading}
                    onPageChange={handleGroupPageChange}
                  />
                )}

                {isApiSearchActive && !searchLoading && filteredContacts.length > 0 && (
                  <div className="border-t border-[#e9edef] bg-[#f8fafc] px-4 py-3">
                    <p className="text-[11px] font-medium text-[#667781] text-center sm:text-left">
                      {ac('searchResultsFound', {
                        count: filteredContacts.length,
                        countSuffix: filteredContacts.length === 1 ? '' : 's',
                        query: searchQuery.trim(),
                      })}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Edit modal ──────────────────────────────────────────────────── */}
      <AnimatePresence>
        {showEditModal && activeContact && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 20 }}
              className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl relative overflow-hidden border border-[#e9edef] max-h-[92vh] flex flex-col"
            >
              <EditContactView
                contact={activeContact}
                suggestedTags={availableTags}
                onCancel={() => { setShowEditModal(false); setActiveContact(null); }}
                onSuccess={handleEditContact}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {showCreateGroupWizard && (
        <CreateGroupWizard
          key={`${wizardInitialStep}-${wizardInitialSelected.join('-')}`}
          contacts={selectionContacts.length > 0 ? selectionContacts : contacts}
          contactsLoading={selectionContactsLoading}
          initialSelected={wizardInitialSelected}
          initialStep={wizardInitialStep}
          creating={groupCreating}
          onCancel={() => !groupCreating && setShowCreateGroupWizard(false)}
          onCreate={({ groupName, description, memberIds }) =>
            handleCreateGroup(groupName, memberIds, description)
          }
        />
      )}

      {showEditGroupModal && activeGroup && (
        <EditGroupModal
          group={activeGroup}
          saving={groupSaving}
          archiving={groupArchiving}
          onCancel={() => setShowEditGroupModal(false)}
          onSave={handleUpdateGroup}
          onArchive={handleArchiveGroup}
        />
      )}

      {showGroupPickerModal && selectedContacts.length > 0 && (
        <GroupPickerModal
          groups={groups}
          contactCount={selectedContacts.length}
          onCancel={() => setShowGroupPickerModal(false)}
          onSelect={(group) => handleAddMembersToGroup(group.id, selectedContacts)}
        />
      )}

      {showAddMembersModal && selectedGroupId && (
        <CreateListView
          asModal
          contacts={addMembersPool}
          excludeContactIds={groupMemberExcludeIds}
          title={t('allContacts.contactPicker.title')}
          subtitle={ac('contactPicker.subtitle', { groupName: getAudienceGroupName(activeGroup) })}
          proceedLabel={addingMembersLoading ? t('allContacts.contactPicker.adding') : t('allContacts.contactPicker.addToGroup')}
          proceedDisabled={addingMembersLoading}
          onCancel={() => !addingMembersLoading && setShowAddMembersModal(false)}
          onProceed={(ids) => handleAddMembersToGroup(selectedGroupId, ids)}
        />
      )}

      <ContactsColumnsModal
        open={showColumnsModal}
        onClose={() => setShowColumnsModal(false)}
        visibleColumnIds={visibleColumnIds}
        onChange={setVisibleColumnIds}
        title={ac('filterBar.columnsTitle')}
        resetLabel={ac('filterBar.columnsReset')}
        doneLabel={t('allContacts.apply')}
      />
    </PageWrapper>
  );
};

export default AllContactsPage;
