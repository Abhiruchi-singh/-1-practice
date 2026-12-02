import React, { useEffect, useMemo, useState } from 'react';
import { Layers, Plus, ShoppingCart } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { useLocation, useParams } from 'react-router-dom';
import { getProviders, getVariants } from './catalogue3Api';
import ServicesGridSkeleton from './ServicesGridSkeleton';
import AddVariantModal from './AddVariantModal';
import VariantCard from './VariantCard';
import { catalogue3CountUnit, useCatalogue3T } from './catalogue3I18n';
import LayerPageShell, { EntityGrid, PrimaryHeaderButton } from './LayerPageShell';
import { entityId, entityName, matchesSearch } from './catalogue3Utils';
import '../Catalog/CatalogPage.css';

const BASE = '/dashboard/orders/catalogue3';

export default function VariantsPage() {
  const tx = useCatalogue3T();
  const { serviceId, subServiceId, providerId } = useParams();
  const location = useLocation();

  const [subService, setSubService] = useState(() => location?.state?.subService ?? null);
  const [provider, setProvider] = useState(() => location?.state?.provider ?? null);
  const [loadingMeta, setLoadingMeta] = useState(() => !location?.state?.provider);
  const [variants, setVariants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [editTarget, setEditTarget] = useState(null);

  const filtered = useMemo(
    () => variants.filter((v) => matchesSearch(v, search)),
    [variants, search],
  );

  useEffect(() => {
    let mounted = true;
    const loadMeta = async () => {
      if (provider && String(entityId(provider)) === String(providerId)) {
        setLoadingMeta(false);
        return;
      }
      setLoadingMeta(true);
      try {
        const res = await getProviders();
        const list = Array.isArray(res?.data) ? res.data : [];
        const found = list.find((p) => String(entityId(p)) === String(providerId));
        if (!mounted) return;
        setProvider(found ?? null);
      } catch {
        if (!mounted) return;
      } finally {
        if (mounted) setLoadingMeta(false);
      }
    };
    loadMeta();
    return () => { mounted = false; };
  }, [providerId, provider]);

  const variantServiceId = subServiceId ?? serviceId;
  const isDirectServiceProvider = !subServiceId;

  const loadVariants = async () => {
    if (!variantServiceId) return;
    setLoading(true);
    try {
      const res = await getVariants(variantServiceId, { providerId, status: 'ACTIVE' });
      setVariants(Array.isArray(res?.data) ? res.data : []);
    } catch (e) {
      toast.error(e.message || tx('failedLoadVariants'));
      setVariants([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!variantServiceId) return;
    loadVariants();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variantServiceId, providerId]);

  const providerName = entityName(provider);
  const subName = entityName(subService);
  const parentName = entityName(location?.state?.service);
  const backTo = isDirectServiceProvider
    ? `${BASE}/service/${serviceId}`
    : `${BASE}/service/${serviceId}/subservice/${subServiceId}`;
  const backState = isDirectServiceProvider
    ? { service: location?.state?.service ?? null }
    : {
      service: location?.state?.service ?? null,
      subService: subService ?? location?.state?.subService ?? null,
    };
  const backLabel = isDirectServiceProvider ? tx('backToServiceProviders') : tx('backToProviders');
  const layerSubtitle = isDirectServiceProvider
    ? tx('layerUnder', undefined, { name: parentName || tx('providers') })
    : tx('layerVariantsMeta', undefined, {
      provider: providerName,
      subService: subName || tx('layerSubServiceFallback'),
    });

  return (
    <>
      <Toaster position="top-right" />
      <LayerPageShell
        title={providerName}
        subtitle={tx('variants')}
        icon={ShoppingCart}
        backTo={backTo}
        backState={backState}
        backLabel={backLabel}
        loading={loadingMeta}
        loadingLabel={tx('loading')}
        notFound={!loadingMeta && !provider}
        notFoundSubtitle={tx('providerNotFound')}
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder={tx('searchVariants')}
        layerTitle={tx('variants')}
        layerSubtitle={layerSubtitle}
        count={loading ? null : filtered.length}
        countLabel={catalogue3CountUnit(tx, filtered.length, 'unitVariant', 'unitVariants')}
        headerRight={
          <PrimaryHeaderButton onClick={() => setShowAdd(true)}>
            <Plus size={14} />
            {tx('addVariant')}
          </PrimaryHeaderButton>
        }
        emptyIcon={Layers}
        emptyTitle={tx('noVariantsTitle')}
        emptyDescription={tx('noVariantsDescProvider')}
        emptyAction={tx('addVariant')}
        onEmptyAction={() => setShowAdd(true)}
      >
        {loading ? (
          <ServicesGridSkeleton statusMessage={tx('loadingVariants')} />
        ) : (
          <EntityGrid
            empty={filtered.length === 0}
            emptyIcon={Layers}
            emptyTitle={tx('noVariantsTitle')}
            emptyDescription={search ? tx('noVariantsSearchDesc') : tx('noVariantsDesc')}
            emptyAction={tx('addVariant')}
            onEmptyAction={() => setShowAdd(true)}
          >
            {filtered.map((v) => (
              <VariantCard
                key={entityId(v) ?? v.externalId}
                variant={v}
                editLabel={tx('actionEdit')}
                onEdit={setEditTarget}
              />
            ))}
          </EntityGrid>
        )}
      </LayerPageShell>

      {showAdd ? (
        <AddVariantModal
          open
          serviceId={variantServiceId}
          providerId={providerId}
          onClose={() => setShowAdd(false)}
          onSaved={() => {
            setShowAdd(false);
            loadVariants();
          }}
        />
      ) : null}

      {editTarget ? (
        <AddVariantModal
          open
          serviceId={variantServiceId}
          providerId={providerId}
          initialVariant={editTarget}
          onClose={() => setEditTarget(null)}
          onSaved={(updated) => {
            const id = entityId(editTarget);
            setEditTarget(null);
            if (updated && id != null) {
              setVariants((prev) => prev.map((v) => (
                String(entityId(v)) === String(id) ? { ...v, ...updated } : v
              )));
            } else {
              loadVariants();
            }
          }}
        />
      ) : null}
    </>
  );
}
