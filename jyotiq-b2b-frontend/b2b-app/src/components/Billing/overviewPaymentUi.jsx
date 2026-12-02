import React from 'react';
import { CheckCircle2, Receipt, Wallet } from 'lucide-react';
import { Badge } from '../ui';
import { formatBillAmount, formatBillPeriodLabel } from '../../utils/billDisplay.js';
import { formatBillingDate, formatMoney } from '../../utils/billingDisplay.js';
import { paymentsTheme } from './paymentsOverviewTheme.js';

/** Max paid bills shown in the overview split panel. */
export const OVERVIEW_RECENT_BILLS_LIMIT = 2;

/** Shared min height so both payment columns align when content differs. */
export const OVERVIEW_PAYMENTS_COLUMN_MIN_CLASS = 'min-h-[22rem]';

const COLUMN_ICON = {
  blue: 'border-[#bfdbfe] bg-[#dbeafe] text-[#1d4ed8]',
  amber: 'border-[#fde68a] bg-[#fef3c7] text-[#b45309]',
};

export function OverviewPanelColumnHeader({ icon: Icon, title, accent = 'blue', children }) {
  return (
    <div className={`${paymentsTheme.columnHeader(accent)} ${paymentsTheme.columnAccent(accent)}`}>
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-xl border ${COLUMN_ICON[accent] || COLUMN_ICON.blue}`}
        >
          <Icon size={17} strokeWidth={2.25} />
        </div>
        <h3 className="text-[14px] font-bold text-[#111b21] truncate">{title}</h3>
      </div>
      {children ? <div className="shrink-0">{children}</div> : null}
    </div>
  );
}

export function OverviewDueHero({ label, amount, meta }) {
  return (
    <div className={paymentsTheme.dueHero}>
      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/55">{label}</p>
      <p className="mt-1 text-[28px] font-black tabular-nums leading-none text-white">{amount}</p>
      {meta ? <p className="mt-1.5 text-[12px] font-medium text-white/65">{meta}</p> : null}
    </div>
  );
}

export function OverviewChargesHero({ label, amount, meta }) {
  return (
    <div className={paymentsTheme.chargesHero}>
      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#92400e]">{label}</p>
      <p className="mt-1 text-[26px] font-black tabular-nums leading-none text-[#111b21]">{amount}</p>
      {meta ? <p className="mt-1.5 text-[12px] font-medium text-[#92400e]/80">{meta}</p> : null}
    </div>
  );
}

export function OverviewStatusBanner({ variant = 'success', title, description }) {
  const styles =
    variant === 'success'
      ? {
          wrap: 'border-[#bbf7d0] bg-gradient-to-r from-[#ecfdf5] to-white',
          icon: 'text-[#059669]',
          title: 'text-[#166534]',
          desc: 'text-[#15803d]',
        }
      : {
          wrap: 'border-[#bfdbfe] bg-gradient-to-r from-[#eff6ff] to-white',
          icon: 'text-[#1d4ed8]',
          title: 'text-[#1e40af]',
          desc: 'text-[#1d4ed8]',
        };

  return (
    <div className={`rounded-xl border px-4 py-3 flex items-start gap-3 ${styles.wrap}`}>
      <CheckCircle2 size={18} className={`shrink-0 mt-0.5 ${styles.icon}`} />
      <div className="min-w-0">
        <p className={`text-[13px] font-bold leading-snug ${styles.title}`}>{title}</p>
        {description ? (
          <p className={`text-[11px] mt-1 leading-relaxed ${styles.desc}`}>{description}</p>
        ) : null}
      </div>
    </div>
  );
}

export function OverviewEmptyState({ icon: Icon = CheckCircle2, tone = 'success', title, description }) {
  const tones = {
    success: 'bg-[#ecfdf5] border-[#bbf7d0] text-[#059669]',
    neutral: 'bg-[#f8fafc] border-[#e9edef] text-[#64748b]',
    blue: 'bg-[#eff6ff] border-[#bfdbfe] text-[#1d4ed8]',
    amber: 'bg-[#fffbeb] border-[#fde68a] text-[#b45309]',
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center text-center px-6 py-12 min-h-[14rem]">
      <div
        className={`w-12 h-12 rounded-2xl border flex items-center justify-center mb-4 ${tones[tone] || tones.success}`}
      >
        <Icon size={22} strokeWidth={2.25} />
      </div>
      <p className="text-[14px] font-bold text-[#111b21] leading-snug">{title}</p>
      {description ? (
        <p className="text-[12px] text-[#667781] mt-2 leading-relaxed max-w-[18rem]">{description}</p>
      ) : null}
    </div>
  );
}

export function OverviewBillRow({ bill, bt }) {
  const periodLabel = formatBillPeriodLabel(bill);

  return (
    <div className={paymentsTheme.billRow}>
      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#bbf7d0] bg-[#ecfdf5] shrink-0">
        <Receipt size={17} className="text-[#059669]" strokeWidth={2.25} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[13px] font-bold text-[#111b21]">
            {bt('pendingBillLabel', 'Bill')} #{bill.id}
          </span>
          <Badge variant={bill.statusVariant} size="sm">
            {bill.statusLabel}
          </Badge>
        </div>
        {periodLabel ? (
          <p className="text-[11px] text-[#667781] mt-0.5 truncate">{periodLabel}</p>
        ) : null}
        {bill.paidAt ? (
          <p className="text-[10px] text-[#8696a0] mt-0.5">
            {bt('pendingBillPaidOn', 'Paid on')}{' '}
            <span className="font-semibold text-[#667781]">{formatBillingDate(bill.paidAt)}</span>
          </p>
        ) : null}
      </div>
      <p className="text-[16px] font-black text-[#111b21] tabular-nums shrink-0">
        {formatBillAmount(bill)}
      </p>
    </div>
  );
}

export function OverviewChargeRow({ item }) {
  return (
    <div className={paymentsTheme.chargeRow}>
      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#fde68a] bg-[#fef3c7] shrink-0">
        <Wallet size={17} className="text-[#b45309]" strokeWidth={2.25} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-bold text-[#111b21] truncate">{item.serviceLabel}</p>
        <p className="text-[11px] text-[#92400e] mt-0.5 font-medium">{item.billingStatusLabel}</p>
      </div>
      <p className="text-[15px] font-black text-[#111b21] tabular-nums shrink-0">
        {formatMoney(item.totalCost)}
      </p>
    </div>
  );
}

export function OverviewScrollBody({ children, className = '' }) {
  return (
    <div className={`${paymentsTheme.scrollBody} ${className}`.trim()}>
      {children}
    </div>
  );
}

export function OverviewColumnShell({ children, className = '' }) {
  return (
    <div className={`${paymentsTheme.columnShell} ${className}`.trim()}>
      {children}
    </div>
  );
}
