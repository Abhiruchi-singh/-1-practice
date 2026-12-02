import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { useDesignStudioT } from '../designStudioI18n';

const GenerationStatusView = ({ status }) => {
  const tx = useDesignStudioT();
  const [stepIndex, setStepIndex] = useState(0);

  const steps = [
    tx('stepExtracting'),
    tx('stepBuilding'),
    tx('stepGenerating'),
    tx('stepCreating'),
    tx('stepComposing'),
  ];

  useEffect(() => {
    setStepIndex(0);
    const timer = setInterval(() => {
      setStepIndex((i) => (i + 1) % 5);
    }, 3000);
    return () => clearInterval(timer);
  }, [status]);

  return (
    <div className="flex flex-col items-center justify-center gap-6 py-12 text-center">
      {/* Animated spinner */}
      <div className="relative flex h-20 w-20 items-center justify-center">
        <div className="absolute inset-0 animate-spin rounded-full bg-gradient-to-tr from-[#7C5CFC] via-[#1d4ed8] to-transparent opacity-30" />
        <div className="absolute inset-2 rounded-full bg-white" />
        <div className="absolute inset-0 animate-[spin_3s_linear_infinite_reverse] rounded-full bg-gradient-to-bl from-[#7C5CFC]/40 to-transparent" />
        <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#7C5CFC] to-[#1d4ed8] shadow-[0_4px_16px_rgba(124,92,252,0.4)]">
          <Sparkles size={18} className="text-white" />
        </span>
      </div>

      {/* Step text */}
      <div className="h-6 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.p
            key={stepIndex}
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -10, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="text-[14px] font-medium text-[#3b4a54]"
          >
            {steps[stepIndex]}
          </motion.p>
        </AnimatePresence>
      </div>

      <p className="text-[12px] text-[#8696a0]">{tx('generatingHint')}</p>

      {/* Skeleton preview cards */}
      <div className="w-full max-w-md space-y-3">
        {[80, 60, 40].map((w, i) => (
          <div
            key={i}
            className="h-4 animate-pulse rounded-full bg-[#e9edef]"
            style={{ width: `${w}%`, margin: '0 auto' }}
          />
        ))}
      </div>
    </div>
  );
};

export default GenerationStatusView;
