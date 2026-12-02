import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import { useLanguage } from '../../i18n';
import { deriveUserSeatBilling } from '../../utils/userSeatBilling.js';
import {
  usageBarClass,
  usagePercentAccent,
  usagePercentBarWidth,
} from '../../utils/usageSummaryDisplay.js';

const TeamSeatUsageSection = ({
  userQuota,
  checkingQuota,
  quotaError,
  onRefresh,
  refreshing = false,
  onAddUser,
  addUserDisabled = false,
}) => {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const tx = (key, vars = {}) => {
    let text = t(`users.${key}`);
    if (text === `users.${key}`) return key;
    Object.entries(vars).forEach(([name, value]) => {
      text = text.replace(`{${name}}`, String(value));
    });
    return text;
  };

  const billing = useMemo(() => deriveUserSeatBilling(userQuota), [userQuota]);

  if (checkingQuota && !userQuota) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-[#e9edef] bg-white px-3.5 py-2.5">
        <div className="w-3.5 h-3.5 border-2 border-[#1d4ed8]/20 border-t-[#1d4ed8] rounded-full animate-spin" />
        <span className="text-[12px] text-[#667781] font-medium">{tx('seatUsageLoading')}</span>
      </div>
    );
  }

  if (quotaError) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5">
        <span className="text-[12px] text-[#b91c1c] font-medium">{quotaError}</span>
        <button
          type="button"
          onClick={onRefresh}
          className="text-[11px] font-bold text-[#1d4ed8] hover:underline shrink-0"
        >
          {t('billing.tryAgain', 'Try again')}
        </button>
      </div>
    );
  }

  if (!billing || billing.effectiveLimit == null) {
    return null;
  }

  const { effectiveLimit, currentUsage, freeRemaining, atOrOverLimit, willIncurOverage } =
    billing;
  const needsUpgrade =
    willIncurOverage || atOrOverLimit || (freeRemaining != null && freeRemaining <= 0);
  const accent = usagePercentAccent(billing.usagePercent);
  const barWidth = usagePercentBarWidth(billing.usagePercent);

  return (
    <div
      className={`rounded-xl border bg-white overflow-hidden shadow-sm ${
        needsUpgrade ? 'border-[#bfdbfe]' : 'border-[#e9edef]'
      }`}
      style={
        needsUpgrade
          ? { background: 'linear-gradient(135deg, #ffffff 0%, #eff6ff 100%)' }
          : undefined
      }
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 px-3.5 py-3">
        {/* Usage snapshot */}
        <div className="flex items-center gap-2.5 shrink-0 min-w-0">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
              needsUpgrade ? 'bg-[#dbeafe] text-[#1d4ed8]' : 'bg-[#eff6ff] text-[#1d4ed8]'
            }`}
          >
            <Users size={16} strokeWidth={2.5} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[12px] font-bold text-[#111b21]">{tx('seatUsageSeats')}</span>
              {billing.planLabel && (
                <span className="text-[9px] font-semibold text-[#1d4ed8] bg-white border border-[#bfdbfe] px-1.5 py-px rounded-full">
                  {billing.planLabel}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span
                className={`text-[18px] font-black leading-none tabular-nums ${
                  atOrOverLimit ? 'text-[#1d4ed8]' : 'text-[#111b21]'
                }`}
              >
                {currentUsage}
              </span>
              <span className="text-[11px] font-semibold text-[#667781]">
                / {effectiveLimit}
              </span>
              <div className="hidden sm:flex items-center gap-1.5 w-20">
                <div className="h-1.5 flex-1 rounded-full bg-[#eef2f6] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${usageBarClass(accent)}`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="hidden sm:block w-px h-10 bg-[#e9edef] shrink-0" />

        {/* Motivational offer */}
        <div className="flex-1 min-w-0">
          {needsUpgrade ? (
            <div className="flex items-start gap-2">
              <Sparkles size={14} className="text-[#1d4ed8] shrink-0 mt-0.5" />
              <div>
                <p className="text-[12px] font-bold text-[#111b21] leading-snug">
                  {tx('billingMotivateOverageTitle')}
                </p>
                <p className="text-[11px] text-[#667781] mt-0.5 leading-snug">
                  {tx('billingMotivateOverageDesc')}
                </p>
              </div>
            </div>
          ) : freeRemaining > 0 ? (
            <div className="flex items-start gap-2">
              <CheckCircle2 size={14} className="text-[#15803d] shrink-0 mt-0.5" />
              <div>
                <p className="text-[12px] font-bold text-[#111b21] leading-snug">
                  {tx('billingMotivateIncludedTitle', { remaining: freeRemaining })}
                </p>
                <p className="text-[11px] text-[#667781] mt-0.5 leading-snug">
                  {tx('billingMotivateIncludedDesc')}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-[12px] font-medium text-[#667781]">{tx('seatUsageAtLimit')}</p>
          )}
        </div>

        {/* CTA */}
        <div className="flex items-center gap-2 shrink-0 sm:ml-auto">
          {onAddUser && (
            <button
              type="button"
              onClick={onAddUser}
              disabled={addUserDisabled}
              className={`hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[11px] font-bold transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed ${
                needsUpgrade
                  ? 'bg-[#1d4ed8] text-white hover:bg-[#1e40af] shadow-sm shadow-[#1d4ed8]/20'
                  : 'bg-[#1d4ed8] text-white hover:bg-[#1e40af]'
              }`}
            >
              {needsUpgrade ? (
                <TrendingUp size={13} />
              ) : (
                <Zap size={13} />
              )}
              {needsUpgrade ? tx('billingMotivateCtaOverage') : tx('billingMotivateCtaFree')}
            </button>
          )}

          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing || checkingQuota}
            aria-label={t('billing.refresh', 'Refresh')}
            className="p-1.5 rounded-lg text-[#8696a0] hover:text-[#1d4ed8] hover:bg-[#eff6ff] transition-colors disabled:opacity-50"
          >
            <RefreshCw size={14} className={refreshing || checkingQuota ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {needsUpgrade && (
        <div className="px-3.5 py-2 border-t border-[#dbeafe]/80 bg-[#eff6ff]/50 flex items-center justify-between gap-2">
          <p className="text-[10px] text-[#667781]">{tx('billingMotivateFootnote')}</p>
          <button
            type="button"
            onClick={() => navigate('/dashboard/billing')}
            className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#1d4ed8] hover:underline shrink-0"
          >
            {tx('upgradePlan')}
            <ArrowRight size={11} />
          </button>
        </div>
      )}
    </div>
  );
};

export default TeamSeatUsageSection;
