/**
 * Email Create Campaign — Driver.js full tour + per-section highlight help.
 * Copy in i18n `emailCampaignTour.*`; targets use [data-tour="ec-*"].
 */

import { flushSync } from 'react-dom';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import './driverTheme.css';
import { getJyotiqDriverBaseConfig } from './driverBaseConfig.js';
import tourEn from '../i18n/translations/emailCampaignTour.en.js';
import tourHi from '../i18n/translations/emailCampaignTour.hi.js';
import tourPt from '../i18n/translations/emailCampaignTour.pt.js';
import tourEs from '../i18n/translations/emailCampaignTour.es.js';

const TOUR_COPY_BY_LANG = {
  en: tourEn,
  hi: tourHi,
  pt: tourPt,
  es: tourEs,
};

const SEL = {
  stepper: '[data-tour="ec-stepper"]',
  template: '[data-tour="ec-template"]',
  variables: '[data-tour="ec-variables"]',
  contacts: '[data-tour="ec-contacts"]',
  searchBar: '[data-tour="ec-search-bar"]',
  modeToggle: '[data-tour="ec-mode-toggle"]',
  schedule: '[data-tour="ec-schedule"]',
  scheduleOptions: '[data-tour="ec-schedule-options"]',
  testing: '[data-tour="ec-testing"]',
  launch: '[data-tour="ec-launch"]',
  preview: '[data-tour="ec-preview"]',
  floating: '[data-tour="ec-floating"]',
};

const TOUR_STEP_KEYS = [
  'stepper',
  'template',
  'variables',
  'contacts',
  'modeToggle',
  'schedule',
  'scheduleOptions',
  'testing',
  'launch',
  'preview',
  'floating',
];

/** App wizard step (1–5) that must be visible for the target to exist */
const APP_STEP_FOR_TOUR_INDEX = [null, 1, 1, 2, 2, 3, 3, 4, 5, null, null];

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
  floating: 'top',
};

function getNested(obj, path) {
  return path.split('.').reduce((acc, k) => (acc == null ? undefined : acc[k]), obj);
}

/**
 * @param {((key: string, fallback?: string) => string) | undefined} t
 * @param {string} subPath
 * @param {string} [language]
 */
export function emailCampaignTourT(t, subPath, language = 'en') {
  const fullKey = `emailCampaignTour.${subPath}`;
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

export function destroyEmailCampaignTour() {
  destroyActiveDriver();
}

export function hasCompletedEmailCampaignTour() {
  return false;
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
  if (typeof document === 'undefined') return false;
  try {
    return Boolean(document.querySelector(SEL[key]));
  } catch {
    return false;
  }
}

/** Variables block is optional; fall back to template section when merge fields are absent. */
function resolveStepSelector(key) {
  if (key === 'variables' && !stepExists('variables') && stepExists('template')) {
    return SEL.template;
  }
  return SEL[key];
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
    if (appStep == null || typeof setCurrentStep !== 'function') return;
    const key = TOUR_STEP_KEYS[index];
    const sel = resolveStepSelector(key);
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

function buildFullTourSteps(setCurrentStep, t, language) {
  const steps = TOUR_STEP_KEYS.map((key) => ({
    element: resolveStepSelector(key),
    popover: {
      title: emailCampaignTourT(t, `steps.${key}.title`, language),
      description: emailCampaignTourT(t, `steps.${key}.description`, language),
      side: POPOVER_SIDE[key] || 'bottom',
      align: 'start',
    },
  }));
  wireAppStepSync(steps, setCurrentStep);
  return steps;
}

/**
 * @param {{ setCurrentStep: React.Dispatch<React.SetStateAction<number>>, t?: (key: string, fb?: string) => string, language?: string }} opts
 */
export function startFullEmailCampaignTour({ setCurrentStep, t, language = 'en' } = {}) {
  destroyActiveDriver();

  const steps = buildFullTourSteps(setCurrentStep, t, language);
  if (!steps.length) return;

  const d = driver({
    ...getJyotiqDriverBaseConfig({
      showProgress: true,
      progressText: emailCampaignTourT(t, 'progress', language),
      showButtons: ['next', 'previous', 'close'],
      nextBtnText: emailCampaignTourT(t, 'next', language),
      prevBtnText: emailCampaignTourT(t, 'back', language),
      doneBtnText: emailCampaignTourT(t, 'done', language),
    }),
    steps,
    onDestroyed: () => {
      activeDriver = null;
    },
  });

  activeDriver = d;
  d.drive();
}

/**
 * @param {string} key
 * @param {{ setCurrentStep?: React.Dispatch<React.SetStateAction<number>>, t?: (k: string, fb?: string) => string, language?: string }} [opts]
 */
export function highlightEmailCampaignHelp(key, opts = {}) {
  if (!(key in SEL)) return;

  const idx = TOUR_STEP_KEYS.indexOf(key);
  const appStep = idx >= 0 ? APP_STEP_FOR_TOUR_INDEX[idx] : null;
  const { setCurrentStep, t, language = 'en' } = opts;

  if (appStep != null && typeof setCurrentStep === 'function') {
    setCurrentStep(appStep);
  }

  destroyActiveDriver();

  const runHighlight = () => {
    const targetSel = resolveStepSelector(key);
    if (typeof document !== 'undefined' && !document.querySelector(targetSel)) return;

    const d = driver({
      ...getJyotiqDriverBaseConfig({
        showProgress: false,
        showButtons: ['close'],
        nextBtnText: emailCampaignTourT(t, 'next', language),
        prevBtnText: emailCampaignTourT(t, 'back', language),
        doneBtnText: emailCampaignTourT(t, 'done', language),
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
        title: emailCampaignTourT(t, `steps.${key}.title`, language),
        description: emailCampaignTourT(t, `steps.${key}.description`, language),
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

/** Intentionally no-op: tour starts only via Hint / header wand (no autostart on load or refresh). */
export function useEmailCampaignTourAutostart() {}

export const emailCampaignHelpStep = Object.freeze({
  STEPPER: 'stepper',
  TEMPLATE: 'template',
  VARIABLES: 'variables',
  CONTACTS: 'contacts',
  SEARCH_BAR: 'searchBar',
  MODE_TOGGLE: 'modeToggle',
  SCHEDULE: 'schedule',
  SCHEDULE_OPTIONS: 'scheduleOptions',
  TESTING: 'testing',
  LAUNCH: 'launch',
  PREVIEW: 'preview',
  FLOATING: 'floating',
});
