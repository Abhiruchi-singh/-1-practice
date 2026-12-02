import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Trash2, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { EmptyState } from '../ui';
import CatalogProvidersGridSkeleton from './CatalogProvidersGridSkeleton';
import ProviderCard from './ProviderCard';
import { catalogRequest } from './catalogApi';
import { formatCatalogueString, useCatalogueCopy } from './catalogueI18n';

function matchesProvider(p, q) {
  if (!q) return true;
  const s = q.toLowerCase();
  const specs = Array.isArray(p.specializations) ? p.specializations.join(' ') : '';
  return (
    String(p.name || '').toLowerCase().includes(s) ||
    String(p.provider_type || '').toLowerCase().includes(s) ||
    String(specs).toLowerCase().includes(s)
  );
}

function getProviderId(p) {
  return p?.provider_id ?? p?.providerId ?? p?.id ?? null;
}

export default function ProvidersPanel({
  userID,
  providerType,
  selectedProvider,
  onProviderSelect,
  searchQuery = '',
  onAddProvider,
  reloadKey,
}) {
  const { labels, tx, tf, t } = useCatalogueCopy(providerType);
  const [loading, setLoading] = useState(true);
  const [providers, setProviders] = useState([]);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(
    () => providers.filter((p) => matchesProvider(p, searchQuery)),
    [providers, searchQuery],
  );

  const fetchProviders = async () => {
    setLoading(true);
    try {
      const res = await catalogRequest('getProviders', { userid: userID });
      const list = Array.isArray(res.data) ? res.data : [];
      setProviders(list);
    } catch (e) {
      toast.error(e.message || tx('failedLoadProviders'));
      setProviders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProviders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userID, reloadKey]);

  useEffect(() => {
  }, [providers]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const providerId = getProviderId(deleteTarget);
      await catalogRequest('deleteProvider', { userid: userID, provider_id: providerId });
      toast.success(formatCatalogueString(tx('deleted'), { label: labels.providerLabel }));
      setProviders((prev) => prev.filter((p) => String(getProviderId(p)) !== String(providerId)));
      if (selectedProvider && String(getProviderId(selectedProvider)) === String(providerId)) {
        onProviderSelect(null);
      }
      setDeleteTarget(null);
    } catch (e) {
      toast.error(e.message || tx('deleteFailed'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      {loading ? (
        <CatalogProvidersGridSkeleton
          statusMessage={tf('loadingProvidersStatus', { label: labels.providersLabel }, `Loading ${labels.providersLabel}…`)}
        />
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#e9edef] rounded-3xl shadow-[0_18px_46px_-30px_rgba(15,23,42,0.35)]">
          <EmptyState
            icon={Users}
            title={labels.noProvidersText}
            description={labels.noProvidersSubText}
            action={labels.addProviderText}
            onAction={onAddProvider}
            className="py-20"
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4" style={{ fontFamily: 'var(--font-primary)' }} role="list">
          {filtered.map((p) => (
            <ProviderCard
              key={getProviderId(p) ?? p.id}
              provider={p}
              providerType={providerType}
              isSelected={selectedProvider && String(getProviderId(selectedProvider)) === String(getProviderId(p))}
              onSelect={() => onProviderSelect(p)}
              onDelete={() => setDeleteTarget(p)}
            />
          ))}
        </div>
      )}

      {deleteTarget && (
        <div className="catalog-overlay" onClick={() => (deleting ? null : setDeleteTarget(null))} role="button" tabIndex={0}>
          <div className="catalog-confirm" onClick={(e) => e.stopPropagation()} role="presentation">
            <div className="catalog-confirm-title">{labels.deleteProviderTitle}</div>
            <div className="catalog-confirm-body">
              {tx('deleteProviderConfirmBody')} <strong>{deleteTarget.name}</strong>.
            </div>
            <div className="catalog-confirm-actions">
              <button className="catalog-btn-ghost" onClick={() => setDeleteTarget(null)} disabled={deleting} type="button">
                {tx('cancel')}
              </button>
              <button className="catalog-btn-danger" onClick={confirmDelete} disabled={deleting} type="button">
                {deleting ? <Loader2 className="catalog-spinner" size={16} /> : <Trash2 size={16} />}
                {t('common.delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

