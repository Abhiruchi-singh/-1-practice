import React, { useEffect, useMemo, useState } from 'react';
import { Check, ImageIcon, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button, Modal, SpinnerPage } from '../ui';
import { assignProviderToService, getProviders } from './catalogue3Api';
import { entityDescription, entityIcon, entityId, entityName, matchesSearch } from './catalogue3Utils';
import { inputClass } from './formStyles';
import { formatCatalogue3String, useCatalogue3T } from './catalogue3I18n';

function ProviderPickRow({ provider, selected, onSelect }) {
  const [imgOk, setImgOk] = useState(true);
  const id = entityId(provider);
  const name = entityName(provider);
  const description = entityDescription(provider);
  const icon = entityIcon(provider);

  return (
    <button
      type="button"
      onClick={() => onSelect(String(id))}
      className={[
        'w-full flex items-center gap-3 rounded-xl border p-3 text-left transition',
        selected
          ? 'border-[#1d4ed8] bg-[#eff6ff] shadow-[0_0_0_1px_rgba(29,78,216,0.15)]'
          : 'border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/80',
      ].join(' ')}
    >
      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-50">
        {icon && imgOk ? (
          <img src={icon} alt="" className="h-full w-full object-cover" onError={() => setImgOk(false)} />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-400">
            <ImageIcon size={18} />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-extrabold text-slate-900">{name}</p>
        {description ? (
          <p className="mt-0.5 line-clamp-2 text-[11px] font-medium text-slate-500">{description}</p>
        ) : null}
      </div>
      {selected ? (
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1d4ed8] text-white">
          <Check size={14} strokeWidth={3} />
        </span>
      ) : (
        <span className="h-6 w-6 shrink-0 rounded-full border-2 border-slate-200" aria-hidden />
      )}
    </button>
  );
}

export default function AssignProviderModal({
  open = true,
  onClose,
  onSaved,
  subServiceId,
  serviceId,
  assignedProviders = [],
  isSubService = true,
}) {
  const tx = useCatalogue3T();
  const assignTargetId = subServiceId ?? serviceId;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [providers, setProviders] = useState([]);
  const [providerId, setProviderId] = useState('');
  const [search, setSearch] = useState('');

  const assignedIds = useMemo(
    () => new Set(assignedProviders.map((p) => String(entityId(p))).filter(Boolean)),
    [assignedProviders],
  );

  const availableProviders = useMemo(
    () => providers.filter((p) => !assignedIds.has(String(entityId(p)))),
    [providers, assignedIds],
  );

  const filteredProviders = useMemo(
    () => availableProviders.filter((p) => matchesSearch(p, search)),
    [availableProviders, search],
  );

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await getProviders();
        if (!mounted) return;
        setProviders(Array.isArray(res?.data) ? res.data : []);
      } catch (e) {
        if (!mounted) return;
        toast.error(e.message || tx('failedLoadProviders'));
        setProviders([]);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    if (open) {
      setProviderId('');
      setSearch('');
      load();
    }
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const submit = async () => {
    if (!providerId) {
      toast.error(tx('modalAssignSelectProvider'));
      return;
    }
    setSaving(true);
    try {
      const sortOrder = assignedIds.size + 1;
      const res = await assignProviderToService(assignTargetId, { providerId, sortOrder });
      toast.success(res?.responseMessage || tx('providerAssigned'));
      const assignedProviderId =
        res?.data?.provider_id ?? res?.data?.providerId ?? providerId;
      const assigned = providers.find((p) => String(entityId(p)) === String(assignedProviderId));
      onSaved?.(
        assigned ?? { id: assignedProviderId, providerId: assignedProviderId, name: `Adviser #${assignedProviderId}` },
        res?.data,
      );
    } catch (e) {
      toast.error(e.message || tx('failedAssign'));
    } finally {
      setSaving(false);
    }
  };

  const availableCountLabel = useMemo(() => {
    if (availableProviders.length === 0) return null;
    const shown = filteredProviders.length;
    const total = availableProviders.length;
    const key = total === 1 ? 'modalAssignAvailable' : 'modalAssignAvailablePlural';
    return formatCatalogue3String(tx(key), { shown, total });
  }, [availableProviders.length, filteredProviders.length, tx]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={tx('modalAssignProviderTitle')}
      subtitle={isSubService ? tx('modalAssignProviderSubtitleSubService') : tx('modalAssignProviderSubtitle')}
      size="lg"
      headerAccent
      zIndexClass="z-[1200]"
      footer={
        <>
          <Button variant="secondary" size="sm" type="button" onClick={onClose} disabled={saving}>
            {tx('cancel')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            type="button"
            onClick={submit}
            disabled={saving || loading || !providerId}
            loading={saving}
          >
            {tx('assign')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3 bg-[#fafbfc]/80 px-4 py-4">
        <div className="relative">
          <input
            type="text"
            className={`${inputClass} pr-9`}
            placeholder={tx('modalAssignSearch')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            disabled={loading}
            autoComplete="off"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              title={tx('clearSearch')}
            >
              <X size={14} />
            </button>
          ) : null}
        </div>

        <div className="max-h-[min(52vh,360px)] overflow-y-auto rounded-xl border border-slate-200/90 bg-white p-2 shadow-inner">
          {loading ? (
            <div className="py-12">
              <SpinnerPage label={tx('modalAssignLoadingProviders')} />
            </div>
          ) : availableProviders.length === 0 ? (
            <p className="px-3 py-10 text-center text-[12px] font-medium text-slate-500">
              {providers.length === 0
                ? tx('modalAssignNoProvidersCatalogue')
                : isSubService
                  ? tx('modalAssignAllAssignedSubService')
                  : tx('modalAssignAllAssigned')}
            </p>
          ) : filteredProviders.length === 0 ? (
            <p className="px-3 py-10 text-center text-[12px] font-medium text-slate-500">
              {tx('modalAssignNoSearchMatch')}
            </p>
          ) : (
            <ul className="flex flex-col gap-2 list-none p-0 m-0" role="listbox" aria-label={tx('providers')}>
              {filteredProviders.map((p) => {
                const id = entityId(p);
                return (
                  <li key={id} role="option" aria-selected={String(id) === providerId}>
                    <ProviderPickRow
                      provider={p}
                      selected={String(id) === providerId}
                      onSelect={setProviderId}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {availableCountLabel ? (
          <p className="text-[11px] font-medium leading-snug text-slate-500">
            {availableCountLabel}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
