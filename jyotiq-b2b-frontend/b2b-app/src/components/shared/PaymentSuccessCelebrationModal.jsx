import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, PartyPopper, Sparkles, X } from 'lucide-react';

const THEMES = {
  catalog: {
    bar: 'from-blue-500 via-blue-400 to-sky-400',
    glow: 'bg-blue-400/30',
    icon: 'bg-blue-50 text-blue-600 ring-blue-100',
    badge: 'bg-blue-100 text-blue-700',
    progress: 'bg-blue-500',
    confetti: ['#3b82f6', '#60a5fa', '#93c5fd', '#1d4ed8', '#fbbf24'],
  },
  email: {
    bar: 'from-violet-500 via-purple-400 to-fuchsia-400',
    glow: 'bg-violet-400/30',
    icon: 'bg-violet-50 text-violet-600 ring-violet-100',
    badge: 'bg-violet-100 text-violet-700',
    progress: 'bg-violet-500',
    confetti: ['#8b5cf6', '#a78bfa', '#c4b5fd', '#7c3aed', '#fbbf24'],
  },
  analytics: {
    bar: 'from-teal-500 via-emerald-400 to-cyan-400',
    glow: 'bg-teal-400/30',
    icon: 'bg-teal-50 text-teal-600 ring-teal-100',
    badge: 'bg-teal-100 text-teal-700',
    progress: 'bg-teal-500',
    confetti: ['#14b8a6', '#2dd4bf', '#5eead4', '#0f766e', '#fbbf24'],
  },
  footer: {
    bar: 'from-blue-500 via-blue-400 to-sky-400',
    glow: 'bg-blue-400/30',
    icon: 'bg-blue-50 text-blue-600 ring-blue-100',
    badge: 'bg-blue-100 text-blue-700',
    progress: 'bg-blue-500',
    confetti: ['#3b82f6', '#60a5fa', '#93c5fd', '#1d4ed8', '#fbbf24'],
  },
  watermark: {
    bar: 'from-amber-500 via-orange-400 to-yellow-400',
    glow: 'bg-amber-400/30',
    icon: 'bg-amber-50 text-amber-600 ring-amber-100',
    badge: 'bg-amber-100 text-amber-800',
    progress: 'bg-amber-500',
    confetti: ['#f59e0b', '#fbbf24', '#fcd34d', '#d97706', '#3b82f6'],
  },
  language: {
    bar: 'from-blue-500 via-indigo-400 to-violet-400',
    glow: 'bg-indigo-400/30',
    icon: 'bg-blue-50 text-blue-600 ring-blue-100',
    badge: 'bg-blue-100 text-blue-700',
    progress: 'bg-blue-500',
    confetti: ['#3b82f6', '#6366f1', '#8b5cf6', '#1d4ed8', '#fbbf24'],
  },
  sms: {
    bar: 'from-blue-500 via-blue-400 to-sky-400',
    glow: 'bg-blue-400/30',
    icon: 'bg-blue-50 text-blue-600 ring-blue-100',
    badge: 'bg-blue-100 text-blue-700',
    progress: 'bg-blue-500',
    confetti: ['#3b82f6', '#60a5fa', '#93c5fd', '#1d4ed8', '#fbbf24'],
  },
};

const CONFETTI_PIECES = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: `${(i * 17 + 7) % 100}%`,
  delay: (i % 7) * 0.08,
  duration: 2.2 + (i % 5) * 0.3,
  size: 6 + (i % 4) * 2,
  rotate: (i * 47) % 360,
}));

const PaymentSuccessCelebrationModal = ({ open, config, durationMs = 5000, onClose }) => {
  const [progress, setProgress] = useState(100);
  const styles = THEMES[config?.theme] ?? THEMES.catalog;
  const Icon = config?.icon;

  useEffect(() => {
    if (!open || !config?.startedAt) {
      setProgress(100);
      return undefined;
    }

    const startedAt = config.startedAt;
    const tick = () => {
      const elapsed = Date.now() - startedAt;
      const remaining = Math.max(0, 100 - (elapsed / durationMs) * 100);
      setProgress(remaining);
    };

    tick();
    const id = window.setInterval(tick, 50);
    return () => window.clearInterval(id);
  }, [open, config?.startedAt, durationMs]);

  return (
    <AnimatePresence>
      {open && config ? (
        <motion.div
          className="fixed inset-0 z-[1100] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.button
            type="button"
            aria-label="Close"
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />

          {/* Confetti */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {CONFETTI_PIECES.map((piece) => (
              <motion.span
                key={piece.id}
                className="absolute top-0 rounded-sm opacity-90"
                style={{
                  left: piece.left,
                  width: piece.size,
                  height: piece.size * 1.4,
                  backgroundColor: styles.confetti[piece.id % styles.confetti.length],
                  rotate: piece.rotate,
                }}
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: '105vh', opacity: [0, 1, 1, 0], rotate: piece.rotate + 720 }}
                transition={{
                  duration: piece.duration,
                  delay: piece.delay,
                  ease: 'easeIn',
                  repeat: Infinity,
                }}
              />
            ))}
          </div>

          <motion.div
            role="dialog"
            aria-modal="true"
            className="relative z-10 w-full max-w-[400px] overflow-hidden rounded-3xl bg-white shadow-2xl shadow-slate-900/25 ring-1 ring-white/20"
            initial={{ scale: 0.88, opacity: 0, y: 24 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 16 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
          >
            <div className={`h-1.5 bg-gradient-to-r ${styles.bar}`} />

            <button
              type="button"
              onClick={onClose}
              className="absolute top-3.5 right-3.5 z-10 w-8 h-8 rounded-full bg-white/90 border border-slate-200/80 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X size={15} strokeWidth={2.5} />
            </button>

            <div className="relative px-7 pt-8 pb-6 text-center">
              <div
                className={`pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 w-40 h-40 rounded-full blur-3xl ${styles.glow}`}
              />

              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 18, delay: 0.1 }}
                className="relative mx-auto mb-5"
              >
                <div className="relative w-[76px] h-[76px] mx-auto">
                  <motion.div
                    className={`absolute inset-0 rounded-full ring-4 ${styles.icon}`}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.15 }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <motion.div
                      initial={{ scale: 0, rotate: -20 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 20, delay: 0.25 }}
                      className="w-11 h-11 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/40"
                    >
                      <Check size={24} strokeWidth={3} />
                    </motion.div>
                  </div>
                  {Icon ? (
                    <motion.div
                      initial={{ scale: 0, y: 8 }}
                      animate={{ scale: 1, y: 0 }}
                      transition={{ delay: 0.35, type: 'spring' }}
                      className={`absolute -bottom-1 -right-1 w-9 h-9 rounded-xl ring-2 ring-white flex items-center justify-center shadow-md ${styles.icon}`}
                    >
                      <Icon size={18} strokeWidth={2} />
                    </motion.div>
                  ) : null}
                </div>
              </motion.div>

              <motion.span
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest ${styles.badge}`}
              >
                <PartyPopper size={11} strokeWidth={2.3} />
                Payment successful
              </motion.span>

              <motion.h2
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.38 }}
                className="mt-3 text-[22px] font-bold text-slate-900 tracking-tight leading-snug"
              >
                {config.title}
              </motion.h2>

              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.45 }}
                className="mt-2 text-[13px] text-slate-500 leading-relaxed px-2"
              >
                {config.subtitle}
              </motion.p>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.55 }}
                className="mt-5 flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-400"
              >
                <Sparkles size={12} className="text-amber-400" />
                Enjoy your new module — you&apos;re all set!
                <Sparkles size={12} className="text-amber-400" />
              </motion.div>
            </div>

            <div className="h-1 bg-slate-100">
              <motion.div
                className={`h-full ${styles.progress}`}
                style={{ width: `${progress}%` }}
                transition={{ duration: 0.05 }}
              />
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};

export default PaymentSuccessCelebrationModal;
