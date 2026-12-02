import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Loader2,
  Plus,
  UserRound,
  Users,
  X,
  Briefcase,
  Pencil,
} from 'lucide-react';
import { Modal, Button } from '../ui';
import { useLanguage } from '../../i18n';
import slotManagementService from '../../services/slotManagementService';
import { entityId, entityName } from '../Catalogue3/catalogue3Utils';

const DEFAULT_STAFF_COLOR = '#4F98A3';

const COLOR_PRESETS = [
  '#4F98A3',
  '#1d4ed8',
  '#7c3aed',
  '#db2777',
  '#ea580c',
  '#16a34a',
  '#0f766e',
  '#b45309',
];

const EMPTY_FORM = {
  name: '',
  description: '',
  color: DEFAULT_STAFF_COLOR,
  status: 'ACTIVE',
};

function isActiveStatus(status) {
  return String(status || '').toUpperCase() === 'ACTIVE';
}

function StaffStatusBadge({ status, t }) {
  const active = isActiveStatus(status);
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold tracking-tight ${
        active
          ? 'bg-[#eff6ff] text-[#1e40af] border border-[#bfdbfe]'
          : 'bg-slate-100 text-slate-600 border border-slate-200'
      }`}
    >
      {active ? t('booking.staffActive') : t('booking.staffInactive')}
    </span>
  );
}

export default function ResourceManageModal({
  open,
  onClose,
  embedded = false,
  catalogServices = [],
  activeResourceId,
  onActiveResourceIdChange,
  onResourcesUpdated,
}) {
  const { t } = useLanguage();
  const [resources, setResources] = useState([]);
  const [resourcesLoading, setResourcesLoading] = useState(false);
  const [showInactive, setShowInactive] = useState(true);
  const [focusedId, setFocusedId] = useState(null);
  const [mode, setMode] = useState('view');
  const [form, setForm] = useState(EMPTY_FORM);
  const [formBaseline, setFormBaseline] = useState(EMPTY_FORM);
  const [savingStaff, setSavingStaff] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [services, setServices] = useState([]);
  const [servicesLoading, setServicesLoading] = useState(false);
  const [serviceToAssign, setServiceToAssign] = useState('');
  const [assigningService, setAssigningService] = useState(false);
  const [removingServiceId, setRemovingServiceId] = useState(null);

  const focusedResource = useMemo(
    () => resources.find((r) => r.id === focusedId) || null,
    [resources, focusedId],
  );

  const visibleResources = useMemo(() => {
    const list = [...resources].sort((a, b) => {
      const aActive = isActiveStatus(a.status);
      const bActive = isActiveStatus(b.status);
      if (aActive !== bActive) return aActive ? -1 : 1;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
    if (showInactive) return list;
    return list.filter((r) => isActiveStatus(r.status));
  }, [resources, showInactive]);

  const formDirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(formBaseline),
    [form, formBaseline],
  );

  const unassignedServices = useMemo(() => {
    const assigned = new Set(services.map((s) => `${s.service_id}:${s.variant_id ?? ''}`));
    return catalogServices.filter((svc) => {
      const id = entityId(svc);
      if (!id) return false;
      return !assigned.has(`${id}:`);
    });
  }, [catalogServices, services]);

  const resetFeedbackSoon = useCallback((type, text) => {
    setFeedback({ type, text });
  }, []);

  useEffect(() => {
    if (!feedback.text) return undefined;
    const timer = setTimeout(() => setFeedback({ type: '', text: '' }), 4500);
    return () => clearTimeout(timer);
  }, [feedback.text]);

  const loadResources = useCallback(async () => {
    try {
      setResourcesLoading(true);
      const rows = await slotManagementService.fetchResources();
      setResources(rows);
      return rows;
    } catch (e) {
      console.error('Failed to load resources in modal', e);
      resetFeedbackSoon('error', e.message || t('booking.staffLoadError'));
      setResources([]);
      return [];
    } finally {
      setResourcesLoading(false);
    }
  }, [resetFeedbackSoon, t]);

  const loadServices = useCallback(async (resourceId) => {
    if (!resourceId) {
      setServices([]);
      return;
    }
    try {
      setServicesLoading(true);
      const rows = await slotManagementService.fetchResourceServices(resourceId);
      setServices(rows);
    } catch (e) {
      console.error('Failed to load resource services', e);
      resetFeedbackSoon('error', e.message || t('booking.scheduleLoadError'));
      setServices([]);
    } finally {
      setServicesLoading(false);
    }
  }, [resetFeedbackSoon, t]);

  const applyFormFromResource = useCallback((resource) => {
    const next = {
      name: resource?.name || '',
      description: resource?.description || '',
      color: resource?.color || DEFAULT_STAFF_COLOR,
      status: resource?.status || 'ACTIVE',
    };
    setForm(next);
    setFormBaseline(next);
  }, []);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      const rows = await loadResources();
      if (cancelled) return;
      const preferred =
        rows.find((r) => r.id === activeResourceId)?.id ??
        rows.find((r) => isActiveStatus(r.status))?.id ??
        rows[0]?.id ??
        null;
      setFocusedId(preferred);
      setMode('view');
    })();
    return () => {
      cancelled = true;
    };
  }, [open, activeResourceId, loadResources]);

  useEffect(() => {
    if (!open || !focusedId || mode === 'create') {
      if (mode === 'create') setServices([]);
      return;
    }
    const resource = resources.find((r) => r.id === focusedId);
    if (resource) applyFormFromResource(resource);
    loadServices(focusedId);
  }, [open, focusedId, mode, resources, applyFormFromResource, loadServices]);

  const notifyParent = useCallback(
    (rows) => {
      const active = rows.filter((r) => isActiveStatus(r.status));
      onResourcesUpdated?.(active);
      const stillSelected = active.some((r) => r.id === activeResourceId);
      if (!stillSelected) {
        onActiveResourceIdChange?.(active[0]?.id ?? null);
      }
    },
    [activeResourceId, onActiveResourceIdChange, onResourcesUpdated],
  );

  const handleSelectResource = (resourceId) => {
    setFocusedId(resourceId);
    setMode('view');
    setServiceToAssign('');
  };

  const handleStartCreate = () => {
    setFocusedId(null);
    setMode('create');
    const next = { ...EMPTY_FORM };
    setForm(next);
    setFormBaseline(next);
    setServices([]);
    setServiceToAssign('');
  };

  const handleCreateStaff = async () => {
    const name = form.name.trim();
    if (!name) {
      resetFeedbackSoon('error', t('booking.staffNameRequired'));
      return;
    }
    try {
      setSavingStaff(true);
      const created = await slotManagementService.createResource({
        name,
        resource_type: 'ASTROLOGER',
        description: form.description.trim(),
        color: form.color || DEFAULT_STAFF_COLOR,
        is_owner: 0,
        status: 'ACTIVE',
      });
      const rows = await loadResources();
      notifyParent(rows);
      if (created?.id) {
        setFocusedId(created.id);
        setMode('view');
        onActiveResourceIdChange?.(created.id);
      }
      resetFeedbackSoon('success', t('booking.staffAdded'));
    } catch (e) {
      console.error('Failed to create staff', e);
      resetFeedbackSoon('error', e.message || t('booking.staffAddError'));
    } finally {
      setSavingStaff(false);
    }
  };

  const handleSaveStaff = async () => {
    if (!focusedId) return;
    const name = form.name.trim();
    if (!name) {
      resetFeedbackSoon('error', t('booking.staffNameRequired'));
      return;
    }
    try {
      setSavingStaff(true);
      await slotManagementService.updateResource(focusedId, {
        name,
        description: form.description.trim(),
        color: form.color || DEFAULT_STAFF_COLOR,
        status: form.status,
      });
      const rows = await loadResources();
      notifyParent(rows);
      const updated = rows.find((r) => r.id === focusedId);
      if (updated) applyFormFromResource(updated);
      resetFeedbackSoon('success', t('booking.staffUpdated'));
    } catch (e) {
      console.error('Failed to update staff', e);
      resetFeedbackSoon('error', e.message || t('booking.staffUpdateError'));
    } finally {
      setSavingStaff(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!focusedResource) return;
    const nextStatus = isActiveStatus(focusedResource.status) ? 'INACTIVE' : 'ACTIVE';
    try {
      setStatusUpdating(true);
      await slotManagementService.updateResource(focusedResource.id, {
        name: focusedResource.name,
        description: focusedResource.description || '',
        color: focusedResource.color || DEFAULT_STAFF_COLOR,
        status: nextStatus,
      });
      const rows = await loadResources();
      notifyParent(rows);
      const updated = rows.find((r) => r.id === focusedResource.id);
      if (updated) applyFormFromResource(updated);
      resetFeedbackSoon(
        'success',
        nextStatus === 'ACTIVE' ? t('booking.staffActivated') : t('booking.staffDeactivated'),
      );
    } catch (e) {
      console.error('Failed to toggle staff status', e);
      resetFeedbackSoon('error', e.message || t('booking.staffStatusError'));
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleAssignService = async () => {
    if (!focusedId || !serviceToAssign) return;
    const [serviceIdRaw] = String(serviceToAssign).split(':');
    const service_id = Number(serviceIdRaw);
    if (!service_id) return;
    try {
      setAssigningService(true);
      await slotManagementService.assignResourceService(focusedId, {
        service_id,
        variant_id: null,
      });
      setServiceToAssign('');
      await loadServices(focusedId);
      resetFeedbackSoon('success', t('booking.serviceAssigned'));
    } catch (e) {
      console.error('Failed to assign service', e);
      resetFeedbackSoon('error', e.message || t('booking.serviceAssignError'));
    } finally {
      setAssigningService(false);
    }
  };

  const handleRemoveService = async (mapId) => {
    if (!focusedId) return;
    try {
      setRemovingServiceId(mapId);
      await slotManagementService.removeResourceService(focusedId, mapId);
      await loadServices(focusedId);
      resetFeedbackSoon('success', t('booking.serviceRemoved'));
    } catch (e) {
      console.error('Failed to remove service', e);
      resetFeedbackSoon('error', e.message || t('booking.serviceRemoveError'));
    } finally {
      setRemovingServiceId(null);
    }
  };

  const fieldClass =
    'w-full h-9 px-3 rounded-lg border border-[#e2e8f0] bg-white text-[13px] text-[#111b21] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/12';

  const renderDetailPanel = () => {
    if (mode === 'create') {
      return (
        <div className="flex flex-col h-full">
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/60">
            <p className="text-[13px] font-semibold text-[#111b21]">{t('booking.createStaff')}</p>
            <p className="text-[11px] text-[#667781] mt-0.5">{t('booking.addStaffHint')}</p>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div>
              <label className="block text-[11px] font-semibold text-[#54656f] mb-1.5">
                {t('booking.staffName')} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder={t('booking.staffName')}
                className={fieldClass}
                autoFocus
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#54656f] mb-1.5">
                {t('booking.staffDescription')}
              </label>
              <textarea
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                rows={3}
                className={`${fieldClass} h-auto py-2 resize-none`}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#54656f] mb-2">
                {t('booking.staffColor')}
              </label>
              <div className="flex flex-wrap gap-2">
                {COLOR_PRESETS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, color }))}
                    className={`h-8 w-8 rounded-full border-2 transition-transform hover:scale-105 ${
                      form.color === color ? 'border-[#111b21] scale-105' : 'border-white shadow-sm'
                    }`}
                    style={{ backgroundColor: color }}
                    aria-label={color}
                  >
                    {form.color === color ? (
                      <Check size={14} className="mx-auto text-white drop-shadow" strokeWidth={3} />
                    ) : null}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="shrink-0 border-t border-slate-100 px-4 py-3 flex justify-end gap-2 bg-slate-50/50">
            <Button type="button" variant="secondary" size="sm" onClick={() => {
              setMode('view');
              if (!focusedId && resources.length > 0) {
                setFocusedId(resources.find((r) => isActiveStatus(r.status))?.id ?? resources[0].id);
              }
            }}>
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleCreateStaff}
              disabled={savingStaff || !form.name.trim()}
            >
              {savingStaff ? <Loader2 size={14} className="animate-spin" /> : t('booking.addStaff')}
            </Button>
          </div>
        </div>
      );
    }

    if (!focusedResource) {
      return (
        <div className="flex h-full flex-col items-center justify-center px-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#eff6ff] text-[#1d4ed8] flex items-center justify-center mb-3">
            <UserRound size={28} strokeWidth={1.8} />
          </div>
          <p className="text-[14px] font-semibold text-[#111b21]">{t('booking.selectStaffToManage')}</p>
          <p className="text-[12px] text-[#667781] mt-1 max-w-xs">{t('booking.manageStaffSubtitle')}</p>
        </div>
      );
    }

    return (
      <div className="flex flex-col h-full min-h-0">
        <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/60 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="w-3 h-3 rounded-full shrink-0 ring-2 ring-white shadow-sm"
                style={{ backgroundColor: focusedResource.color || DEFAULT_STAFF_COLOR }}
              />
              <p className="text-[14px] font-semibold text-[#111b21] truncate">{focusedResource.name}</p>
              <StaffStatusBadge status={focusedResource.status} t={t} />
            </div>
            <p className="text-[11px] text-[#667781] mt-1">{t('booking.staffDetails')}</p>
          </div>
          <button
            type="button"
            onClick={handleToggleStatus}
            disabled={statusUpdating}
            className={`shrink-0 h-8 px-3 rounded-lg text-[11px] font-semibold border transition-colors disabled:opacity-50 ${
              isActiveStatus(focusedResource.status)
                ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                : 'border-[#bfdbfe] bg-[#eff6ff] text-[#1e40af] hover:bg-[#dbeafe]'
            }`}
          >
            {statusUpdating ? (
              <Loader2 size={12} className="animate-spin" />
            ) : isActiveStatus(focusedResource.status) ? (
              t('booking.deactivateStaff')
            ) : (
              t('booking.activateStaff')
            )}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5 min-h-0">
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-[#8696a0] uppercase tracking-wide">
              <Pencil size={12} />
              {t('booking.editStaff')}
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#54656f] mb-1.5">
                {t('booking.staffName')} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                className={fieldClass}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#54656f] mb-1.5">
                {t('booking.staffDescription')}
              </label>
              <textarea
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                rows={2}
                className={`${fieldClass} h-auto py-2 resize-none`}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#54656f] mb-2">
                {t('booking.staffColor')}
              </label>
              <div className="flex flex-wrap gap-2">
                {COLOR_PRESETS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, color }))}
                    className={`h-7 w-7 rounded-full border-2 transition-transform hover:scale-105 ${
                      form.color === color ? 'border-[#111b21]' : 'border-white shadow-sm'
                    }`}
                    style={{ backgroundColor: color }}
                    aria-label={color}
                  >
                    {form.color === color ? (
                      <Check size={12} className="mx-auto text-white drop-shadow" strokeWidth={3} />
                    ) : null}
                  </button>
                ))}
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={handleSaveStaff}
              disabled={savingStaff || !formDirty || !form.name.trim()}
              className="w-full sm:w-auto"
            >
              {savingStaff ? <Loader2 size={14} className="animate-spin" /> : t('booking.saveStaff')}
            </Button>
          </section>

          <section className="rounded-xl border border-[#e9edef] bg-[#f8fafc]/80 overflow-hidden">
            <div className="px-3 py-2.5 border-b border-[#e9edef] flex items-center gap-2">
              <Briefcase size={14} className="text-[#1d4ed8]" />
              <p className="text-[12px] font-semibold text-[#111b21]">{t('booking.catalogueServices')}</p>
              {servicesLoading ? <Loader2 size={12} className="animate-spin text-[#1d4ed8] ml-auto" /> : null}
            </div>
            <div className="p-3 space-y-2">
              {services.length === 0 && !servicesLoading ? (
                <p className="text-[11px] text-[#8696a0]">{t('booking.noAssignedServices')}</p>
              ) : (
                <ul className="space-y-1.5 max-h-40 overflow-y-auto custom-scrollbar">
                  {services.map((svc) => (
                    <li
                      key={svc.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white border border-[#e9edef] px-2.5 py-2"
                    >
                      <span className="text-[11px] font-medium text-[#111b21] truncate">
                        {svc.service_name}
                        {svc.variant_name ? ` · ${svc.variant_name}` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveService(svc.id)}
                        disabled={removingServiceId === svc.id}
                        className="shrink-0 p-1 rounded-md text-[#8696a0] hover:text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                        aria-label={t('booking.removeService')}
                      >
                        {removingServiceId === svc.id ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : (
                          <X size={12} />
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex gap-1.5 pt-1">
                <select
                  value={serviceToAssign}
                  onChange={(e) => setServiceToAssign(e.target.value)}
                  disabled={!isActiveStatus(focusedResource.status) || assigningService || unassignedServices.length === 0}
                  className="flex-1 h-9 px-2 rounded-lg border border-[#e2e8f0] text-[11px] bg-white disabled:opacity-50"
                  aria-label={t('booking.assignService')}
                >
                  <option value="">{t('booking.assignService')}</option>
                  {unassignedServices.map((svc) => {
                    const id = entityId(svc);
                    return (
                      <option key={id} value={String(id)}>
                        {entityName(svc)}
                      </option>
                    );
                  })}
                </select>
                <button
                  type="button"
                  onClick={handleAssignService}
                  disabled={
                    !serviceToAssign ||
                    assigningService ||
                    !isActiveStatus(focusedResource.status)
                  }
                  className="h-9 px-3 rounded-lg text-[11px] font-bold bg-[#1d4ed8] text-white hover:bg-[#1e40af] disabled:opacity-50"
                >
                  {assigningService ? '…' : '+'}
                </button>
              </div>
              {!isActiveStatus(focusedResource.status) ? (
                <p className="text-[10px] text-amber-800 bg-amber-50 border border-amber-100 rounded-md px-2 py-1.5">
                  {t('booking.inactiveStaffServicesHint')}
                </p>
              ) : null}
            </div>
          </section>
        </div>
      </div>
    );
  };

  const panelBody = (
    <>
      {feedback.text ? (
        <div
          className={`${embedded ? 'mx-4 mt-3' : 'mx-4 mt-3'} rounded-lg px-3 py-2 text-[11px] font-semibold ${
            feedback.type === 'success'
              ? 'bg-[#eff6ff] text-[#1e40af] border border-[#bfdbfe]'
              : 'bg-rose-50 text-rose-700 border border-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      <div
        className={`flex flex-col md:flex-row min-h-0 ${
          embedded ? 'flex-1 overflow-hidden' : 'min-h-[min(68vh,560px)] max-h-[min(72vh,640px)]'
        }`}
      >
        <aside className="w-full md:w-[280px] shrink-0 border-b md:border-b-0 md:border-r border-slate-100 flex flex-col bg-slate-50/40 min-h-0">
          <div className="px-3 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold text-[#54656f] uppercase tracking-wide">
              {t('booking.staffList')}
            </p>
            <button
              type="button"
              onClick={handleStartCreate}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[11px] font-semibold text-[#1d4ed8] bg-[#eff6ff] border border-[#bfdbfe] hover:bg-[#dbeafe]"
            >
              <Plus size={13} />
              {t('booking.addStaff')}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1 min-h-[200px] md:min-h-0">
            {resourcesLoading ? (
              <div className="flex items-center justify-center py-10 text-[#1d4ed8]">
                <Loader2 size={22} className="animate-spin" />
              </div>
            ) : visibleResources.length === 0 ? (
              <p className="text-[11px] text-[#8696a0] text-center py-8 px-2">{t('booking.noStaffMembers')}</p>
            ) : (
              visibleResources.map((resource) => {
                const selected = mode !== 'create' && resource.id === focusedId;
                return (
                  <button
                    key={resource.id}
                    type="button"
                    onClick={() => handleSelectResource(resource.id)}
                    className={`w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition-colors ${
                      selected
                        ? 'bg-white border border-[#bfdbfe] shadow-sm'
                        : 'hover:bg-white/80 border border-transparent'
                    }`}
                  >
                    <span
                      className="w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-white text-[12px] font-bold shadow-sm"
                      style={{ backgroundColor: resource.color || DEFAULT_STAFF_COLOR }}
                    >
                      {String(resource.name || '?').charAt(0).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12px] font-semibold text-[#111b21] truncate">
                        {resource.name}
                      </span>
                      <StaffStatusBadge status={resource.status} t={t} />
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <label className="shrink-0 flex items-center gap-2 px-3 py-2.5 border-t border-slate-100 text-[11px] text-[#667781] cursor-pointer">
            <input
              type="checkbox"
              checked={showInactive}
              onChange={(e) => setShowInactive(e.target.checked)}
              className="rounded border-slate-300 text-[#1d4ed8] focus:ring-[#1d4ed8]/30"
            />
            {t('booking.showInactiveStaff')}
          </label>
        </aside>

        <div className="flex-1 min-w-0 min-h-0 bg-white overflow-hidden">{renderDetailPanel()}</div>
      </div>
    </>
  );

  if (embedded) {
    if (!open) return null;
    return (
      <div className="flex flex-1 flex-col min-h-0 overflow-hidden bg-white">
        <div className="shrink-0 px-4 py-3 border-b border-[#e9edef] bg-gradient-to-r from-[#eff6ff] to-white">
          <div className="flex items-center gap-2">
            <Users size={18} className="text-[#1d4ed8]" />
            <div>
              <h2 className="text-[15px] font-bold text-[#111b21]">{t('booking.manageStaff')}</h2>
              <p className="text-[12px] text-[#667781] mt-0.5">{t('booking.manageStaffSubtitle')}</p>
            </div>
          </div>
        </div>
        {panelBody}
      </div>
    );
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('booking.manageStaff')}
      subtitle={t('booking.manageStaffSubtitle')}
      size="xl"
      headerAccent
      zIndexClass="z-[1200]"
      bodyClassName="p-0"
    >
      {panelBody}
    </Modal>
  );
}
