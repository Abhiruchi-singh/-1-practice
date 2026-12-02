import React from 'react';
import { ImageIcon, Wand2, Sparkles } from 'lucide-react';
import { useDesignStudioT } from '../designStudioI18n';

const ScenarioTabs = ({ activeScenario, onChange }) => {
  const tx = useDesignStudioT();

  const scenarios = [
    {
      id: 'prompt',
      number: '1',
      label: tx('scenarioPromptLabel'),
      description: tx('scenarioPromptDesc'),
      Icon: Wand2,
    },
    {
      id: 'image_prompt',
      number: '2',
      label: tx('scenarioImageLabel'),
      description: tx('scenarioImageDesc'),
      Icon: ImageIcon,
    },
    {
      id: 'draft',
      number: '3',
      label: tx('scenarioDraftLabel'),
      description: tx('scenarioDraftDesc'),
      Icon: Sparkles,
    },
  ];

  return (
    <div className="flex items-stretch gap-3">
      {scenarios.map(({ id, number, label, description, Icon }) => {
        const isActive = activeScenario === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            className={`
              flex flex-1 items-center gap-3 rounded-xl border px-4 py-3
              text-left transition-all duration-150
              ${isActive
                ? 'border-[#1d4ed8] bg-[#eff6ff] shadow-[0_0_0_1px_#bfdbfe]'
                : 'border-[#e9edef] bg-white hover:border-[#93c5fd] hover:shadow-[0_2px_8px_rgba(29,78,216,0.08)]'
              }
            `}
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg
                ${isActive ? 'bg-[#dbeafe] text-[#1d4ed8]' : 'bg-[#f0f2f5] text-[#667781]'}`}
            >
              <Icon size={16} strokeWidth={2} />
            </span>
            <span className="min-w-0">
              <span className={`block truncate text-[13px] font-semibold leading-tight
                ${isActive ? 'text-[#1d4ed8]' : 'text-[#111b21]'}`}>
                <span className={`inline-flex items-center justify-center text-[10px] font-bold h-4 w-4 rounded-full mr-1.5 align-middle
                  ${isActive ? 'bg-[#1d4ed8] text-white' : 'bg-[#e9edef] text-[#667781]'}`}>
                  {number}
                </span>
                <span className="align-middle">{label}</span>
              </span>
              <span className="block truncate text-[11px] text-[#667781] mt-0.5">{description}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default ScenarioTabs;
