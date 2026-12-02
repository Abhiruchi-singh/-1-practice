import React, { useEffect, useState } from 'react';
import { Plus, ShoppingCart } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import PageWrapper from '../Layout/PageWrapper';
import { Button, Card, PageSection, SectionHeader, SpinnerPage } from '../ui';
import { catalogRequest } from './catalogApi';
import ItemsPanel from './ItemsPanel';
import { formatCatalogueString, useCatalogueCopy } from './catalogueI18n';

function getProviderId(p) {
  return p?.provider_id ?? p?.providerId ?? p?.id ?? null;
}

export default function CatalogProviderDetailsPage({ userID, providerType = 'astrologer' }) {
  const navigate = useNavigate();
  const { providerId: providerIdParam } = useParams();
  const location = useLocation();
  const effectiveType = location?.state?.providerType || providerType;
  const { labels, tx, tf } = useCatalogueCopy(effectiveType);

  const [provider, setProvider] = useState(() => location?.state?.provider ?? null);
  const [loading, setLoading] = useState(() => !location?.state?.provider);
  const [search, setSearch] = useState('');
  const [addItemSignal, setAddItemSignal] = useState(0);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      if (provider && String(getProviderId(provider)) === String(providerIdParam)) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const res = await catalogRequest('getProviders', { userid: userID });
        const list = Array.isArray(res.data) ? res.data : [];
        const found = list.find((p) => String(getProviderId(p)) === String(providerIdParam)) || null;
        if (!mounted) return;
        setProvider(found);
        if (!found) toast.error(formatCatalogueString(tx('notFound'), { label: labels.providerLabel }));
      } catch (e) {
        if (!mounted) return;
        toast.error(e.message || tx('failedLoadProvider'));
        setProvider(null);
      } finally {
        if (!mounted) return;
        setLoading(false);
      }
    };

    load();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [providerIdParam, userID]);

  const title =
    provider?.name ||
    formatCatalogueString(tx('providerTypeDetailsTitle'), { label: labels.providerLabel });
  const subtitle = tf(
    'manageItemsSubtitle',
    { items: labels.itemsLabel, options: labels.optionsLabel },
    `Manage ${labels.itemsLabel} and ${labels.optionsLabel}`,
  );

  return (
    <PageWrapper
      title={title}
      subtitle={subtitle}
      icon={ShoppingCart}
      searchQuery={search}
      onSearchChange={setSearch}
      searchPlaceholder={tf(
        'searchItemsPlaceholder',
        { items: labels.itemsLabel },
        `Search ${labels.itemsLabel}…`,
      )}
      headerRight={
        <Button variant="primary" size="md" onClick={() => setAddItemSignal((n) => n + 1)}>
          <Plus size={14} />
          {labels.addItemText}
        </Button>
      }
    >
      <Toaster position="top-right" />
      <PageSection>
        {loading ? (
          <Card padding="lg" className="rounded-3xl">
            <SpinnerPage
              label={tf(
                'loadingProvidersStatus',
                { label: labels.providerLabel },
                `Loading ${labels.providerLabel}…`,
              )}
            />
          </Card>
        ) : !provider ? (
          <Card padding="lg" className="rounded-3xl">
            <SectionHeader
              title={formatCatalogueString(tx('notFound'), { label: labels.providerLabel })}
              subtitle={tx('providerNotFoundSubtitle')}
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/dashboard/orders/catalogue')}
                className="h-10 px-4 rounded-2xl bg-[#1d4ed8] text-white font-extrabold text-[12px] hover:bg-[#1e40af] transition"
              >
                {tx('backToCatalogue')}
              </button>
            </div>
          </Card>
        ) : (
          <ItemsPanel
            userID={userID}
            providerType={effectiveType}
            selectedProvider={provider}
            onClose={() => navigate(-1)}
            onBack={() => navigate(-1)}
            layout="page"
            searchQuery={search}
            onSearchChange={setSearch}
            addItemSignal={addItemSignal}
          />
        )}
      </PageSection>
    </PageWrapper>
  );
}

