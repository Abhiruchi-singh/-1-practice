import React, { useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { useDesignStudioT } from '../designStudioI18n';

const ClarifyingQuestionsPanel = ({ questions = [], onSubmit }) => {
  const tx = useDesignStudioT();
  const [answers, setAnswers] = useState(() =>
    Object.fromEntries(questions.map((q) => [q.id, '']))
  );

  const setAnswer = (id, value) => setAnswers((prev) => ({ ...prev, [id]: value }));

  const allAnswered = questions.every((q) => String(answers[q.id] ?? '').trim().length > 0);

  const handleSubmit = () => {
    const payload = questions.map((q) => ({
      question_id: q.id,
      answer: answers[q.id],
    }));
    onSubmit(payload);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-3 rounded-xl bg-[#eff6ff] px-4 py-3">
        <HelpCircle size={18} className="mt-0.5 shrink-0 text-[#1d4ed8]" />
        <p className="text-[13px] text-[#1e40af]">
          {tx('clarifyingIntro')}
        </p>
      </div>

      <div className="flex flex-col gap-4">
        {questions.map((q, idx) => (
          <div key={q.id} className="flex flex-col gap-1.5">
            <label className="text-[12px] font-semibold text-[#3b4a54]">
              {idx + 1}. {q.question}
            </label>

            {q.type === 'text' && (
              <input
                type="text"
                value={answers[q.id] ?? ''}
                onChange={(e) => setAnswer(q.id, e.target.value)}
                placeholder={tx('answerPlaceholder')}
                className="w-full rounded-lg border border-[#e9edef] bg-white px-3 py-2 text-[13px] text-[#111b21] outline-none transition-colors focus:border-[#93c5fd] focus:ring-2 focus:ring-[#dbeafe] placeholder:text-[#94a3b8]"
              />
            )}

            {q.type === 'select' && (() => {
              const options = q.options ?? [];
              const currentValue = answers[q.id] ?? '';
              const isPredefined = options.includes(currentValue);
              return (
                <div className="flex flex-col gap-2">
                  <div className="relative">
                    <select
                      value={currentValue === '' ? '' : (isPredefined ? currentValue : '__other__')}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '__other__') {
                          setAnswer(q.id, ' '); // Activate "other" write-in
                        } else {
                          setAnswer(q.id, val);
                        }
                      }}
                      className="w-full appearance-none rounded-lg border border-[#e9edef] bg-white px-3 py-2 pr-8 text-[13px] text-[#111b21] outline-none transition-colors focus:border-[#93c5fd] focus:ring-2 focus:ring-[#dbeafe]"
                    >
                      <option value="" disabled>{tx('selectOption')}</option>
                      {options.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                      <option value="__other__">{tx('otherSpecify')}</option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-[#667781]">
                      <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                        <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/>
                      </svg>
                    </div>
                  </div>

                  {(currentValue === ' ' || !isPredefined) && currentValue !== '' && (
                    <input
                      type="text"
                      value={currentValue.trim()}
                      onChange={(e) => setAnswer(q.id, e.target.value)}
                      placeholder={tx('customAnswerPlaceholder')}
                      className="w-full rounded-lg border border-[#e9edef] bg-white px-3 py-2 text-[13px] text-[#111b21] outline-none transition-colors focus:border-[#93c5fd] focus:ring-2 focus:ring-[#dbeafe] placeholder:text-[#94a3b8]"
                      autoFocus
                    />
                  )}
                </div>
              );
            })()}

            {q.type === 'multi_select' && (
              <div className="flex flex-wrap gap-2">
                {(q.options ?? []).map((opt) => {
                  const selected = (answers[q.id] ?? '').split(',').filter(Boolean).includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        const current = (answers[q.id] ?? '').split(',').filter(Boolean);
                        const updated = selected
                          ? current.filter((v) => v !== opt)
                          : [...current, opt];
                        setAnswer(q.id, updated.join(','));
                      }}
                      className={`rounded-full border px-3 py-1 text-[12px] font-medium transition-all
                        ${selected
                          ? 'border-[#1d4ed8] bg-[#dbeafe] text-[#1d4ed8]'
                          : 'border-[#e9edef] bg-white text-[#667781] hover:border-[#93c5fd]'
                        }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={handleSubmit}
        disabled={!allAnswered}
        className={`flex items-center justify-center rounded-lg px-6 py-3 text-[13px] font-semibold transition-all duration-150
          ${allAnswered
            ? 'bg-gradient-to-r from-[#7C5CFC] to-[#1d4ed8] text-white shadow-[0_4px_12px_rgba(124,92,252,0.35)] hover:shadow-[0_6px_20px_rgba(124,92,252,0.45)] active:scale-[0.98]'
            : 'cursor-not-allowed bg-[#e9edef] text-[#94a3b8]'
          }`}
      >
        {tx('submitAnswers')}
      </button>
    </div>
  );
};

export default ClarifyingQuestionsPanel;
