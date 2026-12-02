/**
 * Overview — membership wallet (light brand blue) + explore tile grid.
 */
export const overviewTheme = {
  shell: 'relative overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-[0_8px_40px_-12px_rgba(29,78,216,0.18)]',
  split: 'grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] lg:items-stretch min-h-[14rem]',
  wallet: [
    'relative flex flex-col px-4 py-4 sm:px-5 sm:py-4',
    'bg-gradient-to-br from-[#eff6ff] via-[#dbeafe] to-[#bfdbfe]/70',
    'text-[#111b21]',
  ].join(' '),
  walletPattern:
    'pointer-events-none absolute inset-0 opacity-70 bg-[radial-gradient(circle_at_14%_16%,rgba(255,255,255,0.95),transparent_48%),radial-gradient(circle_at_86%_84%,rgba(29,78,216,0.14),transparent_42%)]',
  walletGrid:
    'pointer-events-none absolute inset-0 opacity-[0.05] bg-[linear-gradient(rgba(29,78,216,0.4)_1px,transparent_1px),linear-gradient(90deg,rgba(29,78,216,0.4)_1px,transparent_1px)] bg-[size:20px_20px]',
  walletBadge:
    'inline-flex items-center gap-1 rounded-full border border-[#bfdbfe] bg-white/90 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#1d4ed8] shadow-sm',
  walletMeta: 'text-[11px] font-semibold text-[#1d4ed8]',
  walletDesc: 'mt-2 text-[12px] leading-snug text-[#475569]',
  walletDivider: 'border-[#bfdbfe]/80',
  walletDateLabel: 'text-[9px] font-bold uppercase tracking-[0.14em] text-[#64748b]',
  walletDateValue: 'text-[#111b21]',
  walletDateEmphasis: 'text-[#1d4ed8]',
  walletBtnSecondary:
    'inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#bfdbfe] bg-white px-3.5 text-[11px] font-semibold text-[#1d4ed8] shadow-sm transition-colors hover:bg-[#eff6ff]',
  walletBtnPrimary:
    'inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1d4ed8] px-3.5 text-[11px] font-bold text-white shadow-md transition-colors hover:bg-[#1e40af]',
  exploreCol: 'flex flex-col justify-center px-4 py-4 sm:px-5 sm:py-4 bg-white',
  exploreEyebrow: 'text-[11px] font-bold uppercase tracking-[0.16em] text-[#8696a0]',
  exploreSubtitle: 'mt-1 text-[12px] font-semibold text-[#111b21]',
  exploreDesc: 'mt-1.5 text-[11px] leading-snug text-[#667781]',
  exploreTileTitle:
    'text-[12px] font-bold text-[#111b21] group-hover:text-[#1d4ed8] transition-colors text-center',
  exploreTileDesc: 'text-[10px] leading-tight text-[#667781] text-center line-clamp-2 px-0.5',
  tile: [
    'group flex flex-col items-center justify-center gap-1 rounded-xl',
    'border-2 border-[#f0f2f5] bg-[#fafbfc] p-2.5 min-h-[5.75rem]',
    'transition-all duration-250 ease-out',
    'hover:border-[#1d4ed8] hover:bg-[#eff6ff] hover:shadow-[0_8px_24px_-8px_rgba(29,78,216,0.25)] hover:-translate-y-1',
    'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8]/40',
  ].join(' '),
  tileIcon:
    'flex h-9 w-9 items-center justify-center rounded-lg border border-[#e9edef] bg-white shadow-sm transition-transform duration-250 group-hover:scale-110 group-hover:border-[#bfdbfe]',
};

export default overviewTheme;
