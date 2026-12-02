import React, { useCallback, useEffect, useMemo, useState } from 'react';
import HolidaysCalendarPanel from './HolidaysCalendarPanel';
import slotManagementService, {
  DEFAULT_TENANT_TIMEZONE,
  buildTenantWeeklySchedule,
} from '../../services/slotManagementService';

export default function HolidaysView({
  onSchedulesUpdated,
  tenantSchedulesVersion = 0,
}) {
  const [timezone, setTimezone] = useState(DEFAULT_TENANT_TIMEZONE);
  const [weeklySchedule, setWeeklySchedule] = useState([]);
  const [schedulesLoading, setSchedulesLoading] = useState(true);

  const loadTenantSchedules = useCallback(async () => {
    try {
      setSchedulesLoading(true);
      const rows = await slotManagementService.fetchTenantSchedules();
      const tz = rows.find((r) => r.timezone)?.timezone || DEFAULT_TENANT_TIMEZONE;
      setTimezone(tz);
      setWeeklySchedule(buildTenantWeeklySchedule(rows));
    } catch {
      setTimezone(DEFAULT_TENANT_TIMEZONE);
      setWeeklySchedule(buildTenantWeeklySchedule([]));
    } finally {
      setSchedulesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTenantSchedules();
  }, [loadTenantSchedules, tenantSchedulesVersion]);

  const weeklyOffDayValues = useMemo(
    () => weeklySchedule.filter((day) => day.isWeeklyOff).map((day) => day.value),
    [weeklySchedule],
  );

  return (
    <div className="flex flex-1 flex-col min-h-0 overflow-hidden bg-[#f0f2f5]">
      <div className="flex-1 overflow-y-auto custom-scrollbar min-h-0 p-3">
        <HolidaysCalendarPanel
          timezone={timezone}
          weeklySchedule={weeklySchedule}
          weeklyOffDayValues={weeklyOffDayValues}
          schedulesLoading={schedulesLoading}
          onChanged={onSchedulesUpdated}
        />
      </div>
    </div>
  );
}
