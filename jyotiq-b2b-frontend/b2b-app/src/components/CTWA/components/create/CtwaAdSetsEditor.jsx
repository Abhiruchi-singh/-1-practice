import React from 'react';
import { DollarSign, Globe, IndianRupee, Plus, Trash2, Users } from 'lucide-react';
import {
  CTWA_TARGET_COUNTRIES,
  STATUS_OPTIONS,
  createDefaultAdSet,
  formatDailyBudget,
  getDailyBudgetHint,
  getDailyBudgetLabel,
} from '../../ctwaUtils';
import CtwaScheduleFields from './CtwaScheduleFields';

const labelClass = 'mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-[#667781]';

const inputBase =
  'w-full min-w-0 border-0 bg-transparent px-3 py-2.5 text-[12px] text-[#111b21] placeholder:text-[#8696a0] outline-none';

const selectBase =
  'w-full rounded-lg border border-[#e9edef] bg-white px-3 py-2.5 text-[12px] text-[#111b21] outline-none transition-colors focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/10';

function FormField({ label, hint, children }) {
  return (
    <div>
      {label && <label className={labelClass}>{label}</label>}
      {children}
      {hint && <div className="mt-1.5 text-[10px] leading-relaxed text-[#8696a0]">{hint}</div>}
    </div>
  );
}

function IconInput({ icon: Icon, type = 'text', value, onChange, placeholder, min }) {
  return (
    <div className="overflow-hidden rounded-lg border border-[#e9edef] bg-white transition-colors focus-within:border-[#1d4ed8] focus-within:ring-2 focus-within:ring-[#1d4ed8]/10">
      <div className="flex items-stretch">
        <div className="flex w-10 shrink-0 items-center justify-center border-r border-[#f0f2f5] bg-[#f8fafc] text-[#8696a0]">
          <Icon size={15} strokeWidth={2} />
        </div>
        <input
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          min={min}
          className={inputBase}
        />
      </div>
    </div>
  );
}

function PlainInput({ type = 'text', value, onChange, placeholder, min }) {
  return (
    <input
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      min={min}
      className={selectBase}
    />
  );
}

export default function CtwaAdSetsEditor({
  adSets,
  activeIndex,
  onActiveIndexChange,
  onChange,
  onAdd,
  onRemove,
  accountCurrency = 'INR',
}) {
  const BudgetIcon = accountCurrency?.toUpperCase() === 'USD' ? DollarSign : IndianRupee;
  const active = adSets[activeIndex] || adSets[0];

  const updateActive = (patch) => {
    onChange(
      adSets.map((item, idx) => (idx === activeIndex ? { ...item, ...patch } : item)),
    );
  };

  const handleAdd = () => {
    const count = adSets.length + 1;
    onAdd(createDefaultAdSet(count));
    onActiveIndexChange(adSets.length);
  };

  if (!active) return null;

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 rounded-xl border border-[#bfdbfe] bg-gradient-to-r from-[#eff6ff] to-[#f8fafc] p-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1d4ed8] text-white shadow-sm">
          <Users size={18} />
        </div>
        <div>
          <p className="text-[12px] font-bold text-[#1e40af]">What is an Ad Set?</p>
          <p className="mt-1 text-[11px] leading-relaxed text-[#475569]">
            Controls <strong className="text-[#1e40af]">who</strong> sees your ad,{' '}
            <strong className="text-[#1e40af]">how much</strong> you spend, and{' '}
            <strong className="text-[#1e40af]">when</strong> it runs.
          </p>
        </div>
      </div>

      <div>
        <p className={labelClass}>Audience groups</p>
        <div className="flex flex-wrap items-center gap-2">
          {adSets.map((adSet, idx) => {
            const isActive = idx === activeIndex;
            const label = adSet.adSetName.trim() || `Group ${idx + 1}`;
            return (
              <button
                key={adSet.id}
                type="button"
                onClick={() => onActiveIndexChange(idx)}
                className={`inline-flex max-w-[220px] items-center gap-2 rounded-xl border px-3 py-2 text-left transition-all ${
                  isActive
                    ? 'border-[#1d4ed8] bg-[#1d4ed8] text-white shadow-sm shadow-[#1d4ed8]/20'
                    : 'border-[#e9edef] bg-white text-[#54656f] hover:border-[#93c5fd] hover:bg-[#f8fafc]'
                }`}
                title={label}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-bold ${
                    isActive ? 'bg-white/20 text-white' : 'bg-[#f0f2f5] text-[#667781]'
                  }`}
                >
                  {idx + 1}
                </span>
                <span className="truncate text-[11px] font-semibold">{label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-[#93c5fd] bg-white px-3 py-2 text-[11px] font-semibold text-[#1d4ed8] transition-colors hover:border-[#1d4ed8] hover:bg-[#eff6ff]"
          >
            <Plus size={14} />
            Add group
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-[0_1px_3px_rgba(11,20,26,0.06)]">
        <div className="flex items-center justify-between gap-3 border-b border-[#f0f2f5] bg-[#fafbfc] px-4 py-3">
          <div>
            <p className="text-[13px] font-bold text-[#111b21]">
              {active.adSetName.trim() || `Group ${activeIndex + 1}`}
            </p>
            <p className="mt-0.5 text-[10px] text-[#8696a0]">Group {activeIndex + 1} of {adSets.length}</p>
          </div>
          {adSets.length > 1 && (
            <button
              type="button"
              onClick={() => onRemove(activeIndex)}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-100 bg-rose-50 px-2.5 py-1.5 text-[10px] font-semibold text-rose-600 transition-colors hover:bg-rose-100"
            >
              <Trash2 size={12} />
              Remove
            </button>
          )}
        </div>

        <div className="space-y-5 p-4 sm:p-5">
          <FormField label="Audience group name" hint="Default is Group 1, Group 2, etc. You can rename anytime.">
            <PlainInput
              value={active.adSetName}
              onChange={(e) => updateActive({ adSetName: e.target.value })}
              placeholder="e.g. Group 1"
            />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label={getDailyBudgetLabel(accountCurrency)}
              hint={
                <span>
                  <strong className="text-[#1e40af]">
                    {formatDailyBudget(active.dailyBudget, accountCurrency)}
                  </strong>{' '}
                  per day · {getDailyBudgetHint(accountCurrency)}
                </span>
              }
            >
              <IconInput
                icon={BudgetIcon}
                type="number"
                min="1"
                step="0.01"
                value={active.dailyBudget}
                onChange={(e) => updateActive({ dailyBudget: e.target.value })}
                placeholder={accountCurrency?.toUpperCase() === 'USD' ? '10' : '100'}
              />
            </FormField>

            <FormField label="Status">
              <select
                value={active.status}
                onChange={(e) => updateActive({ status: e.target.value })}
                className={selectBase}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </FormField>
          </div>

          <FormField label="Target country" hint="People in this country will be eligible to see your ad.">
            <div className="overflow-hidden rounded-lg border border-[#e9edef] bg-white transition-colors focus-within:border-[#1d4ed8] focus-within:ring-2 focus-within:ring-[#1d4ed8]/10">
              <div className="flex items-stretch">
                <div className="flex w-10 shrink-0 items-center justify-center border-r border-[#f0f2f5] bg-[#f8fafc] text-[#8696a0]">
                  <Globe size={15} strokeWidth={2} />
                </div>
                <select
                  value={active.country || 'IN'}
                  onChange={(e) => updateActive({ country: e.target.value })}
                  className={`${inputBase} cursor-pointer appearance-none py-2.5`}
                >
                  {CTWA_TARGET_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </FormField>

          <div className="rounded-xl border border-[#e9edef] bg-gradient-to-b from-[#f8fafc] to-white p-4">
            <div className="mb-4">
              <p className="text-[11px] font-bold text-[#111b21]">Schedule</p>
              <p className="mt-0.5 text-[10px] text-[#8696a0]">When this audience group should start and stop</p>
            </div>
            <CtwaScheduleFields
              startTime={active.startTime}
              endTime={active.endTime}
              onStartChange={(v) => updateActive({ startTime: v })}
              onEndChange={(v) => updateActive({ endTime: v })}
            />
          </div>
        </div>
      </div>

      <p className="text-center text-[10px] text-[#8696a0]">
        {adSets.length} audience group{adSets.length !== 1 ? 's' : ''} configured
      </p>
    </div>
  );
}
