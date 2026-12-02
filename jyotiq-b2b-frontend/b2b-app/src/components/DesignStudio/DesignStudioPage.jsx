import React, { useState, useEffect } from 'react';
import { Sparkles, RotateCcw, MessageSquare, Mail, MessageCircle } from 'lucide-react';
import { FaInstagram } from 'react-icons/fa';
import PageWrapper from '../Layout/PageWrapper';
import useDesignStudio from './hooks/useDesignStudio';
import useThreadHistory from './hooks/useThreadHistory';
import { useDesignStudioT } from './designStudioI18n';
import ScenarioTabs from './components/ScenarioTabs';
import PromptInput from './components/PromptInput';
import ActionChips from './components/ActionChips';
import GenerationStatusView from './components/GenerationStatusView';
import ClarifyingQuestionsPanel from './components/ClarifyingQuestionsPanel';
import TemplatePreviewCard from './components/TemplatePreviewCard';
import RefineModal from './components/RefineModal';
import StudioHistoryPanel from './components/StudioHistoryPanel';
import RecentTemplatesPanel from './components/RecentTemplatesPanel';

const CHANNEL_ICONS = {
  whatsapp: MessageSquare,
  instagram: FaInstagram,
  email: Mail,
  sms: MessageCircle,
};

const DesignStudioPage = () => {
  const tx = useDesignStudioT();
  const [activeScenario, setActiveScenario] = useState('prompt');
  const [promptText, setPromptText] = useState('');
  const [channel, setChannel] = useState('whatsapp');
  const [refineOpen, setRefineOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);

  const studio = useDesignStudio();
  const history = useThreadHistory({ limit: 5, autoFetch: true });

  const examplePrompts = [
    { label: tx('exampleFestiveLabel'), sub: tx('exampleFestiveSub') },
    { label: tx('exampleAppointmentLabel'), sub: tx('exampleAppointmentSub') },
    { label: tx('exampleProductLabel'), sub: tx('exampleProductSub') },
    { label: tx('exampleEventLabel'), sub: tx('exampleEventSub') },
  ];

  const channels = [
    { id: 'whatsapp', label: tx('channelWhatsapp'), Icon: CHANNEL_ICONS.whatsapp },
    { id: 'instagram', label: tx('channelInstagram'), Icon: CHANNEL_ICONS.instagram },
    { id: 'email', label: tx('channelEmail'), Icon: CHANNEL_ICONS.email },
    { id: 'sms', label: tx('channelSms'), Icon: CHANNEL_ICONS.sms },
  ];

  // After a generation reaches 'review', refresh the history panel
  useEffect(() => {
    if (studio.status === 'review') {
      history.refetch();
    }
  }, [studio.status]);

  const handleGenerate = () => {
    const payload = {
      input_type: activeScenario,
      raw_text: promptText,
      channel: channel,
    };
    if (activeScenario === 'image_prompt' && studio.uploadedImageUrl) {
      payload.image_url = studio.uploadedImageUrl;
    }
    studio.startGeneration(payload);
  };

  const handleExampleClick = (example) => {
    setPromptText(example.label + '. ' + example.sub);
  };

  const handleReset = () => {
    studio.reset();
    setPromptText('');
  };

  const handleCopyText = () => {
    setToastMsg(tx('copied'));
    setTimeout(() => setToastMsg(null), 2000);
  };

  const showIdle = studio.status === 'idle';
  const showGenerating = studio.status === 'pending' || studio.status === 'generating';
  const showClarifying = studio.status === 'clarifying';
  const showReview = studio.status === 'review';
  const showFailed = studio.status === 'failed';

  return (
    <PageWrapper
      icon={Sparkles}
      title={tx('pageTitle')}
      subtitle={tx('pageSubtitle')}
      iconWrapperClassName="bg-gradient-to-br from-[#f5f3ff] to-[#eff6ff]"
      iconProps={{ className: 'text-[#7C5CFC]' }}
      contentClass="overflow-y-auto"
    >
      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[#111b21] px-4 py-2 text-[12px] font-medium text-white shadow-lg">
          {toastMsg}
        </div>
      )}

      <RefineModal
        open={refineOpen}
        onClose={() => setRefineOpen(false)}
        onSubmit={(payload) => {
          studio.requestRetry(payload);
          setRefineOpen(false);
        }}
        isLoading={showGenerating}
      />

      <div className="flex h-full min-h-0 gap-0">
        {/* ── Left main panel ── */}
        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">

          {/* Scenario tabs */}
          <ScenarioTabs
            activeScenario={activeScenario}
            onChange={(s) => {
              setActiveScenario(s);
              studio.reset();
              setPromptText('');
            }}
          />

          {/* Platform Selector */}
          <div className="flex flex-col gap-2 rounded-2xl border border-[#e9edef] bg-white p-4 shadow-[0_1px_3px_rgba(11,20,26,0.06)]">
            <span className="text-[12px] font-semibold text-[#3b4a54]">{tx('selectPlatform')}</span>
            <div className="flex gap-2">
              {channels.map(({ id, label, Icon }) => {
                const isSelected = channel === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setChannel(id)}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-[12px] font-semibold transition-all
                      ${isSelected
                        ? 'border-[#1d4ed8] bg-[#eff6ff] text-[#1d4ed8]'
                        : 'border-[#e9edef] bg-white text-[#667781] hover:border-[#93c5fd] hover:text-[#1d4ed8]'
                      }`}
                  >
                    <Icon size={14} />
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Error banner */}
          {showFailed && (
            <div className="flex items-center justify-between rounded-xl bg-[#fdecea] px-4 py-3">
              <p className="text-[13px] text-[#e53935]">{studio.error || tx('generationFailed')}</p>
              <button type="button" onClick={handleReset} className="ml-4 flex items-center gap-1 text-[12px] font-semibold text-[#e53935] hover:underline">
                <RotateCcw size={13} /> {tx('tryAgain')}
              </button>
            </div>
          )}

          {/* ─── Content area switches by status ─── */}
          {showIdle && (
            <div className="flex flex-col gap-5">
              <div className="flex flex-col items-center justify-center gap-2 py-4">
                <h2 className="text-[22px] font-bold text-[#111b21]">{tx('readyTitle')}</h2>
              </div>

              <PromptInput
                activeScenario={activeScenario}
                value={promptText}
                onChange={setPromptText}
                onGenerate={handleGenerate}
                onFileSelect={studio.uploadImage}
                uploadedImageUrl={studio.uploadedImageUrl}
                onClearImage={studio.clearUploadedImage}
                isUploading={studio.isUploading}
                uploadError={studio.uploadError}
                disabled={false}
              />

              <ActionChips onChipClick={() => {}} />

              {/* Example prompts */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[#8696a0]">
                    {tx('tryExamples')}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {examplePrompts.map((ex) => (
                    <button
                      key={ex.label}
                      type="button"
                      onClick={() => handleExampleClick(ex)}
                      className="flex flex-col rounded-xl border border-[#e9edef] bg-white px-3 py-2.5 text-left transition-all hover:border-[#93c5fd] hover:shadow-[0_2px_8px_rgba(29,78,216,0.08)]"
                    >
                      <span className="text-[12px] font-medium text-[#111b21]">{ex.label}</span>
                      <span className="text-[11px] text-[#8696a0]">{ex.sub}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {(showGenerating || showFailed) && (
            <>
              <PromptInput
                activeScenario={activeScenario}
                value={promptText}
                onChange={setPromptText}
                onGenerate={handleGenerate}
                onFileSelect={studio.uploadImage}
                uploadedImageUrl={studio.uploadedImageUrl}
                onClearImage={studio.clearUploadedImage}
                isUploading={studio.isUploading}
                uploadError={studio.uploadError}
                disabled={showGenerating}
              />
              {showGenerating && <GenerationStatusView status={studio.status} />}
            </>
          )}

          {showClarifying && (
            <ClarifyingQuestionsPanel
              questions={studio.clarifyingQuestions ?? []}
              onSubmit={studio.submitAnswers}
            />
          )}

          {showReview && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold text-[#3b4a54]">{tx('generatedTemplate')}</span>
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex items-center gap-1 text-[12px] text-[#667781] hover:text-[#1d4ed8]"
                >
                  <RotateCcw size={13} /> {tx('newGeneration')}
                </button>
              </div>
              <TemplatePreviewCard
                template={studio.composedTemplate}
                onRefine={() => setRefineOpen(true)}
                onCopyText={handleCopyText}
              />
            </>
          )}

          <p className="pb-2 text-center text-[10px] text-[#8696a0]">
            {tx('disclaimer')}
          </p>
        </div>

        {/* ── Right sidebar ── */}
        <aside className="flex w-[272px] shrink-0 flex-col gap-5 overflow-y-auto border-l border-[#e9edef] bg-white px-4 py-5">
          <StudioHistoryPanel
            threads={history.threads}
            isLoading={history.isLoading}
            error={history.error}
          />
          <div className="h-px bg-[#e9edef]" />
          <RecentTemplatesPanel
            template={history.mostRecentTemplate?.composed_template ?? null}
            isLoading={history.isLoading}
          />
        </aside>
      </div>
    </PageWrapper>
  );
};

export default DesignStudioPage;
