import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { getAddonPaymentCelebration } from '../constants/addonPaymentCelebration.js';
import PaymentSuccessCelebrationModal from '../components/shared/PaymentSuccessCelebrationModal.jsx';

const AUTO_DISMISS_MS = 5000;

const AddonPaymentSuccessContext = createContext(null);

export function AddonPaymentSuccessProvider({ children }) {
  const [active, setActive] = useState(null);
  const timerRef = useRef(null);

  const dismissCelebration = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setActive(null);
  }, []);

  const showAddonPaymentSuccess = useCallback((featureKey) => {
    const config = getAddonPaymentCelebration(featureKey);
    if (!config) return;

    if (timerRef.current) clearTimeout(timerRef.current);
    setActive({ featureKey, ...config, startedAt: Date.now() });

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      setActive(null);
    }, AUTO_DISMISS_MS);
  }, []);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  return (
    <AddonPaymentSuccessContext.Provider
      value={{
        showAddonPaymentSuccess,
        showModulePaymentSuccess: showAddonPaymentSuccess,
        dismissCelebration,
      }}
    >
      {children}
      <PaymentSuccessCelebrationModal
        open={Boolean(active)}
        config={active}
        durationMs={AUTO_DISMISS_MS}
        onClose={dismissCelebration}
      />
    </AddonPaymentSuccessContext.Provider>
  );
}

export function useAddonPaymentSuccess() {
  const ctx = useContext(AddonPaymentSuccessContext);
  if (!ctx) {
    throw new Error('useAddonPaymentSuccess must be used inside AddonPaymentSuccessProvider');
  }
  return ctx;
}

export function useAddonPaymentSuccessOptional() {
  return useContext(AddonPaymentSuccessContext);
}
