import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, Plus, Trash2, X } from 'lucide-react';
import slotManagementService, {
  DEFAULT_TENANT_TIMEZONE,
  SCHEDULE_OVERRIDE_TYPES,
  formatTime12,
  monthDateRange,
  overrideLocalDate,
  scheduleOverrideNeedsTimes,
  toTenantApiTime,
} from '../../services/slotManagementService';
import { useLanguage } from '../../i18n';

const OVERRIDE_TYPE_OPTIONS = [
  { value: SCHEDULE_OVERRIDE_TYPES.FULL_DAY_CLOSED, labelKey: 'booking.scheduleOverrideFullDayClosed' },
  { value: SCHEDULE_OVERRIDE_TYPES.HALF_DAY_CLOSED, labelKey: 'booking.scheduleOverrideHalfDayClosed' },
  { value: SCHEDULE_OVERRIDE_TYPES.CUSTOM_HOURS, labelKey: 'booking.scheduleOverrideCustomHours' },
];

const TYPE_BADGE_CLASS = {
  [SCHEDULE_OVERRIDE_TYPES.FULL_DAY_CLOSED]: 'bg-rose-50 text-rose-700 border-rose-200',
  [SCHEDULE_OVERRIDE_TYPES.HALF_DAY_CLOSED]: 'bg-amber-50 text-amber-800 border-amber-200',
  [SCHEDULE_OVERRIDE_TYPES.CUSTOM_HOURS]: 'bg-sky-50 text-sky-800 border-sky-200',
};

const fieldClass =
  'h-9 w-full px-2.5 rounded-lg border border-[#e9edef] bg-white text-[12px] font-medium text-[#111b21] focus:outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/12 disabled:opacity-50';

function emptyForm(timezone) {
  return {
    mode: 'single',
    override_date: '',
    bulk_dates: '',
    override_type: SCHEDULE_OVERRIDE_TYPES.FULL_DAY_CLOSED,
    start_time: '09:00',
    end_time: '13:00',
    label: '',
    reason: '',
    timezone: timezone || DEFAULT_TENANT_TIMEZONE,
  };
}

function parseBulkDates(text) {
  return String(text || '')
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s));
}

function formatOverrideDateLabel(dateYmd) {
  const [y, m, d] = dateYmd.split('-').map(Number);
  if (!y || !m || !d) return dateYmd;
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function OverrideTypeBadge({ type, t }) {
  const option = OVERRIDE_TYPE_OPTIONS.find((o) => o.value === type);
  const label = option ? t(option.labelKey) : type;
  const className = TYPE_BADGE_CLASS[type] || 'bg-[#f1f5f9] text-[#475569] border-[#e2e8f0]';
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${className}`}>
      {label}
    </span>
  );
}

export default function ScheduleOverridesPanel({ anchorDate, timezone, onChanged }) {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [overrides, setOverrides] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(() => emptyForm(timezone));
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const range = useMemo(() => monthDateRange(anchorDate || new Date().toISOString().slice(0, 10)), [anchorDate]);
  const needsTimes = scheduleOverrideNeedsTimes(form.override_type);

  const loadOverrides = useCallback(async () => {
    try {
      setLoading(true);
      const rows = await slotManagementService.fetchScheduleOverrides({
        from: range.from,
        to: range.to,
      });
      setOverrides(rows);
    } catch (e) {
      console.error('Failed to load schedule overrides', e);
      setFeedback({ type: 'error', text: e.message || t('booking.scheduleOverrideLoadError') });
      setOverrides([]);
    } finally {
      setLoading(false);
    }
  }, [range.from, range.to, t]);

  useEffect(() => {
    loadOverrides();
  }, [loadOverrides]);

  useEffect(() => {
    if (!feedback.text) return undefined;
    const timer = setTimeout(() => setFeedback({ type: '', text: '' }), 4500);
    return () => clearTimeout(timer);
  }, [feedback.text]);

  const sortedOverrides = useMemo(
    () =>
      [...overrides].sort((a, b) => {
        const da = overrideLocalDate(a);
        const db = overrideLocalDate(b);
        return da.localeCompare(db);
      }),
    [overrides],
  );

  const monthLabel = useMemo(() => {
    const [y, m] = range.from.split('-').map(Number);
    if (!y || !m) return '';
    return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  }, [range.from]);

  const updateForm = (patch) => setForm((prev) => ({ ...prev, ...patch }));

  const resetForm = () => {
    setForm(emptyForm(timezone));
    setShowForm(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.label.trim()) {
      setFeedback({ type: 'error', text: t('booking.scheduleOverrideLabelRequired') });
      return;
    }

    const basePayload = {
      override_type: form.override_type,
      label: form.label.trim(),
      reason: form.reason.trim() || form.label.trim(),
      timezone: form.timezone || timezone || DEFAULT_TENANT_TIMEZONE,
    };

    if (needsTimes) {
      if (!form.start_time || !form.end_time) {
        setFeedback({ type: 'error', text: t('booking.scheduleOverrideTimesRequired') });
        return;
      }
      basePayload.start_time = toTenantApiTime(form.start_time);
      basePayload.end_time = toTenantApiTime(form.end_time);
    }

    try {
      setSaving(true);
      if (form.mode === 'bulk') {
        const dates = parseBulkDates(form.bulk_dates);
        if (dates.length === 0) {
          setFeedback({ type: 'error', text: t('booking.scheduleOverrideBulkDatesRequired') });
          return;
        }
        await slotManagementService.createBulkScheduleOverrides({
          ...basePayload,
          dates,
        });
        setFeedback({
          type: 'success',
          text: `${t('booking.scheduleOverrideBulkSaved')} (${dates.length})`,
        });
      } else {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(form.override_date)) {
          setFeedback({ type: 'error', text: t('booking.scheduleOverrideDateRequired') });
          return;
        }
        await slotManagementService.createScheduleOverride({
          ...basePayload,
          override_date: form.override_date,
        });
        setFeedback({ type: 'success', text: t('booking.scheduleOverrideSaved') });
      }
      resetForm();
      await loadOverrides();
      onChanged?.();
    } catch (err) {
      console.error('Failed to save schedule override', err);
      setFeedback({ type: 'error', text: err.message || t('booking.scheduleOverrideSaveError') });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row) => {
    if (!row?.id) return;
    try {
      setDeletingId(row.id);
      await slotManagementService.deleteScheduleOverride(row.id);
      setFeedback({ type: 'success', text: t('booking.scheduleOverrideDeleted') });
      await loadOverrides();
      onChanged?.();
    } catch (err) {
      console.error('Failed to delete schedule override', err);
      setFeedback({ type: 'error', text: err.message || t('booking.scheduleOverrideDeleteError') });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="rounded-lg border border-[#e9edef] bg-white overflow-hidden">
      <div className="px-3 py-2 border-b border-[#e9edef] bg-[#f8fafc] flex items-center justify-between gap-2">
        <p className="text-[13px] font-bold text-[#111b21]">{t('booking.scheduleOverridesTitle')}</p>
        <button
          type="button"
          onClick={() => {
            setShowForm((v) => {
              const next = !v;
              if (next && anchorDate) {
                setForm((prev) => ({ ...prev, override_date: anchorDate }));
              }
              return next;
            });
          }}
          className="inline-flex items-center gap-1 h-7 px-2 rounded-md text-[11px] font-bold bg-[#1d4ed8] text-white hover:bg-[#1e40af]"
        >
          {showForm ? <X size={13} /> : <Plus size={13} />}
          {showForm ? t('booking.scheduleOverrideCancel') : t('booking.scheduleOverrideAdd')}
        </button>
      </div>

      <div className="p-3 space-y-3">
        {feedback.text ? (
          <div
            className={`rounded-lg px-3 py-2 text-[11px] font-semibold ${
              feedback.type === 'success'
                ? 'bg-[#eff6ff] text-[#1e40af] border border-[#bfdbfe]'
                : 'bg-rose-50 text-rose-700 border border-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        ) : null}

        {showForm ? (
          <form onSubmit={handleSubmit} className="rounded-xl border border-[#e9edef] bg-[#f8fafc] p-3 space-y-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => updateForm({ mode: 'single' })}
                className={`h-8 px-3 rounded-lg text-[11px] font-bold border transition-colors ${
                  form.mode === 'single'
                    ? 'bg-[#dbeafe] border-[#93c5fd] text-[#1e40af]'
                    : 'bg-white border-[#e9edef] text-[#667781] hover:bg-[#f7f8fa]'
                }`}
              >
                {t('booking.scheduleOverrideSingleDate')}
              </button>
              <button
                type="button"
                onClick={() => updateForm({ mode: 'bulk' })}
                className={`h-8 px-3 rounded-lg text-[11px] font-bold border transition-colors ${
                  form.mode === 'bulk'
                    ? 'bg-[#dbeafe] border-[#93c5fd] text-[#1e40af]'
                    : 'bg-white border-[#e9edef] text-[#667781] hover:bg-[#f7f8fa]'
                }`}
              >
                {t('booking.scheduleOverrideBulkDates')}
              </button>
            </div>

            {form.mode === 'single' ? (
              <div>
                <label className="block text-[10px] font-bold text-[#667781] mb-1">
                  {t('booking.scheduleOverrideDate')}
                </label>
                <input
                  type="date"
                  value={form.override_date}
                  onChange={(e) => updateForm({ override_date: e.target.value })}
                  className={fieldClass}
                  required
                />
              </div>
            ) : (
              <div>
                <label className="block text-[10px] font-bold text-[#667781] mb-1">
                  {t('booking.scheduleOverrideBulkDatesLabel')}
                </label>
                <textarea
                  value={form.bulk_dates}
                  onChange={(e) => updateForm({ bulk_dates: e.target.value })}
                  rows={2}
                  placeholder="2026-10-20, 2026-10-21"
                  className={`${fieldClass} h-auto py-2 resize-y`}
                />
              </div>
            )}

            <div>
              <label className="block text-[10px] font-bold text-[#667781] mb-1">
                {t('booking.scheduleOverrideType')}
              </label>
              <select
                value={form.override_type}
                onChange={(e) => updateForm({ override_type: e.target.value })}
                className={fieldClass}
              >
                {OVERRIDE_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {t(opt.labelKey)}
                  </option>
                ))}
              </select>
            </div>

            {needsTimes ? (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-[#667781] mb-1">
                    {t('booking.startTime')}
                  </label>
                  <input
                    type="time"
                    value={form.start_time}
                    onChange={(e) => updateForm({ start_time: e.target.value })}
                    className={fieldClass}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-[#667781] mb-1">
                    {t('booking.endTime')}
                  </label>
                  <input
                    type="time"
                    value={form.end_time}
                    onChange={(e) => updateForm({ end_time: e.target.value })}
                    className={fieldClass}
                    required
                  />
                </div>
              </div>
            ) : null}

            <div>
              <label className="block text-[10px] font-bold text-[#667781] mb-1">
                {t('booking.scheduleOverrideLabel')}
              </label>
              <input
                type="text"
                value={form.label}
                onChange={(e) => updateForm({ label: e.target.value })}
                placeholder={t('booking.scheduleOverrideLabelPlaceholder')}
                className={fieldClass}
                required
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-[#667781] mb-1">
                {t('booking.scheduleOverrideReason')}
              </label>
              <input
                type="text"
                value={form.reason}
                onChange={(e) => updateForm({ reason: e.target.value })}
                placeholder={t('booking.scheduleOverrideReasonPlaceholder')}
                className={fieldClass}
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={resetForm}
                className="h-9 px-3 rounded-lg text-[12px] font-bold text-[#667781] hover:bg-[#f1f5f9]"
              >
                {t('booking.scheduleOverrideCancel')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-[12px] font-bold bg-[#1d4ed8] text-white hover:bg-[#1e40af] disabled:opacity-50"
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : null}
                {saving ? t('booking.savingConfig') : t('booking.scheduleOverrideSave')}
              </button>
            </div>
          </form>
        ) : null}

            <div>
              <label className="block text-[10px] font-semibold text-[#8696a0] mb-1">{monthLabel}</label>

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-[#667781]">
              <Loader2 size={20} className="animate-spin text-[#1d4ed8]" />
              <span className="text-[12px] font-medium">{t('booking.scheduleOverrideLoading')}</span>
            </div>
          ) : sortedOverrides.length === 0 ? (
            <p className="text-[11px] text-[#8696a0] py-2">{t('booking.scheduleOverrideEmpty')}</p>
          ) : (
            <ul className="space-y-1.5">
              {sortedOverrides.map((row) => {
                const dateYmd = overrideLocalDate(row);
                const start = row.start_time ? String(row.start_time).slice(0, 5) : '';
                const end = row.end_time ? String(row.end_time).slice(0, 5) : '';
                return (
                  <li
                    key={row.id}
                    className="flex items-center gap-2 rounded-lg border border-[#e9edef] bg-[#fafbfc] px-2.5 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-[12px] font-semibold text-[#111b21] truncate">
                          {row.label || dateYmd}
                        </p>
                        <OverrideTypeBadge type={row.override_type} t={t} />
                      </div>
                      <p className="text-[10px] text-[#667781] mt-0.5">
                        {formatOverrideDateLabel(dateYmd)}
                        {start && end ? ` · ${formatTime12(start)}–${formatTime12(end)}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(row)}
                      disabled={deletingId === row.id}
                      title={t('booking.scheduleOverrideDelete')}
                      className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-[#94a3b8] hover:text-rose-600 hover:bg-rose-50 disabled:opacity-50 transition-colors"
                    >
                      {deletingId === row.id ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Trash2 size={14} />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
