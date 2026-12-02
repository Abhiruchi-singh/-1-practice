/**
 * Create Campaign page — Driver.js full tour + per-section highlight help.
 * Translations live in i18n `createCampaignTour.*`; targets use [data-tour="cc-*"] (CreateCampaign.jsx).
 */

import { useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import './driverTheme.css';
import { getJyotiqDriverBaseConfig } from './driverBaseConfig.js';
import tourEn from '../i18n/translations/createCampaignTour.en.js';

const STORAGE_STATE = 'jyotiq.tour.createCampaign.v1.state';

const SEL = {
  stepper: '[data-tour="cc-stepper"]',
  template: '[data-tour="cc-template"]',
  variables: '[data-tour="cc-variables"]',
  contacts: '[data-tour="cc-contacts"]',
  searchBar: '[data-tour="cc-search-bar"]',
  modeToggle: '[data-tour="cc-mode-toggle"]',
  schedule: '[data-tour="cc-schedule"]',
  scheduleOptions: '[data-tour="cc-schedule-options"]',
  testing: '[data-tour="cc-testing"]',
  launch: '[data-tour="cc-launch"]',
  preview: '[data-tour="cc-preview"]',
};

const TOUR_STEP_KEYS = ['stepper', 'template', 'variables', 'contacts', 'searchBar', 'modeToggle', 'schedule', 'scheduleOptions', 'testing', 'launch', 'preview'];

/** Which app wizard step (1–5) must be visible for the target to exist in the DOM */
const APP_STEP_FOR_TOUR_INDEX = [null, 1, 1, 2, 2, 2, 3, 3, 4, 5, null];

function getNested(obj, path) {
  return path.split('.').reduce((acc, k) => (acc == null ? undefined : acc[k]), obj);
}

/**
 * @param {((key: string, fallback?: string) => string) | undefined} t
 * @param {string} subPath path after `createCampaignTour.` e.g. `steps.template.title`
 */
export function campaignTourT(t, subPath) {
  const fullKey = `createCampaignTour.${subPath}`;
  if (typeof t === 'function') {
    const r = t(fullKey);
    if (typeof r === 'string' && r !== fullKey) return r;
  }
  const v = getNested(tourEn, subPath);
  return typeof v === 'string' ? v : fullKey;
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

export function destroyCreateCampaignTour() {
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

const POPOVER_SIDE = {
  stepper: 'bottom',
  template: 'bottom',
  variables: 'left',
  contacts: 'bottom',
  searchBar: 'bottom',
  modeToggle: 'bottom',
  schedule: 'bottom',
  scheduleOptions: 'right',
  testing: 'bottom',
  launch: 'bottom',
  preview: 'left',
};

function buildFullTourSteps(setCurrentStep, t) {
  const steps = TOUR_STEP_KEYS.map((key) => ({
    element: SEL[key],
    popover: {
      title: campaignTourT(t, `steps.${key}.title`),
      description: campaignTourT(t, `steps.${key}.description`),
      side: POPOVER_SIDE[key] || 'bottom',
      align: 'start',
    },
  }));
  wireAppStepSync(steps, setCurrentStep);
  return steps;
}

/**
 * @param {{ setCurrentStep: React.Dispatch<React.SetStateAction<number>>, t?: (key: string, fb?: string) => string }} opts
 */
export function startFullCreateCampaignTour({ setCurrentStep, t }) {
  destroyActiveDriver();

  let reachedFinalHighlight = false;
  const steps = buildFullTourSteps(setCurrentStep, t);
  const last = steps.length - 1;
  const lastUserHighlighted = steps[last].onHighlighted;
  steps[last].onHighlighted = (el, s, opts) => {
    reachedFinalHighlight = true;
    lastUserHighlighted?.(el, s, opts);
  };

  const d = driver({
    ...getJyotiqDriverBaseConfig({
      showProgress: true,
      progressText: campaignTourT(t, 'progress'),
      showButtons: ['next', 'previous', 'close'],
      nextBtnText: campaignTourT(t, 'next'),
      prevBtnText: campaignTourT(t, 'back'),
      doneBtnText: campaignTourT(t, 'done'),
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
 * @param {{ setCurrentStep?: React.Dispatch<React.SetStateAction<number>>, t?: (k: string, fb?: string) => string }} [opts]
 */
export function highlightCreateCampaignHelp(key, opts = {}) {
  if (!(key in SEL)) return;

  const idx = TOUR_STEP_KEYS.indexOf(key);
  const appStep = idx >= 0 ? APP_STEP_FOR_TOUR_INDEX[idx] : null;
  const { setCurrentStep, t } = opts;
  if (appStep != null && typeof setCurrentStep === 'function') {
    setCurrentStep(appStep);
  }

  destroyActiveDriver();

  const runHighlight = () => {
    const d = driver({
      ...getJyotiqDriverBaseConfig({
        showProgress: false,
        showButtons: ['close'],
        nextBtnText: campaignTourT(t, 'next'),
        prevBtnText: campaignTourT(t, 'back'),
        doneBtnText: campaignTourT(t, 'done'),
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
        title: campaignTourT(t, `steps.${key}.title`),
        description: campaignTourT(t, `steps.${key}.description`),
        side: POPOVER_SIDE[key] || 'bottom',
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

export function hasCompletedCreateCampaignTour() {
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
 * @param {React.Dispatch<React.SetStateAction<number>>} setCurrentStep
 * @param {(key: string, fallback?: string) => string} t
 */
export function useCreateCampaignTourAutostart(setCurrentStep, t) {
  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  }, [t]);

  useEffect(() => {
    if (shouldSkipAutostartTour()) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      startFullCreateCampaignTour({ setCurrentStep, t: tRef.current });
    }, 900);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [setCurrentStep]);
}

export const createCampaignHelpStep = Object.freeze({
  STEPPER: 'stepper',
  TEMPLATE: 'template',
  CONTACTS: 'contacts',
  SEARCH_BAR: 'searchBar',
  MODE_TOGGLE: 'modeToggle',
  VARIABLES: 'variables',
  SCHEDULE: 'schedule',
  SCHEDULE_OPTIONS: 'scheduleOptions',
  TESTING: 'testing',
  LAUNCH: 'launch',
  PREVIEW: 'preview',
});
