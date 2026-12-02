import React from 'react';
import { motion } from 'framer-motion';
import { Check, Loader2, Package, Layers, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../../i18n';
import { Card, Badge } from '../ui';

/**
 * Plans + add-on modules catalog (same behavior as /dashboard/pricing).
 * @param {ReturnType<import('../../hooks/usePricingCatalog.js').usePricingCatalog>} catalog
 * @param {{ showTitle?: boolean, className?: string, sectionTitle?: string, sectionDesc?: string }} [options]
 */
const PricingUpgradePanel = ({
  catalog,
  showTitle = true,
  className = '',
  sectionTitle,
  sectionDesc,
}) => {
  const { t } = useLanguage();
  const {
    loading,
    error,
    checkoutError,
    billingCycle,
    toggleBillingCycle,
    processedPlans,
    availableModules,
    activePlanId,
    processingPlanId,
    processingModuleId,
    handleBuyPlan,
    handleBuyModule,
  } = catalog;

  return (
    <div className={className}>
      {showTitle && (
        <div className="mb-6">
          <h2 className="text-[18px] font-semibold text-[#111b21] tracking-tight">
            {sectionTitle || t('pricing.businessPlans')}
          </h2>
          <p className="text-[13px] text-[#667781] mt-1 max-w-2xl leading-relaxed">
            {sectionDesc || t('pricing.businessPlansDesc')}
          </p>
        </div>
      )}

      {/* Billing cycle toggle */}
      <div className="flex flex-wrap items-center justify-center gap-4 mb-8">
        <span
          className={`text-sm font-bold transition-colors ${
            billingCycle === 'MONTHLY' ? 'text-[#111b21]' : 'text-[#8696a0]'
          }`}
        >
          {t('pricing.monthly')}
        </span>
        <button
          type="button"
          onClick={toggleBillingCycle}
          className="w-16 h-8 bg-[#f0f2f5] rounded-full p-1 relative flex items-center transition-colors hover:bg-[#e9edef]"
          aria-label={t('pricing.billingCycle')}
        >
          <motion.div
            animate={{ x: billingCycle === 'MONTHLY' ? 0 : 32 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            className="w-6 h-6 bg-[#1d4ed8] rounded-full shadow-md"
          />
        </button>
        <div className="flex items-center gap-2">
          <span
            className={`text-sm font-bold transition-colors ${
              billingCycle === 'YEARLY' ? 'text-[#111b21]' : 'text-[#8696a0]'
            }`}
          >
            {t('pricing.yearly')}
          </span>
          {billingCycle === 'YEARLY' && (
            <Badge variant="success" size="sm">
              {t('pricing.save20')}
            </Badge>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl border border-red-200 bg-red-50 text-red-700 text-sm font-medium">
          {error}
        </div>
      )}

      {checkoutError && !processingModuleId && !processingPlanId && (
        <div className="mb-6 p-4 rounded-xl border border-red-200 bg-red-50 text-red-700 text-sm font-medium">
          {checkoutError}
        </div>
      )}

      {/* Plan cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 items-stretch">
        {loading ? (
          <div className="col-span-full h-48 flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[#e9edef] bg-white">
            <Loader2 className="animate-spin text-[#1e40af]" size={36} />
            <p className="text-[#667781] text-sm font-semibold">{t('pricing.fetchingPackages')}</p>
          </div>
        ) : processedPlans.length === 0 ? (
          <div className="col-span-full h-48 flex items-center justify-center rounded-2xl border-2 border-dashed border-[#e9edef] bg-white">
            <p className="text-[#8696a0] font-medium text-sm">{t('pricing.noPlansAvailable')}</p>
          </div>
        ) : (
          processedPlans.map((plan, idx) => {
            const isActivePlan = activePlanId === plan.id;
            return (
              <motion.div
                key={`${plan.id}-${billingCycle}`}
                whileHover={{ y: -2 }}
                className={`relative rounded-2xl p-5 flex flex-col h-full border bg-white ${
                  isActivePlan
                    ? 'border-emerald-500 shadow-[0_8px_24px_-8px_rgba(16,185,129,0.2)] ring-2 ring-emerald-500/15'
                    : plan.recommended
                      ? 'border-[#1d4ed8] shadow-[0_8px_24px_-8px_rgba(29,78,216,0.15)]'
                      : 'border-[#e9edef] shadow-sm'
                }`}
              >
                {isActivePlan && (
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-emerald-500 text-white px-4 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider shadow flex items-center gap-1">
                    <CheckCircle2 size={11} strokeWidth={3} /> {t('pricing.currentPlan')}
                  </div>
                )}
                {plan.recommended && !isActivePlan && (
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#1d4ed8] text-white px-4 py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider shadow">
                    {t('pricing.recommended')}
                  </div>
                )}

                <div className="mb-4">
                  <h3 className="text-base font-bold text-[#111b21]">{plan.name}</h3>
                  <p className="text-[#667781] text-[11px] mt-0.5">{plan.description}</p>
                </div>

                <div className="mb-4 flex items-baseline gap-1">
                  <span className="text-[28px] font-bold text-[#111b21] tracking-tight tabular-nums">
                    {plan.price}
                  </span>
                  <span className="text-[#8696a0] font-semibold text-xs">{plan.period}</span>
                </div>

                <div className="space-y-2 mb-5 flex-1">
                  {plan.inheritedCount > 0 && (
                    <>
                      <div
                        className={`flex items-center gap-2 py-1 px-2 rounded-lg text-[10px] font-semibold ${
                          plan.recommended
                            ? 'bg-[#eff6ff] text-[#1e40af]'
                            : 'bg-[#f8fafc] text-[#667781]'
                        }`}
                      >
                        <CheckCircle2 size={12} />
                        {t('pricing.features')} {processedPlans[idx - 1]?.name}, +
                      </div>
                      {plan.features.slice(0, plan.inheritedCount).map((feature, fIdx) => (
                        <div key={`in-${fIdx}`} className="flex items-center gap-2 opacity-50">
                          <div className="w-3.5 h-3.5 rounded-full bg-[#f0f2f5] flex items-center justify-center shrink-0">
                            <Check size={8} strokeWidth={3} />
                          </div>
                          <span className="text-[10px] text-[#8696a0] line-through">{feature}</span>
                        </div>
                      ))}
                      <div className="border-t border-dashed border-[#e9edef] my-1.5" />
                    </>
                  )}
                  {plan.features.slice(plan.inheritedCount).map((feature, fIdx) => (
                    <div key={`new-${fIdx}`} className="flex items-center gap-2">
                      <div
                        className={`w-3.5 h-3.5 rounded-full flex items-center justify-center shrink-0 ${
                          plan.recommended
                            ? 'bg-[#dbeafe] text-[#1e40af]'
                            : 'bg-[#f0f2f5] text-[#54656f]'
                        }`}
                      >
                        <Check size={9} strokeWidth={3} />
                      </div>
                      <span className="text-[11px] font-medium text-[#3b4a54]">{feature}</span>
                    </div>
                  ))}
                  {plan.modules?.length > 0 && (
                    <div className="pt-4 border-t border-[#f0f2f5] mt-3">
                      <p className="text-[9px] font-bold text-[#8696a0] uppercase tracking-wider mb-2">
                        {t('pricing.includedModules')}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {plan.modules.map((m, mIdx) => (
                          <span
                            key={mIdx}
                            className="px-2 py-0.5 bg-[#f0f2f5] rounded-md text-[10px] font-semibold text-[#667781]"
                          >
                            {m}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleBuyPlan(plan)}
                  disabled={isActivePlan || processingPlanId === plan.id}
                  className={`w-full py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 disabled:cursor-not-allowed ${
                    isActivePlan
                      ? 'bg-emerald-500 text-white'
                      : plan.recommended
                        ? 'bg-[#1d4ed8] text-white hover:bg-[#1e40af] shadow-sm'
                        : 'bg-[#f0f2f5] text-[#111b21] hover:bg-[#e9edef]'
                  }`}
                >
                  {processingPlanId === plan.id ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : isActivePlan ? (
                    <>
                      <CheckCircle2 size={16} /> {t('common.active')}
                    </>
                  ) : (
                    t('pricing.selectPlan')
                  )}
                </button>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Add-on modules */}
      <Card padding="lg" className="border-[#e9edef]">
        <h3 className="text-[16px] font-semibold text-[#111b21] mb-1 flex items-center gap-2">
          <Package size={20} className="text-[#1e40af]" />
          {t('pricing.availableAddons')}
        </h3>
        <p className="text-[13px] text-[#667781] mb-6">{t('pricing.addonsDesc')}</p>

        {checkoutError && (processingModuleId || processingPlanId) && (
          <div className="mb-4 p-3 rounded-xl border border-red-200 bg-red-50 text-red-700 text-sm font-medium">
            {checkoutError}
          </div>
        )}

        {availableModules.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {availableModules.map((moduleItem, index) => (
              <motion.div
                key={moduleItem.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="border border-[#e9edef] rounded-2xl p-5 bg-gradient-to-b from-white to-[#f8fafc] flex flex-col h-full hover:border-[#93c5fd] hover:shadow-md transition-all"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-11 h-11 rounded-xl bg-[#dbeafe] text-[#1e40af] flex items-center justify-center shrink-0">
                    <Layers size={22} />
                  </div>
                  <div>
                    <h4 className="font-bold text-[#111b21] text-[15px] leading-tight">
                      {moduleItem.moduleName}
                    </h4>
                    <span className="text-sm font-bold text-[#1e40af]">₹{moduleItem.addonPrice}</span>
                  </div>
                </div>
                <p className="text-[12px] text-[#667781] mb-4 line-clamp-2 min-h-[36px] leading-relaxed">
                  {moduleItem.description}
                </p>
                <div className="space-y-2.5 mb-5 flex-1">
                  {moduleItem.features?.slice(0, 4).map((feature) => (
                    <div key={feature.id} className="flex items-start gap-2">
                      <div className="mt-0.5 w-4 h-4 rounded-full bg-[#dbeafe] text-[#1e40af] flex items-center justify-center shrink-0">
                        <Check size={10} strokeWidth={3} />
                      </div>
                      <span className="text-[11px] text-[#3b4a54] font-medium leading-snug">
                        {feature.featureName}
                      </span>
                    </div>
                  ))}
                  {moduleItem.features?.length > 4 && (
                    <p className="text-[10px] font-semibold text-[#8696a0] pl-6">
                      + {moduleItem.features.length - 4} {t('pricing.moreFeatures')}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleBuyModule(moduleItem)}
                  disabled={processingModuleId === moduleItem.id}
                  className="w-full py-3 bg-white border-2 border-[#e9edef] rounded-xl font-bold text-[#111b21] text-sm hover:border-[#1d4ed8] hover:text-[#1d4ed8] hover:bg-[#eff6ff] transition-all disabled:opacity-70 flex justify-center items-center gap-2"
                >
                  {processingModuleId === moduleItem.id ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    t('pricing.addModule')
                  )}
                </button>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-10 text-[#667781] bg-[#f8fafc] rounded-xl border border-dashed border-[#e9edef]">
            <Package size={28} className="mx-auto mb-2 text-[#8696a0] opacity-60" />
            <p className="text-sm font-medium">{t('pricing.loadingModules')}</p>
          </div>
        )}
      </Card>
    </div>
  );
};

export default PricingUpgradePanel;
