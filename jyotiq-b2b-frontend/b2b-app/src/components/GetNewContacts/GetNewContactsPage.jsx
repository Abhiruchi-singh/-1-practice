import { useEffect, useMemo, useRef, useState } from 'react';
import { UserSearch } from 'lucide-react';
import PageWrapper from '../Layout/PageWrapper';
import { useFeedbackPopup } from '../shared/feedbackPopup';
import { useTenantDefaults } from '../../stores/tenantDefaultsStore';
import marketingService from '../../services/marketingService';
import SearchForm from './components/SearchForm';
import PlacesResultsList from './components/PlacesResultsList';
import ResultsToolbar from './components/ResultsToolbar';
import { INITIAL_SEARCH_FORM } from './constants/searchForm';
import { getPlacesSearchEntity } from './constants/businessTypes';
import {
  isPlacesApiSuccess,
  mergePlacesResults,
  normalizePlacesResponse,
  parsePlacesPagination,
} from './utils/responseParser';
import { getAddablePlaces, placeToBulkContact, placesToBulkContacts } from './utils/bulkContactMapper';
import { useGetNewContactsTranslations } from './hooks/useGetNewContactsTranslations';

const toCountryIso = (code) => String(code || '').trim().toLowerCase();

const GetNewContactsPage = () => {
  const { gt, getBusinessTypeLabel } = useGetNewContactsTranslations();
  const popup = useFeedbackPopup();
  const tenantDefaults = useTenantDefaults();
  const defaultCountryIso = toCountryIso(tenantDefaults.countryCode);
  const userPickedCountryRef = useRef(false);

  const [form, setForm] = useState(() => ({
    ...INITIAL_SEARCH_FORM,
    country: toCountryIso(tenantDefaults.countryCode) || INITIAL_SEARCH_FORM.country,
  }));
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [pageIndex, setPageIndex] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [totalItems, setTotalItems] = useState(0);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [addedIds, setAddedIds] = useState(() => new Set());
  const [addingIds, setAddingIds] = useState(() => new Set());
  const [bulkLoading, setBulkLoading] = useState(false);

  // Keep country in sync with Zustand defaults until the user (or location pick) changes it.
  useEffect(() => {
    if (!defaultCountryIso || userPickedCountryRef.current) return;
    setForm((prev) => (prev.country === defaultCountryIso ? prev : { ...prev, country: defaultCountryIso }));
  }, [defaultCountryIso]);

  const addablePlaces = useMemo(() => getAddablePlaces(places), [places]);
  const addableIds = useMemo(
    () => new Set(addablePlaces.filter((p) => !addedIds.has(p.id)).map((p) => p.id)),
    [addablePlaces, addedIds],
  );

  const resetSelectionState = () => {
    setSelectedIds(new Set());
    setAddedIds(new Set());
    setAddingIds(new Set());
  };

  const resetPaginationState = () => {
    setPageIndex(1);
    setHasMore(false);
    setTotalItems(0);
  };

  const updateField = (field, value) => {
    if (field === 'country') userPickedCountryRef.current = true;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleLocationSelect = (location) => {
    if (!location?.formattedAddress) return;

    if (location.countryCode) userPickedCountryRef.current = true;

    setForm((prev) => ({
      ...prev,
      address: location.formattedAddress,
      ...(location.countryCode ? { country: location.countryCode } : {}),
    }));
  };

  const uploadContacts = async (targetPlaces) => {
    const pendingPlaces = targetPlaces.filter(
      (place) => place.canAddToContacts && !addedIds.has(place.id),
    );

    if (!pendingPlaces.length) {
      popup.info(gt('nothingToAdd'));
      return { ok: false, count: 0 };
    }

    const contacts = placesToBulkContacts(pendingPlaces, {
      entity: form.entity.trim(),
      source: 'get_new_contacts',
    });

    if (!contacts.length) {
      popup.error(gt('invalidContacts'));
      return { ok: false, count: 0 };
    }

    const res = await marketingService.uploadBulkContact(contacts);

    if (res.responseCode !== '00') {
      popup.error(res.responseMessage || gt('addFailed'));
      return { ok: false, count: 0 };
    }

    setAddedIds((prev) => {
      const next = new Set(prev);
      pendingPlaces.forEach((place) => next.add(place.id));
      return next;
    });

    setSelectedIds((prev) => {
      const next = new Set(prev);
      pendingPlaces.forEach((place) => next.delete(place.id));
      return next;
    });

    return { ok: true, count: contacts.length };
  };

  const fetchPlaces = async ({ page = 1, append = false } = {}) => {
    const address = form.address.trim();

    if (!address) {
      popup.error(gt('validationRequired'));
      return;
    }

    const entity = getPlacesSearchEntity(form.entity);

    try {
      if (append) setLoadingMore(true);
      else setLoading(true);

      const res = await marketingService.getPlacesWithContacts({
        entity,
        address,
        country: form.country,
        limit: form.limit,
        radius: form.radius,
        pageIndex: page,
      });

      if (!isPlacesApiSuccess(res)) {
        if (!append) setPlaces([]);
        popup.error(res?.responseMessage || (append ? gt('loadMoreFailed') : gt('searchFailed')));
        return;
      }

      const normalized = normalizePlacesResponse(res);
      const pagination = parsePlacesPagination(res, page, form.limit);

      setPlaces((prev) => (append ? mergePlacesResults(prev, normalized) : normalized));
      setPageIndex(pagination.currentPage);
      setHasMore(pagination.hasMore);
      setTotalItems(pagination.totalItems);

      if (!append) {
        if (!normalized.length) {
          popup.info(gt('noResultsToast'));
        } else {
          popup.success(gt('searchSuccess', { count: normalized.length }));
        }
      } else if (!normalized.length) {
        setHasMore(false);
        popup.info(gt('noMoreResults'));
      }
    } catch {
      if (!append) setPlaces([]);
      popup.error(append ? gt('loadMoreFailed') : gt('searchFailed'));
    } finally {
      if (append) setLoadingMore(false);
      else setLoading(false);
    }
  };

  const handleSearch = async () => {
    setHasSearched(true);
    resetSelectionState();
    resetPaginationState();
    await fetchPlaces({ page: 1, append: false });
  };

  const handleLoadMore = async () => {
    if (!hasMore || loadingMore || loading) return;
    await fetchPlaces({ page: pageIndex + 1, append: true });
  };

  const handleAddPlace = async (place) => {
    if (!place?.canAddToContacts || addedIds.has(place.id)) return;

    const contact = placeToBulkContact(place, {
      entity: form.entity.trim(),
      source: 'get_new_contacts',
    });

    if (!contact) {
      popup.error(gt('invalidContact'));
      return;
    }

    try {
      setAddingIds((prev) => new Set(prev).add(place.id));
      const res = await marketingService.uploadBulkContact([contact]);

      if (res.responseCode === '00') {
        setAddedIds((prev) => new Set(prev).add(place.id));
        setSelectedIds((prev) => {
          const next = new Set(prev);
          next.delete(place.id);
          return next;
        });
        popup.success(gt('addSuccess', { count: 1 }));
      } else {
        popup.error(res.responseMessage || gt('addFailed'));
      }
    } catch {
      popup.error(gt('addFailed'));
    } finally {
      setAddingIds((prev) => {
        const next = new Set(prev);
        next.delete(place.id);
        return next;
      });
    }
  };

  const handleAddSelected = async () => {
    const selectedPlaces = addablePlaces.filter(
      (place) => selectedIds.has(place.id) && !addedIds.has(place.id),
    );

    if (!selectedPlaces.length) {
      popup.info(gt('nothingToAdd'));
      return;
    }

    try {
      setBulkLoading(true);
      const result = await uploadContacts(selectedPlaces);
      if (result.ok) {
        popup.success(gt('addSuccess', { count: result.count }));
      }
    } catch {
      popup.error(gt('addFailed'));
    } finally {
      setBulkLoading(false);
    }
  };

  const handleAddAll = async () => {
    const pendingPlaces = addablePlaces.filter((place) => !addedIds.has(place.id));

    if (!pendingPlaces.length) {
      popup.info(gt('allAlreadyAdded'));
      return;
    }

    try {
      setBulkLoading(true);
      const result = await uploadContacts(pendingPlaces);
      if (result.ok) {
        popup.success(gt('addSuccess', { count: result.count }));
      }
    } catch {
      popup.error(gt('addFailed'));
    } finally {
      setBulkLoading(false);
    }
  };

  const handleToggleSelect = (placeId) => {
    if (!addableIds.has(placeId)) return;

    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(placeId)) next.delete(placeId);
      else next.add(placeId);
      return next;
    });
  };

  const handleSelectAll = () => {
    setSelectedIds(new Set(addableIds));
  };

  const handleDeselectAll = () => {
    setSelectedIds(new Set());
  };

  const resultsCountLabel = useMemo(() => {
    if (!hasSearched || loading || !places.length) return null;
    if (totalItems > places.length) {
      return gt('resultsShowing', { loaded: places.length, total: totalItems });
    }
    return gt('resultsCount', { count: places.length });
  }, [gt, hasSearched, loading, places.length, totalItems]);

  return (
    <PageWrapper
      title={gt('pageTitle')}
      subtitle={gt('pageSubtitle')}
      icon={UserSearch}
    >
      <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5">
        <div className="mx-auto max-w-4xl space-y-4">
          <SearchForm
            form={form}
            onChange={updateField}
            onLocationSelect={handleLocationSelect}
            onSubmit={handleSearch}
            loading={loading}
            defaultCountryIso={defaultCountryIso}
            t={gt}
            getBusinessTypeLabel={getBusinessTypeLabel}
          />

          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[13px] font-semibold text-[#111b21]">
                {gt('resultsTitle')}
              </h2>
              {resultsCountLabel && (
                <span className="text-[11px] text-[#667781]">
                  {resultsCountLabel}
                </span>
              )}
            </div>

            {hasSearched && !loading && addablePlaces.length > 0 && (
              <ResultsToolbar
                addableCount={addableIds.size}
                selectedCount={[...selectedIds].filter((id) => addableIds.has(id)).length}
                onSelectAll={handleSelectAll}
                onDeselectAll={handleDeselectAll}
                onAddSelected={handleAddSelected}
                onAddAll={handleAddAll}
                bulkLoading={bulkLoading}
                t={gt}
              />
            )}

            <PlacesResultsList
              places={places}
              hasSearched={hasSearched}
              loading={loading}
              loadingMore={loadingMore}
              hasMore={hasMore}
              onLoadMore={handleLoadMore}
              selectedIds={selectedIds}
              addedIds={addedIds}
              addingIds={addingIds}
              onToggleSelect={handleToggleSelect}
              onAddPlace={handleAddPlace}
              t={(key, replacements) => gt(key, replacements)}
            />
          </div>
        </div>
      </div>
    </PageWrapper>
  );
};

export default GetNewContactsPage;
