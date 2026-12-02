import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  AlertCircle,
  Infinity,
  Loader2,
  Megaphone,
  MessageCircle,
  ArrowRight,
  Info,
} from 'lucide-react';
import { checkCampaignLaunchBilling } from '../../services/serviceAccessService.js';
import {
  computeCampaignLaunchBilling,
  computeMessageLaunchBilling,
  formatServiceMoney,
  formatServicePlanLabel,
} from '../../utils/serviceAccessDisplay.js';
import { useLanguage } from '../../i18n';

function CostBadge({ included, unlimited = false, t }) {
  if (unlimited) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#eff6ff] text-[#1d4ed8] border border-[#bfdbfe]">
        <Infinity size={10} />
        {t('marketing.createCampaignForm.billingUnlimited')}
      </span>
    );
  }
  if (included) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#dcfce7] text-[#15803d] border border-[#bbf7d0]">
        <CheckCircle2 size={10} />
        {t('marketing.createCampaignForm.billingIncluded')}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#fff7ed] text-[#c2410c] border border-[#fed7aa]">
      <AlertCircle size={10} />
      {t('marketing.createCampaignForm.billingAddOn')}
    </span>
  );
}

function BillingSection({ icon: Icon, title, badge, children }) {
  return (
    <div className="rounded-lg border border-[#e9edef] bg-white overflow-hidden">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-[#f0f2f5] bg-[#fafbfc]">
        <div className="w-7 h-7 rounded-md bg-[#eff6ff] border border-[#bfdbfe] flex items-center justify-center shrink-0">
          <Icon size={14} className="text-[#1d4ed8]" />
        </div>
        <p className="text-[11px] font-semibold text-[#111b21] flex-1">{title}</p>
        {badge}
      </div>
      <div className="px-3 py-2.5 space-y-1.5">{children}</div>
    </div>
  );
}

function StatLine({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 text-[10px]">
      <span className="text-[#667781]">{label}</span>
      <span className="font-semibold text-[#111b21] text-right">{value}</span>
    </div>
  );
}

function fill(template, vars) {
  return Object.entries(vars).reduce(
    (text, [key, value]) => text.replace(new RegExp(`\\{${key}\\}`, 'g'), String(value ?? '')),
    template,
  );
}

/**
 * Step 5 billing transparency — informational only; never blocks launch.
 */
const CampaignBillingPreview = ({ recipientCount, excelFileName = '' }) => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const ft = useCallback((key) => t(`marketing.createCampaignForm.${key}`), [t]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(null);

  const resolvedCount = Math.max(0, Number(recipientCount) || 0);
  const hasKnownRecipients = resolvedCount > 0;

  const loadPreview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await checkCampaignLaunchBilling(resolvedCount);
      setPreview(data);
    } catch (err) {
      setPreview(null);
      setError(err?.message || ft('billingLoadError'));
    } finally {
      setLoading(false);
    }
  }, [resolvedCount, ft]);

  useEffect(() => {
    loadPreview();
  }, [loadPreview]);

  const planLabel = useMemo(() => {
    const raw = preview?.campaigns?.planName ?? preview?.messages?.planName ?? null;
    return formatServicePlanLabel(raw);
  }, [preview]);

  const campaignBilling = useMemo(
    () => computeCampaignLaunchBilling(preview?.campaigns, 1),
    [preview?.campaigns],
  );

  const messageBilling = useMemo(
    () => (hasKnownRecipients ? computeMessageLaunchBilling(preview?.messages, resolvedCount) : null),
    [preview?.messages, hasKnownRecipients, resolvedCount],
  );

  const campaignSummary = useMemo(() => {
    if (!campaignBilling) return '';
    if (campaignBilling.included) {
      if (campaignBilling.freeLimit === -1) return ft('billingUnlimitedCampaigns');
      const left = Math.max(0, campaignBilling.freeRemaining - campaignBilling.requestedQty);
      return fill(ft('billingCampaignUsageSummary'), {
        used: campaignBilling.currentUsage,
        limit: campaignBilling.freeLimit,
        left,
      });
    }
    return fill(ft('billingCampaignPaidSummary'), {
      used: campaignBilling.currentUsage,
      limit: campaignBilling.freeLimit,
      num: campaignBilling.nextCampaignNumber,
    });
  }, [campaignBilling, ft]);

  const campaignCost = useMemo(() => {
    if (!campaignBilling || campaignBilling.included) {
      return { primary: ft('billingNoExtraCampaign'), secondary: null };
    }
    const unit = formatServiceMoney(campaignBilling.unitPrice, campaignBilling.currency);
    const total = formatServiceMoney(campaignBilling.launchCost, campaignBilling.currency);
    const slab = campaignBilling.slabLabel ? ` (${campaignBilling.slabLabel})` : '';
    return {
      primary: total
        ? fill(ft('billingEstimatedAddOn'), { amount: total })
        : ft('billingAddOnPricing'),
      secondary: unit
        ? fill(ft('billingRatePerCampaign'), {
            unit,
            slab,
            count: campaignBilling.paidUnits,
          })
        : null,
    };
  }, [campaignBilling, ft]);

  const messageSummary = useMemo(() => {
    if (!messageBilling || messageBilling.skipped) return '';
    if (messageBilling.freeLimit === -1) {
      return fill(ft('billingMessagesUnlimited'), { count: messageBilling.requestedQty });
    }
    if (messageBilling.included) {
      return fill(ft('billingMessagesIncludedSummary'), {
        count: messageBilling.requestedQty,
        used: messageBilling.currentUsage,
        limit: messageBilling.freeLimit,
        left: messageBilling.remainingAfter ?? 0,
      });
    }
    if (messageBilling.freeApplied > 0) {
      return fill(ft('billingMessagesPartial'), {
        free: messageBilling.freeApplied,
        paid: messageBilling.paidMessages,
      });
    }
    return fill(ft('billingMessagesPaidOnly'), {
      paid: messageBilling.paidMessages,
      used: messageBilling.currentUsage,
      limit: messageBilling.freeLimit,
    });
  }, [messageBilling, ft]);

  const messageCost = useMemo(() => {
    if (!messageBilling || messageBilling.skipped) {
      return { primary: null, secondary: null };
    }
    if (messageBilling.included) {
      return { primary: ft('billingNoExtraMessage'), secondary: ft('billingCoveredByPlan') };
    }
    const total = formatServiceMoney(messageBilling.messageCost, messageBilling.currency);
    const unit = formatServiceMoney(messageBilling.unitPrice, messageBilling.currency);
    const slab = messageBilling.slabLabel ? ` (${messageBilling.slabLabel})` : '';
    return {
      primary: total
        ? fill(ft('billingEstimatedMessageFee'), { amount: total })
        : ft('billingAddOnMessagePricing'),
      secondary: unit
        ? fill(ft('billingRatePerMessage'), {
            unit,
            slab,
            count: messageBilling.paidMessages,
          })
        : null,
    };
  }, [messageBilling, ft]);

  const totalEstimate = useMemo(() => {
    const c = Number(campaignBilling?.launchCost ?? 0);
    const m = Number(messageBilling?.messageCost ?? 0);
    const sum = c + m;
    if (!Number.isFinite(sum) || sum <= 0) return null;
    const currency = campaignBilling?.currency ?? messageBilling?.currency ?? 'INR';
    try {
      return new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency,
        maximumFractionDigits: sum % 1 === 0 ? 0 : 2,
      }).format(sum);
    } catch {
      return `${currency} ${sum}`;
    }
  }, [campaignBilling, messageBilling]);

  const launchLabel = campaignBilling?.included
    ? fill(ft('billingWithinFree'), { num: campaignBilling?.nextCampaignNumber ?? '—' })
    : fill(ft('billingAboveFree'), { num: campaignBilling?.nextCampaignNumber ?? '—' });

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5">
        <p className="text-[10px] font-semibold text-[#667781] uppercase tracking-wider">
          {ft('billingSectionTitle')}
        </p>
        <span className="text-[9px] text-[#8696a0] font-medium">{ft('billingForInfo')}</span>
      </div>

      <div className="rounded-xl border border-[#e9edef] bg-[#f8fafc] overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-3 py-2.5 bg-white border-b border-[#e9edef]">
          <p className="text-[12px] font-semibold text-[#111b21]">{ft('billingEstimatedTitle')}</p>
          {planLabel && (
            <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide text-[#1d4ed8] bg-[#eff6ff] border border-[#bfdbfe] px-2 py-0.5 rounded-full">
              {fill(ft('billingPlanBadge'), { plan: planLabel })}
            </span>
          )}
        </div>

        {loading ? (
          <div className="flex items-center gap-2 px-3 py-4 text-[11px] text-[#667781]">
            <Loader2 size={14} className="animate-spin text-[#1d4ed8]" />
            {ft('billingCalculating')}
          </div>
        ) : error ? (
          <div className="px-3 py-3">
            <p className="text-[11px] text-[#667781]">{error}</p>
            <button
              type="button"
              onClick={loadPreview}
              className="mt-2 text-[10px] font-semibold text-[#1d4ed8] hover:underline"
            >
              {ft('billingTryAgain')}
            </button>
          </div>
        ) : (
          <>
            <div className="p-3 space-y-2.5">
              <BillingSection
                icon={Megaphone}
                title={ft('billingCampaignFee')}
                badge={
                  <CostBadge
                    included={campaignBilling?.included}
                    unlimited={campaignBilling?.freeLimit === -1}
                    t={t}
                  />
                }
              >
                <StatLine
                  label={ft('billingFreeCampaigns')}
                  value={
                    campaignBilling?.freeLimit === -1
                      ? ft('billingUnlimited')
                      : campaignBilling?.freeLimit ?? '—'
                  }
                />
                <StatLine label={ft('billingCampaignsUsed')} value={campaignBilling?.currentUsage ?? '—'} />
                <StatLine label={ft('billingThisLaunch')} value={launchLabel} />
                <p className="text-[10px] text-[#667781] leading-relaxed pt-0.5">{campaignSummary}</p>
                <p className={`text-[11px] font-semibold ${campaignBilling?.included ? 'text-[#15803d]' : 'text-[#c2410c]'}`}>
                  {campaignCost.primary}
                </p>
                {campaignCost.secondary && (
                  <p className="text-[10px] text-[#667781]">{campaignCost.secondary}</p>
                )}
              </BillingSection>

              <BillingSection
                icon={MessageCircle}
                title={ft('billingMessageFee')}
                badge={
                  hasKnownRecipients ? (
                    <CostBadge
                      included={messageBilling?.included}
                      unlimited={messageBilling?.freeLimit === -1}
                      t={t}
                    />
                  ) : (
                    <span className="text-[9px] font-medium text-[#8696a0]">—</span>
                  )
                }
              >
                {hasKnownRecipients ? (
                  <>
                    <StatLine label={ft('billingRecipients')} value={resolvedCount} />
                    <StatLine
                      label={ft('billingMessagesUsed')}
                      value={fill(ft('billingMessagesUsedOf'), {
                        used: messageBilling?.currentUsage ?? '—',
                        limit: messageBilling?.freeLimit === -1 ? '∞' : messageBilling?.freeLimit ?? '—',
                      })}
                    />
                    {messageBilling?.included && messageBilling?.freeRemaining != null && (
                      <StatLine label={ft('billingFreeMessagesAvailable')} value={messageBilling.freeRemaining} />
                    )}
                    {!messageBilling?.included && messageBilling?.freeApplied > 0 && (
                      <StatLine
                        label={ft('billingIncludedInSend')}
                        value={fill(ft('billingIncludedMessages'), { count: messageBilling.freeApplied })}
                      />
                    )}
                    {!messageBilling?.included && (
                      <StatLine
                        label={ft('billingPaidMessages')}
                        value={fill(ft('billingPaidMessagesCount'), {
                          count: messageBilling?.paidMessages ?? 0,
                        })}
                      />
                    )}
                    <p className="text-[10px] text-[#667781] leading-relaxed pt-0.5">{messageSummary}</p>
                    <p className={`text-[11px] font-semibold ${messageBilling?.included ? 'text-[#15803d]' : 'text-[#c2410c]'}`}>
                      {messageCost.primary}
                    </p>
                    {messageCost.secondary && (
                      <p className="text-[10px] text-[#667781]">{messageCost.secondary}</p>
                    )}
                  </>
                ) : (
                  <p className="text-[10px] text-[#667781] leading-relaxed">
                    {excelFileName
                      ? fill(ft('billingAddCountFromExcel'), { file: excelFileName })
                      : ft('billingSelectRecipients')}
                  </p>
                )}
              </BillingSection>

              {totalEstimate && (
                <div className="rounded-lg border border-[#bfdbfe] bg-[#eff6ff] px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold text-[#1e40af]">{ft('billingTotalAddOn')}</span>
                  <span className="text-[13px] font-bold text-[#1d4ed8]">{totalEstimate}</span>
                </div>
              )}
            </div>

            <div className="px-3 py-2.5 flex items-start gap-2 bg-white border-t border-[#e9edef]">
              <Info size={13} className="text-[#8696a0] shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] text-[#667781] leading-relaxed">{ft('billingTransparencyNote')}</p>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/billing')}
                  className="mt-1.5 inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#1d4ed8] hover:underline"
                >
                  {ft('billingViewUsage')}
                  <ArrowRight size={11} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default CampaignBillingPreview;
