import React from 'react';
import { Check } from 'lucide-react';

export default function SmsCampaignStepper({ steps, currentStep, onStepClick }) {
  return (
    <div className="flex min-h-[72px] shrink-0 items-center border-b border-[#e9edef] bg-white px-4 py-2.5">
      <div className="flex min-w-0 flex-1 items-start">
        {steps.map((step, idx) => {
          const done = currentStep > step.id;
          const active = currentStep === step.id;
          const Icon = step.icon;

          return (
            <div key={step.id} className="flex flex-1 flex-col items-center">
              <div className="flex w-full items-center">
                <div
                  className={`h-0.5 flex-1 rounded transition-colors ${
                    idx === 0 ? 'bg-transparent' : currentStep >= step.id ? 'bg-[#1d4ed8]' : 'bg-[#e9edef]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => onStepClick(step.id)}
                  className="group flex shrink-0 items-center justify-center"
                  title={step.title}
                >
                  <div
                    className={`flex h-7 w-7 items-center justify-center rounded-full border-2 text-[10px] font-bold transition-all ${
                      done
                        ? 'border-[#1d4ed8] bg-[#dbeafe] text-[#1e40af]'
                        : active
                          ? 'scale-110 border-[#1d4ed8] bg-[#1d4ed8] text-white shadow-sm shadow-[#1d4ed8]/30'
                          : 'border-[#e9edef] bg-white text-[#aebac1]'
                    }`}
                  >
                    {done ? <Check size={14} strokeWidth={3} /> : <Icon size={12} />}
                  </div>
                </button>
                <div
                  className={`h-0.5 flex-1 rounded transition-colors ${
                    idx === steps.length - 1
                      ? 'bg-transparent'
                      : done
                        ? 'bg-[#1d4ed8]'
                        : 'bg-[#e9edef]'
                  }`}
                />
              </div>
              <button
                type="button"
                onClick={() => onStepClick(step.id)}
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
                  className={`mt-0.5 hidden max-w-[72px] truncate whitespace-nowrap text-[9px] font-semibold leading-none sm:block ${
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
  );
}
