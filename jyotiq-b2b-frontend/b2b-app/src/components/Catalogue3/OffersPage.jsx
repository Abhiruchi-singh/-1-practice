import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Percent, Plus, Settings2, Tag } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import PageWrapper from '../Layout/PageWrapper';
import { Badge, EmptyState, SubPageWrapper } from '../ui';
import { getOffers } from './catalogue3Api';
import AddOfferModal from './AddOfferModal';
import EditOfferStatusModal from './EditOfferStatusModal';
import { PrimaryHeaderButton } from './LayerPageShell';
import { useCatalogueOffersCopy } from './useCatalogueOffersCopy';
import '../Catalog/CatalogPage.css';

function offerId(offer) {
  return offer?.id ?? offer?.offerId ?? offer?.offer_id ?? '';
}

function offerName(offer, untitled) {
  return offer?.name || offer?.offerName || untitled;
}

/** API returns uppercase `STATUS`; older payloads may use `status`. */
function offerStatus(offer) {
  return String(offer?.STATUS ?? offer?.status ?? '').trim().toUpperCase();
}

function offerStatusBadgeVariant(status) {
  if (status === 'ACTIVE') return 'success';
  if (status === 'EXPIRED') return 'danger';
  if (status === 'INACTIVE') return 'neutral';
  return 'neutral';
}

function formatDate(value, dateLocale, emDash) {
  if (!value) return emDash;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString(dateLocale, { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function OffersPage() {
  const { tx, tf, dateLocale } = useCatalogueOffersCopy();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const offerTypeLabel = useCallback((offer) => {
    const value = String(
      typeof offer === 'string' ? offer : (offer?.offerType || offer?.offer_type || '')
    ).toUpperCase();
    const discountType = String(
      typeof offer === 'string' ? '' : (offer?.discountType ?? offer?.discount_type ?? '')
    ).toUpperCase();
    if (value === 'BUY_N_GET_1_FREE') return tx('typeBuyNGet');
    if (value === 'PERCENTAGE_DISCOUNT' && discountType === 'FIXED') return tx('typeFixed');
    if (value === 'PERCENTAGE_DISCOUNT') return tx('typePercentage');
    return value || tx('emDash');
  }, [tx]);

  const offerSummary = useCallback((offer) => {
    const type = String(offer?.offerType || offer?.offer_type || '').toUpperCase();
    if (type === 'BUY_N_GET_1_FREE') {
      const buy = offer?.buyQuantity ?? offer?.buy_quantity;
      const get = offer?.getQuantity ?? offer?.get_quantity;
      if (buy != null && get != null) return tf('summaryBuyGet', { buy, get });
      return tx('typeBuyNGet');
    }
    if (type === 'PERCENTAGE_DISCOUNT') {
      const discountType = String(offer?.discountType ?? offer?.discount_type ?? '').toUpperCase();
      const discountValue = offer?.discountValue ?? offer?.discount_value;
      if (discountType === 'PERCENTAGE' && discountValue != null) {
        return tf('summaryPercentOff', { value: discountValue });
      }
      if (discountType === 'FIXED' && discountValue != null) {
        return tf('summaryAmountOff', { value: discountValue });
      }
      if (discountValue != null) return tf('summaryAmountOff', { value: discountValue });
      return tx('summaryDiscount');
    }
    return offer?.description || tx('emDash');
  }, [tx, tf]);

  const offerStatusLabel = useCallback((status) => {
    const value = String(status || '').toUpperCase();
    if (value === 'ACTIVE') return tx('statusActive');
    if (value === 'INACTIVE') return tx('statusInactive');
    if (value === 'EXPIRED') return tx('statusExpired');
    return value || tx('emDash');
  }, [tx]);

  const matchesSearch = useCallback((offer, query) => {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return true;
    const untitled = tx('untitled');
    const status = offerStatus(offer);
    return [
      offerName(offer, untitled),
      offer?.description,
      offer?.offerType,
      offer?.offer_type,
      offerSummary(offer),
      offerStatusLabel(status),
      status,
    ].some((part) => String(part || '').toLowerCase().includes(q));
  }, [offerStatusLabel, offerSummary, tx]);

  const filtered = useMemo(
    () => offers.filter((offer) => matchesSearch(offer, search)),
    [offers, search, matchesSearch],
  );

  const loadOffers = async () => {
    setLoading(true);
    try {
      const res = await getOffers();
      setOffers(Array.isArray(res?.data) ? res.data : []);
    } catch (e) {
      toast.error(e.message || tx('failedLoad'));
      setOffers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      await loadOffers();
      if (!mounted) return;
    })();
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey]);

  return (
    <PageWrapper
      title={tx('pageTitle')}
      subtitle={tx('pageSubtitle')}
      icon={Tag}
      searchQuery={search}
      onSearchChange={setSearch}
      searchPlaceholder={tx('searchPlaceholder')}
      headerRight={
        <PrimaryHeaderButton onClick={() => setShowAdd(true)}>
          <Plus size={14} />
          {tx('addOffer')}
        </PrimaryHeaderButton>
      }
    >
      <Toaster position="top-right" />
      <SubPageWrapper innerClassName="space-y-5">
        <div className="catalogPage-container">
          <div className="overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-[0_18px_46px_-30px_rgba(15,23,42,0.35)]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left">
                <thead>
                  <tr className="border-b border-[#e9edef] bg-[#f8fafc]">
                    <th className="px-4 py-3 text-[11px] font-semibold text-[#8696a0]">{tx('colOffer')}</th>
                    <th className="px-4 py-3 text-[11px] font-semibold text-[#8696a0]">{tx('colType')}</th>
                    <th className="px-4 py-3 text-[11px] font-semibold text-[#8696a0]">{tx('colDetails')}</th>
                    <th className="px-4 py-3 text-[11px] font-semibold text-[#8696a0]">{tx('colValidFrom')}</th>
                    <th className="px-4 py-3 text-[11px] font-semibold text-[#8696a0]">{tx('colValidUntil')}</th>
                    <th className="px-4 py-3 text-center text-[11px] font-semibold text-[#8696a0]">{tx('colStatus')}</th>
                    <th className="px-4 py-3 text-right text-[11px] font-semibold text-[#8696a0]">{tx('colActions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0f2f5]">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="py-20 text-center">
                        <div className="flex flex-col items-center gap-3">
                          <Loader2 className="h-8 w-8 animate-spin text-[#1d4ed8]" />
                          <p className="text-[12px] font-medium text-[#667781]">{tx('loading')}</p>
                        </div>
                      </td>
                    </tr>
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-16">
                        <EmptyState
                          icon={Percent}
                          title={tx('emptyTitle')}
                          description={search ? tx('emptySearch') : tx('emptyHint')}
                          action={tx('addOffer')}
                          onAction={() => setShowAdd(true)}
                          className="py-8"
                        />
                      </td>
                    </tr>
                  ) : (
                    filtered.map((offer) => {
                      const status = offerStatus(offer);
                      const untitled = tx('untitled');
                      const id = offerId(offer);
                      return (
                        <tr key={id || `${offerName(offer, untitled)}-${offer?.validFrom || ''}`} className="hover:bg-[#f8fafc]/80 transition-colors">
                          <td className="px-4 py-3">
                            <p className="text-[13px] font-semibold text-[#111b21]">{offerName(offer, untitled)}</p>
                            {offer?.description ? (
                              <p className="mt-0.5 text-[11px] text-[#667781] line-clamp-2">{offer.description}</p>
                            ) : null}
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex rounded-full border border-[#bfdbfe] bg-[#eff6ff] px-2.5 py-1 text-[10px] font-semibold text-[#1d4ed8]">
                              {offerTypeLabel(offer)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-[12px] text-[#111b21]">{offerSummary(offer)}</td>
                          <td className="px-4 py-3 text-[12px] text-[#667781] tabular-nums">
                            {formatDate(offer?.validFrom || offer?.valid_from, dateLocale, tx('emDash'))}
                          </td>
                          <td className="px-4 py-3 text-[12px] text-[#667781] tabular-nums">
                            {formatDate(offer?.validUntil || offer?.valid_until, dateLocale, tx('emDash'))}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <Badge variant={offerStatusBadgeVariant(status)} size="sm" dot>
                              {offerStatusLabel(status)}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => setEditTarget(offer)}
                              disabled={!id}
                              title={tx('actionUpdateStatus')}
                              className={[
                                'inline-flex h-7 items-center gap-1.5 px-3 rounded-lg border text-[11px] font-extrabold transition',
                                'border-[var(--color-brand-border)] text-[var(--color-brand-dark)] hover:bg-[var(--color-brand-soft)]',
                                'disabled:cursor-not-allowed disabled:opacity-50',
                              ].join(' ')}
                            >
                              <Settings2 size={12} />
                              {tx('actionUpdateStatus')}
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </SubPageWrapper>

      {showAdd ? (
        <AddOfferModal
          open
          onClose={() => setShowAdd(false)}
          onSaved={() => {
            setShowAdd(false);
            setReloadKey((key) => key + 1);
          }}
        />
      ) : null}

      {editTarget ? (
        <EditOfferStatusModal
          open
          offer={editTarget}
          onClose={() => setEditTarget(null)}
          onSaved={() => {
            setEditTarget(null);
            setReloadKey((key) => key + 1);
          }}
        />
      ) : null}
    </PageWrapper>
  );
}
