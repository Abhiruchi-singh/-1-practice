/** Analytics chart design tokens — isolated from global app theme. */

export const CHART_COLORS = {
  submitted: '#6366f1',
  accepted: '#8b5cf6',
  sent: '#a855f7',
  delivered: '#2563eb',
  read: '#0ea5e9',
  failed: '#f87171',
  responded: '#10b981',
  cost: '#f59e0b',
  campaignsRun: '#94a3b8',
  grid: '#f1f5f9',
  axis: '#94a3b8',
  label: '#475569',
  track: '#f8fafc',
  health: {
    MODERATE: '#f59e0b',
    WARNING: '#f97316',
    CRITICAL: '#ef4444',
  },
};

export const CHART_SERIES = {
  submitted: { fill: CHART_COLORS.submitted, stroke: CHART_COLORS.submitted },
  delivered: { fill: CHART_COLORS.delivered, stroke: CHART_COLORS.delivered },
  read: { fill: CHART_COLORS.read, stroke: CHART_COLORS.read },
  failed: { fill: CHART_COLORS.failed, stroke: CHART_COLORS.failed },
  cost: { fill: CHART_COLORS.cost, stroke: CHART_COLORS.cost },
};

export const ACCENT_STYLES = {
  indigo: 'from-indigo-500 to-violet-500',
  blue: 'from-blue-500 to-sky-500',
  violet: 'from-violet-500 to-purple-500',
  amber: 'from-amber-400 to-orange-500',
  emerald: 'from-emerald-500 to-teal-500',
  rose: 'from-rose-500 to-red-500',
  slate: 'from-slate-400 to-slate-500',
};

export const CHART_HEIGHT = 272;
export const CHART_HEIGHT_SM = 240;

export const CHART_MARGIN = { top: 12, right: 20, left: 4, bottom: 4 };
export const CHART_MARGIN_LEFT = { top: 12, right: 20, left: 8, bottom: 4 };
export const CHART_MARGIN_HBAR = { top: 8, right: 28, left: 12, bottom: 8 };

export const AXIS_TICK = { fontSize: 11, fill: CHART_COLORS.axis, fontWeight: 500 };
export const LEGEND_STYLE = { fontSize: 11, paddingTop: 12 };
export const PERCENT_DOMAIN = [0, 100];

export const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: '1px solid #e2e8f0',
  backgroundColor: '#ffffff',
  boxShadow: '0 12px 32px rgba(15, 23, 42, 0.1)',
  fontSize: 12,
  padding: '12px 14px',
};

export const CARD_SHELL =
  'overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-shadow duration-200 hover:shadow-[0_8px_30px_rgba(15,23,42,0.06)]';

export function rateBarColor(rate) {
  if (rate >= 70) return CHART_COLORS.responded;
  if (rate >= 40) return CHART_COLORS.cost;
  return CHART_COLORS.failed;
}
