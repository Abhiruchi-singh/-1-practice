import React, { useState, useEffect, useCallback } from 'react';
import { CalendarDays, Plus } from 'lucide-react';
import slotManagementService, { DEFAULT_SLOT_CONFIG } from '../../services/slotManagementService';
import { resolveBusinessProfile } from '../../utils/businessProfile';
import PageWrapper from '../Layout/PageWrapper';
import WorkingHoursSidebar from './WorkingHoursSidebar';
import ScheduleManagementSidebar, { MAIN_VIEWS } from './ScheduleManagementSidebar';
import HolidaysView from './HolidaysView';
import StaffManagementView from './StaffManagementView';
import { useLanguage } from '../../i18n';

function toYMD(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const ScheduleManagement = () => {
  const { t } = useLanguage();
  const [selectedDate] = useState(() => toYMD(new Date()));
  const [mainView, setMainView] = useState(MAIN_VIEWS.WORKING_HOURS);

  const [selectedResourceId, setSelectedResourceId] = useState(null);
  const [bufferMinutes, setBufferMinutes] = useState(String(DEFAULT_SLOT_CONFIG.buffer_minutes));
  const [effectiveSchedule, setEffectiveSchedule] = useState(null);
  const [tenantSchedulesVersion, setTenantSchedulesVersion] = useState(0);
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);

  const isStaffManagementView = mainView === MAIN_VIEWS.STAFF_MANAGEMENT;

  const ensureBusinessReady = useCallback(async () => {
    const profile = await resolveBusinessProfile();
    if (profile.status === 'ready') return true;
    return false;
  }, []);

  const loadResources = useCallback(async () => {
    try {
      const ready = await ensureBusinessReady();
      if (!ready) {
        setSelectedResourceId(null);
        return;
      }
      const list = await slotManagementService.fetchResources('ACTIVE');
      setSelectedResourceId((prev) => {
        if (prev && list.some((r) => r.id === prev)) return prev;
        return list[0]?.id ?? null;
      });
    } catch (e) {
      console.error('Failed to fetch resources', e);
      setSelectedResourceId(null);
    }
  }, [ensureBusinessReady]);

  const handleResourcesUpdated = useCallback((activeResources) => {
    setSelectedResourceId((prev) => {
      if (prev && activeResources.some((r) => r.id === prev)) return prev;
      return activeResources[0]?.id ?? null;
    });
  }, []);

  const handleWorkingHoursUpdated = useCallback(async () => {
    if (!selectedResourceId) return;
    try {
      const data = await slotManagementService.fetchEffectiveTenantSchedule(selectedResourceId, {
        date: selectedDate,
      });
      setEffectiveSchedule(data);
    } catch {
      setEffectiveSchedule(null);
    }
  }, [selectedResourceId, selectedDate]);

  const handleTenantSchedulesUpdated = useCallback(async () => {
    setTenantSchedulesVersion((v) => v + 1);
    await handleWorkingHoursUpdated();
  }, [handleWorkingHoursUpdated]);

  const handleBufferMinutesChange = useCallback((value) => {
    setBufferMinutes(value);
  }, []);

  const handleSidebarNotify = useCallback(() => {}, []);

  useEffect(() => {
    loadResources();
  }, [loadResources]);

  useEffect(() => {
    if (!selectedResourceId || !selectedDate) {
      setEffectiveSchedule(null);
      return undefined;
    }
    let cancelled = false;
    (async () => {
      try {
        const data = await slotManagementService.fetchEffectiveTenantSchedule(selectedResourceId, {
          date: selectedDate,
        });
        if (!cancelled) setEffectiveSchedule(data);
      } catch {
        if (!cancelled) setEffectiveSchedule(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedResourceId, selectedDate, tenantSchedulesVersion]);

  return (
    <PageWrapper
      title={t('booking.scheduleTitle')}
      subtitle={t('booking.scheduleSubtitle')}
      icon={CalendarDays}
      contentClass="min-h-0"
      headerRight={
        isStaffManagementView ? (
          <button
            type="button"
            onClick={() => setShowAddStaffModal(true)}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-[12px] font-semibold bg-[#1d4ed8] text-white hover:bg-[#1e40af] active:bg-[#1e3a8a] shadow-sm transition-colors"
          >
            <Plus size={15} strokeWidth={2.5} />
            {t('booking.addNewStaff')}
          </button>
        ) : null
      }
    >
      <div className="flex flex-1 overflow-hidden min-h-0" style={{ background: '#f0f2f5' }}>
        <ScheduleManagementSidebar t={t} activeView={mainView} onViewChange={setMainView} />

        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {mainView === MAIN_VIEWS.WORKING_HOURS ? (
            <WorkingHoursSidebar
              layout="main"
              selectedDate={selectedDate}
              selectedResourceId={selectedResourceId}
              bufferMinutes={bufferMinutes}
              onBufferMinutesChange={handleBufferMinutesChange}
              onSchedulesUpdated={handleTenantSchedulesUpdated}
              onEffectiveScheduleChange={setEffectiveSchedule}
              onNotify={handleSidebarNotify}
            />
          ) : mainView === MAIN_VIEWS.HOLIDAYS ? (
            <HolidaysView
              tenantSchedulesVersion={tenantSchedulesVersion}
              onSchedulesUpdated={handleTenantSchedulesUpdated}
            />
          ) : (
            <StaffManagementView
              onResourcesUpdated={handleResourcesUpdated}
              showAddModal={showAddStaffModal}
              onAddModalClose={() => setShowAddStaffModal(false)}
            />
          )}
        </div>
      </div>
    </PageWrapper>
  );
};

export default ScheduleManagement;
