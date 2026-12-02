import React, { useEffect, useMemo, useState } from 'react';
import { Plus, ShoppingCart, Layers } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import PageWrapper from '../Layout/PageWrapper';
import { Button, EmptyState, SubPageWrapper } from '../ui';
import { getServices } from './catalogue2Api';
import ServiceCard from './ServiceCard';
import ServicesGridSkeleton from './ServicesGridSkeleton';
import AddServiceModal from './AddServiceModal';
import { useCatalogue2T } from './catalogue2I18n';
import '../Catalog/CatalogPage.css';

function matchesService(s, q) {
  if (!q) return true;
  const lower = q.toLowerCase();
  return (
    String(s.service_name || '').toLowerCase().includes(lower) ||
    String(s.description || '').toLowerCase().includes(lower)
  );
}

export default function Catalogue2Page({ userID }) {
  const navigate = useNavigate();
  const tx = useCatalogue2T();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAddService, setShowAddService] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const filtered = useMemo(
    () => services.filter((s) => matchesService(s, search)),
    [services, search],
  );

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await getServices();
        if (!mounted) return;
        setServices(Array.isArray(res?.data) ? res.data : []);
      } catch (e) {
        if (!mounted) return;
        toast.error(e.message || tx('loadServicesError', 'Failed to load services'));
        setServices([]);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [reloadKey, tx]);

  const handleDetails = (service) => {
    if (!service?.id) {
      toast.error(tx('missingServiceId', 'Missing service ID'));
      return;
    }
    navigate(`/dashboard/orders/catalogue2/service/${service.id}`, { state: { service } });
  };

  return (
    <PageWrapper
      title={tx('pageTitle', 'Catalogue')}
      subtitle={tx('pageSubtitle', 'Manage your services, durations and providers')}
      icon={ShoppingCart}
      searchQuery={search}
      onSearchChange={setSearch}
      searchPlaceholder={tx('searchPlaceholder', 'Search services…')}
      headerRight={
        <Button variant="primary" size="md" onClick={() => setShowAddService(true)}>
          <Plus size={14} />
          {tx('addService', 'Add Service')}
        </Button>
      }
    >
      <Toaster position="top-right" />
      <SubPageWrapper>
        <div className="catalogPage-container">
          {loading ? (
            <ServicesGridSkeleton statusMessage={tx('loadingServices', 'Loading services…')} />
          ) : filtered.length === 0 ? (
            <div className="bg-white border border-[#e9edef] rounded-3xl shadow-[0_18px_46px_-30px_rgba(15,23,42,0.35)]">
              <EmptyState
                icon={Layers}
                title={tx('noServicesTitle', 'No Services Found')}
                description={
                  search
                    ? tx('noServicesSearch', 'No services match your search.')
                    : tx('noServicesHint', 'Add your first service to get started.')
                }
                action={tx('addService', 'Add Service')}
                onAction={() => setShowAddService(true)}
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
                <ServiceCard key={s.id} service={s} onDetails={handleDetails} />
              ))}
            </div>
          )}
        </div>
      </SubPageWrapper>

      {showAddService ? (
        <AddServiceModal
          open
          onClose={() => setShowAddService(false)}
          onSaved={() => {
            setShowAddService(false);
            setReloadKey((k) => k + 1);
          }}
        />
      ) : null}
    </PageWrapper>
  );
}
