import React from 'react';
import { Check } from 'lucide-react';
import EmailCampaignTourHelpButton from '../../../tour/EmailCampaignTourHelpButton.jsx';
import { emailCampaignHelpStep } from '../../../tour/emailCampaignTour.js';

/**
 * Horizontal stepper — matches WhatsApp CreateCampaign stepper layout.
 * @param {{ steps: { id: number, title: string, icon: import('react').ComponentType }[], currentStep: number, onStepClick: (id: number) => void, setCurrentStep?: React.Dispatch<React.SetStateAction<number>>, isStepDone?: (id: number) => boolean }} props
 */
export default function EmailCampaignStepper({ steps, currentStep, onStepClick, setCurrentStep, isStepDone }) {
  return (
    <div
      className="flex min-h-[72px] shrink-0 items-center gap-3 border-b border-[#e9edef] bg-white px-4 py-2.5"
      data-tour="ec-stepper"
    >
      <div className="flex min-w-0 flex-1 items-start">
        {steps.map((step, idx) => {
          const done = (isStepDone ? isStepDone(step.id) : true) && currentStep > step.id;
          const active = currentStep === step.id;
          const Icon = step.icon;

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
                  onClick={() => onStepClick(step.id)}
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
                    {done ? <Check size={14} strokeWidth={3} /> : <Icon size={12} />}
                  </div>
                </button>
                <div
                  className={`h-0.5 flex-1 rounded transition-colors ${
                    idx === steps.length - 1
                      ? 'bg-transparent'
                      : done
                        ? 'bg-[#22c55e]'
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
                  className={`mt-0.5 hidden whitespace-nowrap text-[9px] font-semibold leading-none sm:block ${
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
      {setCurrentStep ? (
        <EmailCampaignTourHelpButton
          stepKey={emailCampaignHelpStep.STEPPER}
          setCurrentStep={setCurrentStep}
          className="shrink-0"
        />
      ) : null}
    </div>
  );
}
