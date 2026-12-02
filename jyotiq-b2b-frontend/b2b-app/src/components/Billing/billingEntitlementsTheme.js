/**
 * Plan access tab — flat panel layout (single surface, no nested cards).
 */
export const entitlementsTheme = {
  shell:
    'relative w-full overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-[0_8px_40px_-12px_rgba(29,78,216,0.12)]',
  ambient:
    'pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(29,78,216,0.07),transparent)]',
  summaryPanel:
    'relative border-b border-[#f0f2f5] bg-gradient-to-r from-[#f8fafc] via-white to-[#f8fafc] px-4 py-3 sm:px-5 sm:py-3.5',
  groupsGrid: 'grid grid-cols-1 xl:grid-cols-2 gap-5 items-start px-4 py-4 sm:px-5 sm:py-5',
  columnPanel:
    'flex min-w-0 flex-col overflow-hidden rounded-xl border border-[#e9edef] bg-white',
  columnPanelModules: 'border-[#e9edef]',
  columnHeader:
    'flex items-start gap-3 border-b border-[#f0f2f5] bg-[#f8fafc]/80 px-4 py-3.5',
  columnHeaderModules: 'bg-[#f5f3ff]/50 border-[#ede9fe]',
  columnIcon: 'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
  columnIconModules: 'bg-[#ede9fe] text-[#6d28d9]',
  columnIconExtras: 'bg-[#dbeafe] text-[#1d4ed8]',
  columnTitle: 'text-[13px] font-bold text-[#111b21] leading-tight',
  columnDesc: 'mt-0.5 text-[11px] leading-snug text-[#667781]',
  groupsCol: 'flex flex-col divide-y divide-[#f0f2f5]',
  groupShell: 'scroll-mt-20 transition-colors duration-300',
  groupShellHighlight: 'bg-[#eff6ff]/60',
  groupHeader:
    'flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-[#f8fafc]/80',
  groupBody: 'border-t border-[#f0f2f5] bg-[#fafbfc]/40',
  groupItems: 'divide-y divide-[#f0f2f5]',
  itemRow:
    'flex items-center gap-2.5 px-4 py-2.5 transition-colors hover:bg-white/80',
  itemRowInactive: 'opacity-55',
  itemStatusOn: 'h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500',
  itemStatusOff: 'h-1.5 w-1.5 shrink-0 rounded-full bg-[#d1d7db]',
  emptyState:
    'col-span-full flex flex-col items-center rounded-xl border border-dashed border-[#e9edef] bg-[#f8fafc]/50 px-6 py-10 text-center',
};

export const GROUP_TYPE_ACCENTS = {
  PRODUCT: {
    icon: 'bg-[#e8f4fb] text-[#1565c0]',
    stripe: 'border-l-[#1565c0]',
    badge: 'bg-[#e8f4fb] text-[#1565c0]',
  },
  MODULE: {
    icon: 'bg-[#ede9fe] text-[#6d28d9]',
    stripe: 'border-l-[#6d28d9]',
    badge: 'bg-[#ede9fe] text-[#6d28d9]',
  },
  FEATURE: {
    icon: 'bg-[#fef3c7] text-[#b45309]',
    stripe: 'border-l-[#b45309]',
    badge: 'bg-[#fef3c7] text-[#b45309]',
  },
  ENTITY: {
    icon: 'bg-[#ecfdf5] text-[#059669]',
    stripe: 'border-l-[#059669]',
    badge: 'bg-[#ecfdf5] text-[#059669]',
  },
};

export default entitlementsTheme;
