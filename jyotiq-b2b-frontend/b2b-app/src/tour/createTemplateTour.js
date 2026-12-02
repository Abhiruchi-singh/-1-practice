/**
 * Create Template page — Driver.js full tour + per-section highlight help.
 * Copy lives in i18n `createTemplateTour.*`; targets use [data-tour="ct-*"] (CreateTemplate.jsx).
 */

import { useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import './driverTheme.css';
import { getJyotiqDriverBaseConfig } from './driverBaseConfig.js';
import tourEn from '../i18n/translations/createTemplateTour.en.js';
import tourHi from '../i18n/translations/createTemplateTour.hi.js';
import tourPt from '../i18n/translations/createTemplateTour.pt.js';
import tourEs from '../i18n/translations/createTemplateTour.es.js';

const TOUR_COPY_BY_LANG = {
  en: tourEn,
  hi: tourHi,
  pt: tourPt,
  es: tourEs,
};

/** `full` = reached last step; `closed` = user exited early — either way do not autostart again */
const STORAGE_STATE = 'jyotiq.tour.createTemplate.v1.state';

const SEL = {
  header: '[data-tour="ct-header"]',
  body: '[data-tour="ct-body"]',
  footer: '[data-tour="ct-footer"]',
  buttons: '[data-tour="ct-buttons"]',
  review: '[data-tour="ct-review"]',
  preview: '[data-tour="ct-preview"]',
};

/** Tour step keys in page order (top → bottom). */
const TOUR_STEP_KEYS = ['review', 'header', 'body', 'footer', 'buttons', 'preview'];

/** Legacy wizard steps removed — all sections visible on one page. */
const APP_STEP_FOR_TOUR_INDEX = [null, null, null, null, null, null];

function getNested(obj, path) {
  return path.split('.').reduce((acc, k) => (acc == null ? undefined : acc[k]), obj);
}

/**
 * @param {((key: string, fallback?: string) => string) | undefined} t
 * @param {string} subPath path after `createTemplateTour.` e.g. `steps.footer.title` or `next`
 * @param {string} [language] app UI language (`en` | `hi` | `pt` | `es`)
 */
export function tourT(t, subPath, language = 'en') {
  const fullKey = `createTemplateTour.${subPath}`;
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

function destroyActiveDriver() {
  try {
    activeDriver?.destroy();
  } catch {
    /* noop */
  }
  activeDriver = null;
}

/** End any active Create Template driver tour (e.g. when switching UI language). */
export function destroyCreateTemplateTour() {
  destroyActiveDriver();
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

/**
 * Wizard content uses AnimatePresence mode="wait", so the next step’s DOM can appear
 * many frames after flushSync. Driver already picked a dummy target — re-run the same
 * step once the real selector exists.
 */
function resyncTourStepHighlight(opts, sel, maxFrames = 120) {
  const d = opts?.driver;
  if (!d?.moveTo || typeof d.getActiveIndex !== 'function') return;
  const idx = d.getActiveIndex();
  if (typeof idx !== 'number') return;

  let frames = 0;
  const tick = () => {
    try {
      if (typeof d.isActive === 'function' && !d.isActive()) return;
      if (document.querySelector(sel)) {
        d.moveTo(idx);
        return;
      }
    } catch {
      /* noop */
    }
    frames += 1;
    if (frames >= maxFrames) return;
    requestAnimationFrame(tick);
  };
  queueMicrotask(() => {
    requestAnimationFrame(tick);
  });
}

/**
 * @param {import('driver.js').DriveStep[]} steps
 * @param {React.Dispatch<React.SetStateAction<number>>} setCurrentStep
 */
function wireAppStepSync(steps, setCurrentStep) {
  steps.forEach((step, index) => {
    const appStep = APP_STEP_FOR_TOUR_INDEX[index];
    if (appStep == null) return;
    const key = TOUR_STEP_KEYS[index];
    const sel = SEL[key];
    const userHook = step.onHighlightStarted;
    step.onHighlightStarted = (element, s, opts) => {
      flushSync(() => {
        setCurrentStep(appStep);
      });
      if (!element) {
        resyncTourStepHighlight(opts, sel);
      } else {
        scheduleDriverRefresh(opts.driver);
      }
      userHook?.(element, s, opts);
    };
  });
}

/**
 * @param {React.Dispatch<React.SetStateAction<number>>} setCurrentStep
 * @param {((key: string, fallback?: string) => string) | undefined} t
 * @param {string} language
 * @returns {import('driver.js').DriveStep[]}
 */
function buildFullTourSteps(setCurrentStep, t, language) {
  const steps = TOUR_STEP_KEYS.map((key) => ({
    element: SEL[key],
    popover: {
      title: tourT(t, `steps.${key}.title`, language),
      description: tourT(t, `steps.${key}.description`, language),
      side: key === 'preview' ? 'left' : 'bottom',
      align: 'start',
    },
  }));
  wireAppStepSync(steps, setCurrentStep);
  return steps;
}

/**
 * Linear onboarding tour (Next / Back / Done + progress).
 * @param {{ setCurrentStep: React.Dispatch<React.SetStateAction<number>>, t?: (key: string, fb?: string) => string, language?: string }} opts
 */
export function startFullCreateTemplateTour({ setCurrentStep, t, language = 'en' }) {
  destroyActiveDriver();

  let reachedFinalHighlight = false;
  const steps = buildFullTourSteps(setCurrentStep, t, language);
  const last = steps.length - 1;
  const lastUserHighlighted = steps[last].onHighlighted;
  steps[last].onHighlighted = (el, s, opts) => {
    reachedFinalHighlight = true;
    lastUserHighlighted?.(el, s, opts);
  };

  const d = driver({
    ...getJyotiqDriverBaseConfig({
      showProgress: true,
      progressText: tourT(t, 'progress', language),
      showButtons: ['next', 'previous', 'close'],
      nextBtnText: tourT(t, 'next', language),
      prevBtnText: tourT(t, 'back', language),
      doneBtnText: tourT(t, 'done', language),
    }),
    steps,
    onDestroyed: () => {
      activeDriver = null;
      try {
        localStorage.setItem(STORAGE_STATE, reachedFinalHighlight ? 'full' : 'closed');
      } catch {
        /* private mode etc. */
      }
    },
  });

  activeDriver = d;
  d.drive();
}

/**
 * Single-step contextual help (Close only).
 * @param {string} key
 * @param {{ setCurrentStep?: React.Dispatch<React.SetStateAction<number>>, t?: (k: string, fb?: string) => string, language?: string }} [opts]
 */
export function highlightCreateTemplateHelp(key, opts = {}) {
  if (!(key in SEL)) return;

  const idx = TOUR_STEP_KEYS.indexOf(key);
  const appStep = idx >= 0 ? APP_STEP_FOR_TOUR_INDEX[idx] : null;
  const { setCurrentStep, t, language = 'en' } = opts;
  if (appStep != null && typeof setCurrentStep === 'function') {
    setCurrentStep(appStep);
  }

  destroyActiveDriver();

  const runHighlight = () => {
    const d = driver({
      ...getJyotiqDriverBaseConfig({
        showProgress: false,
        showButtons: ['close'],
        nextBtnText: tourT(t, 'next', language),
        prevBtnText: tourT(t, 'back', language),
        doneBtnText: tourT(t, 'done', language),
      }),
      steps: [],
      onDestroyed: () => {
        activeDriver = null;
      },
    });
    activeDriver = d;
    d.highlight({
      element: SEL[key],
      popover: {
        title: tourT(t, `steps.${key}.title`, language),
        description: tourT(t, `steps.${key}.description`, language),
        side: key === 'preview' ? 'left' : 'bottom',
        align: 'start',
        showButtons: ['close'],
      },
    });
  };

  if (appStep != null && typeof setCurrentStep === 'function') {
    requestAnimationFrame(() => {
      requestAnimationFrame(runHighlight);
    });
  } else {
    runHighlight();
  }
}

export function hasCompletedCreateTemplateTour() {
  try {
    return localStorage.getItem(STORAGE_STATE) === 'full';
  } catch {
    return true;
  }
}

function shouldSkipAutostartTour() {
  try {
    const s = localStorage.getItem(STORAGE_STATE);
    return s === 'full' || s === 'closed';
  } catch {
    return true;
  }
}

/**
 * First visit: start the full tour once after layout settles (StrictMode-safe).
 * Uses a ref so the delayed start always picks up the latest `t` without re-running the effect when `t` identity changes.
 * @param {React.Dispatch<React.SetStateAction<number>>} setCurrentStep
 * @param {(key: string, fallback?: string) => string} t
 */
export function useCreateTemplateTourAutostart(setCurrentStep, t, language, enabled = true) {
  const tRef = useRef(t);
  const langRef = useRef(language);
  useEffect(() => {
    tRef.current = t;
    langRef.current = language;
  }, [t, language]);

  useEffect(() => {
    if (!enabled) return;
    if (shouldSkipAutostartTour()) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      startFullCreateTemplateTour({
        setCurrentStep,
        t: tRef.current,
        language: langRef.current || 'en',
      });
    }, 900);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [setCurrentStep, language, enabled]);
}

export const createTemplateHelpStep = Object.freeze({
  HEADER: 'header',
  BODY: 'body',
  FOOTER: 'footer',
  BUTTONS: 'buttons',
  REVIEW: 'review',
  PREVIEW: 'preview',
});
