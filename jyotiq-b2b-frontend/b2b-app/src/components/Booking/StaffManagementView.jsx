import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarOff, Loader2, Pencil } from 'lucide-react';
import { useLanguage } from '../../i18n';
import { useFeedbackPopup } from '../shared/feedbackPopup';
import slotManagementService, {
  overrideLocalDate,
  isFullDayAbsentOverride,
  buildFullDayAbsentOverridePayload,
} from '../../services/slotManagementService';
import { resolveBusinessProfile } from '../../utils/businessProfile';
import StaffEditModal from './StaffEditModal';
import StaffAddModal from './StaffAddModal';
import StaffCustomAvailabilityModal from './StaffCustomAvailabilityModal';

const DEFAULT_STAFF_COLOR = '#4F98A3';

const STAFF_TABLE_GRID =
  'md:grid md:grid-cols-[2.5rem_minmax(0,1.4fr)_9rem_6.5rem_10.5rem] md:items-center md:justify-items-center gap-x-3 gap-y-3';

function toYMD(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function isActiveStatus(status) {
  return String(status || '').toUpperCase() === 'ACTIVE';
}

function isAvailableTodayFromOverrides(overrides, todayYmd) {
  return !overrides.some(
    (row) => overrideLocalDate(row) === todayYmd && isFullDayAbsentOverride(row),
  );
}

function TodayAvailabilitySwitch({ available, disabled, loading, onChange, t }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={available}
      aria-label={available ? t('booking.staffTodayAvailable') : t('booking.staffTodayUnavailable')}
      disabled={disabled || loading}
      onClick={() => onChange(!available)}
      className={`relative shrink-0 rounded-full transition-colors h-7 w-12 disabled:opacity-50 ${
        available ? 'bg-[#1d4ed8]' : 'bg-[#cbd5e1]'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
          available ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
      {loading ? (
        <Loader2 size={10} className="absolute inset-0 m-auto animate-spin text-[#1d4ed8]" />
      ) : null}
    </button>
  );
}

export default function StaffManagementView({
  onResourcesUpdated,
  showAddModal = false,
  onAddModalClose,
}) {
  const { t } = useLanguage();
  const popup = useFeedbackPopup();
  const todayYmd = useMemo(() => toYMD(new Date()), []);

  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [todayAvailability, setTodayAvailability] = useState({});
  const [togglingId, setTogglingId] = useState(null);

  const [editResourceId, setEditResourceId] = useState(null);
  const [customResource, setCustomResource] = useState(null);

  const visibleResources = useMemo(
    () => [...resources].sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''))),
    [resources],
  );

  const loadTodayAvailability = useCallback(
    async (rows) => {
      if (!rows?.length) {
        setTodayAvailability({});
        return;
      }
      const entries = await Promise.all(
        rows.map(async (resource) => {
          try {
            const overrides = await slotManagementService.fetchOverrides(resource.id);
            return [resource.id, isAvailableTodayFromOverrides(overrides, todayYmd)];
          } catch {
            return [resource.id, true];
          }
        }),
      );
      setTodayAvailability(Object.fromEntries(entries));
    },
    [todayYmd],
  );

  const loadResources = useCallback(async () => {
    try {
      setLoading(true);
      const profile = await resolveBusinessProfile();
      if (profile.status !== 'ready') {
        setResources([]);
        setTodayAvailability({});
        return;
      }
      const rows = await slotManagementService.fetchResources();
      setResources(rows);
      await loadTodayAvailability(rows);
      onResourcesUpdated?.(rows.filter((r) => isActiveStatus(r.status)));
    } catch (e) {
      console.error('Failed to load staff', e);
      popup.error(e.message || t('booking.staffLoadError'));
      setResources([]);
    } finally {
      setLoading(false);
    }
  }, [loadTodayAvailability, onResourcesUpdated, popup, t]);

  useEffect(() => {
    loadResources();
  }, [loadResources]);

  const handleTodayToggle = async (resource, wantAvailable) => {
    if (!isActiveStatus(resource.status)) return;
    try {
      setTogglingId(resource.id);
      const overrides = await slotManagementService.fetchOverrides(resource.id);
      const dayRows = overrides.filter((row) => overrideLocalDate(row) === todayYmd);

      if (wantAvailable) {
        for (const row of dayRows) {
          await slotManagementService.deleteOverride(resource.id, row.id);
        }
        popup.success(t('booking.staffAvailableTodaySaved'));
      } else {
        const hasAbsent = dayRows.some((row) => isFullDayAbsentOverride(row));
        if (!hasAbsent) {
          await slotManagementService.createOverride(
            resource.id,
            buildFullDayAbsentOverridePayload({
              override_date: todayYmd,
              reason: t('booking.staffNotWorkingTodayReason'),
            }),
          );
        }
        popup.success(t('booking.staffNotWorkingTodaySaved'));
      }

      setTodayAvailability((prev) => ({ ...prev, [resource.id]: wantAvailable }));
    } catch (e) {
      popup.error(e.message || t('booking.overrideSaveError'));
    } finally {
      setTogglingId(null);
    }
  };

  const handleStaffCreated = async () => {
    popup.success(t('booking.staffAdded'));
    await refreshAfterModal();
  };

  const refreshAfterModal = async () => {
    const rows = await slotManagementService.fetchResources();
    setResources(rows);
    await loadTodayAvailability(rows);
    onResourcesUpdated?.(rows.filter((r) => isActiveStatus(r.status)));
  };

  return (
    <div className="flex flex-1 flex-col min-h-0 overflow-hidden bg-[#f0f2f5]">
      <div className="flex-1 overflow-y-auto custom-scrollbar p-3 min-h-0">
        <div className="rounded-xl border border-[#e9edef] bg-white overflow-hidden shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
          <div
            className={`hidden px-4 py-2.5 border-b border-[#e9edef] bg-[#f8fafc] text-[10px] font-bold uppercase tracking-wide text-[#8696a0] ${STAFF_TABLE_GRID}`}
          >
            <span>#</span>
            <span className="w-full text-center">{t('booking.staffList')}</span>
            <span className="w-full text-center">{t('booking.staffTodayLabel')}</span>
            <span className="w-full text-center">{t('booking.staffDetails')}</span>
            <span className="w-full text-center">{t('booking.staffCustomAvailability')}</span>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-[#667781]">
              <Loader2 size={22} className="animate-spin text-[#1d4ed8]" />
              <span className="text-[12px]">{t('booking.workingHoursLoading')}</span>
            </div>
          ) : visibleResources.length === 0 ? (
            <p className="text-[12px] text-[#8696a0] text-center py-16 px-4">{t('booking.noStaffMembers')}</p>
          ) : (
            <ul className="divide-y divide-[#e9edef]">
              {visibleResources.map((resource, index) => {
                const active = isActiveStatus(resource.status);
                const availableToday = todayAvailability[resource.id] !== false;
                const isToggling = togglingId === resource.id;
                const rowNumber = index + 1;

                return (
                  <li key={resource.id} className={`px-4 py-3 flex flex-col ${STAFF_TABLE_GRID}`}>
                    <span className="hidden md:inline text-[12px] font-semibold text-[#8696a0] tabular-nums">
                      {rowNumber}
                    </span>

                    <div className="flex items-center gap-3 min-w-0 w-full md:justify-self-start">
                      <span className="md:hidden text-[11px] font-bold text-[#8696a0] tabular-nums shrink-0 w-5">
                        {rowNumber}
                      </span>
                      <span
                        className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center text-white text-[13px] font-bold shadow-sm"
                        style={{ backgroundColor: resource.color || DEFAULT_STAFF_COLOR }}
                      >
                        {String(resource.name || '?').charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold text-[#111b21] truncate">{resource.name}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between md:justify-center gap-2 w-full">
                      <span className="md:hidden text-[11px] font-semibold text-[#8696a0]">
                        {t('booking.staffTodayLabel')}
                      </span>
                      <div className="flex items-center justify-center gap-2">
                        <span className="text-[11px] font-semibold text-[#667781] w-[72px] text-right">
                          {availableToday ? t('booking.staffTodayAvailable') : t('booking.staffTodayUnavailable')}
                        </span>
                        <TodayAvailabilitySwitch
                          available={availableToday}
                          disabled={!active}
                          loading={isToggling}
                          onChange={(wantAvailable) => handleTodayToggle(resource, wantAvailable)}
                          t={t}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between md:justify-center w-full">
                      <span className="md:hidden text-[11px] font-semibold text-[#8696a0]">
                        {t('booking.staffDetails')}
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditResourceId(resource.id)}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[11px] font-semibold text-[#1d4ed8] bg-[#eff6ff] border border-[#bfdbfe] hover:bg-[#dbeafe]"
                      >
                        <Pencil size={13} />
                        {t('booking.editStaff')}
                      </button>
                    </div>

                    <div className="flex items-center justify-between md:justify-center w-full">
                      <span className="md:hidden text-[11px] font-semibold text-[#8696a0]">
                        {t('booking.staffCustomAvailability')}
                      </span>
                      <button
                        type="button"
                        onClick={() => setCustomResource(resource)}
                        disabled={!active}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[11px] font-semibold text-[#475569] bg-[#f8fafc] border border-[#e2e8f0] hover:bg-[#f1f5f9] disabled:opacity-50"
                      >
                        <CalendarOff size={13} />
                        {t('booking.staffCustomAvailability')}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <StaffAddModal
        open={showAddModal}
        onClose={onAddModalClose}
        onCreated={handleStaffCreated}
      />

      <StaffEditModal
        open={Boolean(editResourceId)}
        resourceId={editResourceId}
        onClose={() => setEditResourceId(null)}
        onUpdated={refreshAfterModal}
      />

      <StaffCustomAvailabilityModal
        open={Boolean(customResource)}
        resource={customResource}
        onClose={() => setCustomResource(null)}
        onSaved={refreshAfterModal}
      />
    </div>
  );
}
