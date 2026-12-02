import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button, Card, Badge } from '../ui';
import FacebookIcon from './FacebookIcon.jsx';
import {
  buildMetaWhatsAppOnboardUrl,
  mapEmbeddedSignupResult,
  META_ONBOARD_POPUP_FEATURES,
  META_ONBOARD_POPUP_NAME,
  parseWhatsAppEmbeddedSignupMessage,
} from '../../utils/metaEmbeddedSignupUrl.js';

const MetaEmbeddedSignup = ({ mt, onComplete, disabled = false }) => {
  const [launching, setLaunching] = useState(false);
  const [sessionState, setSessionState] = useState('idle');
  const [sessionMessage, setSessionMessage] = useState('');
  const popupRef = useRef(null);
  const popupTimerRef = useRef(null);
  const handlerRef = useRef(null);

  const clearPopupTimer = () => {
    if (popupTimerRef.current) {
      window.clearInterval(popupTimerRef.current);
      popupTimerRef.current = null;
    }
  };

  const handleSignupMessage = useCallback(
    (event) => {
      if (!event.origin?.includes('facebook.com')) return;

      let raw;
      try {
        raw = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
      } catch {
        return;
      }

      const parsed = parseWhatsAppEmbeddedSignupMessage(raw);
      if (!parsed) return;

      const { event: eventName, data: info } = parsed;

      if (eventName === 'FINISH' || eventName === 'FINISH_ONLY_WABA') {
        clearPopupTimer();
        popupRef.current?.close();
        popupRef.current = null;
        setLaunching(false);
        setSessionState('success');
        setSessionMessage(mt('embeddedSuccess', 'WhatsApp connected successfully via Meta.'));
        onComplete?.(mapEmbeddedSignupResult(info));
      } else if (eventName === 'CANCEL') {
        clearPopupTimer();
        popupRef.current?.close();
        popupRef.current = null;
        setLaunching(false);
        setSessionState('cancelled');
        setSessionMessage(mt('embeddedCancelled', 'Signup window closed. You can try again anytime.'));
      } else if (eventName === 'ERROR') {
        clearPopupTimer();
        setLaunching(false);
        setSessionState('error');
        setSessionMessage(
          info?.error_message || mt('embeddedError', 'Something went wrong. Please try again.'),
        );
      }
    },
    [mt, onComplete],
  );

  useEffect(() => {
    handlerRef.current = handleSignupMessage;
  }, [handleSignupMessage]);

  useEffect(() => {
    const listener = (event) => handlerRef.current?.(event);
    window.addEventListener('message', listener);
    return () => {
      window.removeEventListener('message', listener);
      clearPopupTimer();
      popupRef.current?.close();
    };
  }, []);

  const watchPopupClosed = () => {
    clearPopupTimer();
    popupTimerRef.current = window.setInterval(() => {
      if (!popupRef.current || popupRef.current.closed) {
        clearPopupTimer();
        popupRef.current = null;
        setLaunching(false);
        setSessionState((prev) => {
          if (prev === 'active') {
            setSessionMessage(mt('embeddedCancelled', 'Signup window closed. You can try again anytime.'));
            return 'cancelled';
          }
          return prev;
        });
      }
    }, 500);
  };

  const launchEmbeddedSignup = () => {
    setLaunching(true);
    setSessionState('active');
    setSessionMessage('');

    const popup = window.open(
      buildMetaWhatsAppOnboardUrl(),
      META_ONBOARD_POPUP_NAME,
      META_ONBOARD_POPUP_FEATURES,
    );

    if (!popup) {
      setLaunching(false);
      setSessionState('error');
      setSessionMessage(
        mt('embeddedPopupBlocked', 'Pop-up blocked. Allow pop-ups for this site and try again.'),
      );
      return;
    }

    popupRef.current = popup;
    popup.focus();
    watchPopupClosed();
    setSessionMessage(
      mt('embeddedWindowOpened', 'Meta signup opened — complete the steps in that window.'),
    );
  };

  return (
    <div className="space-y-2.5">
      <Card padding="md" className="border-[#bfdbfe] bg-white shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <button
            type="button"
            onClick={launchEmbeddedSignup}
            disabled={disabled || launching}
            className="inline-flex items-center justify-center gap-2.5 h-11 px-6 rounded-full text-[13px] font-semibold text-white disabled:opacity-50 shadow-md hover:brightness-95 active:scale-[0.98] transition-all w-full sm:w-auto"
            style={{ backgroundColor: '#1877F2' }}
          >
            {launching ? <Loader2 size={16} className="animate-spin" /> : <FacebookIcon size={18} colored />}
            {launching ? mt('embeddedOpening', 'Opening Meta…') : mt('embeddedCta', 'Start Meta Signup')}
          </button>
          <p className="text-[11px] text-[#667781] leading-relaxed flex-1">
            {mt(
              'embeddedActionHint',
              'A secure Meta window will open. Log in with Facebook and follow the steps to connect WhatsApp.',
            )}
          </p>
        </div>

        {sessionMessage && (
          <div
            className={`mt-3 rounded-lg px-3 py-2 text-[11px] font-medium ${
              sessionState === 'success'
                ? 'bg-[#ecfdf5] text-[#047857] border border-[#a7f3d0]'
                : sessionState === 'error'
                  ? 'bg-[#fff5f5] text-[#e53935] border border-[#f9dddb]'
                  : 'bg-[#f8fafc] text-[#667781] border border-[#e9edef]'
            }`}
          >
            {sessionMessage}
          </div>
        )}

        {sessionState === 'success' && (
          <Badge variant="success" size="sm" dot className="mt-2">
            {mt('embeddedConnected', 'Connected')}
          </Badge>
        )}
      </Card>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-1">
        <p className="text-[10px] text-[#8696a0]">
          {mt('embeddedHelp', 'Need help? Switch to Manual Onboarding — our executive team will set up everything.')}
        </p>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 text-[11px] shrink-0 self-start sm:self-auto"
          onClick={() => onComplete?.({ switchToAssisted: true })}
        >
          {mt('switchToAssisted', 'Switch to Manual')}
        </Button>
      </div>
    </div>
  );
};

export default MetaEmbeddedSignup;
