import React from 'react';
import { CAPACITY_UPGRADE_STEP_ORDER } from '../../constants/capacityUpgradeSteps.js';

const STEP_LABEL_KEYS = {
  plan: 'stepPlan',
  quota: 'stepQuota',
  overage: 'stepOverage',
};

const CapacityUpgradeStepIndicator = ({ activeStep, tx }) => {
  const activeIndex = CAPACITY_UPGRADE_STEP_ORDER.indexOf(activeStep);

  return (
    <div className="flex items-center gap-1 sm:gap-2" role="list" aria-label={tx('stepsAria')}>
      {CAPACITY_UPGRADE_STEP_ORDER.map((stepId, index) => {
        const isActive = index === activeIndex;
        const isDone = index < activeIndex;
        return (
          <React.Fragment key={stepId}>
            {index > 0 && (
              <div
                className={`h-px w-4 sm:w-8 shrink-0 ${
                  isDone ? 'bg-[#1d4ed8]' : 'bg-[#e9edef]'
                }`}
                aria-hidden
              />
            )}
            <div
              role="listitem"
              className={`flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide ${
                isActive
                  ? 'bg-[#1d4ed8] text-white'
                  : isDone
                    ? 'bg-[#dbeafe] text-[#1d4ed8]'
                    : 'bg-[#f0f2f5] text-[#8696a0]'
              }`}
            >
              <span
                className={`flex h-4 w-4 items-center justify-center rounded-full text-[9px] ${
                  isActive ? 'bg-white/20' : isDone ? 'bg-[#1d4ed8] text-white' : 'bg-white'
                }`}
              >
                {isDone ? '✓' : index + 1}
              </span>
              <span className="hidden sm:inline">{tx(STEP_LABEL_KEYS[stepId])}</span>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};

export default CapacityUpgradeStepIndicator;
