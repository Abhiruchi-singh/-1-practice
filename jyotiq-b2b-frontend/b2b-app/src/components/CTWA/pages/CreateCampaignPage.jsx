import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  Layout,
  Megaphone,
  Send,
  Users,
  Image,
  ClipboardCheck,
} from 'lucide-react';
import PageWrapper, { ActionBtn } from '../../Layout/PageWrapper';
import { useToast } from '../../shared/Toast';
import {
  createAd,
  createAdCampaign,
  createAdSet,
  extractAdSetId,
  extractCampaignId,
  getAdAccountDetails,
  getAdCampaignsList,
} from '../ctwaApi';
import CtwaStepCard from '../components/create/CtwaStepCard';
import CtwaFloatingNav from '../components/create/CtwaFloatingNav';
import CtwaAdPreview from '../components/create/CtwaAdPreview';
import CtwaAdSetsEditor from '../components/create/CtwaAdSetsEditor';
import CtwaAdContentEditor from '../components/create/CtwaAdContentEditor';
import CtwaLaunchReview from '../components/create/CtwaLaunchReview';
import CtwaObjectivePicker from '../components/create/CtwaObjectivePicker';
import {
  STATUS_OPTIONS,
  createDefaultAdCreative,
  createDefaultAdSet,
  formatObjective,
  getCtasForObjective,
  toIsoOffset,
  validateAdCreative,
  validateAdSets,
} from '../ctwaUtils';

const STEPS = [
  { id: 1, title: 'Campaign setup', icon: Layout },
  { id: 2, title: 'Audience & budget', icon: Users },
  { id: 3, title: 'Ad content', icon: Image },
  { id: 4, title: 'Review', icon: ClipboardCheck },
];

const TOTAL_STEPS = STEPS.length;

const fieldClass =
  'w-full rounded-lg border border-[#e9edef] bg-white px-3 py-2.5 text-[12px] text-[#111b21] placeholder:text-[#8696a0] outline-none transition-colors focus:border-[#1d4ed8]';

const labelClass = 'text-[10px] font-semibold uppercase tracking-wider text-[#667781]';

export default function CreateCampaignPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [accountCurrency, setAccountCurrency] = useState('INR');

  useEffect(() => {
    let cancelled = false;
    getAdAccountDetails()
      .then((account) => {
        if (!cancelled && account?.currency) {
          setAccountCurrency(account.currency.toUpperCase());
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Step 1
  const [campaignName, setCampaignName] = useState('');
  const [objective, setObjective] = useState('OUTCOME_TRAFFIC');
  const [campaignStatus, setCampaignStatus] = useState('PAUSED');

  // Step 2 — multiple ad sets
  const [adSets, setAdSets] = useState([createDefaultAdSet()]);
  const [activeAdSetIndex, setActiveAdSetIndex] = useState(0);

  // Step 3 — Meta ad creative
  const [adCreative, setAdCreative] = useState(() => createDefaultAdCreative('OUTCOME_TRAFFIC'));

  useEffect(() => {
    const allowed = getCtasForObjective(objective).map((c) => c.value);
    setAdCreative((prev) => {
      if (allowed.includes(prev.callToAction)) return prev;
      return { ...prev, callToAction: allowed[0] || 'WHATSAPP_MESSAGE' };
    });
  }, [objective]);

  const getStepReadiness = (stepNum) => {
    switch (stepNum) {
      case 1:
        return {
          ready: campaignName.trim().length >= 3,
          hint: 'Enter a campaign name (at least 3 characters)',
          label: 'Step 1 — Campaign setup',
        };
      case 2: {
        const adSetError = validateAdSets(adSets, accountCurrency);
        return {
          ready: !adSetError,
          hint: adSetError || 'Complete all audience groups',
          label: 'Step 2 — Audience & budget',
        };
      }
      case 3: {
        const creativeError = validateAdCreative(adCreative, objective);
        return {
          ready: !creativeError,
          hint: creativeError || 'Complete your ad creative to continue',
          label: 'Step 3 — Ad content',
        };
      }
      case 4: {
        for (let s = 1; s <= 3; s++) {
          const prev = getStepReadiness(s);
          if (!prev.ready) {
            return { ready: false, hint: prev.hint, label: 'Step 4 — Review' };
          }
        }
        return { ready: true, hint: '', label: 'Step 4 — Review' };
      }
      default:
        return { ready: true, hint: '', label: '' };
    }
  };

  const stepReadiness = useMemo(
    () => getStepReadiness(currentStep),
    [currentStep, campaignName, adSets, adCreative, objective, accountCurrency],
  );

  const handleNext = () => {
    const check = getStepReadiness(currentStep);
    if (!check.ready) {
      toast.warning(check.hint);
      return;
    }
    if (currentStep === 1 && !adCreative.adName.trim()) {
      setAdCreative((prev) => ({ ...prev, adName: campaignName.trim() }));
    }
    setCurrentStep((s) => Math.min(s + 1, STEPS.length));
  };

  const handleBack = () => setCurrentStep((s) => Math.max(s - 1, 1));

  const handleStepClick = (targetStep) => {
    if (targetStep === currentStep) return;
    if (targetStep < currentStep) {
      setCurrentStep(targetStep);
      return;
    }
    for (let s = 1; s < targetStep; s++) {
      const check = getStepReadiness(s);
      if (!check.ready) {
        toast.warning(
          <div className="flex flex-col gap-0.5">
            <span className="text-[12px] font-bold">Complete {check.label} first</span>
            <span className="text-[11px] opacity-80">{check.hint}</span>
          </div>,
          { duration: 3500 },
        );
        setCurrentStep(s);
        return;
      }
    }
    setCurrentStep(targetStep);
  };

  const resolveCampaignId = async (createResult, name) => {
    const direct = extractCampaignId(createResult);
    if (direct) return direct;
    const list = await getAdCampaignsList();
    const match = list.find((c) => c.name === name.trim());
    return match?.id || null;
  };

  const handleLaunch = async () => {
    const check = getStepReadiness(4);
    if (!check.ready) {
      toast.warning(check.hint);
      return;
    }
    setIsSubmitting(true);
    try {
      const campaignResult = await createAdCampaign({
        adCampaignName: campaignName.trim(),
        objective,
        status: campaignStatus,
        adCategories: [],
        adsetBudgetSharing: false,
      });

      const campaignId = await resolveCampaignId(campaignResult, campaignName);
      if (!campaignId) {
        throw new Error('Campaign was created but ID was not returned.');
      }

      let firstAdSetId = null;
      for (const adSet of adSets) {
        const adSetResult = await createAdSet({
          adSetName: adSet.adSetName.trim(),
          campaignId,
          dailyBudget: adSet.dailyBudget,
          currency: accountCurrency,
          startTime: toIsoOffset(adSet.startTime),
          endTime: toIsoOffset(adSet.endTime),
          countries: [adSet.country || 'IN'],
          status: adSet.status,
        });
        if (!firstAdSetId) {
          firstAdSetId = extractAdSetId(adSetResult);
        }
      }

      let adPublished = false;
      if (firstAdSetId) {
        try {
          await createAd({
            adName: adCreative.adName.trim(),
            adSetId: firstAdSetId,
            campaignId,
            status: campaignStatus,
            mediaFormat: adCreative.mediaFormat,
            primaryText: adCreative.primaryText.trim(),
            headline: adCreative.headline.trim(),
            description: adCreative.description.trim(),
            linkDescription: adCreative.linkDescription.trim(),
            callToAction: adCreative.callToAction,
            whatsappGreeting: adCreative.whatsappGreeting.trim(),
            imageUrl: adCreative.imageUrl,
            videoUrl: adCreative.videoUrl,
          });
          adPublished = true;
        } catch (adErr) {
          console.warn('CTWA createAd:', adErr);
          toast.warning(
            adErr.message || 'Campaign created. Ad publish API not available yet — creative saved in wizard only.',
            { duration: 5000 },
          );
        }
      }

      const groupLabel = adSets.length === 1 ? 'audience group' : `${adSets.length} audience groups`;
      if (adPublished) {
        toast.success(`Campaign and ad launched with ${groupLabel}!`);
      } else if (!firstAdSetId) {
        toast.success(`Campaign launched with ${groupLabel}!`);
      }
      setTimeout(() => navigate(`/dashboard/ctwa/campaigns/${campaignId}`), 1200);
    } catch (err) {
      toast.error(err.message || 'Error launching campaign. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStep1 = () => (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="flex h-full flex-col">
      <CtwaStepCard
        stepLabel={`Step 1 of ${TOTAL_STEPS}`}
        badge="Campaign"
        title="Set Up Your Campaign"
        subtitle="Name your CTWA campaign and choose the goal"
        icon={Megaphone}
        className="flex-1"
      >
        <div className="space-y-5">
          <div className="space-y-1.5">
            <label className={labelClass}>Campaign name</label>
            <input
              type="text"
              value={campaignName}
              onChange={(e) => setCampaignName(e.target.value)}
              placeholder="e.g. June_WhatsApp_Promo"
              className={fieldClass}
              maxLength={120}
              autoFocus
            />
            <p className="text-[10px] text-[#8696a0]">Use a name your team will recognize in reports.</p>
          </div>

          <CtwaObjectivePicker value={objective} onChange={setObjective} />

          <div className="space-y-2">
            <p className={labelClass}>Campaign status</p>
            <div className="flex flex-wrap gap-3">
              {STATUS_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  onClick={() => setCampaignStatus(opt.value)}
                  className="flex cursor-pointer items-center gap-2"
                >
                  <div
                    className={`flex h-4 w-4 items-center justify-center rounded-full border-2 transition-all ${
                      campaignStatus === opt.value
                        ? 'border-[#1d4ed8]'
                        : 'border-[#d1d5db] hover:border-[#93c5fd]'
                    }`}
                  >
                    {campaignStatus === opt.value && (
                      <div className="h-2 w-2 rounded-full bg-[#1d4ed8]" />
                    )}
                  </div>
                  <span
                    className={`text-[11px] font-semibold ${
                      campaignStatus === opt.value ? 'text-[#1d4ed8]' : 'text-[#667781]'
                    }`}
                  >
                    {opt.label}
                  </span>
                </label>
              ))}
            </div>
            <p className="text-[10px] text-[#8696a0]">Paused is safer — turn on when you are ready to spend.</p>
          </div>
        </div>
      </CtwaStepCard>
    </motion.div>
  );

  const renderStep2 = () => (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="flex h-full flex-col">
      <CtwaStepCard
        stepLabel={`Step 2 of ${TOTAL_STEPS}`}
        badge="Ad Set"
        title="Audience & Budget"
        subtitle="Add one or more audience groups — each with its own budget & targeting"
        icon={Users}
        className="flex-1"
      >
        <CtwaAdSetsEditor
          adSets={adSets}
          activeIndex={activeAdSetIndex}
          onActiveIndexChange={setActiveAdSetIndex}
          onChange={setAdSets}
          accountCurrency={accountCurrency}
          onAdd={(next) => setAdSets((prev) => [...prev, next])}
          onRemove={(removeIndex) => {
            setAdSets((prev) => {
              const next = prev.filter((_, idx) => idx !== removeIndex);
              return next.length ? next : [createDefaultAdSet(1)];
            });
            setActiveAdSetIndex((prev) => Math.max(0, prev >= removeIndex ? prev - 1 : prev));
          }}
        />
      </CtwaStepCard>
    </motion.div>
  );

  const renderStep3 = () => (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="flex h-full flex-col">
      <CtwaStepCard
        stepLabel={`Step 3 of ${TOTAL_STEPS}`}
        badge="Your ad"
        title="Create Your Ad"
        subtitle="4 simple parts — name, photo/video, message, and button. Preview updates on the right."
        icon={Megaphone}
        className="flex-1"
      >
        <CtwaAdContentEditor
          creative={adCreative}
          onChange={setAdCreative}
          objective={objective}
        />
      </CtwaStepCard>
    </motion.div>
  );

  const renderStep4 = () => (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="flex h-full flex-col">
      <CtwaStepCard
        stepLabel={`Step 4 of ${TOTAL_STEPS}`}
        badge="Final check"
        title="Review & Launch"
        subtitle="Confirm campaign, audience, and ad details before going live"
        icon={ClipboardCheck}
        className="flex-1"
      >
        <CtwaLaunchReview
          campaignName={campaignName}
          objective={objective}
          campaignStatus={campaignStatus}
          adSets={adSets}
          adCreative={adCreative}
          accountCurrency={accountCurrency}
          onEditStep={setCurrentStep}
        />
      </CtwaStepCard>
    </motion.div>
  );

  return (
    <PageWrapper
      title="Create CTWA Campaign"
      subtitle={`Step ${currentStep} of ${STEPS.length} — ${STEPS[currentStep - 1].title}`}
      icon={Send}
      headerRight={
        <ActionBtn onClick={() => navigate('/dashboard/ctwa/campaigns')} title="Back to campaigns">
          <ArrowLeft size={16} />
        </ActionBtn>
      }
      contentClass="overflow-hidden"
    >
      <div className="flex h-full overflow-hidden">
        {/* Form area — mirrors WhatsApp create campaign */}
        <div className="relative flex flex-1 flex-col overflow-hidden">
          {/* Stepper */}
          <div className="flex min-h-[72px] shrink-0 items-center gap-3 border-b border-[#e9edef] bg-white px-4 py-2.5">
            <div className="flex min-w-0 flex-1 items-start">
              {STEPS.map((step, idx) => {
                const done = currentStep > step.id;
                const active = currentStep === step.id;
                const StepIcon = step.icon;
                return (
                  <div key={step.id} className="flex flex-1 flex-col items-center">
                    <div className="flex w-full items-center">
                      <div
                        className={`h-0.5 flex-1 rounded transition-colors ${
                          idx === 0 ? 'bg-transparent' : currentStep >= step.id ? 'bg-[#22c55e]' : 'bg-[#e9edef]'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => handleStepClick(step.id)}
                        className="group flex shrink-0 items-center justify-center"
                        title={step.title}
                      >
                        <div
                          className={`flex h-7 w-7 items-center justify-center rounded-full border-2 text-[10px] font-bold transition-all ${
                            done
                              ? 'border-[#22c55e] bg-[#dcfce7] text-[#16a34a]'
                              : active
                                ? 'scale-110 border-[#1d4ed8] bg-[#1d4ed8] text-white shadow-sm shadow-[#1d4ed8]/30'
                                : 'border-[#e9edef] bg-white text-[#aebac1]'
                          }`}
                        >
                          {done ? <Check size={14} strokeWidth={3} /> : <StepIcon size={12} />}
                        </div>
                      </button>
                      <div
                        className={`h-0.5 flex-1 rounded transition-colors ${
                          idx === STEPS.length - 1 ? 'bg-transparent' : done ? 'bg-[#22c55e]' : 'bg-[#e9edef]'
                        }`}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleStepClick(step.id)}
                      className="mt-1 flex flex-col items-center"
                      title={step.title}
                    >
                      <span
                        className={`text-[8px] font-bold uppercase leading-none tracking-wide ${
                          active ? 'text-[#1d4ed8]' : 'text-[#667781]'
                        }`}
                      >
                        Step {step.id}
                      </span>
                      <span
                        className={`mt-0.5 hidden text-[9px] font-semibold leading-none whitespace-nowrap sm:block ${
                          active ? 'text-[#1d4ed8]' : 'text-[#667781]'
                        }`}
                      >
                        {step.title}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Step content */}
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            <AnimatePresence mode="wait">
              <div key={currentStep}>
                {currentStep === 1 && renderStep1()}
                {currentStep === 2 && renderStep2()}
                {currentStep === 3 && renderStep3()}
                {currentStep === 4 && renderStep4()}
              </div>
            </AnimatePresence>
          </div>

          {/* Floating nav footer */}
          <div className="shrink-0 border-t border-[#e9edef] bg-gradient-to-t from-[#f0f2f5] via-[#f0f2f5] to-transparent px-4 pb-3 pt-2">
            <CtwaFloatingNav
              currentStep={currentStep}
              totalSteps={STEPS.length}
              onBack={handleBack}
              onNext={handleNext}
              onLaunch={handleLaunch}
              isSubmitting={isSubmitting}
              launchDisabled={isSubmitting}
              stepReady={stepReadiness.ready}
              stepHint={stepReadiness.hint}
            />
          </div>
        </div>

        {/* Live preview rail */}
        <div className="flex w-[min(100%,300px)] shrink-0 flex-col overflow-hidden border-l border-[#e9edef] bg-[#f8fafc] lg:w-[340px]">
          <div
            className="flex min-h-[72px] shrink-0 items-center gap-2 border-b border-[#e9edef] px-4 py-2.5"
            style={{
              background: 'linear-gradient(to bottom, #f8fafc, #f1f5f9)',
              boxShadow: '0 1px 4px rgba(30,64,175,0.06)',
            }}
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold leading-tight text-[#111b21]">Ad Preview</p>
              <p className="mt-0.5 truncate text-[11px] leading-tight text-[#667781]">
                What your audience will see on Facebook & Instagram
              </p>
            </div>
          </div>
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-3 py-4">
            <CtwaAdPreview
              campaignName={campaignName}
              objective={objective}
              adCreative={adCreative}
            />
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
