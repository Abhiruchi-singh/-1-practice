import React, {
  createContext,
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react';
import FeedbackPopupModal from './FeedbackPopupModal';
import { TYPE_CONFIG } from './feedbackPopupConfig';
import { normalizeAutoCloseMs, withAutoCloseMs } from './feedbackPopupUtils';

export const FeedbackPopupContext = createContext(null);

const nextId = (ref) => {
  ref.current += 1;
  return ref.current;
};

const normalizeAutoClose = normalizeAutoCloseMs;

/**
 * Global feedback popup provider.
 *
 * Toast-compatible shortcuts (stay open until Got it / backdrop / Escape):
 *   popup.success(msg)
 *   popup.error(msg)
 *   popup.warning(msg)
 *   popup.info(msg)
 *
 * Extended:
 *   popup.show({ type, title, message, details, autoClose, ... })
 *   popup.confirm({ message, onConfirm, ... }) => Promise<boolean>
 *   popup.loading(message) => { dismiss, update }
 *   popup.dismiss(id?)
 *   popup.dismissAll()
 */
export const FeedbackPopupProvider = ({ children }) => {
  const idRef = useRef(0);
  const queueRef = useRef([]);
  const timerRef = useRef(null);
  const activeRef = useRef(null);

  const [active, setActive] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const finalizeItem = useCallback((item, result) => {
    item?.onClose?.(result);
    if (item?.type === 'confirm' && typeof item.resolve === 'function') {
      item.resolve(Boolean(result));
    }
  }, []);

  const showNext = useCallback(() => {
    clearTimer();
    const next = withAutoCloseMs(queueRef.current.shift() ?? null);
    activeRef.current = next;
    setActive(next);
    setIsSubmitting(false);

    if (!next) return;

    const autoClose = normalizeAutoClose(next.type, next.autoClose);
    if (autoClose) {
      const scheduledId = next.id;
      timerRef.current = setTimeout(() => {
        if (activeRef.current?.id !== scheduledId) return;
        finalizeItem(next, next.type === 'confirm' ? false : undefined);
        activeRef.current = null;
        showNext();
      }, autoClose);
    }
  }, [clearTimer, finalizeItem]);

  const enqueue = useCallback((item) => {
    queueRef.current.push(item);
    if (!activeRef.current) showNext();
    return item.id;
  }, [showNext]);

  const dismiss = useCallback((id) => {
    const current = activeRef.current;
    if (!current) return;

    if (id != null && current.id !== id) {
      queueRef.current = queueRef.current.filter((entry) => entry.id !== id);
      return;
    }

    clearTimer();
    finalizeItem(current, current.type === 'confirm' ? false : undefined);
    showNext();
  }, [clearTimer, finalizeItem, showNext]);

  const dismissAll = useCallback(() => {
    clearTimer();
    const current = activeRef.current;
    if (current) finalizeItem(current, current.type === 'confirm' ? false : undefined);
    queueRef.current.forEach((item) => {
      if (item.type === 'confirm' && typeof item.resolve === 'function') item.resolve(false);
      item.onClose?.(false);
    });
    queueRef.current = [];
    activeRef.current = null;
    setActive(null);
    setIsSubmitting(false);
  }, [clearTimer, finalizeItem]);

  const show = useCallback((options = {}) => {
    const type = options.type || 'info';
    const id = nextId(idRef);
    const item = {
      id,
      type,
      title: options.title,
      subtitle: options.subtitle,
      message: options.message,
      details: options.details,
      autoClose: options.autoClose,
      persistent: options.persistent,
      closeOnBackdrop: options.closeOnBackdrop,
      showClose: options.showClose,
      primaryAction: options.primaryAction,
      secondaryAction: options.secondaryAction,
      confirmVariant: options.confirmVariant,
      confirmLabel: options.confirmLabel,
      cancelLabel: options.cancelLabel,
      onClose: options.onClose,
      onConfirm: options.onConfirm,
      onCancel: options.onCancel,
      resolve: options.resolve,
    };
    enqueue(item);
    return id;
  }, [enqueue]);

  const pushSimple = useCallback((type, message) => {
    if (message == null || message === '') return null;
    return show({
      type,
      message: String(message),
      autoClose: false,
    });
  }, [show]);

  const confirm = useCallback((options = {}) => {
    return new Promise((resolve) => {
      const id = nextId(idRef);
      enqueue({
        id,
        type: 'confirm',
        title: options.title,
        subtitle: options.subtitle,
        message: options.message,
        details: options.details,
        confirmVariant: options.confirmVariant || 'primary',
        confirmLabel: options.confirmLabel,
        cancelLabel: options.cancelLabel,
        persistent: options.persistent,
        closeOnBackdrop: options.closeOnBackdrop ?? false,
        onConfirm: options.onConfirm,
        onCancel: options.onCancel,
        onClose: options.onClose,
        resolve,
      });
    });
  }, [enqueue]);

  const loading = useCallback((message, options = {}) => {
    const id = show({
      type: 'loading',
      title: options.title,
      message: message ?? 'Please wait…',
      autoClose: false,
      persistent: true,
      showClose: false,
      ...options,
    });

    return {
      id,
      dismiss: () => dismiss(id),
      update: (patch = {}) => {
        const applyPatch = (entry) => {
          if (!entry || entry.id !== id) return entry;
          return {
            ...entry,
            ...patch,
            type: patch.type || entry.type,
          };
        };

        if (activeRef.current?.id === id) {
          const updated = withAutoCloseMs(applyPatch(activeRef.current));
          activeRef.current = updated;
          setActive(updated);

          if (updated.type !== 'loading') {
            clearTimer();
            const autoClose = normalizeAutoClose(updated.type, updated.autoClose);
            if (autoClose) {
              const scheduledId = id;
              timerRef.current = setTimeout(() => {
                if (activeRef.current?.id !== scheduledId) return;
                finalizeItem(updated, updated.type === 'confirm' ? false : undefined);
                activeRef.current = null;
                showNext();
              }, autoClose);
            }
          }
        }

        queueRef.current = queueRef.current.map(applyPatch);
      },
    };
  }, [clearTimer, dismiss, finalizeItem, show, showNext]);

  const popup = useMemo(() => ({
    show,
    success: (message) => pushSimple('success', message),
    error: (message) => pushSimple('error', message),
    warning: (message) => pushSimple('warning', message),
    info: (message) => pushSimple('info', message),
    confirm,
    loading,
    dismiss,
    dismissAll,
  }), [confirm, dismiss, dismissAll, loading, pushSimple, show]);

  const handleClose = useCallback(() => {
    if (isSubmitting) return;
    const current = activeRef.current;
    current?.onCancel?.();
    dismiss();
  }, [dismiss, isSubmitting]);

  const handleSecondary = useCallback(() => {
    if (isSubmitting) return;
    const current = activeRef.current;
    current?.secondaryAction?.onClick?.();
    current?.onCancel?.();
    dismiss();
  }, [dismiss, isSubmitting]);

  const handlePrimary = useCallback(async () => {
    const current = activeRef.current;
    if (!current || isSubmitting) return;

    const run = current.primaryAction?.onClick ?? current.onConfirm;
    if (!run && current.type !== 'confirm') {
      dismiss();
      return;
    }

    try {
      setIsSubmitting(true);
      if (run) await run();
      clearTimer();
      finalizeItem(current, true);
      showNext();
    } catch {
      setIsSubmitting(false);
    }
  }, [clearTimer, dismiss, finalizeItem, isSubmitting, showNext]);

  return (
    <FeedbackPopupContext.Provider value={popup}>
      {children}
      <FeedbackPopupModal
        open={Boolean(active)}
        item={active}
        isSubmitting={isSubmitting}
        onClose={handleClose}
        onSecondary={handleSecondary}
        onPrimary={handlePrimary}
      />
    </FeedbackPopupContext.Provider>
  );
};

export default FeedbackPopupProvider;
