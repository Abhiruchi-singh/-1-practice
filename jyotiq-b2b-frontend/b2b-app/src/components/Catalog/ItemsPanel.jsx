import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ChevronDown, Layers, Plus, Trash2, Loader2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { Badge, Button, Card, EmptyState, SpinnerPage } from '../ui';
import { getCatalogConfig } from './catalogConfig';
import { catalogRequest, getCatalogItemOptions, getCatalogItems } from './catalogApi';
import AddItemModal from './AddItemModal';
import AddOptionModal from './AddOptionModal';
import { formatCatalogueString, useCatalogueCopy } from './catalogueI18n';

function getId(obj, keys) {
  for (const k of keys) {
    const v = obj?.[k];
    if (v !== undefined && v !== null && String(v).trim() !== '') return v;
  }
  return null;
}

function formatCurrency(n) {
  const v = Number(n || 0);
  return `₹${v.toFixed(2)}`;
}

function formatDuration(mins) {
  if (mins === null || mins === undefined || mins === '') return '—';
  const m = Number(mins);
  if (!Number.isFinite(m) || m <= 0) return '—';
  if (m < 60) return `${m} min`;
  const hrs = m / 60;
  if (Number.isInteger(hrs)) return `${hrs} hr`;
  return `${hrs.toFixed(1)} hrs`;
}

/** Page layout: compact back control, aligned with catalogue table header. */
function CatalogueSectionBackButton({ onBack, title }) {
  if (!onBack) return null;
  return (
    <button
      type="button"
      onClick={onBack}
      aria-label={title}
      title={title}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/95 bg-white text-slate-600 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93c5fd] focus-visible:ring-offset-2"
    >
      <ArrowLeft size={18} strokeWidth={2} aria-hidden />
    </button>
  );
}

function OptionsCards({ userID, providerType, item, optionsCache, setOptionsCache }) {
  const { labels, cfg, tx, tf, t } = useCatalogueCopy(providerType);
  const [loading, setLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const itemId = getId(item, ['id', 'item_id', 'itemId']);
  const options = itemId ? optionsCache[String(itemId)] || null : null;

  const fetchOptions = async () => {
    if (options) return;
    if (!itemId) {
      toast.error(tx('missingItemId'));
      setOptionsCache((prev) => ({ ...prev, ['__missing__']: [] }));
      return;
    }
    setLoading(true);
    try {
      const list = await getCatalogItemOptions(userID, itemId);
      setOptionsCache((prev) => ({ ...prev, [String(itemId)]: list }));
    } catch (e) {
      toast.error(e.message || tx('failedLoadOptions'));
      setOptionsCache((prev) => ({ ...prev, [String(itemId)]: [] }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOptions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const deleteOption = async () => {
    if (!deleteTarget) return;
    if (!itemId) return;
    setDeleting(true);
    try {
      const optionId = getId(deleteTarget, ['id', 'option_id', 'optionId']);
      await catalogRequest('deleteItemOption', { userid: userID, option_id: optionId });
      toast.success(formatCatalogueString(tx('deleted'), { label: labels.optionLabel }));
      setOptionsCache((prev) => ({
        ...prev,
        [String(itemId)]: (prev[String(itemId)] || []).filter((o) => String(getId(o, ['id', 'option_id'])) !== String(optionId)),
      }));
      setDeleteTarget(null);
    } catch (e) {
      toast.error(e.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  const rows = Array.isArray(options) ? options : [];

  return (
    <div className="py-1">
      {/* Section header — reads as continuation of the row, not a second “floating card” */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-200/80">
        <div className="flex gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#dbeafe] to-[#eff6ff] ring-1 ring-[#bfdbfe]/80 text-[#1e40af]">
            <Layers size={18} strokeWidth={2.2} />
          </div>
          <div className="min-w-0 pt-0.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#64748b]">
              {labels.optionsLabel}
            </p>
            <p className="text-[13px] font-semibold text-slate-900 leading-snug mt-0.5">
              <span className="text-slate-500 font-medium">{tx('forService')}</span>{' '}
              <span className="font-bold">{item?.name || labels.itemLabel}</span>
            </p>
            <p className="text-[11px] text-slate-500 mt-1 leading-relaxed max-w-[520px]">{tx('optionsIntro')}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] font-semibold tabular-nums px-2.5 py-1 rounded-lg bg-white/80 text-slate-600 ring-1 ring-slate-200/90">
            {loading
              ? '…'
              : rows.length === 1
                ? tf('optionCountSingular', { count: rows.length }, `${rows.length} option`)
                : tf('optionCountPlural', { count: rows.length }, `${rows.length} options`)}
          </span>
        </div>
      </div>

      {loading ? (
        <div className="py-8">
          <SpinnerPage
            label={tf(
              'loadingOptions',
              { label: labels.optionsLabel },
              `Loading ${labels.optionsLabel}…`,
            )}
          />
        </div>
      ) : rows.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-slate-300/90 bg-white/50 px-4 py-10 text-center">
          <EmptyState
            title={labels.noOptionsText}
            description={tx('optionsEmptyHint')}
            className="py-0"
          />
        </div>
      ) : (
        <ul className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 list-none p-0 m-0" role="list">
          {rows.map((o) => {
            const isVoluntary = Number(o.is_voluntary) === 1;
            return (
              <li
                key={o.id}
                className="group rounded-2xl bg-white p-4 ring-1 ring-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:ring-[#93c5fd]/70 hover:shadow-[0_8px_24px_-12px_rgba(30,64,175,0.18)] transition-all duration-200"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[13px] font-bold text-slate-900 leading-tight pr-2">{o.label || '—'}</p>
                  <Button
                    variant="icon"
                    className="shrink-0 text-slate-400 hover:text-red-600 hover:bg-red-50"
                    onClick={() => setDeleteTarget(o)}
                    title={formatCatalogueString(tx('removeOptionTitle'), { label: labels.optionLabel })}
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-[11px]">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{tx('price')}</p>
                    <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                      {isVoluntary ? (
                        <Badge variant="success" size="md" dot>
                          {tx('voluntary')}
                        </Badge>
                      ) : (
                        formatCurrency(o.price)
                      )}
                    </p>
                  </div>
                  {cfg.showDuration ? (
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{tx('duration')}</p>
                      <p className="mt-0.5 font-semibold text-slate-700">{formatDuration(o.duration_minutes)}</p>
                    </div>
                  ) : null}
                  <div className={cfg.showDuration ? 'col-span-2' : ''}>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{tx('type')}</p>
                    <div className="mt-0.5">
                      {isVoluntary ? (
                        <Badge variant="warning" size="md" dot>
                          {tx('customerChoice')}
                        </Badge>
                      ) : (
                        <Badge variant="neutral" size="md">
                          {tx('fixedPrice')}
                        </Badge>
                      )}
                    </div>
                  </div>
                  {cfg.showSku ? (
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{tx('sku')}</p>
                      <p className="mt-0.5 font-medium text-slate-700 truncate" title={o.sku || ''}>
                        {o.sku || '—'}
                      </p>
                    </div>
                  ) : null}
                  {cfg.showStock ? (
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{tx('stock')}</p>
                      <p className="mt-0.5 font-medium text-slate-700 tabular-nums">{o.stock_qty ?? '—'}</p>
                    </div>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {deleteTarget && (
        <div className="catalog-overlay" onClick={() => (deleting ? null : setDeleteTarget(null))} role="button" tabIndex={0}>
          <div className="catalog-confirm" onClick={(e) => e.stopPropagation()} role="presentation">
            <div className="catalog-confirm-title">
              {formatCatalogueString(tx('deleteOptionConfirmTitle'), { option: labels.optionLabel })}
            </div>
            <div className="catalog-confirm-body">
              {tx('deleteProviderConfirmBody')} <strong>{deleteTarget.label}</strong>.
            </div>
            <div className="catalog-confirm-actions">
              <button className="catalog-btn-ghost" onClick={() => setDeleteTarget(null)} disabled={deleting} type="button">
                {tx('cancel')}
              </button>
              <button className="catalog-btn-danger" onClick={deleteOption} disabled={deleting} type="button">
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

export default function ItemsPanel({
  userID,
  providerType,
  selectedProvider,
  onClose,
  onBack,
  layout = 'modal',
  searchQuery: externalSearchQuery,
  onSearchChange,
  addItemSignal,
}) {
  const { labels, cfg, tx, tf, t } = useCatalogueCopy(providerType);
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedItemId, setExpandedItemId] = useState(null);
  const [optionsCache, setOptionsCache] = useState({});

  const [showAddItem, setShowAddItem] = useState(false);
  const [showAddOption, setShowAddOption] = useState(false);
  const [addOptionItemId, setAddOptionItemId] = useState(null);
  const [addOptionItemName, setAddOptionItemName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const providerId = useMemo(() => getId(selectedProvider, ['id', 'provider_id', 'providerId']), [selectedProvider]);
  const itemTableColSpan = 4 + (cfg.showBasePrice ? 1 : 0) + (cfg.showSessionBased ? 1 : 0); // # + name + category + (base) + (session) + actions
  const q = externalSearchQuery !== undefined ? externalSearchQuery : searchQuery;
  const filteredItems = useMemo(() => {
    const s = String(q || '').trim().toLowerCase();
    if (!s) return items;
    return items.filter((it) => {
      const name = String(it?.name || '').toLowerCase();
      const cat = String(it?.category || '').toLowerCase();
      const desc = String(it?.description || '').toLowerCase();
      return name.includes(s) || cat.includes(s) || desc.includes(s);
    });
  }, [items, q]);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const list = await getCatalogItems(userID, providerId);
      setItems(list);
    } catch (e) {
      toast.error(e.message || tx('failedLoadItems'));
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setExpandedItemId(null);
    setOptionsCache({});
    fetchItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [providerId, userID]);

  useEffect(() => {
    if (layout !== 'page') return;
    if (!addItemSignal) return;
    setShowAddItem(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addItemSignal]);

  const toggleExpand = (item) => {
    const itemId = getId(item, ['id', 'item_id', 'itemId']);
    setExpandedItemId((prev) => (String(prev) === String(itemId) ? null : itemId));
  };

  const openAddOption = (item) => {
    const itemId = getId(item, ['id', 'item_id', 'itemId']);
    if (!itemId) {
      toast.error(tx('missingItemId'));
      return;
    }
    setAddOptionItemId(itemId);
    setAddOptionItemName(String(item?.name || '').trim());
    setShowAddOption(true);
  };

  const deleteItem = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const itemId = getId(deleteTarget, ['id', 'item_id', 'itemId']);
      await catalogRequest('deleteItem', { userid: userID, item_id: itemId });
      toast.success(formatCatalogueString(tx('deleted'), { label: labels.itemLabel }));
      setItems((prev) => prev.filter((i) => String(getId(i, ['id', 'item_id'])) !== String(itemId)));
      setDeleteTarget(null);
      if (String(expandedItemId) === String(itemId)) setExpandedItemId(null);
    } catch (e) {
      toast.error(e.message || tx('deleteFailed'));
    } finally {
      setDeleting(false);
    }
  };

  const backTitle = tx('backToCatalogue');

  return (
    <div
      className={[
        'flex flex-col',
        layout === 'modal' ? 'min-h-[60vh] max-h-[82vh]' : 'min-h-0 flex-1',
      ].join(' ')}
    >
      {layout === 'modal' ? (
        <div className="p-4 border-b border-[#e9edef] bg-gradient-to-b from-[#f8fafc] to-white flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[13px] font-bold text-slate-900 truncate">
              {labels.itemsLabel} — {selectedProvider?.name}
            </p>
            <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
              {loading ? t('common.loading') : `${items.length} ${labels.itemsLabel}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="primary" size="sm" onClick={() => setShowAddItem(true)}>
              <Plus size={14} /> {labels.addItemText}
            </Button>
            <Button variant="icon" onClick={onClose} title={tx('closePanel')}>
              <X size={18} />
            </Button>
          </div>
        </div>
      ) : null}

      <div className="flex-1 overflow-y-auto px-4 py-3 md:px-5 custom-scrollbar bg-[#f0f2f5]">
        {loading ? (
          <>
            {layout === 'page' ? (
              <div className="mb-4">
                <CatalogueSectionBackButton onBack={onBack} title={backTitle} />
              </div>
            ) : null}
            <SpinnerPage
              label={tf('loadingItems', { label: labels.itemsLabel }, `Loading ${labels.itemsLabel}…`)}
            />
          </>
        ) : filteredItems.length === 0 ? (
          <>
            {layout === 'page' ? (
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <CatalogueSectionBackButton onBack={onBack} title={backTitle} />
                <div className="min-w-0">
                  <p className="text-[12px] font-black tracking-tight text-slate-900">{labels.itemsLabel}</p>
                  <p className="text-[10px] font-semibold text-slate-500 mt-0.5">{tx('emptyServicesHint')}</p>
                </div>
              </div>
            ) : null}
            <Card className="rounded-3xl" padding="lg">
              <EmptyState
                title={labels.noItemsText}
                description={
                  String(q || '').trim()
                    ? tx('noSearchMatches')
                    : tf('addFirstItem', { item: labels.itemLabel }, `Add your first ${labels.itemLabel} to continue.`)
                }
                action={labels.addItemText}
                onAction={() => setShowAddItem(true)}
              />
            </Card>
          </>
        ) : (
          <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-[0_18px_46px_-30px_rgba(15,23,42,0.45)]">
            <div className="px-4 py-3 border-b border-slate-100 bg-gradient-to-b from-[#f8fafc] to-white">
              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                {layout === 'page' ? <CatalogueSectionBackButton onBack={onBack} title={backTitle} /> : null}
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-black tracking-tight text-slate-900">{labels.itemsLabel}</p>
                  <p className="text-[10px] font-semibold text-slate-500 mt-0.5 truncate">{tx('clickRowForOptions')}</p>
                </div>
                <span className="text-[10px] font-black px-3 py-1.5 rounded-full bg-[#dbeafe] text-[#1e40af] border border-[#bfdbfe] tabular-nums whitespace-nowrap sm:ml-auto">
                  {filteredItems.length} {labels.itemsLabel}
                </span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-[860px] w-full">
                <thead className="sticky top-0 z-10 bg-white">
                  <tr className="border-b border-slate-100">
                    <th className="py-3 pl-4 pr-3 text-left text-[11px] font-bold text-slate-500">{tx('tableColHash')}</th>
                    <th className="py-3 px-3 text-left text-[11px] font-bold text-slate-500">{tx('tableColName')}</th>
                    <th className="py-3 px-3 text-left text-[11px] font-bold text-slate-500">{tx('tableColCategory')}</th>
                    {cfg.showBasePrice && (
                      <th className="py-3 px-3 text-left text-[11px] font-bold text-slate-500">{tx('tableColBasePrice')}</th>
                    )}
                    {cfg.showSessionBased && (
                      <th className="py-3 px-3 text-left text-[11px] font-bold text-slate-500">{tx('tableColSession')}</th>
                    )}
                    <th className="py-3 pl-3 pr-4 text-right text-[11px] font-bold text-slate-500">{tx('tableColActions')}</th>
                  </tr>
                </thead>
                <tbody>
                {filteredItems.map((it, idx) => {
                  const itemId = getId(it, ['id', 'item_id', 'itemId']);
                  const isExpanded = String(expandedItemId) === String(itemId);
                  return (
                    <React.Fragment key={it.id}>
                      <tr
                        className={`group border-b border-slate-100 hover:bg-[#f8fafc] transition-colors cursor-pointer ${isExpanded ? 'bg-[#f8fafc]' : ''}`}
                        onClick={() => toggleExpand(it)}
                      >
                        <td className="py-2.5 pl-4 pr-3 align-middle">
                          <span className="text-[11px] font-semibold text-slate-700 tabular-nums">{idx + 1}</span>
                        </td>
                        <td className="py-2.5 px-3 align-middle">
                          <button className="text-[12.5px] font-semibold text-slate-900 hover:text-[#1d4ed8] transition-colors" type="button" onClick={() => toggleExpand(it)}>
                            {it.name}
                          </button>
                        </td>
                        <td className="py-2.5 px-3 align-middle">
                          <Badge variant="violet" size="md">
                            {it.category || '—'}
                          </Badge>
                        </td>
                        {cfg.showBasePrice && (
                          <td className="py-2.5 px-3 align-middle">
                            <span className="text-[11px] font-semibold text-slate-900 tabular-nums">
                              {formatCurrency(it.base_price)}
                            </span>
                          </td>
                        )}
                        {cfg.showSessionBased && (
                          <td className="py-2.5 px-3 align-middle">
                            {Number(it.is_session_based) === 1 ? (
                              <Badge variant="warning" size="md" dot>
                                {tx('sessionBased')}
                              </Badge>
                            ) : (
                              <Badge variant="neutral" size="md">
                                {tx('standard')}
                              </Badge>
                            )}
                          </td>
                        )}
                        <td className="py-2.5 pl-3 pr-4 align-middle text-right">
                          <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                            <Button variant="secondary" size="sm" onClick={() => openAddOption(it)} title={labels.addOptionText}>
                              <Plus size={14} />
                              {labels.addOptionText}
                            </Button>
                            <Button variant="icon" onClick={() => setDeleteTarget(it)} title={tx('deleteServiceTitle')}>
                              <Trash2 size={16} />
                            </Button>
                            <Button
                              variant="icon"
                              onClick={() => toggleExpand(it)}
                              title={isExpanded ? tx('collapse') : tx('expand')}
                            >
                              <ChevronDown
                                size={18}
                                className={isExpanded ? 'rotate-180 transition-transform' : 'transition-transform'}
                              />
                            </Button>
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-[#f1f5f9]">
                          <td colSpan={itemTableColSpan} className="p-0 align-top border-t border-slate-200/90">
                            <div className="flex min-w-0">
                              <div
                                className="w-1 shrink-0 bg-gradient-to-b from-[#1d4ed8] to-[#3b82f6]"
                                aria-hidden
                              />
                              <div className="min-w-0 flex-1 px-4 sm:px-5 py-4 sm:py-5 bg-gradient-to-b from-white/70 to-[#f8fafc]/95">
                                <OptionsCards
                                  userID={userID}
                                  providerType={providerType}
                                  item={it}
                                  optionsCache={optionsCache}
                                  setOptionsCache={setOptionsCache}
                                />
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {showAddItem ? (
        <AddItemModal
          userID={userID}
          providerType={providerType}
          providerId={getId(selectedProvider, ['id', 'provider_id', 'providerId'])}
          onClose={() => setShowAddItem(false)}
          onSaved={async () => {
            setShowAddItem(false);
            await fetchItems();
          }}
        />
      ) : null}

      {showAddOption && addOptionItemId ? (
        <AddOptionModal
          open
          userID={userID}
          providerType={providerType}
          itemId={addOptionItemId}
          itemName={addOptionItemName}
          onClose={() => {
            setShowAddOption(false);
            setAddOptionItemName('');
          }}
          onSaved={async () => {
            setShowAddOption(false);
            setAddOptionItemName('');
            try {
              const list = await getCatalogItemOptions(userID, addOptionItemId);
              setOptionsCache((prev) => ({ ...prev, [String(addOptionItemId)]: list }));
            } catch (e) {
              toast.error(e.message || tx('failedRefreshOptions'));
            }
          }}
        />
      ) : null}

      {deleteTarget && (
        <div className="catalog-overlay" onClick={() => (deleting ? null : setDeleteTarget(null))} role="button" tabIndex={0}>
          <div className="catalog-confirm" onClick={(e) => e.stopPropagation()} role="presentation">
            <div className="catalog-confirm-title">
              {formatCatalogueString(tx('deleteItemConfirmTitle'), { item: labels.itemLabel })}
            </div>
            <div className="catalog-confirm-body">
              {tx('deleteProviderConfirmBody')} <strong>{deleteTarget.name}</strong>.
            </div>
            <div className="catalog-confirm-actions">
              <button className="catalog-btn-ghost" onClick={() => setDeleteTarget(null)} disabled={deleting} type="button">
                {tx('cancel')}
              </button>
              <button className="catalog-btn-danger" onClick={deleteItem} disabled={deleting} type="button">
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

