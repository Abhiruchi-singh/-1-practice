import React, { useEffect, useMemo, useState } from 'react';
import { Layers, Link2, Plus, ShoppingCart, UserPlus, Users } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { addAssignedProviderId, getAssignedProviderIds, syncAssignedProviderIds } from './catalogue3AssignmentCache';
import { addCachedSubService } from './catalogue3SubServiceCache';
import { getServiceLayerChoice, setServiceLayerChoice } from './catalogue3LayerChoiceCache';
import {
  deleteService,
  getProvidersForService,
  getServices,
  getVariants,
  listSubServices,
} from './catalogue3Api';
import CatalogEntityCard from './CatalogEntityCard';
import ServicesGridSkeleton from './ServicesGridSkeleton';
import AddServiceModal from './AddServiceModal';
import AddProviderModal from './AddProviderModal';
import AddVariantModal from './AddVariantModal';
import AssignProviderModal from './AssignProviderModal';
import DeleteConfirmDialog from './DeleteConfirmDialog';
import ServiceLayerEmptyChoice from './ServiceLayerEmptyChoice';
import VariantCard from './VariantCard';
import { catalogue3CountUnit, useCatalogue3T } from './catalogue3I18n';
import LayerPageShell, { EntityGrid, PrimaryHeaderButton } from './LayerPageShell';
import {
  entityId,
  entityName,
  getServiceLayerKind,
  isSoloVariant,
  matchesSearch,
  mergeServicesById,
  providerIdsFromSubServiceAssignments,
} from './catalogue3Utils';
import '../Catalog/CatalogPage.css';

const BASE = '/dashboard/orders/catalogue3';

export default function SubServicesPage() {
  const navigate = useNavigate();
  const tx = useCatalogue3T();
  const { serviceId } = useParams();
  const location = useLocation();

  const [parentService, setParentService] = useState(() => location?.state?.service ?? null);
  const [loadingParent, setLoadingParent] = useState(() => !location?.state?.service);
  const [subServices, setSubServices] = useState([]);
  const [variants, setVariants] = useState([]);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAddSubService, setShowAddSubService] = useState(false);
  const [showAddVariant, setShowAddVariant] = useState(false);
  const [showAddProvider, setShowAddProvider] = useState(false);
  const [showAssignProvider, setShowAssignProvider] = useState(false);
  const [showProviderEntryChoice, setShowProviderEntryChoice] = useState(false);
  const [editServiceTarget, setEditServiceTarget] = useState(null);
  const [editVariantTarget, setEditVariantTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [layerChoiceVersion, setLayerChoiceVersion] = useState(0);

  const dataLayerKind = useMemo(
    () => getServiceLayerKind({ subServices, variants, providers }),
    [subServices, variants, providers],
  );

  const layerKind = useMemo(
    () => dataLayerKind ?? getServiceLayerChoice(serviceId),
    [dataLayerKind, serviceId, layerChoiceVersion],
  );

  const soloVariants = useMemo(
    () => variants.filter(isSoloVariant),
    [variants],
  );

  const filteredSubServices = useMemo(
    () => subServices.filter((s) => matchesSearch(s, search)),
    [subServices, search],
  );

  const filteredVariants = useMemo(
    () => soloVariants.filter((v) => matchesSearch(v, search)),
    [soloVariants, search],
  );

  const filteredProviders = useMemo(
    () => providers.filter((p) => matchesSearch(p, search)),
    [providers, search],
  );

  const filtered = layerKind === 'variants'
    ? filteredVariants
    : layerKind === 'providers'
      ? filteredProviders
      : filteredSubServices;

  const isChoosingLayer = layerKind == null;

  useEffect(() => {
    if (dataLayerKind) {
      setServiceLayerChoice(serviceId, dataLayerKind);
    }
  }, [dataLayerKind, serviceId]);

  useEffect(() => {
    setShowProviderEntryChoice(false);
    setShowAddSubService(false);
    setShowAddVariant(false);
    setShowAddProvider(false);
    setShowAssignProvider(false);
    setSearch('');
  }, [serviceId]);

  useEffect(() => {
    let mounted = true;
    const resolveParent = async () => {
      if (parentService && String(entityId(parentService)) === String(serviceId)) {
        setLoadingParent(false);
        return;
      }
      setLoadingParent(true);
      try {
        const res = await getServices();
        const list = Array.isArray(res?.data) ? res.data : [];
        const found = list.find((s) => String(entityId(s)) === String(serviceId));
        if (!mounted) return;
        setParentService(found ?? null);
        if (found) {
          syncAssignedProviderIds(serviceId, providerIdsFromSubServiceAssignments(found));
        }
        if (!found) toast.error(tx('serviceNotFound'));
      } catch (e) {
        if (!mounted) return;
        toast.error(e.message || tx('failedLoadService'));
        setParentService(null);
      } finally {
        if (mounted) setLoadingParent(false);
      }
    };
    resolveParent();
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceId]);

  const loadLayerData = async (parentRecord = parentService) => {
    if (!serviceId) return;
    setLoading(true);
    try {
      const cachedIds = getAssignedProviderIds(serviceId);
      const [subRes, varRes, provRes] = await Promise.all([
        listSubServices(serviceId),
        getVariants(serviceId, { status: 'ACTIVE' }),
        getProvidersForService(serviceId, {
          status: 'ACTIVE',
          subService: parentRecord,
          assignedProviderIds: cachedIds,
        }),
      ]);
      setSubServices(Array.isArray(subRes?.data) ? subRes.data : []);
      setVariants(Array.isArray(varRes?.data) ? varRes.data : []);
      setProviders(Array.isArray(provRes?.data) ? provRes.data : []);
    } catch (e) {
      toast.error(e.message || tx('failedLoadSubServices'));
      setSubServices([]);
      setVariants([]);
      setProviders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!serviceId || loadingParent) return;
    loadLayerData(parentService);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceId, loadingParent, parentService]);

  const persistLayerChoice = (kind) => {
    setServiceLayerChoice(serviceId, kind);
    setLayerChoiceVersion((v) => v + 1);
  };

  const handleOpenSubService = (sub) => {
    const id = entityId(sub);
    if (!id) {
      toast.error(tx('missingSubServiceId'));
      return;
    }
    navigate(`${BASE}/service/${serviceId}/subservice/${id}`, {
      state: { service: parentService, subService: sub },
    });
  };

  const handleOpenProvider = (provider) => {
    const id = entityId(provider);
    if (!id) {
      toast.error(tx('missingProviderId'));
      return;
    }
    navigate(`${BASE}/service/${serviceId}/provider/${id}`, {
      state: { service: parentService, provider },
    });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const id = entityId(deleteTarget);
    setDeleting(true);
    try {
      await deleteService(id, serviceId);
      toast.success(tx('subServiceDeleted'));
      setSubServices((prev) => prev.filter((s) => String(entityId(s)) !== String(id)));
      setDeleteTarget(null);
    } catch (e) {
      toast.error(e.message || tx('failedDelete'));
    } finally {
      setDeleting(false);
    }
  };

  const parentName = entityName(parentService);

  const layerTitle = layerKind === 'variants'
    ? tx('variants')
    : layerKind === 'providers'
      ? tx('providers')
      : layerKind === 'subservices'
        ? tx('actionSubServices')
        : tx('layer2ChooseTitle');

  const layerSubtitle = layerKind
    ? tx('layerUnder', undefined, { name: parentName })
    : tx('layer2ChooseDesc');

  const countLabel = layerKind === 'variants'
    ? catalogue3CountUnit(tx, filtered.length, 'unitVariant', 'unitVariants')
    : layerKind === 'providers'
      ? catalogue3CountUnit(tx, filtered.length, 'unitProvider', 'unitProviders')
      : catalogue3CountUnit(tx, filtered.length, 'unitSubService', 'unitSubServices');

  const headerRight = layerKind === 'variants' ? (
    <PrimaryHeaderButton onClick={() => setShowAddVariant(true)}>
      <Plus size={14} />
      {tx('addVariant')}
    </PrimaryHeaderButton>
  ) : layerKind === 'providers' ? (
    <div className="flex flex-wrap items-center gap-2">
      <PrimaryHeaderButton onClick={() => setShowAssignProvider(true)}>
        <Link2 size={14} />
        {tx('assign')}
      </PrimaryHeaderButton>
      <PrimaryHeaderButton onClick={() => setShowAddProvider(true)}>
        <UserPlus size={14} />
        {tx('addProvider')}
      </PrimaryHeaderButton>
    </div>
  ) : layerKind === 'subservices' ? (
    <PrimaryHeaderButton onClick={() => setShowAddSubService(true)}>
      <Plus size={14} />
      {tx('addSubService')}
    </PrimaryHeaderButton>
  ) : null;

  const pageSubtitle = layerKind === 'variants'
    ? tx('variants')
    : layerKind === 'providers'
      ? tx('providers')
      : tx('subServices');

  const searchPlaceholder = layerKind === 'variants'
    ? tx('searchVariants')
    : layerKind === 'providers'
      ? tx('searchProviders')
      : tx('searchSubServices');

  const renderContent = () => {
    if (loading) {
      return <ServicesGridSkeleton statusMessage={tx('loadingSubServices')} />;
    }

    if (isChoosingLayer) {
      if (showProviderEntryChoice) {
        return (
          <ServiceLayerEmptyChoice
            title={tx('layer2ProviderChooseTitle')}
            description={tx('layer2ProviderChooseDesc')}
            addProviderLabel={tx('addProvider')}
            addVariantLabel={tx('assign')}
            onAddProvider={() => {
              setShowProviderEntryChoice(false);
              setShowAddProvider(true);
            }}
            onAddVariant={() => {
              setShowProviderEntryChoice(false);
              setShowAssignProvider(true);
            }}
            backLabel={tx('backToSetupOptions')}
            onBack={() => setShowProviderEntryChoice(false)}
            showAddSubService={false}
            orLabel={tx('or')}
          />
        );
      }

      return (
        <ServiceLayerEmptyChoice
          title={tx('layer2ChooseTitle')}
          description={tx('layer2ChooseDesc')}
          addProviderLabel={tx('addAssignProvider')}
          addVariantLabel={tx('addVariant')}
          addSubServiceLabel={tx('addSubService')}
          onAddProvider={() => setShowProviderEntryChoice(true)}
          onAddVariant={() => setShowAddVariant(true)}
          onAddSubService={() => setShowAddSubService(true)}
          orLabel={tx('or')}
        />
      );
    }

    if (layerKind === 'variants') {
      return (
        <EntityGrid
          empty={filteredVariants.length === 0}
          emptyIcon={Layers}
          emptyTitle={tx('noVariantsTitle')}
          emptyDescription={search ? tx('noVariantsSearchDesc') : tx('noVariantsDescSoloLayer')}
          emptyAction={tx('addVariant')}
          onEmptyAction={() => setShowAddVariant(true)}
        >
          {filteredVariants.map((v) => (
            <VariantCard
              key={entityId(v) ?? v.externalId}
              variant={v}
              editLabel={tx('actionEdit')}
              onEdit={setEditVariantTarget}
            />
          ))}
        </EntityGrid>
      );
    }

    if (layerKind === 'providers') {
      return (
        <EntityGrid
          empty={filteredProviders.length === 0}
          emptyIcon={Users}
          emptyTitle={tx('noProvidersTitle')}
          emptyDescription={search ? tx('noProvidersSearchDesc') : tx('noProvidersDescService')}
          emptyAction={tx('addProvider')}
          onEmptyAction={() => setShowAddProvider(true)}
        >
          {filteredProviders.map((p) => (
            <CatalogEntityCard
              key={entityId(p)}
              item={p}
              actionLabel={tx('actionVariants')}
              onAction={handleOpenProvider}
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
      );
    }

    return (
      <EntityGrid
        empty={filteredSubServices.length === 0}
        emptyIcon={Layers}
        emptyTitle={tx('noSubServicesTitle')}
        emptyDescription={search ? tx('noSubServicesSearchDesc') : tx('noSubServicesDesc')}
        emptyAction={tx('addSubService')}
        onEmptyAction={() => setShowAddSubService(true)}
      >
        {filteredSubServices.map((s) => (
          <CatalogEntityCard
            key={entityId(s)}
            item={s}
            actionLabel={tx('actionProviders')}
            onAction={handleOpenSubService}
            showEdit
            onEdit={setEditServiceTarget}
            showDelete
            onDelete={setDeleteTarget}
          />
        ))}
      </EntityGrid>
    );
  };

  return (
    <>
      <Toaster position="top-right" />
      <LayerPageShell
        title={parentName}
        subtitle={pageSubtitle}
        icon={ShoppingCart}
        backTo={BASE}
        backLabel={tx('backToServices')}
        loading={loadingParent}
        loadingLabel={tx('loadingService')}
        notFound={!loadingParent && !parentService}
        notFoundSubtitle={tx('serviceNotFoundParent')}
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder={searchPlaceholder}
        layerTitle={layerTitle}
        layerSubtitle={layerSubtitle}
        count={loading || isChoosingLayer ? null : filtered.length}
        countLabel={countLabel}
        headerRight={headerRight}
      >
        {renderContent()}
      </LayerPageShell>

      {showAddSubService ? (
        <AddServiceModal
          open
          parentId={serviceId}
          onClose={() => setShowAddSubService(false)}
          onSaved={(created) => {
            setShowAddSubService(false);
            setShowProviderEntryChoice(false);
            persistLayerChoice('subservices');
            if (created) {
              setSubServices((prev) => mergeServicesById([...prev, created]));
            }
            loadLayerData();
          }}
        />
      ) : null}

      {showAddVariant ? (
        <AddVariantModal
          open
          serviceId={serviceId}
          providerId={null}
          onClose={() => setShowAddVariant(false)}
          onSaved={() => {
            setShowAddVariant(false);
            setShowProviderEntryChoice(false);
            persistLayerChoice('variants');
            loadLayerData();
          }}
        />
      ) : null}

      {showAddProvider ? (
        <AddProviderModal
          open
          serviceId={serviceId}
          isSubService={false}
          onClose={() => {
            setShowAddProvider(false);
            if (layerKind == null) setShowProviderEntryChoice(true);
          }}
          onSaved={async (createdProvider) => {
            setShowAddProvider(false);
            setShowProviderEntryChoice(false);
            persistLayerChoice('providers');
            if (createdProvider) {
              addAssignedProviderId(serviceId, entityId(createdProvider));
            }
            await loadLayerData();
          }}
        />
      ) : null}

      {showAssignProvider ? (
        <AssignProviderModal
          open
          serviceId={serviceId}
          isSubService={false}
          assignedProviders={providers}
          onClose={() => {
            setShowAssignProvider(false);
            if (layerKind == null) setShowProviderEntryChoice(true);
          }}
          onSaved={async (assigned, assignmentRow) => {
            setShowAssignProvider(false);
            setShowProviderEntryChoice(false);
            persistLayerChoice('providers');
            const pid =
              assignmentRow?.provider_id ??
              assignmentRow?.providerId ??
              entityId(assigned);
            if (pid) addAssignedProviderId(serviceId, pid);
            await loadLayerData();
          }}
        />
      ) : null}

      {editServiceTarget ? (
        <AddServiceModal
          open
          parentId={serviceId}
          initialItem={editServiceTarget}
          onClose={() => setEditServiceTarget(null)}
          onSaved={(updated) => {
            const id = entityId(editServiceTarget);
            setEditServiceTarget(null);
            if (updated && id != null) {
              setSubServices((prev) => prev.map((s) => (
                String(entityId(s)) === String(id) ? { ...s, ...updated } : s
              )));
              addCachedSubService(serviceId, { ...editServiceTarget, ...updated });
            } else {
              loadLayerData();
            }
          }}
        />
      ) : null}

      {editVariantTarget ? (
        <AddVariantModal
          open
          serviceId={serviceId}
          providerId={null}
          initialVariant={editVariantTarget}
          onClose={() => setEditVariantTarget(null)}
          onSaved={(updated) => {
            const id = entityId(editVariantTarget);
            setEditVariantTarget(null);
            if (updated && id != null) {
              setVariants((prev) => prev.map((v) => (
                String(entityId(v)) === String(id) ? { ...v, ...updated } : v
              )));
            } else {
              loadLayerData();
            }
          }}
        />
      ) : null}

      <DeleteConfirmDialog
        open={!!deleteTarget}
        title={tx('deleteSubServiceTitle')}
        body={(
          <>
            {tx('deleteConfirmPrefix')}{' '}
            <strong>{entityName(deleteTarget)}</strong>
            {tx('deleteConfirmSuffix')}
          </>
        )}
        deleting={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
