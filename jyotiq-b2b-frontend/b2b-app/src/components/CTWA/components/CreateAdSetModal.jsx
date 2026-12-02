import React, { useEffect, useState } from 'react';
import { DollarSign, Globe, IndianRupee, Layers, Users } from 'lucide-react';
import { Modal, Button } from '../../ui';
import { createAdSet, getAdAccountDetails } from '../ctwaApi';
import CtwaScheduleFields from './create/CtwaScheduleFields';
import {
  CTWA_TARGET_COUNTRIES,
  STATUS_OPTIONS,
  createDefaultAdSet,
  formatDailyBudget,
  getDailyBudgetHint,
  getDailyBudgetLabel,
  toIsoOffset,
  validateAdSet,
} from '../ctwaUtils';

const labelClass = 'text-[10px] font-semibold uppercase tracking-wider text-[#667781]';
const fieldClass =
  'w-full rounded-lg border border-[#e9edef] bg-white px-3 py-2.5 text-[12px] text-[#111b21] placeholder:text-[#8696a0] outline-none transition-colors focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/10';

function SectionHeader({ icon: Icon, title, subtitle }) {
  return (
    <div className="flex items-start gap-2.5 border-b border-[#f0f2f5] bg-[#fafbfc] px-4 py-3">
      {Icon && (
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#1d4ed8] text-white">
          <Icon size={14} />
        </div>
      )}
      <div>
        <p className="text-[12px] font-bold text-[#111b21]">{title}</p>
        {subtitle && <p className="mt-0.5 text-[10px] text-[#667781]">{subtitle}</p>}
      </div>
    </div>
  );
}

export default function CreateAdSetModal({
  open,
  onClose,
  campaignId,
  campaignName = '',
  adSetCount = 0,
  onCreated,
}) {
  const defaults = createDefaultAdSet(adSetCount + 1);
  const [name, setName] = useState(defaults.adSetName);
  const [dailyBudget, setDailyBudget] = useState(defaults.dailyBudget);
  const [accountCurrency, setAccountCurrency] = useState('INR');
  const [startTime, setStartTime] = useState(defaults.startTime);
  const [endTime, setEndTime] = useState(defaults.endTime);
  const [country, setCountry] = useState(defaults.country);
  const [status, setStatus] = useState(defaults.status);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const reset = () => {
    const next = createDefaultAdSet(adSetCount + 1);
    setName(next.adSetName);
    setDailyBudget(next.dailyBudget);
    setStartTime(next.startTime);
    setEndTime(next.endTime);
    setCountry(next.country);
    setStatus(next.status);
    setError('');
  };

  useEffect(() => {
    if (!open) return;
    const next = createDefaultAdSet(adSetCount + 1);
    setName(next.adSetName);
    setDailyBudget(next.dailyBudget);
    setStartTime(next.startTime);
    setEndTime(next.endTime);
    setCountry(next.country);
    setStatus(next.status);
    setError('');

    let cancelled = false;
    getAdAccountDetails()
      .then((account) => {
        if (!cancelled && account?.currency) {
          setAccountCurrency(account.currency.toUpperCase());
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open, adSetCount]);

  const BudgetIcon = accountCurrency === 'USD' ? DollarSign : IndianRupee;

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validateAdSet(
      { adSetName: name, dailyBudget, startTime, endTime, country },
      accountCurrency,
    );
    if (validationError) {
      setError(validationError);
      return;
    }
    if (!campaignId) {
      setError('Campaign ID is missing.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await createAdSet({
        adSetName: name.trim(),
        campaignId,
        dailyBudget,
        currency: accountCurrency,
        startTime: toIsoOffset(startTime),
        endTime: toIsoOffset(endTime),
        countries: [country],
        status,
      });
      reset();
      onCreated?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create ad set.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Add audience group"
      subtitle={
        campaignName
          ? `New targeting & budget for “${campaignName}”`
          : 'Who sees your ads, how much to spend, and when'
      }
      size="lg"
      headerAccent
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={handleClose} disabled={submitting}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Creating…' : 'Create audience group'}
          </Button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="overflow-hidden rounded-xl border border-[#e9edef]">
          <SectionHeader
            icon={Users}
            title="Group name"
            subtitle="A label for your team — e.g. Group 1, Diwali India"
          />
          <div className="p-4">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Group 1"
              className={fieldClass}
              autoFocus
            />
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#e9edef]">
          <SectionHeader
            icon={IndianRupee}
            title="Budget & status"
            subtitle="Daily spend limit for this audience"
          />
          <div className="grid gap-4 p-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className={labelClass}>{getDailyBudgetLabel(accountCurrency)}</label>
              <div className="flex overflow-hidden rounded-lg border border-[#e9edef] bg-white focus-within:border-[#1d4ed8] focus-within:ring-2 focus-within:ring-[#1d4ed8]/10">
                <div className="flex w-10 shrink-0 items-center justify-center border-r border-[#f0f2f5] bg-[#f8fafc] text-[#8696a0]">
                  <BudgetIcon size={15} strokeWidth={2} />
                </div>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={dailyBudget}
                  onChange={(e) => setDailyBudget(e.target.value)}
                  className="w-full border-0 bg-transparent px-3 py-2.5 text-[12px] outline-none"
                />
              </div>
              <p className="text-[10px] text-[#8696a0]">
                {formatDailyBudget(dailyBudget, accountCurrency)} per day · {getDailyBudgetHint(accountCurrency)}
              </p>
            </div>
            <div className="space-y-1.5">
              <label className={labelClass}>Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className={fieldClass}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              <p className="text-[10px] text-[#8696a0]">Paused is safer until you are ready to spend.</p>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#e9edef]">
          <SectionHeader icon={Globe} title="Target country" subtitle="People in this country can see the ad" />
          <div className="p-4">
            <div className="overflow-hidden rounded-lg border border-[#e9edef] bg-white focus-within:border-[#1d4ed8] focus-within:ring-2 focus-within:ring-[#1d4ed8]/10">
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full border-0 bg-transparent px-3 py-2.5 text-[12px] text-[#111b21] outline-none"
              >
                {CTWA_TARGET_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#e9edef]">
          <SectionHeader icon={Layers} title="Schedule" subtitle="When this audience group is active" />
          <div className="p-4">
            <CtwaScheduleFields
              startTime={startTime}
              endTime={endTime}
              onStartChange={setStartTime}
              onEndChange={setEndTime}
            />
          </div>
        </div>

        {error && (
          <p className="rounded-lg border border-rose-100 bg-rose-50 px-3 py-2.5 text-[12px] font-medium text-rose-600">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
