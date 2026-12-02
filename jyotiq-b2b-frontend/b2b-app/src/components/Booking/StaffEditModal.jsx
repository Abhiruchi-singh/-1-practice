import React, { useEffect, useMemo, useState } from 'react';
import { Check, Loader2, Pencil } from 'lucide-react';
import { Modal, Button } from '../ui';
import { useLanguage } from '../../i18n';
import { useFeedbackPopup } from '../shared/feedbackPopup';
import slotManagementService from '../../services/slotManagementService';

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

const fieldClass =
  'h-10 w-full px-3 rounded-xl border border-[#e2e8f0] bg-white text-[13px] font-medium text-[#111b21] shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/12 disabled:opacity-50 disabled:bg-[#f8fafc]';

function isActiveStatus(status) {
  return String(status || '').toUpperCase() === 'ACTIVE';
}

function SectionCard({ icon: Icon, title, children, action }) {
  return (
    <section className="rounded-xl border border-[#e9edef] bg-white overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      <div className="flex items-center gap-2 px-3.5 py-2.5 border-b border-[#e9edef] bg-gradient-to-r from-[#f8fafc] to-white">
        {Icon ? <Icon size={14} className="text-[#1d4ed8] shrink-0" strokeWidth={2.2} /> : null}
        <p className="text-[12px] font-bold text-[#111b21] flex-1 min-w-0">{title}</p>
        {action}
      </div>
      <div className="p-3.5">{children}</div>
    </section>
  );
}

export default function StaffEditModal({
  open,
  resourceId,
  onClose,
  onUpdated,
}) {
  const { t } = useLanguage();
  const popup = useFeedbackPopup();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [resource, setResource] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', color: DEFAULT_STAFF_COLOR, status: 'ACTIVE' });
  const [baseline, setBaseline] = useState(form);

  const formDirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(baseline), [form, baseline]);
  const active = isActiveStatus(form.status);
  const previewInitial = useMemo(() => {
    const trimmed = form.name.trim();
    return trimmed ? trimmed.charAt(0).toUpperCase() : '?';
  }, [form.name]);

  useEffect(() => {
    if (!open || !resourceId) return undefined;
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const rows = await slotManagementService.fetchResources();
        const row = rows.find((r) => r.id === resourceId);
        if (cancelled) return;
        setResource(row || null);
        const next = {
          name: row?.name || '',
          description: row?.description || '',
          color: row?.color || DEFAULT_STAFF_COLOR,
          status: row?.status || 'ACTIVE',
        };
        setForm(next);
        setBaseline(next);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, resourceId]);

  const handleSave = async () => {
    if (!resourceId || !form.name.trim()) {
      popup.error(t('booking.staffNameRequired'));
      return;
    }
    try {
      setSaving(true);
      await slotManagementService.updateResource(resourceId, {
        name: form.name.trim(),
        description: form.description.trim(),
        color: form.color || DEFAULT_STAFF_COLOR,
        status: form.status,
      });
      setBaseline({ ...form });
      popup.success(t('booking.staffUpdated'));
      onUpdated?.();
    } catch (e) {
      popup.error(e.message || t('booking.staffUpdateError'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!resource) return;
    const nextStatus = active ? 'INACTIVE' : 'ACTIVE';
    try {
      setStatusUpdating(true);
      await slotManagementService.updateResource(resource.id, {
        name: resource.name,
        description: resource.description || '',
        color: resource.color || DEFAULT_STAFF_COLOR,
        status: nextStatus,
      });
      setForm((prev) => ({ ...prev, status: nextStatus }));
      setBaseline((prev) => ({ ...prev, status: nextStatus }));
      setResource((prev) => (prev ? { ...prev, status: nextStatus } : prev));
      popup.success(active ? t('booking.staffDeactivated') : t('booking.staffActivated'));
      onUpdated?.();
    } catch (e) {
      popup.error(e.message || t('booking.staffStatusError'));
    } finally {
      setStatusUpdating(false);
    }
  };

  const renderBody = () => {
    if (loading) {
      return (
        <div className="flex flex-col items-center justify-center gap-2 py-16 text-[#667781]">
          <Loader2 size={26} className="animate-spin text-[#1d4ed8]" />
          <span className="text-[12px]">{t('booking.workingHoursLoading')}</span>
        </div>
      );
    }

    if (!resource) {
      return <p className="text-[12px] text-[#8696a0] py-12 text-center">{t('booking.staffLoadError')}</p>;
    }

    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl border border-[#e9edef] bg-gradient-to-r from-[#eff6ff] to-white px-3.5 py-3">
          <span
            className="w-12 h-12 rounded-full shrink-0 flex items-center justify-center text-white text-[16px] font-bold shadow-[0_2px_8px_rgba(29,78,216,0.18)] ring-2 ring-white"
            style={{ backgroundColor: form.color || DEFAULT_STAFF_COLOR }}
          >
            {previewInitial}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[#1d4ed8]">
              <Pencil size={13} strokeWidth={2.2} />
              <p className="text-[11px] font-bold uppercase tracking-wide">{t('booking.staffDetails')}</p>
            </div>
            <p className="text-[13px] font-bold text-[#111b21] truncate mt-0.5">{form.name || resource.name}</p>
            <span
              className={`inline-flex mt-1 items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${
                active
                  ? 'bg-[#eff6ff] text-[#1e40af] border border-[#bfdbfe]'
                  : 'bg-slate-100 text-slate-600 border border-slate-200'
              }`}
            >
              {active ? t('booking.staffActive') : t('booking.staffInactive')}
            </span>
          </div>
          <button
            type="button"
            onClick={handleToggleStatus}
            disabled={statusUpdating}
            className={`shrink-0 h-9 px-3.5 rounded-full text-[11px] font-semibold border transition-colors disabled:opacity-50 ${
              active
                ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                : 'border-[#bfdbfe] bg-[#eff6ff] text-[#1e40af] hover:bg-[#dbeafe]'
            }`}
          >
            {statusUpdating ? (
              <Loader2 size={13} className="animate-spin" />
            ) : active ? (
              t('booking.deactivateStaff')
            ) : (
              t('booking.activateStaff')
            )}
          </button>
        </div>

        <SectionCard title={t('booking.staffProfileSection')}>
          <div className="space-y-3.5">
            <div>
              <label htmlFor="staff-edit-name" className="block text-[11px] font-semibold text-[#54656f] mb-1.5">
                {t('booking.staffName')} <span className="text-rose-500">*</span>
              </label>
              <input
                id="staff-edit-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                className={fieldClass}
                autoComplete="off"
              />
            </div>

            <div>
              <label htmlFor="staff-edit-description" className="block text-[11px] font-semibold text-[#54656f] mb-1.5">
                {t('booking.staffDescription')}
              </label>
              <textarea
                id="staff-edit-description"
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                rows={2}
                placeholder={t('booking.staffDescriptionPlaceholder')}
                className={`${fieldClass} h-auto py-2.5 resize-none`}
              />
            </div>

            <div>
              <p className="text-[11px] font-semibold text-[#54656f] mb-2">{t('booking.staffColor')}</p>
              <div className="flex flex-wrap gap-2">
                {COLOR_PRESETS.map((color) => {
                  const selected = form.color === color;
                  return (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, color }))}
                      className={`h-8 w-8 rounded-full border-2 transition-all ${
                        selected
                          ? 'border-[#111b21] scale-110 shadow-md'
                          : 'border-white shadow-sm hover:scale-105'
                      }`}
                      style={{ backgroundColor: color }}
                      aria-label={color}
                      aria-pressed={selected}
                    >
                      {selected ? (
                        <Check size={13} className="mx-auto text-white drop-shadow" strokeWidth={3} />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </SectionCard>
      </div>
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('booking.editStaff')}
      subtitle={t('booking.staffEditModalHint')}
      size="md"
      headerAccent
      bodyClassName="px-4 py-4"
      footer={
        !loading && resource ? (
          <>
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              loading={saving}
              disabled={!formDirty || !form.name.trim()}
            >
              {t('booking.saveStaff')}
            </Button>
          </>
        ) : null
      }
    >
      {renderBody()}
    </Modal>
  );
}
