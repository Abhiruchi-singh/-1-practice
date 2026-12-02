import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, RefreshCw } from 'lucide-react';
import { useDesignStudioT } from '../designStudioI18n';

const RefineModal = ({ open, onClose, onSubmit, isLoading }) => {
  const tx = useDesignStudioT();
  const [aspect, setAspect] = useState('text');
  const [feedback, setFeedback] = useState('');
  const [specificChanges, setSpecificChanges] = useState('');

  const aspects = [
    { id: 'text', label: tx('aspectText'), desc: tx('aspectTextDesc') },
    { id: 'image', label: tx('aspectImage'), desc: tx('aspectImageDesc') },
    { id: 'all', label: tx('aspectAll'), desc: tx('aspectAllDesc') },
  ];

  const handleSubmit = () => {
    onSubmit({ aspect, feedback, specific_changes: specificChanges });
  };

  const canSubmit = feedback.trim().length > 0 && !isLoading;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 12 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-[0_24px_48px_-12px_rgba(11,20,26,0.24)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#e9edef] px-5 py-4">
              <div>
                <h2 className="text-[15px] font-semibold text-[#111b21]">{tx('refineTitle')}</h2>
                <p className="text-[12px] text-[#667781]">{tx('refineSubtitle')}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#667781] hover:bg-[#f0f2f5]"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex flex-col gap-5 p-5">
              {/* Aspect selector */}
              <div className="flex flex-col gap-2">
                <label className="text-[12px] font-semibold text-[#3b4a54]">{tx('refineWhatLabel')}</label>
                <div className="grid grid-cols-3 gap-2">
                  {aspects.map(({ id, label, desc }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setAspect(id)}
                      className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-3 text-center transition-all
                        ${aspect === id
                          ? 'border-[#7C5CFC] bg-[#f5f3ff] shadow-[0_0_0_1px_#c4b5fd]'
                          : 'border-[#e9edef] bg-white hover:border-[#c4b5fd]'
                        }`}
                    >
                      <span className={`text-[12px] font-semibold ${aspect === id ? 'text-[#7C5CFC]' : 'text-[#111b21]'}`}>
                        {label}
                      </span>
                      <span className="text-[10px] text-[#8696a0]">{desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Feedback */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-semibold text-[#3b4a54]">
                  {tx('feedbackLabel')} <span className="text-[#e53935]">*</span>
                </label>
                <textarea
                  rows={3}
                  placeholder={tx('feedbackPlaceholder')}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  className="w-full resize-none rounded-lg border border-[#e9edef] px-3 py-2 text-[13px] text-[#111b21] outline-none transition-colors focus:border-[#93c5fd] focus:ring-2 focus:ring-[#dbeafe] placeholder:text-[#94a3b8]"
                />
              </div>

              {/* Specific changes (optional) */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-semibold text-[#3b4a54]">
                  {tx('specificChangesLabel')} <span className="text-[#8696a0] font-normal">{tx('optional')}</span>
                </label>
                <textarea
                  rows={2}
                  placeholder={tx('specificChangesPlaceholder')}
                  value={specificChanges}
                  onChange={(e) => setSpecificChanges(e.target.value)}
                  className="w-full resize-none rounded-lg border border-[#e9edef] px-3 py-2 text-[13px] text-[#111b21] outline-none transition-colors focus:border-[#93c5fd] focus:ring-2 focus:ring-[#dbeafe] placeholder:text-[#94a3b8]"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 rounded-lg border border-[#e9edef] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#3b4a54] transition-colors hover:bg-[#f0f2f5]"
                >
                  {tx('cancel')}
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={!canSubmit}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-[13px] font-semibold transition-all
                    ${canSubmit
                      ? 'bg-gradient-to-r from-[#7C5CFC] to-[#1d4ed8] text-white shadow-[0_2px_8px_rgba(124,92,252,0.35)] hover:shadow-[0_4px_12px_rgba(124,92,252,0.5)] active:scale-[0.98]'
                      : 'cursor-not-allowed bg-[#e9edef] text-[#94a3b8]'
                    }`}
                >
                  <RefreshCw size={14} strokeWidth={2.2} />
                  {isLoading ? tx('refining') : tx('refineNow')}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default RefineModal;
