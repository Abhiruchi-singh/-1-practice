import React from 'react';
import {
  CheckCircle2,
  Image as ImageIcon,
  Layout,
  Megaphone,
  Pencil,
  Target,
  Type,
  Users,
  Video,
} from 'lucide-react';
import {
  formatDailyBudget,
  formatLocalDateTime,
  formatObjective,
  getCountryLabel,
  getCtaLabel,
} from '../../ctwaUtils';

function ReviewRow({ label, value, mono }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5">
      <span className="shrink-0 text-[10px] text-[#8696a0]">{label}</span>
      <span
        className={`max-w-[58%] text-right text-[10px] font-semibold leading-snug text-[#111b21] ${
          mono ? 'font-mono text-[9px]' : ''
        }`}
      >
        {value || '—'}
      </span>
    </div>
  );
}

function SectionHeader({ icon: Icon, title, step, onEdit }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-[#f0f2f5] px-3 py-2">
      <div className="flex min-w-0 items-center gap-1.5">
        <Icon size={12} className="shrink-0 text-[#1d4ed8]" />
        <span className="truncate text-[11px] font-bold text-[#111b21]">{title}</span>
      </div>
      {onEdit && (
        <button
          type="button"
          onClick={() => onEdit(step)}
          className="inline-flex shrink-0 items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[9px] font-semibold text-[#1d4ed8] transition-colors hover:bg-[#eff6ff]"
        >
          <Pencil size={9} />
          Edit
        </button>
      )}
    </div>
  );
}

function StatusPill({ status }) {
  const normalized = (status || '').toUpperCase();
  const active = normalized === 'ACTIVE';
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
        active ? 'bg-[#dcfce7] text-[#16a34a]' : 'bg-[#f1f5f9] text-[#64748b]'
      }`}
    >
      {normalized === 'ACTIVE' ? 'Active' : 'Paused'}
    </span>
  );
}

export default function CtwaLaunchReview({
  campaignName,
  objective,
  campaignStatus,
  adSets = [],
  adCreative,
  accountCurrency = 'INR',
  onEditStep,
}) {
  const creative = adCreative || {};
  const mediaFormat = creative.mediaFormat || 'IMAGE';
  const previewSrc = creative.mediaLocalPreview || creative.imageUrl || creative.videoUrl;
  const totalDailyBudget = adSets.reduce((sum, s) => sum + (Number(s.dailyBudget) || 0), 0);

  const formatLabel =
    mediaFormat === 'IMAGE' ? 'Image' : mediaFormat === 'VIDEO' ? 'Video' : 'Text only';
  const FormatIcon = mediaFormat === 'VIDEO' ? Video : mediaFormat === 'IMAGE' ? ImageIcon : Type;

  return (
    <div className="space-y-3">
      {/* Ready banner */}
      <div className="flex items-center gap-3 rounded-xl border border-[#86efac] bg-[#dcfce7] px-3.5 py-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#22c55e] text-white">
          <CheckCircle2 size={18} />
        </div>
        <div className="min-w-0">
          <p className="text-[12px] font-bold text-[#15803d]">Ready to launch</p>
          <p className="mt-0.5 text-[10px] leading-relaxed text-[#16a34a]">
            Review everything below, then hit Launch Campaign.
          </p>
        </div>
      </div>

      {/* Campaign + ad — side by side on wider screens */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="overflow-hidden rounded-xl border border-[#e9edef] bg-white">
          <SectionHeader icon={Layout} title="Campaign" step={1} onEdit={onEditStep} />
          <div className="divide-y divide-[#f8fafc] px-3 py-1">
            <ReviewRow label="Name" value={campaignName.trim()} />
            <ReviewRow label="Goal" value={formatObjective(objective)} />
            <div className="flex items-center justify-between py-1.5">
              <span className="text-[10px] text-[#8696a0]">Status</span>
              <StatusPill status={campaignStatus} />
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#e9edef] bg-white">
          <SectionHeader icon={Megaphone} title="Ad" step={3} onEdit={onEditStep} />
          <div className="divide-y divide-[#f8fafc] px-3 py-1">
            <ReviewRow label="Name" value={creative.adName?.trim()} mono />
            <ReviewRow label="Format" value={formatLabel} />
            <ReviewRow label="CTA" value={getCtaLabel(creative.callToAction)} />
          </div>
        </div>
      </div>

      {/* Ad creative preview strip */}
      <div className="overflow-hidden rounded-xl border border-[#e9edef] bg-white">
        <SectionHeader icon={FormatIcon} title="Creative" step={3} onEdit={onEditStep} />
        <div className="flex gap-3 p-3">
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-[#f0f2f5] bg-[#f8fafc]">
            {previewSrc && mediaFormat !== 'NONE' ? (
              mediaFormat === 'VIDEO' ? (
                <video src={previewSrc} className="h-full w-full object-cover" muted playsInline />
              ) : (
                <img src={previewSrc} alt="" className="h-full w-full object-cover" />
              )
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[#cbd5e1]">
                <FormatIcon size={20} />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            {creative.headline?.trim() && (
              <p className="truncate text-[11px] font-bold text-[#111b21]">{creative.headline.trim()}</p>
            )}
            <p className="line-clamp-2 text-[10px] leading-relaxed text-[#54656f]">
              {creative.primaryText?.trim() || '—'}
            </p>
            {creative.description?.trim() && (
              <p className="truncate text-[9px] text-[#8696a0]">{creative.description.trim()}</p>
            )}
          </div>
        </div>
      </div>

      {/* Audience groups */}
      <div className="overflow-hidden rounded-xl border border-[#e9edef] bg-white">
        <SectionHeader
          icon={Users}
          title={`Audience (${adSets.length})`}
          step={2}
          onEdit={onEditStep}
        />
        <div className="max-h-[200px] overflow-y-auto">
          {adSets.map((adSet, idx) => (
            <div
              key={adSet.id}
              className="flex items-center justify-between gap-2 border-b border-[#f8fafc] px-3 py-2 last:border-0"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-[10px] font-semibold text-[#111b21]">
                  {idx + 1}. {adSet.adSetName.trim() || `Group ${idx + 1}`}
                </p>
                <p className="mt-0.5 truncate text-[9px] text-[#8696a0]">
                  {getCountryLabel(adSet.country)} · {formatLocalDateTime(adSet.startTime)}
                </p>
              </div>
              <span className="shrink-0 text-[10px] font-bold text-[#1d4ed8]">
                {formatDailyBudget(adSet.dailyBudget, accountCurrency)}/d
              </span>
            </div>
          ))}
        </div>
        {adSets.length > 1 && (
          <div className="flex items-center justify-between border-t border-[#f0f2f5] bg-[#fafbfc] px-3 py-2">
            <span className="text-[9px] font-semibold uppercase tracking-wide text-[#8696a0]">
              Combined daily budget
            </span>
            <span className="text-[11px] font-bold text-[#111b21]">
              {formatDailyBudget(String(totalDailyBudget), accountCurrency)}
            </span>
          </div>
        )}
      </div>

      {/* What happens on launch */}
      <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] px-3 py-2.5">
        <p className="text-[9px] font-semibold uppercase tracking-wide text-[#8696a0]">
          On launch
        </p>
        <ul className="mt-1.5 space-y-1 text-[10px] text-[#54656f]">
          <li className="flex items-start gap-1.5">
            <Target size={10} className="mt-0.5 shrink-0 text-[#1d4ed8]" />
            <span>1 campaign · {adSets.length} ad set{adSets.length !== 1 ? 's' : ''} · 1 ad</span>
          </li>
          <li className="flex items-start gap-1.5">
            <Megaphone size={10} className="mt-0.5 shrink-0 text-[#1d4ed8]" />
            <span>Ad published to first audience group ({adSets[0]?.adSetName?.trim() || 'Group 1'})</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
