import React, { useEffect, useMemo, useState } from 'react';
import { Layers, Plus, ShoppingCart } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import PageWrapper from '../Layout/PageWrapper';
import { EmptyState, SubPageWrapper } from '../ui';
import { deleteService, getServices } from './catalogue3Api';
import CatalogEntityCard from './CatalogEntityCard';
import ServicesGridSkeleton from './ServicesGridSkeleton';
import AddServiceModal from './AddServiceModal';
import DeleteConfirmDialog from './DeleteConfirmDialog';
import { useCatalogue3T } from './catalogue3I18n';
import { entityId, entityName, isTopLevelService, matchesSearch } from './catalogue3Utils';
import { PrimaryHeaderButton } from './LayerPageShell';
import '../Catalog/CatalogPage.css';

const BASE = '/dashboard/orders/catalogue3';

export default function Catalogue3Page() {
  const navigate = useNavigate();
  const tx = useCatalogue3T();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(
    () => services.filter((s) => isTopLevelService(s) && matchesSearch(s, search)),
    [services, search],
  );

  const loadServices = async () => {
    setLoading(true);
    try {
      const res = await getServices();
      setServices(Array.isArray(res?.data) ? res.data : []);
    } catch (e) {
      toast.error(e.message || tx('failedLoadServices'));
      setServices([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      await loadServices();
      if (!mounted) return;
    })();
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey]);

  const handleOpen = (service) => {
    const id = entityId(service);
    if (!id) {
      toast.error(tx('missingServiceId'));
      return;
    }
    navigate(`${BASE}/service/${id}`, { state: { service } });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const id = entityId(deleteTarget);
    setDeleting(true);
    try {
      await deleteService(id);
      toast.success(tx('serviceDeleted'));
      setServices((prev) => prev.filter((s) => String(entityId(s)) !== String(id)));
      setDeleteTarget(null);
    } catch (e) {
      toast.error(e.message || tx('failedDelete'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <PageWrapper
      title={tx('pageTitle')}
      subtitle={tx('services')}
      icon={ShoppingCart}
      searchQuery={search}
      onSearchChange={setSearch}
      searchPlaceholder={tx('searchServices')}
      headerRight={
        <PrimaryHeaderButton onClick={() => setShowAdd(true)}>
          <Plus size={14} />
          {tx('addService')}
        </PrimaryHeaderButton>
      }
    >
      <Toaster position="top-right" />
      <SubPageWrapper>
        <div className="catalogPage-container">
          {loading ? (
            <ServicesGridSkeleton statusMessage={tx('loadingServices')} />
          ) : filtered.length === 0 ? (
            <div className="bg-white border border-[#e9edef] rounded-3xl shadow-[0_18px_46px_-30px_rgba(15,23,42,0.35)]">
              <EmptyState
                icon={Layers}
                title={tx('noServicesTitle')}
                description={search ? tx('noServicesSearchDesc') : tx('noServicesDesc')}
                action={tx('addService')}
                onAction={() => setShowAdd(true)}
                className="py-20"
              />
            </div>
          ) : (
            <div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
              style={{ fontFamily: 'var(--font-primary)' }}
              role="list"
            >
              {filtered.map((s) => (
                  <CatalogEntityCard
                    key={entityId(s)}
                    item={s}
                    actionLabel={tx('actionDetails')}
                    onAction={handleOpen}
                    onCardClick={handleOpen}
                    showEdit
                    onEdit={setEditTarget}
                    showDelete
                    onDelete={setDeleteTarget}
                  />
                ))}
            </div>
          )}
        </div>
      </SubPageWrapper>

      {showAdd ? (
        <AddServiceModal
          open
          onClose={() => setShowAdd(false)}
          onSaved={() => {
            setShowAdd(false);
            setReloadKey((k) => k + 1);
          }}
        />
      ) : null}

      {editTarget ? (
        <AddServiceModal
          open
          initialItem={editTarget}
          onClose={() => setEditTarget(null)}
          onSaved={(updated) => {
            const id = entityId(editTarget);
            setEditTarget(null);
            if (updated && id != null) {
              setServices((prev) => prev.map((s) => (
                String(entityId(s)) === String(id) ? { ...s, ...updated } : s
              )));
            } else {
              setReloadKey((k) => k + 1);
            }
          }}
        />
      ) : null}

      <DeleteConfirmDialog
        open={!!deleteTarget}
        title={tx('deleteServiceTitle')}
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
    </PageWrapper>
  );
}
