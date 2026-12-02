/**
 * Payments & charges overview — split panel tokens (aligned with plan wallet).
 */
export const paymentsTheme = {
  shell: [
    'relative overflow-hidden rounded-2xl border border-[#e9edef] bg-white',
    'shadow-[0_2px_8px_rgba(15,23,42,0.04),0_16px_48px_-12px_rgba(29,78,216,0.12)]',
  ].join(' '),
  split: 'grid grid-cols-1 xl:grid-cols-2 xl:divide-x divide-[#f0f2f5] items-stretch',
  columnShell: 'flex flex-col min-h-[22rem] h-full',
  columnHeader: (accent) =>
    [
      'flex items-center justify-between gap-3 px-5 py-3.5 border-b shrink-0',
      accent === 'amber'
        ? 'border-[#fde68a]/60 bg-gradient-to-r from-[#fffbeb]/80 to-white'
        : 'border-[#bfdbfe]/60 bg-gradient-to-r from-[#eff6ff]/80 to-white',
    ].join(' '),
  columnAccent: (accent) =>
    accent === 'amber'
      ? 'border-l-[3px] border-l-[#f59e0b]'
      : 'border-l-[3px] border-l-[#1d4ed8]',
  dueHero: [
    'rounded-xl px-4 py-4 text-white',
    'bg-gradient-to-br from-[#1e3a8a] via-[#1d4ed8] to-[#2563eb]',
    'shadow-[0_8px_24px_-8px_rgba(29,78,216,0.45)]',
  ].join(' '),
  chargesHero: [
    'rounded-xl px-4 py-4',
    'bg-gradient-to-br from-[#fffbeb] via-[#fef3c7]/30 to-white',
    'border border-[#fde68a]/80',
    'shadow-[0_4px_16px_-6px_rgba(245,158,11,0.2)]',
  ].join(' '),
  billRow: [
    'group flex items-center gap-3 rounded-xl border border-[#e9edef] bg-white px-3.5 py-3',
    'transition-all duration-200 hover:border-[#93c5fd] hover:shadow-[0_4px_14px_rgba(29,78,216,0.08)]',
  ].join(' '),
  chargeRow: [
    'group flex items-center gap-3 rounded-xl border border-[#fde68a]/50 bg-[#fffbeb]/30 px-3.5 py-3',
    'transition-all duration-200 hover:border-[#f59e0b]/40 hover:bg-[#fffbeb]/60',
  ].join(' '),
  scrollBody: 'flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4 flex flex-col gap-3',
};

export default paymentsTheme;
