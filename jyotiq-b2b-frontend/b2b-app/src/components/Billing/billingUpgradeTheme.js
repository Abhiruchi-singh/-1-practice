/**
 * Upgrade tab — aligned with src/design/tokens.js & billing section patterns.
 */
import { brandScale, cls } from '../ui';

export const upgradeTheme = {
  brand: brandScale,
  section:
    'relative w-full overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-sm',
  sectionAmbient:
    'pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(29,78,216,0.07),transparent)]',
  headerBar:
    'border-b border-[#f0f2f5] bg-gradient-to-r from-[#f8fafc] via-white to-[#f8fafc]',
  toolbarShell:
    'rounded-xl border border-[#e9edef] bg-gradient-to-r from-[#f8fafc] via-white to-[#f8fafc] px-4 py-3.5 sm:px-4 sm:py-4',
  toolbarStack: 'space-y-3 px-4 pb-4 pt-3 sm:px-5 sm:pb-4 sm:pt-4',
  cycleBar: 'border-b border-[#f0f2f5] px-4 py-2.5 sm:px-5',
  cycleBarInner: 'mx-auto flex flex-col items-center gap-1.5',
  cycleInlineWrap: 'flex flex-col items-start gap-1 sm:items-end',
  cycleShell: 'inline-flex items-center gap-2',
  cycleSegmentTrack:
    'relative grid grid-cols-2 rounded-full bg-[#f0f2f5] p-0.5',
  cycleSegmentHighlight:
    'pointer-events-none absolute bottom-0.5 left-0.5 top-0.5 w-[calc(50%-0.125rem)] rounded-full bg-white shadow-sm ring-1 ring-[#e9edef]',
  cycleSegmentBtn:
    'relative z-10 min-w-[4.75rem] rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors duration-200',
  cycleSegmentBtnActive: 'text-[#1d4ed8]',
  cycleSegmentBtnIdle: 'text-[#8696a0] hover:text-[#667781]',
  cycleSaveBadge:
    'inline-flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide transition-all duration-200',
  cycleSaveBadgeActive: 'bg-[#ecfdf5] text-emerald-700 ring-1 ring-emerald-200',
  cycleSaveBadgeIdle: 'bg-[#f8fafc] text-[#8696a0] ring-1 ring-[#e9edef]',
  cyclePreviewHint:
    'flex items-center gap-1 text-[10px] leading-snug text-[#667781]',
  cyclePreviewHintInline:
    'flex items-center justify-end gap-1 text-[9px] leading-snug text-[#667781]',
  nudgeBar:
    'flex flex-col gap-2 rounded-xl border border-[#bfdbfe] bg-gradient-to-r from-[#eff6ff] to-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between',
  planGrid:
    'mx-auto grid w-full max-w-6xl grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
  featuredCard: [
    'relative flex h-full flex-col overflow-hidden rounded-2xl border-2 border-[#1d4ed8]',
    'bg-gradient-to-b from-[#eff6ff] via-white to-white',
    'shadow-[0_12px_32px_-16px_rgba(29,78,216,0.35)] ring-2 ring-[#93c5fd]/50',
  ].join(' '),
  standardCard: `${cls.card} flex h-full flex-col rounded-2xl p-4 transition-all duration-200 hover:border-[#93c5fd] hover:shadow-[0_4px_16px_rgba(29,78,216,0.12)]`,
  currentCard:
    'relative flex h-full flex-col rounded-2xl border border-emerald-300/80 bg-gradient-to-b from-emerald-50/50 to-white p-4 ring-1 ring-emerald-200/60',
  mutedCard:
    'flex h-full flex-col rounded-2xl border border-dashed border-[#e9edef] bg-[#f8fafc]/80 p-4 opacity-65',
  cycleSwitchCard:
    'relative flex h-full flex-col rounded-2xl border border-[#bfdbfe] bg-gradient-to-b from-white to-[#f8fafc] p-4 ring-1 ring-[#93c5fd]/30',
  addonBody: 'px-4 py-3 sm:px-5 sm:py-3.5',
  addonGrid:
    'grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3',
  addonCard: [
    'group flex h-full flex-col rounded-xl border border-[#e9edef] bg-white p-3.5',
    'transition-all duration-200 hover:border-[#93c5fd] hover:shadow-[0_4px_14px_rgba(29,78,216,0.1)]',
  ].join(' '),
  addonIcon:
    'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#bfdbfe] bg-[#eff6ff]',
  addonCountBadge:
    'inline-flex items-center rounded-full border border-[#bfdbfe] bg-[#eff6ff] px-2.5 py-0.5 text-[10px] font-bold text-[#1e40af]',
  addonEmpty:
    'flex flex-col items-center rounded-xl border border-dashed border-[#e9edef] bg-[#f8fafc]/80 px-4 py-6 text-center',
  customPlanCard:
    'relative flex h-full flex-col overflow-hidden rounded-2xl border border-[#e9edef] bg-white transition-all duration-200 hover:border-slate-300 hover:shadow-[0_4px_16px_rgba(15,23,42,0.08)]',
  customPlanAccent: 'h-1 w-full',
  customPlanIcon:
    'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100',
  customPlanBadge:
    'rounded-full bg-slate-100 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-slate-600',
};

export default upgradeTheme;
