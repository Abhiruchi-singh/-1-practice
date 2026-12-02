import React, { useState } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { Plus, ShoppingCart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageWrapper, { ActionBtn } from '../Layout/PageWrapper';
import { Button, SubPageWrapper } from '../ui';
import ProvidersPanel from './ProvidersPanel';
import AddProviderModal from './AddProviderModal';
import { useCatalogueCopy } from './catalogueI18n';
import './CatalogPage.css';

export default function CatalogPage({ userID, providerType = 'astrologer' }) {
  const { tx, cfg } = useCatalogueCopy(providerType);
  const navigate = useNavigate();
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [search, setSearch] = useState('');
  const [showAddProvider, setShowAddProvider] = useState(false);
  const [providersReloadKey, setProvidersReloadKey] = useState(0);

  const handleProviderSelect = (provider) => {
    setSelectedProvider(provider);
    const providerId = provider?.provider_id ?? provider?.providerId ?? provider?.id ?? null;
    if (!providerId) {
      toast.error(tx('missingProviderId'));
      return;
    }
    navigate(`/dashboard/orders/catalogue/provider/${providerId}`, { state: { provider, providerType } });
  };

  if (userID === undefined || userID === null || String(userID).trim() === '') {
    return (
      <PageWrapper
        title={tx('pageTitle')}
        subtitle={tx('missingUserIdSubtitle')}
        icon={ShoppingCart}
        headerRight={
          <ActionBtn onClick={() => toast.error(tx('invalidUserIdToast'))} title={tx('help')}>
            {tx('help')}
          </ActionBtn>
        }
      >
        <Toaster position="top-right" />
        <SubPageWrapper>
          <div className="catalog-emptyPage">
            <div className="catalog-emptyIcon">{cfg.providerIcon}</div>
            <div className="catalog-emptyTitle">{tx('missingUserIdTitle')}</div>
            <div className="catalog-emptySub">{tx('missingUserIdBody')}</div>
          </div>
        </SubPageWrapper>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper
      title={tx('pageTitle')}
      subtitle={tx('pageSubtitle')}
      icon={ShoppingCart}
      searchQuery={search}
      onSearchChange={setSearch}
      searchPlaceholder={tx('searchProvidersPlaceholder')}
      headerRight={
        <Button variant="primary" size="md" onClick={() => setShowAddProvider(true)}>
          <Plus size={14} />
          {tx('addNew')}
        </Button>
      }
    >
      <Toaster position="top-right" />
      <SubPageWrapper>
        <div className="catalogPage-container">
          <ProvidersPanel
            userID={userID}
            providerType={providerType}
            selectedProvider={selectedProvider}
            onProviderSelect={handleProviderSelect}
            searchQuery={search}
            onAddProvider={() => setShowAddProvider(true)}
            reloadKey={providersReloadKey}
          />
        </div>
      </SubPageWrapper>

      {showAddProvider ? (
        <AddProviderModal
          open
          userID={userID}
          providerType={providerType}
          onClose={() => setShowAddProvider(false)}
          onSaved={() => {
            setShowAddProvider(false);
            setProvidersReloadKey((k) => k + 1);
          }}
        />
      ) : null}
    </PageWrapper>
  );
}

