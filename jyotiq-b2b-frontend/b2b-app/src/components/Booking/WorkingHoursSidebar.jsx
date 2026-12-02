import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Clock3,
  Loader2,
  Moon,
  Save,
  Sun,
  Sunset,
} from 'lucide-react';
import { useLanguage } from '../../i18n';
import { TimePicker } from '../ui';
import { useFeedbackPopup } from '../shared/feedbackPopup';
import { resolveBusinessProfile } from '../../utils/businessProfile';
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

/** Hide timezone/buffer controls in UI until product is ready to expose them. */
const SHOW_GENERAL_SETTINGS = false;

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

function patchSessionDraft(prev, session, patch) {
  const current = prev[session] || { id: null, enabled: false, start: '', end: '' };
  const next = { ...current, ...patch };
  if (patch.enabled === true && !next.start && !next.end) {
    next.start = DEFAULT_SESSION_HOURS[session].start;
    next.end = DEFAULT_SESSION_HOURS[session].end;
  }
  return { ...prev, [session]: next };
}

function buildDayOpenDrafts(prev, open) {
  const next = { ...prev };
  for (const session of TENANT_SESSIONS) {
    const current = next[session] || { id: null, enabled: false, start: '', end: '' };
    if (open) {
      next[session] = {
        ...current,
        enabled: true,
        start: current.start || DEFAULT_SESSION_HOURS[session].start,
        end: current.end || DEFAULT_SESSION_HOURS[session].end,
      };
    } else {
      next[session] = { ...current, enabled: false };
    }
  }
  return next;
}

const fieldClassCompact =
  'h-8 w-full px-2 rounded-md border border-[#e9edef] bg-white text-[11px] font-medium text-[#111b21] focus:outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/12 disabled:opacity-50';

const fieldClassMain =
  'h-10 w-full px-3 rounded-xl border border-[#e2e8f0] bg-white text-[12px] font-medium text-[#111b21] shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] focus:outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/12 disabled:opacity-50 disabled:bg-[#f8fafc]';

const timeFieldClassCompact =
  'h-8 w-full pl-2.5 pr-1.5 rounded-md border border-[#e2e8f0] bg-white text-[11px] font-semibold text-[#111b21] shadow-[inset_0_1px_2px_rgba(15,23,42,0.03)] hover:border-[#cbd5e1] focus:outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/10 disabled:opacity-50';

const timeFieldClassMain =
  'h-8 w-[118px] max-w-full pl-2 pr-1 rounded-md border-0 bg-transparent text-[12px] font-semibold text-[#111b21] hover:bg-[#f8fafc] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#1d4ed8]/15 disabled:opacity-50';

function countActiveSessions(groupedByDay, day) {
  return TENANT_SESSIONS.filter((session) => {
    const row = groupedByDay[day]?.[session];
    return row && Number(row.is_active) !== 0;
  }).length;
}

function getDayHoursRangeLabel(groupedByDay, day) {
  let earliest = null;
  let latest = null;
  for (const session of TENANT_SESSIONS) {
    const row = groupedByDay[day]?.[session];
    if (!row || Number(row.is_active) === 0) continue;
    const start = tenantScheduleLocalTime(row, 'start');
    const end = tenantScheduleLocalTime(row, 'end');
    const startMins = toMinutes(start);
    const endMins = toMinutes(end);
    if (Number.isNaN(startMins) || Number.isNaN(endMins)) continue;
    if (earliest == null || startMins < earliest.mins) earliest = { mins: startMins, value: start };
    if (latest == null || endMins > latest.mins) latest = { mins: endMins, value: end };
  }
  if (!earliest || !latest) return null;
  return `${formatTime12(earliest.value)} – ${formatTime12(latest.value)}`;
}

const WEEKLY_OFF_ZEBRA_CLASS =
  'bg-[repeating-linear-gradient(-45deg,#f8fafc_0,#f8fafc_4px,#e2e8f0_4px,#e2e8f0_8px)]';

function SectionLabel({ children }) {
  return (
    <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#8696a0] mb-2">
      {children}
    </p>
  );
}

function OpenClosedToggle({ checked, onChange, size = 'md', t, labelPrefix = '', disabled = false }) {
  const statusLabel = checked
    ? t('booking.workingHoursDayOpen')
    : t('booking.workingHoursDayClosed');
  const sizes =
    size === 'sm'
      ? { track: 'h-6 w-10', thumb: 'h-5 w-5', on: 'translate-x-4' }
      : { track: 'h-7 w-11', thumb: 'h-6 w-6', on: 'translate-x-4' };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={labelPrefix ? `${labelPrefix}: ${statusLabel}` : statusLabel}
      disabled={disabled}
      onClick={onChange}
      className={`inline-flex items-center gap-2 rounded-full border pl-2.5 pr-1 py-1 transition-colors disabled:opacity-50 disabled:pointer-events-none ${
        checked ? 'border-[#bbf7d0] bg-[#f0fdf4]' : 'border-[#e2e8f0] bg-[#f8fafc]'
      }`}
    >
      <span
        className={`text-[11px] font-bold min-w-[3.25rem] text-left ${
          checked ? 'text-[#166534]' : 'text-[#64748b]'
        }`}
      >
        {statusLabel}
      </span>
      <span
        className={`relative shrink-0 rounded-full transition-colors ${sizes.track} ${
          checked ? 'bg-[#16a34a]' : 'bg-[#cbd5e1]'
        }`}
        aria-hidden
      >
        <span
          className={`absolute top-0.5 left-0.5 rounded-full bg-white shadow transition-transform ${sizes.thumb} ${
            checked ? sizes.on : 'translate-x-0'
          }`}
        />
      </span>
    </button>
  );
}

const WEEKDAY_SHORT_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

function shortWeekdayLabel(dayValue, t) {
  const key = WEEKDAY_SHORT_KEYS[dayValue - 1];
  return key ? t(`booking.calWeekday${key}`) : '';
}

/** Horizontal week strip — day name + Open/Closed badge only */
function WeekdayHorizontalBar({ groupedByDay, selectedDay, onSelectDay, loading, disabled = false, t }) {
  return (
    <div className="w-full">
      <div className="flex items-center justify-between gap-3 mb-2">
        <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#8696a0]">
          {t('booking.workingHoursPickDay')}
        </p>
        {loading ? (
          <div className="flex items-center gap-1.5 text-[#667781]">
            <Loader2 size={13} className="animate-spin text-[#1d4ed8]" />
            <span className="text-[10px]">{t('booking.workingHoursLoading')}</span>
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-7 gap-1.5 w-full">
        {TENANT_WEEKDAYS.map((day) => {
          const active = selectedDay === day.value;
          const hasHours = countActiveSessions(groupedByDay, day.value) > 0;
          const shortLabel = shortWeekdayLabel(day.value, t);
          const fullLabel = t(day.labelKey);

          return (
            <button
              key={day.value}
              type="button"
              onClick={() => onSelectDay(day.value)}
              title={fullLabel}
              aria-label={fullLabel}
              aria-pressed={active}
              disabled={disabled}
              className={`flex flex-col items-center justify-center gap-1.5 min-h-[56px] rounded-xl border px-1 py-2 transition-all disabled:opacity-50 disabled:pointer-events-none ${
                active
                  ? 'bg-[#1d4ed8] text-white border-[#1d4ed8] shadow-[0_2px_8px_rgba(29,78,216,0.28)]'
                  : hasHours
                    ? 'bg-white text-[#1d4ed8] border-[#bfdbfe] hover:bg-[#eff6ff]'
                    : `text-[#667781] border-slate-200 hover:border-slate-300 ${WEEKLY_OFF_ZEBRA_CLASS}`
              }`}
            >
              <span
                className={`text-[12px] font-bold leading-none ${
                  active ? 'text-white' : hasHours ? 'text-[#1d4ed8]' : 'text-slate-600'
                }`}
              >
                {shortLabel}
              </span>
              <span
                className={`text-[9px] font-bold leading-none px-1.5 py-0.5 rounded-full ${
                  active
                    ? 'bg-white/20 text-white'
                    : hasHours
                      ? 'bg-[#dcfce7] text-[#166534]'
                      : 'bg-[#f1f5f9] text-[#64748b]'
                }`}
              >
                {hasHours ? t('booking.workingHoursDayOpen') : t('booking.workingHoursDayClosed')}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function getDaySessionLines(groupedByDay, dayValue, t) {
  return TENANT_SESSIONS.map((session) => {
    const row = groupedByDay[dayValue]?.[session];
    if (!row || Number(row.is_active) === 0) return null;
    const start = tenantScheduleLocalTime(row, 'start');
    const end = tenantScheduleLocalTime(row, 'end');
    if (!start || !end) return null;
    const meta = SESSION_META[session];
    return {
      session,
      label: t(meta.labelKey),
      range: `${formatTime12(start)} – ${formatTime12(end)}`,
    };
  }).filter(Boolean);
}

/** Right-side weekly overview panel */
function WeeklyHoursSummaryPanel({
  groupedByDay,
  selectedDay,
  onSelectDay,
  loading,
  disabled = false,
  t,
}) {
  const openDays = TENANT_WEEKDAYS.filter((day) => countActiveSessions(groupedByDay, day.value) > 0).length;
  const offDays = TENANT_WEEKDAYS.length - openDays;

  return (
    <aside className="w-full lg:w-[280px] shrink-0 self-stretch rounded-xl border border-[#e9edef] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col min-h-0 h-auto max-h-[min(420px,50vh)] lg:max-h-none lg:h-full overflow-hidden">
      <div className="px-3.5 pt-3.5 pb-2.5 border-b border-[#e9edef] shrink-0">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-[#eff6ff] text-[#1d4ed8] flex items-center justify-center shrink-0">
            <Clock3 size={15} strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <p className="text-[12px] font-bold text-[#111b21] truncate">
              {t('booking.workingHoursSummaryTitle')}
            </p>
            <p className="text-[10px] text-[#667781] mt-0.5 leading-snug">
              {t('booking.workingHoursSummarySubtitle')}
            </p>
          </div>
        </div>
        {!loading ? (
          <p className="text-[10px] font-semibold text-[#8696a0] mt-2.5 tabular-nums">
            {t('booking.workingHoursSummaryOpenDays').replace('{count}', String(openDays))}
            {' · '}
            {t('booking.workingHoursSummaryOffDays').replace('{count}', String(offDays))}
          </p>
        ) : null}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain modal-scrollbar p-2 space-y-1">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-10 text-[#667781] gap-2">
            <Loader2 size={20} className="animate-spin text-[#1d4ed8]" />
            <span className="text-[11px]">{t('booking.workingHoursLoading')}</span>
          </div>
        ) : (
          TENANT_WEEKDAYS.map((day) => {
            const active = selectedDay === day.value;
            const hasHours = countActiveSessions(groupedByDay, day.value) > 0;
            const sessions = getDaySessionLines(groupedByDay, day.value, t);
            const rangeLabel = getDayHoursRangeLabel(groupedByDay, day.value);

            return (
              <button
                key={day.value}
                type="button"
                onClick={() => onSelectDay(day.value)}
                disabled={disabled}
                className={`w-full text-left rounded-xl border px-2.5 py-2 transition-all disabled:opacity-50 disabled:pointer-events-none ${
                  active
                    ? 'border-[#93c5fd] bg-[#eff6ff] shadow-[0_1px_4px_rgba(29,78,216,0.1)]'
                    : hasHours
                      ? 'border-transparent bg-white hover:bg-[#f8fafc] hover:border-[#e9edef]'
                      : `border-transparent hover:border-[#e9edef] ${WEEKLY_OFF_ZEBRA_CLASS}`
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-bold text-[#111b21]">{t(day.labelKey)}</span>
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ${
                      hasHours
                        ? 'bg-[#dcfce7] text-[#166534]'
                        : 'bg-[#f1f5f9] text-[#64748b]'
                    }`}
                  >
                    {hasHours
                      ? t('booking.workingHoursDayOpen')
                      : t('booking.workingHoursDayClosed')}
                  </span>
                </div>

                {hasHours ? (
                  <div className="mt-1.5 space-y-1">
                    <p className="text-[11px] font-semibold text-[#1d4ed8] tabular-nums">
                      {rangeLabel}
                    </p>
                    {sessions.length > 1 ? (
                      <ul className="space-y-0.5">
                        {sessions.map((s) => (
                          <li
                            key={s.session}
                            className="flex items-center justify-between gap-2 text-[10px] text-[#667781]"
                          >
                            <span className="font-medium truncate">{s.label}</span>
                            <span className="tabular-nums shrink-0">{s.range}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ) : (
                  <p className="text-[10px] text-[#94a3b8] mt-1">
                    {t('booking.workingHoursSummaryEmpty')}
                  </p>
                )}
              </button>
            );
          })
        )}
      </div>

      <div className="px-3.5 py-2 border-t border-[#e9edef] shrink-0">
        <p className="text-[10px] text-[#8696a0] leading-snug">
          {t('booking.workingHoursSummarySelectDay')}
        </p>
      </div>
    </aside>
  );
}

function SettingsField({ icon: Icon, label, hint, children }) {
  return (
    <div className="rounded-xl border border-[#e9edef] bg-white p-3">
      <div className="flex items-start gap-2.5">
        <span className="w-8 h-8 rounded-lg bg-[#eff6ff] text-[#1d4ed8] flex items-center justify-center shrink-0">
          <Icon size={15} strokeWidth={2.2} />
        </span>
        <div className="min-w-0 flex-1">
          <label className="block text-[11px] font-bold text-[#111b21] mb-1.5">{label}</label>
          {children}
          {hint ? <p className="text-[10px] text-[#8696a0] mt-1.5 leading-snug">{hint}</p> : null}
        </div>
      </div>
    </div>
  );
}

function SessionEditorCard({
  session,
  draft,
  label,
  Icon,
  timeFieldClass,
  isMainLayout,
  onToggle,
  onStartChange,
  onEndChange,
  disabled = false,
  isLast = false,
  t,
}) {
  const enabled = draft.enabled;

  if (isMainLayout) {
    return (
      <div
        className={`flex flex-col sm:flex-row sm:items-center gap-3 px-4 py-3.5 transition-colors ${
          !isLast ? 'border-b border-[#eef1f4]' : ''
        } ${enabled ? 'bg-white' : 'bg-[#fafbfc]'} ${disabled ? 'opacity-70' : ''}`}
      >
        <div className="flex items-center gap-3 min-w-0 sm:w-[132px] shrink-0">
          <span
            className={`w-8 h-8 flex items-center justify-center shrink-0 rounded-lg ${
              enabled ? 'bg-[#eff6ff] text-[#1d4ed8]' : 'bg-[#eef2f6] text-[#94a3b8]'
            }`}
          >
            <Icon size={15} strokeWidth={2.2} />
          </span>
          <p
            className={`text-[13px] font-semibold truncate ${
              enabled ? 'text-[#111b21]' : 'text-[#64748b]'
            }`}
          >
            {label}
          </p>
        </div>

        <div className="flex-1 min-w-0 flex items-center">
          {enabled ? (
            <div className="inline-flex items-center gap-0.5 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-0.5 shadow-[inset_0_1px_1px_rgba(15,23,42,0.03)]">
              <TimePicker
                value={draft.start}
                onChange={onStartChange}
                className={timeFieldClass}
                iconVariant="embedded"
                compact
                disabled={disabled}
                placeholder={t('booking.selectTime')}
                aria-label={`${label} ${t('booking.startTime')}`}
              />
              <span className="px-1 text-[12px] font-medium text-[#94a3b8]" aria-hidden>
                –
              </span>
              <TimePicker
                value={draft.end}
                onChange={onEndChange}
                className={timeFieldClass}
                iconVariant="embedded"
                compact
                disabled={disabled}
                placeholder={t('booking.selectTime')}
                aria-label={`${label} ${t('booking.endTime')}`}
              />
            </div>
          ) : (
            <span className="text-[12px] text-[#94a3b8]">
              {t('booking.workingHoursPeriodOff')}
            </span>
          )}
        </div>

        <div className="shrink-0 sm:ml-auto">
          <OpenClosedToggle
            checked={enabled}
            onChange={onToggle}
            size="md"
            t={t}
            labelPrefix={label}
            disabled={disabled}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border transition-all duration-200 p-2 ${
        enabled
          ? 'border-[#bfdbfe] bg-white shadow-[0_2px_8px_rgba(29,78,216,0.06)]'
          : 'border-[#e9edef] bg-[#fafbfc]'
      } ${disabled ? 'opacity-70' : ''}`}
    >
      <div className="flex items-center justify-between gap-3 mb-1.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`flex items-center justify-center shrink-0 rounded-lg w-7 h-7 ${
              enabled ? 'bg-[#dbeafe] text-[#1e40af]' : 'bg-[#f1f5f9] text-[#94a3b8]'
            }`}
          >
            <Icon size={13} strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <p className="font-bold text-[#111b21] truncate text-[10px]">{label}</p>
            <p className="text-[10px] text-[#667781] mt-0.5">
              {enabled ? t('booking.workingHoursSessionOn') : t('booking.workingHoursSessionOff')}
            </p>
          </div>
        </div>
        <OpenClosedToggle
          checked={enabled}
          onChange={onToggle}
          size="sm"
          t={t}
          labelPrefix={label}
          disabled={disabled}
        />
      </div>

      {enabled ? (
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-1.5">
          <div>
            <TimePicker
              value={draft.start}
              onChange={onStartChange}
              className={timeFieldClass}
              iconVariant="embedded"
              disabled={disabled}
              placeholder={t('booking.selectTime')}
              aria-label={`${label} ${t('booking.startTime')}`}
            />
          </div>
          <ArrowRight size={14} className="text-[#94a3b8] mb-2.5 shrink-0" aria-hidden />
          <div>
            <TimePicker
              value={draft.end}
              onChange={onEndChange}
              className={timeFieldClass}
              iconVariant="embedded"
              disabled={disabled}
              placeholder={t('booking.selectTime')}
              aria-label={`${label} ${t('booking.endTime')}`}
            />
          </div>
        </div>
      ) : (
        <p className="text-[#8696a0] leading-snug text-[9px]">
          {t('booking.workingHoursSessionDisabledHint')}
        </p>
      )}
    </div>
  );
}

function WorkingHoursSavingOverlay({ visible, t }) {
  if (!visible) return null;
  return (
    <div
      className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-white/70 backdrop-blur-[1px]"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="inline-flex items-center gap-2 rounded-full border border-[#bfdbfe] bg-white px-3.5 py-2 shadow-sm">
        <Loader2 size={16} className="animate-spin text-[#1d4ed8]" />
        <span className="text-[12px] font-semibold text-[#1e40af]">
          {t('booking.workingHoursSaving')}
        </span>
      </div>
    </div>
  );
}

function WorkingHoursPanelSaveBar({ dayDirty, saving, loading, onSave, t }) {
  return (
    <div className="shrink-0 border-t border-[#eef1f4] bg-white px-4 py-3 flex items-center justify-between gap-3">
      <p
        className={`min-w-0 flex-1 text-[11px] leading-snug ${
          dayDirty ? 'font-medium text-amber-800' : 'text-[#8696a0]'
        }`}
      >
        {dayDirty
          ? t('booking.workingHoursUnsavedBarHint')
          : t('booking.workingHoursSaveHint')}
      </p>
      <button
        type="button"
        onClick={onSave}
        disabled={saving || loading || !dayDirty}
        className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg text-[12px] font-bold bg-[#1d4ed8] text-white hover:bg-[#1e40af] disabled:opacity-45 disabled:pointer-events-none shrink-0 shadow-sm"
      >
        {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} strokeWidth={2.2} />}
        <span>{saving ? t('booking.workingHoursSaving') : t('booking.saveWorkingHours')}</span>
      </button>
    </div>
  );
}

/**
 * Business-wide working hours editor.
 * Uses tenant-schedules APIs only (DAY_OF_WEEK).
 * @param {'compact'|'main'} layout - compact for narrow areas; main for primary content panel
 */
export default function WorkingHoursSidebar({
  layout = 'main',
  selectedDate,
  selectedResourceId,
  bufferMinutes,
  onBufferMinutesChange,
  onSchedulesUpdated,
  onEffectiveScheduleChange,
  onNotify,
}) {
  const isMainLayout = layout === 'main';
  const fieldClass = isMainLayout ? fieldClassMain : fieldClassCompact;
  const timeFieldClass = isMainLayout ? timeFieldClassMain : timeFieldClassCompact;
  const { t } = useLanguage();
  const popup = useFeedbackPopup();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [schedules, setSchedules] = useState([]);
  const [timezone, setTimezone] = useState(DEFAULT_TENANT_TIMEZONE);
  const [selectedDay, setSelectedDay] = useState(() =>
    tenantDayOfWeekFromDate(selectedDate || new Date().toISOString().slice(0, 10)),
  );
  const [sessionDrafts, setSessionDrafts] = useState(() => buildTenantSessionDraftsForDay(null));
  const [baselineDrafts, setBaselineDrafts] = useState(() => buildTenantSessionDraftsForDay(null));
  const [effectivePreview, setEffectivePreview] = useState(null);
  const [effectiveLoading, setEffectiveLoading] = useState(false);

  const savingRef = useRef(false);

  const groupedByDay = useMemo(() => groupTenantSchedulesByDay(schedules), [schedules]);
  const dayDirty = useMemo(
    () => JSON.stringify(sessionDrafts) !== JSON.stringify(baselineDrafts),
    [sessionDrafts, baselineDrafts],
  );
  const controlsLocked = loading || saving;

  const showFeedback = useCallback(
    (type, text) => {
      if (type === 'success') popup.success(text);
      else popup.error(text);
      onNotify?.({ type, text });
    },
    [onNotify, popup],
  );

  useEffect(() => {
    setSelectedDay(tenantDayOfWeekFromDate(selectedDate));
  }, [selectedDate]);

  useEffect(() => {
    const drafts = buildTenantSessionDraftsForDay(groupedByDay[selectedDay]);
    setSessionDrafts(drafts);
    setBaselineDrafts(drafts);
  }, [selectedDay, groupedByDay]);

  const refreshSchedules = useCallback(
    async ({ showLoader = true } = {}) => {
      try {
        if (showLoader) setLoading(true);
        const profile = await resolveBusinessProfile();
        if (profile.status !== 'ready') {
          setSchedules([]);
          return [];
        }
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
        if (showLoader) setLoading(false);
      }
    },
    [showFeedback, t],
  );

  const loadEffectivePreview = useCallback(async () => {
    if (!selectedResourceId || !selectedDate) {
      setEffectivePreview(null);
      onEffectiveScheduleChange?.(null);
      return;
    }
    try {
      setEffectiveLoading(true);
      const data = await slotManagementService.fetchEffectiveTenantSchedule(selectedResourceId, {
        date: selectedDate,
        timezone,
      });
      setEffectivePreview(data);
      onEffectiveScheduleChange?.(data);
    } catch (e) {
      console.error('Failed to load effective tenant schedule', e);
      setEffectivePreview(null);
      onEffectiveScheduleChange?.(null);
    } finally {
      setEffectiveLoading(false);
    }
  }, [selectedResourceId, selectedDate, timezone, onEffectiveScheduleChange]);

  useEffect(() => {
    refreshSchedules({ showLoader: true });
  }, [refreshSchedules]);

  useEffect(() => {
    loadEffectivePreview();
  }, [loadEffectivePreview, schedules]);

  const handleSelectDay = useCallback(
    (day) => {
      if (controlsLocked || day === selectedDay) return;
      if (dayDirty) {
        showFeedback('error', t('booking.workingHoursUnsavedSwitchHint'));
        return;
      }
      setSelectedDay(day);
    },
    [controlsLocked, dayDirty, selectedDay, showFeedback, t],
  );

  const handleSessionToggle = useCallback(
    (session) => {
      if (controlsLocked) return;
      setSessionDrafts((prev) =>
        patchSessionDraft(prev, session, { enabled: !prev[session]?.enabled }),
      );
    },
    [controlsLocked],
  );

  const handleDayOpenToggle = useCallback(() => {
    if (controlsLocked) return;
    setSessionDrafts((prev) => {
      const isOpen = TENANT_SESSIONS.some((s) => prev[s]?.enabled);
      return buildDayOpenDrafts(prev, !isOpen);
    });
  }, [controlsLocked]);

  const handleTimeChange = useCallback(
    (session, field, value) => {
      if (controlsLocked) return;
      setSessionDrafts((prev) => patchSessionDraft(prev, session, { [field]: value }));
    },
    [controlsLocked],
  );

  const handleSaveDay = useCallback(async () => {
    if (controlsLocked || !dayDirty || savingRef.current) return;

    for (const session of TENANT_SESSIONS) {
      const label = t(SESSION_META[session].labelKey);
      const err = validateSessionDraft(sessionDrafts[session], label, t);
      if (err) {
        showFeedback('error', err);
        return;
      }
    }

    savingRef.current = true;
    setSaving(true);
    try {
      const latestSchedules = await slotManagementService.fetchTenantSchedules();
      await slotManagementService.saveTenantSchedulesForDay({
        dayOfWeek: selectedDay,
        sessionDrafts,
        baselineDrafts,
        timezone,
        schedules: latestSchedules,
      });

      await refreshSchedules({ showLoader: false });
      await loadEffectivePreview();
      onSchedulesUpdated?.();
      showFeedback('success', t('booking.tenantScheduleSaved'));
    } catch (e) {
      console.error('Failed to save tenant schedules', e);
      showFeedback('error', e.message || t('booking.tenantScheduleSaveError'));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }, [
    baselineDrafts,
    controlsLocked,
    dayDirty,
    loadEffectivePreview,
    onSchedulesUpdated,
    refreshSchedules,
    selectedDay,
    sessionDrafts,
    showFeedback,
    t,
    timezone,
  ]);

  const renderSessionEditors = () =>
    loading ? (
      <div className="flex flex-col items-center justify-center py-16 text-[#1d4ed8] gap-2">
        <Loader2 size={28} className="animate-spin" />
        <p className="text-[12px] font-medium text-[#667781]">{t('booking.workingHoursLoading')}</p>
      </div>
    ) : (
      <div className={isMainLayout ? '' : 'space-y-2'}>
        {TENANT_SESSIONS.map((session, index) => {
          const draft = sessionDrafts[session] || { enabled: false, start: '', end: '' };
          const { labelKey, icon } = SESSION_META[session];
          return (
            <SessionEditorCard
              key={session}
              session={session}
              draft={draft}
              label={t(labelKey)}
              Icon={icon}
              timeFieldClass={timeFieldClass}
              isMainLayout={isMainLayout}
              disabled={controlsLocked}
              isLast={index === TENANT_SESSIONS.length - 1}
              onToggle={() => handleSessionToggle(session)}
              onStartChange={(value) => handleTimeChange(session, 'start', value)}
              onEndChange={(value) => handleTimeChange(session, 'end', value)}
              t={t}
            />
          );
        })}
      </div>
    );

  const selectedDayLabel = t(
    TENANT_WEEKDAYS.find((d) => d.value === selectedDay)?.labelKey || 'booking.weekday',
  );
  const dayIsOpen = TENANT_SESSIONS.some((s) => sessionDrafts[s]?.enabled);

  const effectivePreviewBlock = (
    <div
      className={`rounded-xl border border-[#e9edef] bg-white overflow-hidden ${
        isMainLayout ? 'shadow-[0_2px_8px_rgba(0,0,0,0.04)]' : ''
      }`}
    >
      <div className={`border-b border-[#e9edef] bg-gradient-to-r from-[#f8fafc] to-white ${isMainLayout ? 'px-4 py-3' : 'px-3 py-2'}`}>
        <p className={`font-bold text-[#111b21] ${isMainLayout ? 'text-[12px]' : 'text-[10px]'}`}>
          {t('booking.effectiveHoursPreview')}
        </p>
        {isMainLayout ? (
          <p className="text-[10px] text-[#667781] mt-0.5">{t('booking.workingHoursPreviewHint')}</p>
        ) : null}
      </div>
      <div className={isMainLayout ? 'p-4' : 'p-2'}>
        {!selectedResourceId ? (
          <p className="text-[11px] text-[#8696a0] leading-snug">{t('booking.selectStaffForEffectiveHours')}</p>
        ) : (
          <EffectiveHoursList
            effectivePreview={effectivePreview}
            effectiveLoading={effectiveLoading}
            t={t}
            layout={isMainLayout ? 'main' : 'compact'}
            selectedDate={selectedDate}
          />
        )}
      </div>
    </div>
  );

  if (isMainLayout) {
    return (
      <div className="flex flex-1 flex-col min-h-0 overflow-hidden bg-[#f0f2f5]">
        <div className="flex-1 overflow-hidden min-h-0 p-3 sm:p-4">
          <div className="flex flex-col lg:flex-row lg:items-stretch gap-3 h-full min-h-0">
            <div className="flex-1 min-w-0 min-h-0 overflow-y-auto custom-scrollbar lg:h-full">
              <div className="flex flex-col gap-3 max-w-2xl lg:max-w-none">
                <WeekdayHorizontalBar
                  groupedByDay={groupedByDay}
                  selectedDay={selectedDay}
                  onSelectDay={handleSelectDay}
                  loading={loading}
                  disabled={controlsLocked}
                  t={t}
                />

                <div className="relative rounded-2xl border border-[#e9edef] bg-white overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col min-h-0">
                  <WorkingHoursSavingOverlay visible={saving} t={t} />
                  <div className="px-4 py-3.5 border-b border-[#eef1f4] flex items-center justify-between gap-3 shrink-0">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-[16px] font-bold text-[#111b21] tracking-tight">
                          {selectedDayLabel}
                        </h2>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            dayIsOpen
                              ? 'bg-[#dcfce7] text-[#166534]'
                              : 'bg-[#f1f5f9] text-[#64748b]'
                          }`}
                        >
                          {dayIsOpen
                            ? t('booking.workingHoursDayOpen')
                            : t('booking.workingHoursDayClosed')}
                        </span>
                        {dayDirty ? (
                          <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                            {t('booking.workingHoursUnsavedHint')}
                          </span>
                        ) : null}
                      </div>
                      <p className="text-[11px] text-[#8696a0] mt-1 leading-snug">
                        {dayIsOpen
                          ? t('booking.workingHoursEditSessionsHint')
                          : t('booking.workingHoursDayClosedHint')}
                      </p>
                    </div>
                    <OpenClosedToggle
                      checked={dayIsOpen}
                      onChange={handleDayOpenToggle}
                      size="md"
                      t={t}
                      labelPrefix={selectedDayLabel}
                      disabled={controlsLocked}
                    />
                  </div>

                  <div className="flex-1 min-h-0">
                    {dayIsOpen ? (
                      <div>
                        <div className="px-4 py-2 bg-[#f8fafc] border-b border-[#eef1f4] flex items-center justify-between gap-2">
                          <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#8696a0]">
                            {t('booking.workingHoursPeriodsLabel')}
                          </p>
                          <p className="text-[10px] font-medium text-[#94a3b8] hidden sm:block">
                            {t('booking.startTime')} – {t('booking.endTime')}
                          </p>
                        </div>
                        {renderSessionEditors()}
                      </div>
                    ) : loading ? (
                      renderSessionEditors()
                    ) : (
                      <div className="px-4 py-10 text-center">
                        <p className="text-[13px] font-bold text-[#111b21]">
                          {t('booking.workingHoursDayClosed')}
                        </p>
                        <p className="text-[12px] text-[#667781] mt-1.5 max-w-sm mx-auto leading-snug">
                          {t('booking.workingHoursDayClosedHint')}
                        </p>
                      </div>
                    )}
                  </div>

                  <WorkingHoursPanelSaveBar
                    dayDirty={dayDirty}
                    saving={saving}
                    loading={loading}
                    onSave={handleSaveDay}
                    t={t}
                  />
                </div>
              </div>
            </div>

            <WeeklyHoursSummaryPanel
              groupedByDay={groupedByDay}
              selectedDay={selectedDay}
              onSelectDay={handleSelectDay}
              loading={loading || saving}
              disabled={controlsLocked}
              t={t}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col min-h-0 overflow-hidden border-t border-[#e9edef] bg-white">
      <div className="px-3 py-2.5 border-b border-[#e9edef] bg-[#eff6ff]/50">
        <div className="flex items-center gap-1.5">
          <Clock3 size={14} className="text-[#1d4ed8] shrink-0" />
          <p className="text-[10px] font-semibold text-[#1d4ed8] tracking-tight uppercase">
            {t('booking.workingHours')}
          </p>
          {loading || saving ? (
            <Loader2 size={12} className="animate-spin text-[#1d4ed8] ml-auto" />
          ) : null}
        </div>
        <p className="text-[9px] text-[#667781] mt-0.5 leading-snug">{t('booking.workingHoursSidebarHint')}</p>
      </div>

      <div className="relative flex-1 overflow-y-auto custom-scrollbar px-3 py-2.5 space-y-2.5 min-h-0">
        <WorkingHoursSavingOverlay visible={saving} t={t} />
        <div>
          <p className="text-[9px] font-semibold text-[#8696a0] mb-1.5">{t('booking.weekday')}</p>
          <div className="grid grid-cols-7 gap-1 w-full">
            {TENANT_WEEKDAYS.map((day) => {
              const active = selectedDay === day.value;
              const hasHours = TENANT_SESSIONS.some((s) => {
                const row = groupedByDay[day.value]?.[s];
                return row && Number(row.is_active) !== 0;
              });
              const shortLabel = shortWeekdayLabel(day.value, t);
              return (
                <button
                  key={day.value}
                  type="button"
                  onClick={() => handleSelectDay(day.value)}
                  disabled={controlsLocked}
                  title={t(day.labelKey)}
                  className={`min-h-[36px] rounded-md text-[9px] font-bold transition-colors px-0.5 disabled:opacity-50 disabled:pointer-events-none ${
                    active
                      ? 'bg-[#1d4ed8] text-white shadow-sm'
                      : hasHours
                        ? 'bg-[#eff6ff] text-[#1d4ed8] border border-[#bfdbfe]'
                        : `text-[#667781] border border-[#e9edef] ${WEEKLY_OFF_ZEBRA_CLASS}`
                  }`}
                >
                  {shortLabel}
                </button>
              );
            })}
          </div>
        </div>
        {renderSessionEditors()}
        {SHOW_GENERAL_SETTINGS ? (
          <>
            <div>
              <label className="block text-[9px] font-semibold text-[#8696a0] mb-1">{t('booking.timezone')}</label>
              <input
                type="text"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                placeholder={DEFAULT_TENANT_TIMEZONE}
                className={fieldClass}
                disabled={controlsLocked}
              />
            </div>
            <div>
              <label className="text-[9px] font-semibold text-[#8696a0] block mb-1">
                {t('booking.bufferInMinutes')}
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={bufferMinutes}
                onChange={(e) => onBufferMinutesChange?.(e.target.value)}
                className={fieldClass}
                disabled={controlsLocked}
              />
              <p className="text-[9px] text-[#8696a0] mt-1 leading-snug">{t('booking.bufferHint')}</p>
            </div>
          </>
        ) : null}
        {effectivePreviewBlock}
      </div>

      <WorkingHoursPanelSaveBar
        dayDirty={dayDirty}
        saving={saving}
        loading={loading}
        onSave={handleSaveDay}
        t={t}
      />
    </div>
  );
}

/** Resolve morning/afternoon/evening window from effective schedule API response. */
export function getPeriodWindowFromEffective(effectivePreview, periodId) {
  const sessionMap = { morning: 'MORNING', afternoon: 'AFTERNOON', evening: 'EVENING' };
  const session = sessionMap[periodId];
  if (!session || !effectivePreview) return { start: '', end: '' };

  let row = null;
  if (Array.isArray(effectivePreview)) {
    row = effectivePreview.find((r) => r.session === session);
  } else {
    row = effectivePreview[session] || effectivePreview[session.toLowerCase()];
  }
  if (!row) return { start: '', end: '' };

  return {
    start: tenantScheduleLocalTime(row, 'start'),
    end: tenantScheduleLocalTime(row, 'end'),
  };
}

/** Render effective hours list for sidebar summary. */
export function EffectiveHoursList({
  effectivePreview,
  effectiveLoading,
  t,
  layout = 'compact',
  selectedDate,
}) {
  const isMain = layout === 'main';

  if (effectiveLoading) {
    return (
      <div className={`flex items-center gap-2 text-[#667781] ${isMain ? 'py-2' : ''}`}>
        <Loader2 size={isMain ? 16 : 12} className="animate-spin text-[#1d4ed8]" />
        <span className={isMain ? 'text-[12px] font-medium' : 'text-[10px]'}>
          {t('booking.loadingEffectiveHours')}
        </span>
      </div>
    );
  }
  if (!effectivePreview) {
    return (
      <p className={`text-[#8696a0] leading-snug ${isMain ? 'text-[12px]' : 'text-[10px]'}`}>
        {t('booking.effectiveHoursUnavailable')}
      </p>
    );
  }

  const rows = Array.isArray(effectivePreview)
    ? effectivePreview
    : TENANT_SESSIONS.map((session) => {
        const row = effectivePreview[session] || effectivePreview[session.toLowerCase()];
        return row ? { ...row, session: row.session || session } : null;
      }).filter(Boolean);

  if (rows.length === 0) {
    return (
      <p className={`text-[#8696a0] leading-snug ${isMain ? 'text-[12px]' : 'text-[10px]'}`}>
        {t('booking.effectiveHoursUnavailable')}
      </p>
    );
  }

  if (!isMain) {
    return (
      <ul className="space-y-0.5">
        {rows.map((row) => {
          const session = row.session || '';
          const labelKey = SESSION_META[session]?.labelKey;
          const label = labelKey ? t(labelKey) : session;
          return (
            <li key={row.id || session} className="text-[10px] text-[#111b21] leading-snug">
              <span className="font-semibold">{label}</span>
              {' · '}
              {formatTime12(tenantScheduleLocalTime(row, 'start'))}
              {' – '}
              {formatTime12(tenantScheduleLocalTime(row, 'end'))}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="space-y-2">
      {selectedDate ? (
        <p className="text-[10px] font-semibold text-[#8696a0] uppercase tracking-wide">{selectedDate}</p>
      ) : null}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((row) => {
          const session = row.session || '';
          const meta = SESSION_META[session];
          const label = meta?.labelKey ? t(meta.labelKey) : session;
          const Icon = meta?.icon || Clock;
          return (
            <div
              key={row.id || session}
              className="flex items-center gap-2.5 rounded-xl border border-[#e9edef] bg-[#f8fafc] px-3 py-2.5"
            >
              <span className="w-8 h-8 rounded-lg bg-[#eff6ff] text-[#1d4ed8] flex items-center justify-center shrink-0">
                <Icon size={15} strokeWidth={2.2} />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-[#111b21] truncate">{label}</p>
                <p className="text-[11px] text-[#667781] tabular-nums mt-0.5">
                  {formatTime12(tenantScheduleLocalTime(row, 'start'))}
                  {' – '}
                  {formatTime12(tenantScheduleLocalTime(row, 'end'))}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
