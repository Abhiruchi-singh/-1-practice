import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Clock, IndianRupee, Loader2, Plus, ShoppingCart, Trash2, Users } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import PageWrapper from '../Layout/PageWrapper';
import { Badge, Button, Card, EmptyState, PageSection, SectionHeader, SpinnerPage } from '../ui';
import { getDurationsByService, getPricingByService, getServiceById, deleteDuration } from './catalogue2Api';
import AddDurationModal from './AddDurationModal';
import SetPricingModal from './SetPricingModal';
import {
  catalogue2StatusLabel,
  formatCatalogue2Duration,
  useCatalogue2T,
} from './catalogue2I18n';
import '../Catalog/CatalogPage.css';

function formatCurrency(price, code = 'INR') {
  const v = Number(price || 0);
  const symbols = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };
  return `${symbols[code] || code + ' '}${v.toFixed(2)}`;
}

export default function ServiceDetailsPage({ userID }) {
  const navigate = useNavigate();
  const tx = useCatalogue2T();
  const { serviceId: serviceIdParam } = useParams();
  const location = useLocation();

  const [service, setService] = useState(() => location?.state?.service ?? null);
  const [loadingService, setLoadingService] = useState(() => !location?.state?.service);
  const [durations, setDurations] = useState([]);
  const [pricing, setPricing] = useState([]);
  const [loadingDurations, setLoadingDurations] = useState(true);

  const [showAddDuration, setShowAddDuration] = useState(false);
  const [pricingTarget, setPricingTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const pricingMap = useMemo(() => {
    const map = {};
    for (const p of pricing) {
      map[String(p.duration_id)] = p;
    }
    return map;
  }, [pricing]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (service && String(service.id) === String(serviceIdParam)) {
        setLoadingService(false);
        return;
      }
      setLoadingService(true);
      try {
        const res = await getServiceById(serviceIdParam);
        if (!mounted) return;
        setService(res?.data ?? null);
        if (!res?.data) toast.error(tx('serviceNotFoundToast', 'Service not found'));
      } catch (e) {
        if (!mounted) return;
        toast.error(e.message || tx('loadServiceError', 'Failed to load service'));
        setService(null);
      } finally {
        if (mounted) setLoadingService(false);
      }
    };
    load();
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceIdParam]);

  const fetchDurationsAndPricing = async () => {
    setLoadingDurations(true);
    try {
      const [durRes, priceRes] = await Promise.all([
        getDurationsByService(serviceIdParam),
        getPricingByService(serviceIdParam).catch(() => ({ data: [] })),
      ]);
      setDurations(Array.isArray(durRes?.data) ? durRes.data : []);
      setPricing(Array.isArray(priceRes?.data) ? priceRes.data : []);
    } catch (e) {
      toast.error(e.message || tx('loadDurationsError', 'Failed to load durations'));
      setDurations([]);
      setPricing([]);
    } finally {
      setLoadingDurations(false);
    }
  };

  useEffect(() => {
    fetchDurationsAndPricing();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceIdParam]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteDuration(deleteTarget.id);
      toast.success(tx('durationDeleted', 'Duration deleted'));
      setDurations((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (e) {
      toast.error(e.message || tx('deleteFailed', 'Failed to delete'));
    } finally {
      setDeleting(false);
    }
  };

  const handleSelectDuration = (dur) => {
    const p = pricingMap[String(dur.id)];
    navigate(
      `/dashboard/orders/catalogue2/service/${serviceIdParam}/duration/${dur.id}`,
      { state: { service, duration: dur, pricing: p || null } },
    );
  };

  const title = service?.service_name || tx('serviceDetailsFallback', 'Service Details');
  const subtitle = tx('serviceDetailsSubtitle', 'Manage durations, pricing and providers for this service');
  const durationCountLabel =
    durations.length === 1
      ? tx('durationCountOne', '{n} duration', { n: durations.length })
      : tx('durationCountMany', '{n} durations', { n: durations.length });

  return (
    <PageWrapper
      title={title}
      subtitle={subtitle}
      icon={ShoppingCart}
      headerRight={
        <Button variant="primary" size="md" onClick={() => setShowAddDuration(true)}>
          <Plus size={14} />
          {tx('addDuration', 'Add Duration')}
        </Button>
      }
    >
      <Toaster position="top-right" />
      <PageSection>
        {loadingService ? (
          <Card padding="lg" className="rounded-3xl">
            <SpinnerPage label={tx('loadingService', 'Loading service…')} />
          </Card>
        ) : !service ? (
          <Card padding="lg" className="rounded-3xl">
            <SectionHeader
              title={tx('serviceNotFoundTitle', 'Service Not Found')}
              subtitle={tx('serviceNotFoundDesc', 'The requested service could not be loaded.')}
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/dashboard/orders/catalogue2')}
                className="h-10 px-4 rounded-2xl bg-[#1d4ed8] text-white font-extrabold text-[12px] hover:bg-[#1e40af] transition"
              >
                {tx('backToCatalogue', 'Back to Catalogue')}
              </button>
            </div>
          </Card>
        ) : (
          <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-[0_4px_16px_-6px_rgba(15,23,42,0.10)]">
            <div className="px-4 py-3 border-b border-slate-100 bg-gradient-to-b from-[#f8fafc] to-white">
              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/orders/catalogue2')}
                  title={tx('backToCatalogue', 'Back to Catalogue')}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/95 bg-white text-slate-600 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93c5fd] focus-visible:ring-offset-2"
                >
                  <ArrowLeft size={18} strokeWidth={2} aria-hidden />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-black tracking-tight text-slate-900">
                    {tx('durationsPricing', 'Durations & Pricing')}
                  </p>
                  <p className="text-[10px] font-semibold text-slate-500 mt-0.5 truncate">
                    {tx('selectDurationHint', 'Select a duration to view available providers')}
                  </p>
                </div>
                <span className="text-[10px] font-black px-3 py-1.5 rounded-full bg-[#dbeafe] text-[#1e40af] border border-[#bfdbfe] tabular-nums whitespace-nowrap sm:ml-auto">
                  {loadingDurations ? '…' : durationCountLabel}
                </span>
              </div>
            </div>

            <div className="px-4 py-4 md:px-5 bg-[#f0f2f5]">
              {loadingDurations ? (
                <SpinnerPage label={tx('loadingDurations', 'Loading durations…')} />
              ) : durations.length === 0 ? (
                <Card className="rounded-3xl" padding="lg">
                  <EmptyState
                    icon={Clock}
                    title={tx('noDurationsTitle', 'No Durations Added')}
                    description={tx(
                      'noDurationsDesc',
                      'Add duration options (e.g. 30 min, 60 min) for this service.',
                    )}
                    action={tx('addDuration', 'Add Duration')}
                    onAction={() => setShowAddDuration(true)}
                  />
                </Card>
              ) : (
                <ul
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 list-none p-0 m-0"
                  style={{ fontFamily: 'var(--font-primary)' }}
                  role="list"
                >
                  {durations.map((dur) => {
                    const p = pricingMap[String(dur.id)];
                    return (
                      <li
                        key={dur.id}
                        className={[
                          'group relative flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border bg-white',
                          'border-[var(--color-border-light)]',
                          'shadow-[0_10px_26px_-18px_rgba(15,23,42,0.35)]',
                          'transition hover:shadow-[0_14px_34px_-20px_rgba(15,23,42,0.45)]',
                          'focus-within:ring-2 focus-within:ring-[var(--color-brand-ring)] focus-within:ring-offset-2 focus-within:ring-offset-[var(--color-app-bg)]',
                        ].join(' ')}
                      >
                        <Button
                          variant="icon"
                          className="absolute top-2 right-2 z-[2] shrink-0 text-[var(--color-text-tertiary)] hover:text-red-600 hover:bg-red-50 rounded-xl bg-white/90 backdrop-blur-sm"
                          onClick={() => setDeleteTarget(dur)}
                          title={tx('deleteDurationTitle', 'Delete duration')}
                        >
                          <Trash2 size={14} />
                        </Button>
                        <div className="flex min-h-0 flex-1 flex-col p-3">
                          <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                            <div className="flex items-start gap-3">
                              <div className="h-[56px] w-[56px] shrink-0 overflow-hidden rounded-full border border-[var(--color-border-light)] bg-[var(--color-app-bg)] flex items-center justify-center text-[var(--color-brand-dark)]">
                                <Clock size={22} strokeWidth={2} />
                              </div>
                              <div className="min-w-0 flex-1 pr-6">
                                <div className="break-words text-[13px] font-extrabold leading-snug text-[var(--color-text-primary)]">
                                  {formatCatalogue2Duration(dur.duration_minutes, tx)}
                                </div>
                                <div className="mt-1 text-[11px] font-semibold leading-snug text-[var(--color-text-muted)]">
                                  {tx('minutesSession', '{n} minutes session', {
                                    n: dur.duration_minutes,
                                  })}
                                </div>
                              </div>
                            </div>

                            <div className="flex min-w-0 items-center justify-between gap-2 text-[11px] font-semibold">
                              <Badge variant={dur.status === 'ACTIVE' ? 'success' : 'neutral'} size="md" dot>
                                {catalogue2StatusLabel(dur.status, tx)}
                              </Badge>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                  {tx('priceLabel', 'Price:')}
                                </span>
                                <span className="font-extrabold text-[var(--color-text-primary)] tabular-nums">
                                  {p ? formatCurrency(p.price, p.currency_code) : (
                                    <Badge variant="warning" size="md" dot>
                                      {tx('notSet', 'Not Set')}
                                    </Badge>
                                  )}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="mt-auto flex w-full shrink-0 flex-col">
                            <div className="h-2.5 shrink-0" aria-hidden />
                            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--color-border-light)] pt-2.5">
                              <button
                                type="button"
                                onClick={() => setPricingTarget(dur)}
                                className="h-7 shrink-0 px-3 rounded-lg border text-[11px] font-extrabold transition border-[var(--color-border-light)] text-[var(--color-text-tertiary)] hover:bg-[var(--color-app-bg)] flex items-center gap-1"
                              >
                                <IndianRupee size={11} />
                                {p ? tx('updatePrice', 'Update') : tx('setPrice', 'Set Price')}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSelectDuration(dur)}
                                className={[
                                  'h-7 shrink-0 px-4 rounded-lg border text-[11px] font-extrabold transition flex items-center gap-1',
                                  'border-[var(--color-brand-border)] text-[var(--color-brand-dark)] hover:bg-[var(--color-brand-soft)]',
                                ].join(' ')}
                              >
                                <Users size={11} />
                                {tx('providers', 'Providers')}
                              </button>
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        )}
      </PageSection>

      {showAddDuration ? (
        <AddDurationModal
          open
          serviceId={Number(serviceIdParam)}
          serviceName={service?.service_name}
          onClose={() => setShowAddDuration(false)}
          onSaved={() => {
            setShowAddDuration(false);
            fetchDurationsAndPricing();
          }}
        />
      ) : null}

      {pricingTarget ? (
        <SetPricingModal
          open
          serviceId={Number(serviceIdParam)}
          duration={pricingTarget}
          existingPrice={pricingMap[String(pricingTarget.id)]?.price}
          onClose={() => setPricingTarget(null)}
          onSaved={() => {
            setPricingTarget(null);
            fetchDurationsAndPricing();
          }}
        />
      ) : null}

      {deleteTarget && (
        <div className="catalog-overlay" onClick={() => (deleting ? null : setDeleteTarget(null))} role="button" tabIndex={0}>
          <div className="catalog-confirm" onClick={(e) => e.stopPropagation()} role="presentation">
            <div className="catalog-confirm-title">
              {tx('deleteDurationConfirmTitle', 'Delete Duration')}
            </div>
            <div className="catalog-confirm-body">
              {tx(
                'deleteDurationConfirmBody',
                'Are you sure you want to delete the {duration} duration? This cannot be undone.',
                { duration: formatCatalogue2Duration(deleteTarget.duration_minutes, tx) },
              )}
            </div>
            <div className="catalog-confirm-actions">
              <button className="catalog-btn-ghost" onClick={() => setDeleteTarget(null)} disabled={deleting} type="button">
                {tx('cancel', 'Cancel')}
              </button>
              <button className="catalog-btn-danger" onClick={confirmDelete} disabled={deleting} type="button">
                {deleting ? <Loader2 className="catalog-spinner" size={16} /> : <Trash2 size={16} />}
                {tx('delete', 'Delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </PageWrapper>
  );
}
