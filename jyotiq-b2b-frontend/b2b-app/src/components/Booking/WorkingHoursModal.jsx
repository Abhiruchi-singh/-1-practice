import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Clock, Loader2, Moon, Sun, Sunset } from 'lucide-react';
import { Modal, Button, TimePicker } from '../ui';
import { useLanguage } from '../../i18n';
import slotManagementService, {
  TENANT_WEEKDAYS,
  TENANT_SESSIONS,
  DEFAULT_TENANT_TIMEZONE,
  tenantDayOfWeekFromDate,
  tenantScheduleLocalTime,
  groupTenantSchedulesByDay,
  buildTenantSessionDraftsForDay,
  formatTime12,
} from '../../services/slotManagementService';

const SESSION_META = {
  MORNING: { labelKey: 'booking.morning', icon: Sun },
  AFTERNOON: { labelKey: 'booking.afternoon', icon: Sunset },
  EVENING: { labelKey: 'booking.evening', icon: Moon },
};

const DEFAULT_SESSION_HOURS = {
  MORNING: { start: '09:00', end: '12:00' },
  AFTERNOON: { start: '12:00', end: '17:00' },
  EVENING: { start: '17:00', end: '21:00' },
};

function toMinutes(value) {
  if (!value || typeof value !== 'string') return NaN;
  const [h, m] = value.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return NaN;
  return h * 60 + m;
}

function validateSessionDraft(draft, label, t) {
  if (!draft.enabled) return '';
  const start = toMinutes(draft.start);
  const end = toMinutes(draft.end);
  if (Number.isNaN(start) || Number.isNaN(end)) {
    return t('booking.workingHoursInvalidTimes').replace('{label}', label);
  }
  if (start >= end) {
    return t('booking.workingHoursStartBeforeEnd').replace('{label}', label);
  }
  return '';
}

export default function WorkingHoursModal({
  open,
  onClose,
  selectedResourceId = null,
  selectedDate = '',
  onSchedulesUpdated,
}) {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [schedules, setSchedules] = useState([]);
  const [timezone, setTimezone] = useState(DEFAULT_TENANT_TIMEZONE);
  const [selectedDay, setSelectedDay] = useState(() =>
    tenantDayOfWeekFromDate(selectedDate || new Date().toISOString().slice(0, 10)),
  );
  const [sessionDrafts, setSessionDrafts] = useState(() =>
    buildTenantSessionDraftsForDay(null),
  );
  const [baselineDrafts, setBaselineDrafts] = useState(() =>
    buildTenantSessionDraftsForDay(null),
  );
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [effectivePreview, setEffectivePreview] = useState(null);
  const [effectiveLoading, setEffectiveLoading] = useState(false);

  const groupedByDay = useMemo(() => groupTenantSchedulesByDay(schedules), [schedules]);

  const dayDirty = useMemo(
    () => JSON.stringify(sessionDrafts) !== JSON.stringify(baselineDrafts),
    [sessionDrafts, baselineDrafts],
  );

  const showFeedback = useCallback((type, text) => {
    setFeedback({ type, text });
  }, []);

  useEffect(() => {
    if (!feedback.text) return undefined;
    const timer = setTimeout(() => setFeedback({ type: '', text: '' }), 4500);
    return () => clearTimeout(timer);
  }, [feedback.text]);

  useEffect(() => {
    if (!open) return;
    const drafts = buildTenantSessionDraftsForDay(groupedByDay[selectedDay]);
    setSessionDrafts(drafts);
    setBaselineDrafts(drafts);
  }, [open, selectedDay, schedules, groupedByDay]);

  const loadSchedules = useCallback(async () => {
    try {
      setLoading(true);
      const rows = await slotManagementService.fetchTenantSchedules();
      setSchedules(rows);
      const tz = rows.find((r) => r.timezone)?.timezone || DEFAULT_TENANT_TIMEZONE;
      setTimezone(tz);
      return rows;
    } catch (e) {
      console.error('Failed to load tenant schedules', e);
      showFeedback('error', e.message || t('booking.tenantScheduleLoadError'));
      setSchedules([]);
      return [];
    } finally {
      setLoading(false);
    }
  }, [showFeedback, t]);

  const loadEffectivePreview = useCallback(async () => {
    if (!selectedResourceId || !selectedDate) {
      setEffectivePreview(null);
      return;
    }
    try {
      setEffectiveLoading(true);
      const data = await slotManagementService.fetchEffectiveTenantSchedule(selectedResourceId, {
        date: selectedDate,
        timezone,
      });
      setEffectivePreview(data);
    } catch (e) {
      console.error('Failed to load effective tenant schedule', e);
      setEffectivePreview(null);
    } finally {
      setEffectiveLoading(false);
    }
  }, [selectedResourceId, selectedDate, timezone]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      await loadSchedules();
      if (cancelled) return;
      const anchorDay = selectedDate
        ? tenantDayOfWeekFromDate(selectedDate)
        : tenantDayOfWeekFromDate(new Date().toISOString().slice(0, 10));
      setSelectedDay(anchorDay);
    })();
    return () => {
      cancelled = true;
    };
  }, [open, selectedDate, loadSchedules]);

  useEffect(() => {
    if (!open) return;
    loadEffectivePreview();
  }, [open, loadEffectivePreview, schedules]);

  const handleDayChange = (dayValue) => {
    if (dayValue === selectedDay) return;
    setSelectedDay(dayValue);
  };

  const updateSessionDraft = (session, patch) => {
    setSessionDrafts((prev) => {
      const current = prev[session] || { id: null, enabled: false, start: '', end: '' };
      const next = { ...current, ...patch };
      if (patch.enabled === true && !next.start && !next.end) {
        next.start = DEFAULT_SESSION_HOURS[session].start;
        next.end = DEFAULT_SESSION_HOURS[session].end;
      }
      return { ...prev, [session]: next };
    });
  };

  const handleSaveDay = async () => {
    for (const session of TENANT_SESSIONS) {
      const label = t(SESSION_META[session].labelKey);
      const err = validateSessionDraft(sessionDrafts[session], label, t);
      if (err) {
        showFeedback('error', err);
        return;
      }
    }

    try {
      setSaving(true);
      const latestSchedules = await slotManagementService.fetchTenantSchedules();
      await slotManagementService.saveTenantSchedulesForDay({
        dayOfWeek: selectedDay,
        sessionDrafts,
        baselineDrafts,
        timezone,
        schedules: latestSchedules,
      });

      await loadSchedules();
      await loadEffectivePreview();
      onSchedulesUpdated?.();
      showFeedback('success', t('booking.tenantScheduleSaved'));
    } catch (e) {
      console.error('Failed to save tenant schedules', e);
      showFeedback('error', e.message || t('booking.tenantScheduleSaveError'));
    } finally {
      setSaving(false);
    }
  };

  const fieldClass =
    'h-9 w-full px-2.5 rounded-lg border border-[#e2e8f0] bg-white text-[12px] text-[#111b21] focus:outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/12 disabled:opacity-50';

  const timeFieldClass =
    'h-9 w-full pl-2.5 pr-1.5 rounded-lg border border-[#e2e8f0] bg-white text-[12px] font-semibold text-[#111b21] shadow-[inset_0_1px_2px_rgba(15,23,42,0.03)] hover:border-[#cbd5e1] focus:outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/10 disabled:opacity-50';

  const renderEffectivePreview = () => {
    if (!selectedResourceId || !selectedDate) return null;

    return (
      <section className="rounded-xl border border-[#e9edef] bg-[#f8fafc] p-3">
        <p className="text-[11px] font-semibold text-[#54656f] mb-2">
          {t('booking.effectiveHoursPreview')}
        </p>
        {effectiveLoading ? (
          <div className="flex items-center gap-2 text-[11px] text-[#667781]">
            <Loader2 size={14} className="animate-spin text-[#1d4ed8]" />
            {t('booking.loadingEffectiveHours')}
          </div>
        ) : !effectivePreview ? (
          <p className="text-[11px] text-[#8696a0]">{t('booking.effectiveHoursUnavailable')}</p>
        ) : Array.isArray(effectivePreview) ? (
          <ul className="space-y-1">
            {effectivePreview.map((row) => (
              <li key={row.id || `${row.session}-${row.start_time}`} className="text-[11px] text-[#111b21]">
                <span className="font-semibold">{row.session}</span>
                {' · '}
                {formatTime12(tenantScheduleLocalTime(row, 'start'))}
                {' – '}
                {formatTime12(tenantScheduleLocalTime(row, 'end'))}
              </li>
            ))}
          </ul>
        ) : (
          <ul className="space-y-1">
            {TENANT_SESSIONS.map((session) => {
              const row = effectivePreview?.[session] || effectivePreview?.[session.toLowerCase()];
              if (!row) return null;
              return (
                <li key={session} className="text-[11px] text-[#111b21]">
                  <span className="font-semibold">{t(SESSION_META[session].labelKey)}</span>
                  {' · '}
                  {formatTime12(tenantScheduleLocalTime(row, 'start'))}
                  {' – '}
                  {formatTime12(tenantScheduleLocalTime(row, 'end'))}
                </li>
              );
            })}
          </ul>
        )}
        <p className="text-[10px] text-[#8696a0] mt-2">
          {selectedDate} · {timezone}
        </p>
      </section>
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('booking.workingHours')}
      subtitle={t('booking.workingHoursSubtitle')}
      size="xl"
      headerAccent
      zIndexClass="z-[1200]"
      bodyClassName="p-0"
      footer={
        <>
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSaveDay}
            disabled={saving || loading || !dayDirty}
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : t('booking.saveWorkingHours')}
          </Button>
        </>
      }
    >
      {feedback.text ? (
        <div
          className={`mx-4 mt-3 rounded-lg px-3 py-2 text-[11px] font-semibold ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-rose-50 text-rose-700 border border-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      <div className="flex flex-col lg:flex-row min-h-[min(62vh,520px)]">
        <aside className="w-full lg:w-[220px] shrink-0 border-b lg:border-b-0 lg:border-r border-slate-100 bg-slate-50/50 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8696a0] mb-2">
            {t('booking.weekday')}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-1.5">
            {TENANT_WEEKDAYS.map((day) => {
              const active = selectedDay === day.value;
              const hasHours = TENANT_SESSIONS.some((s) => groupedByDay[day.value]?.[s]);
              return (
                <button
                  key={day.value}
                  type="button"
                  onClick={() => handleDayChange(day.value)}
                  className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[12px] font-semibold transition-colors ${
                    active
                      ? 'bg-white border border-[#bfdbfe] text-[#1d4ed8] shadow-sm'
                      : 'border border-transparent text-[#3b4a54] hover:bg-white/80'
                  }`}
                >
                  <span>{t(day.labelKey)}</span>
                  {hasHours ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#1d4ed8] shrink-0" aria-hidden />
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200/80">
            <label className="block text-[10px] font-semibold text-[#54656f] mb-1.5">
              {t('booking.timezone')}
            </label>
            <input
              type="text"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              placeholder={DEFAULT_TENANT_TIMEZONE}
              className={fieldClass}
            />
          </div>
        </aside>

        <div className="flex-1 min-w-0 p-4 space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-[#1d4ed8]">
              <Loader2 size={24} className="animate-spin" />
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 text-[#111b21]">
                <Clock size={16} className="text-[#1d4ed8]" />
                <p className="text-[13px] font-semibold">
                  {t(TENANT_WEEKDAYS.find((d) => d.value === selectedDay)?.labelKey || 'booking.weekday')}
                </p>
              </div>

              <div className="space-y-3">
                {TENANT_SESSIONS.map((session) => {
                  const draft = sessionDrafts[session] || {
                    enabled: false,
                    start: '',
                    end: '',
                  };
                  const { labelKey, icon: Icon } = SESSION_META[session];
                  return (
                    <div
                      key={session}
                      className={`rounded-xl border p-3 transition-colors ${
                        draft.enabled
                          ? 'border-[#bfdbfe] bg-[#f8fbff]'
                          : 'border-[#e9edef] bg-[#fafbfc]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 mb-2.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-8 h-8 rounded-lg bg-[#eff6ff] text-[#1d4ed8] flex items-center justify-center shrink-0">
                            <Icon size={16} />
                          </span>
                          <p className="text-[12px] font-semibold text-[#111b21]">{t(labelKey)}</p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={draft.enabled}
                          onClick={() => updateSessionDraft(session, { enabled: !draft.enabled })}
                          className={`relative h-7 w-11 shrink-0 rounded-full transition-colors ${
                            draft.enabled ? 'bg-[#1d4ed8]' : 'bg-[#cbd5e1]'
                          }`}
                        >
                          <span
                            className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
                              draft.enabled ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-semibold text-[#667781] mb-1">
                            {t('booking.startTime')}
                          </label>
                          <TimePicker
                            value={draft.start}
                            disabled={!draft.enabled}
                            onChange={(next) => updateSessionDraft(session, { start: next })}
                            className={timeFieldClass}
                            iconVariant="embedded"
                            placeholder={t('booking.selectTime')}
                            aria-label={`${t(labelKey)} ${t('booking.startTime')}`}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-[#667781] mb-1">
                            {t('booking.endTime')}
                          </label>
                          <TimePicker
                            value={draft.end}
                            disabled={!draft.enabled}
                            onChange={(next) => updateSessionDraft(session, { end: next })}
                            className={timeFieldClass}
                            iconVariant="embedded"
                            placeholder={t('booking.selectTime')}
                            aria-label={`${t(labelKey)} ${t('booking.endTime')}`}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {renderEffectivePreview()}
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
