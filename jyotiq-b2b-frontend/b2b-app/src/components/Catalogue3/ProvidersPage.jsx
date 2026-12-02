import React, { useEffect, useMemo, useState } from 'react';
import { Link2, Plus, ShoppingCart, UserPlus, Users } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { addAssignedProviderId, getAssignedProviderIds, syncAssignedProviderIds } from './catalogue3AssignmentCache';
import { getProvidersForService, getServices, listSubServices } from './catalogue3Api';
import { providerIdsFromSubServiceAssignments } from './catalogue3Utils';
import CatalogEntityCard from './CatalogEntityCard';
import ServicesGridSkeleton from './ServicesGridSkeleton';
import AddProviderModal from './AddProviderModal';
import AssignProviderModal from './AssignProviderModal';
import { catalogue3CountUnit, useCatalogue3T } from './catalogue3I18n';
import LayerPageShell, { EntityGrid, PrimaryHeaderButton } from './LayerPageShell';
import { entityId, entityName, matchesSearch } from './catalogue3Utils';
import '../Catalog/CatalogPage.css';

const BASE = '/dashboard/orders/catalogue3';

export default function ProvidersPage() {
  const navigate = useNavigate();
  const tx = useCatalogue3T();
  const { serviceId, subServiceId } = useParams();
  const location = useLocation();

  const [parentService, setParentService] = useState(() => location?.state?.service ?? null);
  const [subService, setSubService] = useState(() => location?.state?.subService ?? null);
  const [loadingMeta, setLoadingMeta] = useState(() => !location?.state?.subService);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [showAssign, setShowAssign] = useState(false);

  const filtered = useMemo(
    () => providers.filter((p) => matchesSearch(p, search)),
    [providers, search],
  );

  useEffect(() => {
    let mounted = true;
    const loadMeta = async () => {
      if (subService && String(entityId(subService)) === String(subServiceId)) {
        setLoadingMeta(false);
        return;
      }
      setLoadingMeta(true);
      try {
        const [servicesRes, subServicesRes] = await Promise.all([
          getServices(),
          listSubServices(serviceId),
        ]);
        const services = Array.isArray(servicesRes?.data) ? servicesRes.data : [];
        const subs = Array.isArray(subServicesRes?.data) ? subServicesRes.data : [];
        const parent = services.find((s) => String(entityId(s)) === String(serviceId));
        const sub = subs.find((s) => String(entityId(s)) === String(subServiceId));
        if (!mounted) return;
        setParentService(parent ?? null);
        setSubService(sub ?? null);
        if (sub) {
          syncAssignedProviderIds(subServiceId, providerIdsFromSubServiceAssignments(sub));
        }
        if (!sub) toast.error(tx('subServiceNotFound'));
      } catch (e) {
        if (!mounted) return;
        toast.error(e.message || tx('failedLoadSubService'));
        setSubService(null);
      } finally {
        if (mounted) setLoadingMeta(false);
      }
    };
    loadMeta();
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceId, subServiceId]);

  const loadProviders = async (subServiceRecord = subService) => {
    if (!subServiceId) return;
    setLoading(true);
    try {
      const cachedIds = getAssignedProviderIds(subServiceId);
      const res = await getProvidersForService(subServiceId, {
        status: 'ACTIVE',
        subService: subServiceRecord,
        assignedProviderIds: cachedIds,
      });
      setProviders(Array.isArray(res?.data) ? res.data : []);
    } catch (e) {
      toast.error(e.message || tx('failedLoadProviders'));
      setProviders([]);
    } finally {
      setLoading(false);
    }
  };

  const refreshSubServiceAndProviders = async () => {
    try {
      const subServicesRes = await listSubServices(serviceId);
      const subs = Array.isArray(subServicesRes?.data) ? subServicesRes.data : [];
      const sub = subs.find((s) => String(entityId(s)) === String(subServiceId));
      if (sub) {
        setSubService(sub);
        syncAssignedProviderIds(subServiceId, providerIdsFromSubServiceAssignments(sub));
        await loadProviders(sub);
        return;
      }
    } catch { /* fall through */ }
    await loadProviders();
  };

  useEffect(() => {
    if (loadingMeta || !subServiceId) return;
    setProviders([]);
    loadProviders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subServiceId, loadingMeta]);

  const handleOpen = (provider) => {
    const id = entityId(provider);
    if (!id) {
      toast.error(tx('missingProviderId'));
      return;
    }
    navigate(
      `${BASE}/service/${serviceId}/subservice/${subServiceId}/provider/${id}`,
      { state: { service: parentService, subService, provider } },
    );
  };

  const subName = entityName(subService);
  const backTo = `${BASE}/service/${serviceId}`;

  return (
    <>
      <Toaster position="top-right" />
      <LayerPageShell
        title={subName}
        subtitle={tx('providers')}
        icon={ShoppingCart}
        backTo={backTo}
        backState={parentService ? { service: parentService } : undefined}
        backLabel={tx('backToSubServices')}
        loading={loadingMeta}
        loadingLabel={tx('loading')}
        notFound={!loadingMeta && !subService}
        notFoundSubtitle={tx('subServiceNotFoundSubtitle')}
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder={tx('searchProviders')}
        layerTitle={tx('providers')}
        layerSubtitle={tx('layerSubService', undefined, { name: subName })}
        count={loading ? null : filtered.length}
        countLabel={catalogue3CountUnit(tx, filtered.length, 'unitProvider', 'unitProviders')}
        headerRight={
          <div className="flex flex-wrap items-center gap-2">
            <PrimaryHeaderButton onClick={() => setShowAssign(true)}>
              <Link2 size={14} />
              {tx('assign')}
            </PrimaryHeaderButton>
            <PrimaryHeaderButton onClick={() => setShowAdd(true)}>
              <UserPlus size={14} />
              {tx('addProvider')}
            </PrimaryHeaderButton>
          </div>
        }
        emptyIcon={Users}
        emptyTitle={tx('noProvidersTitle')}
        emptyDescription={tx('noProvidersDescHeader')}
        emptyAction={tx('addProvider')}
        onEmptyAction={() => setShowAdd(true)}
      >
        {loading ? (
          <ServicesGridSkeleton statusMessage={tx('loadingProviders')} />
        ) : (
          <EntityGrid
            empty={filtered.length === 0}
            emptyIcon={Users}
            emptyTitle={tx('noProvidersTitle')}
            emptyDescription={
              search
                ? tx('noProvidersSearchDesc')
                : tx('noProvidersDesc')
            }
            emptyAction={tx('addProvider')}
            onEmptyAction={() => setShowAdd(true)}
          >
            {filtered.map((p) => (
              <CatalogEntityCard
                key={entityId(p)}
                item={p}
                actionLabel={tx('actionVariants')}
                onAction={handleOpen}
                meta={
                  p?.meta?.rating != null
                    ? tx('ratingMeta', undefined, { rating: p.meta.rating })
                    : p?.meta?.specializations?.length
                      ? p.meta.specializations.join(', ')
                      : null
                }
              />
            ))}
          </EntityGrid>
        )}
      </LayerPageShell>

      {showAdd ? (
        <AddProviderModal
          open
          subServiceId={subServiceId}
          onClose={() => setShowAdd(false)}
          onSaved={async (createdProvider) => {
            setShowAdd(false);
            if (createdProvider) {
              addAssignedProviderId(subServiceId, entityId(createdProvider));
            }
            await refreshSubServiceAndProviders();
          }}
        />
      ) : null}

      {showAssign ? (
        <AssignProviderModal
          open
          subServiceId={subServiceId}
          assignedProviders={providers}
          onClose={() => setShowAssign(false)}
          onSaved={async (assigned, assignmentRow) => {
            setShowAssign(false);
            const pid =
              assignmentRow?.provider_id ??
              assignmentRow?.providerId ??
              entityId(assigned);
            if (pid) addAssignedProviderId(subServiceId, pid);
            await refreshSubServiceAndProviders();
          }}
        />
      ) : null}
    </>
  );
}
