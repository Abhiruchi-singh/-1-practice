import React, { useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronRight,
  Globe,
  IndianRupee,
  Target,
  Users,
} from 'lucide-react';
import CampaignStatusBadge from './CampaignStatusBadge';
import {
  formatAdSetDailyBudget,
  formatCtwaDate,
  formatObjective,
  getAdSetCountriesLabel,
} from '../ctwaUtils';

function TargetingSummary({ targeting }) {
  if (!targeting) return <p className="text-[12px] text-[#8696a0]">No extra targeting details</p>;
  const platforms = targeting.publisher_platforms?.join(', ') || 'Facebook, Instagram';
  return (
    <div className="grid gap-2 text-[11px] text-[#54656f] sm:grid-cols-2">
      <p>
        <span className="font-semibold text-[#111b21]">Age:</span>{' '}
        {targeting.age_min}–{targeting.age_max}
      </p>
      <p>
        <span className="font-semibold text-[#111b21]">Platforms:</span> {platforms}
      </p>
      <p>
        <span className="font-semibold text-[#111b21]">Genders:</span>{' '}
        {targeting.genders?.length ? targeting.genders.join(', ') : 'All'}
      </p>
    </div>
  );
}

function AdSetRow({ adSet, accountCurrency }) {
  const [expanded, setExpanded] = useState(false);
  const budgetLabel = formatAdSetDailyBudget(adSet, accountCurrency);
  const countryLabel = getAdSetCountriesLabel(adSet);

  return (
    <div className="overflow-hidden rounded-xl border border-[#e9edef] bg-white shadow-sm transition-shadow hover:shadow-md">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-start gap-3 px-4 py-3.5 text-left"
      >
        <span className="mt-0.5 text-[#8696a0]">
          {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-[13px] font-bold text-[#111b21]">{adSet.name}</p>
            <CampaignStatusBadge status={adSet.status || adSet.effective_status} />
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-[#667781]">
            <span className="inline-flex items-center gap-1">
              <Globe size={11} className="text-[#8696a0]" />
              {countryLabel}
            </span>
            <span className="inline-flex items-center gap-1">
              <IndianRupee size={11} className="text-[#8696a0]" />
              {budgetLabel}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar size={11} className="text-[#8696a0]" />
              {formatCtwaDate(adSet.start_time)} – {formatCtwaDate(adSet.end_time)}
            </span>
          </div>
        </div>
      </button>
      {expanded && (
        <div className="border-t border-[#f0f2f5] bg-[#fafbfc] px-4 py-3">
          <p className="mb-3 font-mono text-[10px] text-[#8696a0]">ID: {adSet.id}</p>
          <div className="mb-3 flex flex-wrap gap-3 text-[11px] text-[#667781]">
            <span>Goal: <strong className="text-[#111b21]">{formatObjective(adSet.optimization_goal)}</strong></span>
            <span>Billing: <strong className="text-[#111b21]">{formatObjective(adSet.billing_event)}</strong></span>
          </div>
          <div className="rounded-lg border border-[#e9edef] bg-white p-3">
            <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-[#8696a0]">
              <Target size={12} />
              Targeting details
            </div>
            <TargetingSummary targeting={adSet.targeting} />
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdSetsPanel({ adSets, loading, accountCurrency = 'INR', onCreateClick }) {
  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-[#e9edef] bg-white py-14">
        <p className="text-[13px] text-[#8696a0]">Loading audience groups…</p>
      </div>
    );
  }

  if (!adSets?.length) {
    return (
      <div className="rounded-xl border-2 border-dashed border-[#d1d7db] bg-gradient-to-b from-[#fafbfc] to-white px-6 py-12 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#eff6ff] text-[#1d4ed8]">
          <Users size={22} />
        </div>
        <p className="text-[14px] font-bold text-[#111b21]">No audience groups yet</p>
        <p className="mx-auto mt-1 max-w-sm text-[12px] leading-relaxed text-[#667781]">
          An audience group controls who sees your ad, your daily budget, and the schedule.
        </p>
        {onCreateClick && (
          <button
            type="button"
            onClick={onCreateClick}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#1d4ed8] px-4 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#1e40af]"
          >
            Add first audience group
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {adSets.map((adSet) => (
        <AdSetRow key={adSet.id} adSet={adSet} accountCurrency={accountCurrency} />
      ))}
    </div>
  );
}
