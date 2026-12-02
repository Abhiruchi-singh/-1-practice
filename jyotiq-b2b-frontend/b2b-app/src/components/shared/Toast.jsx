import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { CheckCircle2, XCircle, AlertCircle, Info, X } from 'lucide-react';

// ─── Toast Context ────────────────────────────────────────────────────────────
export const ToastContext = React.createContext(null);

const ICONS = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertCircle,
  info: Info,
};

const COLORS = {
  success: {
    bar:  'bg-blue-600',
    icon: 'text-blue-600',
    bg:   'bg-white',
    text: 'text-slate-800',
  },
  error: {
    bar:  'bg-red-500',
    icon: 'text-red-500',
    bg:   'bg-white',
    text: 'text-slate-800',
  },
  warning: {
    bar:  'bg-amber-500',
    icon: 'text-amber-500',
    bg:   'bg-white',
    text: 'text-slate-800',
  },
  info: {
    bar:  'bg-blue-500',
    icon: 'text-blue-500',
    bg:   'bg-white',
    text: 'text-slate-800',
  },
};

// ─── Single Toast Item ────────────────────────────────────────────────────────
const ToastItem = ({ id, type = 'info', message, onDismiss, duration = 3500 }) => {
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const timerRef = useRef(null);

  const dismiss = useCallback(() => {
    setLeaving(true);
    setTimeout(() => onDismiss(id), 300);
  }, [id, onDismiss]);

  useEffect(() => {
    // Slide-in
    requestAnimationFrame(() => setVisible(true));
    timerRef.current = setTimeout(dismiss, duration);
    return () => clearTimeout(timerRef.current);
  }, [dismiss, duration]);

  const colors = COLORS[type] || COLORS.info;
  const Icon = ICONS[type] || Info;

  return (
    <div
      style={{ transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)' }}
      className={`flex items-start gap-3 w-[340px] ${colors.bg} rounded-2xl shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden relative
        ${visible && !leaving ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'}
      `}
    >
      {/* Accent bar */}
      <div className={`absolute left-0 top-0 bottom-0 w-[4px] ${colors.bar} rounded-l-2xl`} />

      {/* Icon */}
      <div className={`pl-5 pt-4 ${colors.icon} shrink-0`}>
        <Icon size={18} />
      </div>

      {/* Message */}
      <div className={`flex-1 py-4 pr-2 text-sm font-medium leading-snug ${colors.text}`}>
        {message}
      </div>

      {/* Dismiss */}
      <button
        onClick={dismiss}
        className="p-3 pt-3.5 text-slate-300 hover:text-slate-500 transition-colors shrink-0"
      >
        <X size={14} />
      </button>
    </div>
  );
};

// ─── Toast Container + Provider ───────────────────────────────────────────────
export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const push = useCallback((message, type = 'info', duration = 3500) => {
    const id = ++idRef.current;
    setToasts(prev => [...prev, { id, message, type, duration }]);
  }, []);

  const dismiss = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const toast = useMemo(
    () => ({
      success: (msg, dur) => push(msg, 'success', dur),
      error: (msg, dur) => push(msg, 'error', dur),
      warning: (msg, dur) => push(msg, 'warning', dur),
      info: (msg, dur) => push(msg, 'info', dur),
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}

      {/* Portal-style fixed container */}
      <div className="fixed top-6 right-6 z-[9999] flex flex-col gap-3 items-end pointer-events-none">
        {toasts.map(t => (
          <div key={t.id} className="pointer-events-auto">
            <ToastItem {...t} onDismiss={dismiss} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

// ─── Hook ─────────────────────────────────────────────────────────────────────
export const useToast = () => {
  const ctx = React.useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
};
