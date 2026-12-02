/**
 * Send Email page — Driver.js full tour + per-section highlight help.
 * Copy in i18n `emailSendTour.*`; targets use [data-tour="es-*"].
 */

import { useEffect, useRef } from 'react';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import './driverTheme.css';
import { getJyotiqDriverBaseConfig } from './driverBaseConfig.js';
import tourEn from '../i18n/translations/emailSendTour.en.js';
import tourHi from '../i18n/translations/emailSendTour.hi.js';
import tourPt from '../i18n/translations/emailSendTour.pt.js';
import tourEs from '../i18n/translations/emailSendTour.es.js';

const TOUR_COPY_BY_LANG = {
  en: tourEn,
  hi: tourHi,
  pt: tourPt,
  es: tourEs,
};

const STORAGE_STATE = 'jyotiq.tour.emailSend.v1.state';
/** Per-tab guard: autostart at most once per session (avoids repeat on refresh). */
const SESSION_AUTOSTART_KEY = 'jyotiq.tour.emailSend.v1.autostarted';

const SEL = {
  recipient: '[data-tour="es-recipient"]',
  template: '[data-tour="es-template"]',
  merge: '[data-tour="es-merge"]',
  send: '[data-tour="es-floating"]',
};

const TOUR_STEP_KEYS = ['recipient', 'template', 'merge', 'send'];

function getNested(obj, path) {
  return path.split('.').reduce((acc, k) => (acc == null ? undefined : acc[k]), obj);
}

/**
 * @param {((key: string, fallback?: string) => string) | undefined} t
 * @param {string} subPath
 * @param {string} [language]
 */
export function emailSendTourT(t, subPath, language = 'en') {
  const fullKey = `emailSendTour.${subPath}`;
  if (typeof t === 'function') {
    const r = t(fullKey);
    if (typeof r === 'string' && r !== fullKey) return r;
  }
  const pack = TOUR_COPY_BY_LANG[language] || tourEn;
  const v = getNested(pack, subPath);
  if (typeof v === 'string') return v;
  const fallback = getNested(tourEn, subPath);
  return typeof fallback === 'string' ? fallback : fullKey;
}

/** @type {import('driver.js').Driver | null} */
let activeDriver = null;

function persistTourState(reachedFinalHighlight) {
  try {
    localStorage.setItem(STORAGE_STATE, reachedFinalHighlight ? 'full' : 'closed');
  } catch {
    /* private mode */
  }
}

function destroyActiveDriver({ persistDismissed = false } = {}) {
  const d = activeDriver;
  const wasActive = typeof d?.isActive === 'function' && d.isActive();
  try {
    d?.destroy();
  } catch {
    /* noop */
  }
  activeDriver = null;
  if (persistDismissed && wasActive) {
    try {
      const s = localStorage.getItem(STORAGE_STATE);
      if (s !== 'full') persistTourState(false);
    } catch {
      /* noop */
    }
  }
}

export function destroyEmailSendTour() {
  destroyActiveDriver({ persistDismissed: true });
}

function scheduleDriverRefresh(d) {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      try {
        if (d?.isActive?.()) d.refresh();
      } catch {
        /* noop */
      }
    });
  });
}

function stepExists(key) {
  if (typeof document === 'undefined') return true;
  try {
    return Boolean(document.querySelector(SEL[key]));
  } catch {
    return false;
  }
}

/**
 * @param {((key: string, fallback?: string) => string) | undefined} t
 * @param {string} language
 */
/** Merge fields block is optional; fall back to template section when absent. */
function resolveStepSelector(key) {
  if (key === 'merge' && !stepExists('merge') && stepExists('template')) {
    return SEL.template;
  }
  return SEL[key];
}

function buildFullTourSteps(t, language) {
  return TOUR_STEP_KEYS.map((key) => ({
    element: resolveStepSelector(key),
    popover: {
      title: emailSendTourT(t, `steps.${key}.title`, language),
      description: emailSendTourT(t, `steps.${key}.description`, language),
      side: key === 'send' ? 'top' : 'bottom',
      align: 'center',
    },
    onHighlightStarted: (_el, _s, opts) => {
      scheduleDriverRefresh(opts?.driver);
    },
  }));
}

/**
 * @param {{ t?: (key: string, fb?: string) => string, language?: string }} opts
 */
export function startFullEmailSendTour({ t, language = 'en' } = {}) {
  destroyActiveDriver();

  const steps = buildFullTourSteps(t, language);
  if (!steps.length) return;

  let reachedFinalHighlight = false;
  const last = steps.length - 1;
  const lastUserHighlighted = steps[last].onHighlighted;
  steps[last].onHighlighted = (el, s, opts) => {
    reachedFinalHighlight = true;
    lastUserHighlighted?.(el, s, opts);
  };

  const d = driver({
    ...getJyotiqDriverBaseConfig({
      showProgress: true,
      progressText: emailSendTourT(t, 'progress', language),
      showButtons: ['next', 'previous', 'close'],
      nextBtnText: emailSendTourT(t, 'next', language),
      prevBtnText: emailSendTourT(t, 'back', language),
      doneBtnText: emailSendTourT(t, 'done', language),
    }),
    steps,
    onDestroyed: () => {
      activeDriver = null;
      persistTourState(reachedFinalHighlight);
    },
  });

  activeDriver = d;
  d.drive();
}

/**
 * @param {string} key
 * @param {{ t?: (k: string, fb?: string) => string, language?: string }} [opts]
 */
export function highlightEmailSendHelp(key, opts = {}) {
  if (!(key in SEL)) return;
  const targetSel = resolveStepSelector(key);
  if (typeof document !== 'undefined' && !document.querySelector(targetSel)) return;

  const { t, language = 'en' } = opts;
  destroyActiveDriver();

  const d = driver({
    ...getJyotiqDriverBaseConfig({
      showProgress: false,
      showButtons: ['close'],
      nextBtnText: emailSendTourT(t, 'next', language),
      prevBtnText: emailSendTourT(t, 'back', language),
      doneBtnText: emailSendTourT(t, 'done', language),
    }),
    steps: [],
    onDestroyed: () => {
      activeDriver = null;
    },
  });

  activeDriver = d;
  d.highlight({
    element: resolveStepSelector(key),
    popover: {
      title: emailSendTourT(t, `steps.${key}.title`, language),
      description: emailSendTourT(t, `steps.${key}.description`, language),
      side: key === 'send' ? 'top' : 'bottom',
      align: 'center',
      showButtons: ['close'],
    },
  });
}

function shouldSkipAutostartTour() {
  try {
    const s = localStorage.getItem(STORAGE_STATE);
    if (s === 'full' || s === 'closed') return true;
    if (sessionStorage.getItem(SESSION_AUTOSTART_KEY)) return true;
    return false;
  } catch {
    return true;
  }
}

/**
 * @param {(key: string, fallback?: string) => string} t
 * @param {string} language
 */
export function useEmailSendTourAutostart(t, language) {
  const tRef = useRef(t);
  const langRef = useRef(language);

  useEffect(() => {
    tRef.current = t;
    langRef.current = language;
  }, [t, language]);

  useEffect(() => {
    if (shouldSkipAutostartTour()) return undefined;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled || shouldSkipAutostartTour()) return;
      try {
        sessionStorage.setItem(SESSION_AUTOSTART_KEY, '1');
      } catch {
        /* noop */
      }
      startFullEmailSendTour({
        t: tRef.current,
        language: langRef.current || 'en',
      });
    }, 900);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [language]);
}

export const emailSendHelpStep = Object.freeze({
  RECIPIENT: 'recipient',
  TEMPLATE: 'template',
  MERGE: 'merge',
  SEND: 'send',
});
