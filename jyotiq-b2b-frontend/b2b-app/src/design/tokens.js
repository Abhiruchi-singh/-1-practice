/**
 * JyotiQ B2B — centralized design tokens
 *
 * Brand is blue-based (primary #1d4ed8). Import from here or use CSS variables
 * from index.css (@theme) — keep values in sync when adjusting the palette.
 */

export const colors = {
  // Brand / primary (blue-700 scale)
  primary: '#1d4ed8',
  primaryDark: '#1e40af',
  primaryXDark: '#1e3a8a',
  primaryLight: '#dbeafe',
  primarySoft: '#eff6ff',
  primaryRing: '#93c5fd',
  primaryBorder: '#bfdbfe',

  // Application backgrounds
  bgApp: '#f0f2f5',
  bgCard: '#ffffff',
  bgPanel: '#f7f8fa',
  bgMuted: '#f1f5f9',

  // Text
  textPrimary: '#111b21',
  textSecondary: '#3b4a54',
  textTertiary: '#667781',
  textMuted: '#8696a0',
  textOnBrand: '#ffffff',

  // Borders
  borderLight: '#e9edef',
  borderMedium: '#bfdbfe',

  // Status / semantic (unchanged accents except success aligns to brand)
  blue: '#3b82f6',
  blueDark: '#1e40af',
  blueBg: '#dbeafe',
  blueRing: '#93c5fd',

  amber: '#f59e0b',
  amberDark: '#b45309',
  amberBg: '#fef3c7',

  red: '#e53935',
  redBg: '#fdecea',
  redRing: '#f9dddb',

  neutral: '#667781',
  neutralBg: '#f0f2f5',
  neutralRing: '#e9edef',

  successBg: '#dbeafe',
  successText: '#1e40af',

  violet: '#a855f7',
  violetBg: '#f3e8ff',
  violetRing: '#e9d5ff',

  sky: '#0ea5e9',
  skyBg: '#e0f2fe',
};

export const radius = {
  sm: '8px',
  md: '12px',
  lg: '16px',
  xl: '20px',
  '2xl': '24px',
  full: '9999px',
};

export const shadow = {
  card: '0 1px 3px rgba(11,20,26,0.08)',
  cardHover: '0 4px 16px rgba(29,78,216,0.12)',
  modal: '0 24px 48px -12px rgba(11,20,26,0.24)',
  sm: '0 1px 4px rgba(11,20,26,0.06)',
};

export const spacing = {
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  6: '24px',
  8: '32px',
  12: '48px',
};

export const font = {
  // Raw size scale (px) — used when you need exact pixel values in JS
  size: {
    xs: '10px',
    sm: '11px',
    base: '12px',
    md: '13px',
    lg: '15px',
    xl: '17px',
    '2xl': '20px',
  },
  weight: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
    black: '900',
  },
};

/**
 * Semantic typography scale — use CSS class equivalents (.typo-*) in JSX.
 * These values are kept in sync with the @layer utilities in index.css.
 * Use this table as the authoritative reference for font decisions.
 *
 * Role          CSS class        Size    Weight  Use case
 * ──────────────────────────────────────────────────────────────
 * display       .typo-display    28px    800     Hero headings, upgrade CTAs
 * h1            .typo-h1         22px    700     Page titles in modals / cards
 * h2            .typo-h2         18px    700     Card headings, modal titles
 * h3            .typo-h3         15px    600     Sub-section headings, PageWrapper title
 * h4            .typo-h4         13px    600     Field labels, card sub-titles
 * body-lg       .typo-body-lg    14px    400     Primary body paragraphs
 * body          .typo-body       13px    400     Standard rows, descriptions
 * body-sm       .typo-body-sm    12px    400     Secondary info inside cards
 * label         .typo-label      11px    600     Form labels, pill text, nav items
 * caption       .typo-caption    10px    500     Timestamps, meta, supporting text
 * micro         .typo-micro       9px    700     Tiny badges, eyebrow uppercase labels
 * stat          .typo-stat       24px    800     KPI numbers in StatCard
 * nav           .typo-nav        12.5px  500     Navigation item labels
 */
export const typography = {
  display:  { fontSize: '28px',   lineHeight: '1.25', fontWeight: '800', letterSpacing: '-0.02em'  },
  h1:       { fontSize: '22px',   lineHeight: '1.3',  fontWeight: '700', letterSpacing: '-0.018em' },
  h2:       { fontSize: '18px',   lineHeight: '1.35', fontWeight: '700', letterSpacing: '-0.015em' },
  h3:       { fontSize: '15px',   lineHeight: '1.4',  fontWeight: '600', letterSpacing: '-0.01em'  },
  h4:       { fontSize: '13px',   lineHeight: '1.45', fontWeight: '600', letterSpacing: '-0.008em' },
  bodyLg:   { fontSize: '14px',   lineHeight: '1.6',  fontWeight: '400' },
  body:     { fontSize: '13px',   lineHeight: '1.55', fontWeight: '400' },
  bodySm:   { fontSize: '12px',   lineHeight: '1.5',  fontWeight: '400' },
  label:    { fontSize: '11px',   lineHeight: '1.45', fontWeight: '600' },
  caption:  { fontSize: '10px',   lineHeight: '1.4',  fontWeight: '500' },
  micro:    { fontSize: '9px',    lineHeight: '1.35', fontWeight: '700', letterSpacing: '0.06em', textTransform: 'uppercase' },
  stat:     { fontSize: '24px',   lineHeight: '1.2',  fontWeight: '800', letterSpacing: '-0.02em' },
  nav:      { fontSize: '12.5px', lineHeight: '1.25', fontWeight: '500' },
};

/** Tailwind class shorthands — DRY utility bundles */
export const cls = {
  // Card Hierarchy
  cardPrimary: 'bg-white rounded-2xl border border-[#e9edef] shadow-sm',
  cardSecondary: 'bg-white rounded-2xl border border-[#e9edef]',
  cardFlat: 'bg-transparent',
  // Legacy alias
  card: 'bg-white rounded-2xl border border-[#e9edef]',
  cardHover:
    'hover:shadow-[0_4px_16px_rgba(29,78,216,0.12)] hover:border-[#93c5fd] transition-all duration-200',
  appBg: 'bg-[#f0f2f5]',
  panelBg: 'bg-[#f7f8fa]',

  textPrimary: 'text-[#111b21]',
  textSecondary: 'text-[#3b4a54]',
  textTertiary: 'text-[#667781]',
  textMuted: 'text-[#8696a0]',

  btnPrimary:
    'rounded-lg bg-[#1d4ed8] hover:bg-[#1e40af] active:bg-[#1e3a8a] text-white font-semibold transition-colors',
  btnSecondary:
    'rounded-lg bg-[#f0f2f5] hover:bg-[#e9edef] text-[#111b21] font-semibold transition-colors',
  btnGhost:
    'rounded-lg text-[#1e40af] hover:bg-[#dbeafe] active:bg-[#bfdbfe] font-semibold transition-colors',
  btnDanger:
    'rounded-lg bg-[#fdecea] hover:bg-red-100 text-[#e53935] font-semibold transition-colors',

  /** Standard text/select field — matches GetNewContacts SearchForm */
  input:
    'w-full h-10 px-3 text-[13px] text-[#111b21] bg-white border border-[#e9edef] rounded-lg outline-none transition-colors focus:border-[#93c5fd] focus:ring-2 focus:ring-[#dbeafe] placeholder:text-[#94a3b8] disabled:cursor-wait disabled:opacity-70',
  select:
    'w-full h-10 px-3 text-[13px] text-[#111b21] bg-white border border-[#e9edef] rounded-lg outline-none transition-colors focus:border-[#93c5fd] focus:ring-2 focus:ring-[#dbeafe] appearance-none cursor-pointer disabled:cursor-wait disabled:opacity-70',

  badgeSuccess: 'bg-[#dbeafe] text-[#1e40af] ring-1 ring-[#93c5fd]',
  badgeInfo: 'bg-[#e8f4fb] text-[#1565c0] ring-1 ring-[#d7ecf7]',
  badgeWarning: 'bg-[#fef3c7] text-[#b45309] ring-1 ring-amber-200',
  badgeDanger: 'bg-[#fdecea] text-[#e53935] ring-1 ring-[#f9dddb]',
  badgeNeutral: 'bg-[#f0f2f5] text-[#667781] ring-1 ring-[#e9edef]',
};
