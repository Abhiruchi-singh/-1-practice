import React from 'react';
import { ArrowLeft, Clock, ShoppingCart, Users } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import PageWrapper from '../Layout/PageWrapper';
import { Card, EmptyState, PageSection } from '../ui';
import { formatCatalogue2Duration, useCatalogue2T } from './catalogue2I18n';

export default function ProviderListPage({ userID }) {
  const navigate = useNavigate();
  const tx = useCatalogue2T();
  const { serviceId, durationId } = useParams();
  const location = useLocation();

  const service = location?.state?.service ?? null;
  const duration = location?.state?.duration ?? null;

  const serviceName =
    service?.service_name || tx('serviceFallback', 'Service #{id}', { id: serviceId });
  const durationLabel = duration
    ? formatCatalogue2Duration(duration.duration_minutes, tx)
    : tx('durationFallback', 'Duration #{id}', { id: durationId });

  return (
    <PageWrapper
      title={serviceName}
      subtitle={tx('providersSubtitle', 'Providers available for {duration} sessions', {
        duration: durationLabel,
      })}
      icon={ShoppingCart}
    >
      <Toaster position="top-right" />
      <PageSection>
        <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-[0_4px_16px_-6px_rgba(15,23,42,0.10)]">
          <div className="px-4 py-3 border-b border-slate-100 bg-gradient-to-b from-[#f8fafc] to-white">
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => navigate(`/dashboard/orders/catalogue2/service/${serviceId}`)}
                title={tx('backToDurations', 'Back to Durations')}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/95 bg-white text-slate-600 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93c5fd] focus-visible:ring-offset-2"
              >
                <ArrowLeft size={18} strokeWidth={2} aria-hidden />
              </button>
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-black tracking-tight text-slate-900">
                  {tx('providersFor', 'Providers — {name}', { name: serviceName })}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                    <Clock size={10} /> {durationLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="px-4 py-6 md:px-5 bg-[#f0f2f5]">
            <Card className="rounded-3xl" padding="lg">
              <EmptyState
                icon={Users}
                title={tx('noProvidersTitle', 'No Providers Found')}
                description={tx(
                  'noProvidersDesc',
                  'There are no providers available for this service and duration yet. Please check back later or try a different duration.',
                )}
              />
            </Card>
          </div>
        </div>
      </PageSection>
    </PageWrapper>
  );
}
