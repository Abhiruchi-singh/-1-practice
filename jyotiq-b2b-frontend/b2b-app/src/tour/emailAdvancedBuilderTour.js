/**
 * Visual Email Builder — Driver.js full tour + per-section highlight help.
 * Copy in i18n `emailAdvancedBuilderTour.*`; targets use [data-tour="eb-*"].
 */

import { flushSync } from 'react-dom';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import './driverTheme.css';
import { getJyotiqDriverBaseConfig } from './driverBaseConfig.js';
import tourEn from '../i18n/translations/emailAdvancedBuilderTour.en.js';
import tourHi from '../i18n/translations/emailAdvancedBuilderTour.hi.js';
import tourPt from '../i18n/translations/emailAdvancedBuilderTour.pt.js';
import tourEs from '../i18n/translations/emailAdvancedBuilderTour.es.js';

const TOUR_COPY_BY_LANG = {
  en: tourEn,
  hi: tourHi,
  pt: tourPt,
  es: tourEs,
};

const SEL = {
  toolbar: '[data-tour="eb-toolbar"]',
  canvas: '[data-tour="eb-canvas"]',
  sidebarTabs: '[data-tour="eb-sidebar-tabs"]',
  content: '[data-tour="eb-content"]',
  rows: '[data-tour="eb-rows"]',
  settings: '[data-tour="eb-settings"]',
  reviewFooter: '[data-tour="eb-review-footer"]',
};

const TOUR_STEP_KEYS = [
  'toolbar',
  'canvas',
  'sidebarTabs',
  'content',
  'rows',
  'settings',
  'reviewFooter',
];

const SIDEBAR_TAB_FOR_KEY = {
  sidebarTabs: 'content',
  content: 'content',
  rows: 'rows',
  settings: 'settings',
};

const POPOVER_SIDE = {
  toolbar: 'bottom',
  canvas: 'bottom',
  sidebarTabs: 'left',
  content: 'left',
  rows: 'left',
  settings: 'left',
  reviewFooter: 'left',
};

function getNested(obj, path) {
  return path.split('.').reduce((acc, k) => (acc == null ? undefined : acc[k]), obj);
}

/**
 * @param {((key: string, fallback?: string) => string) | undefined} t
 * @param {string} subPath
 * @param {string} [language]
 */
export function emailAdvancedBuilderTourT(t, subPath, language = 'en') {
  const fullKey = `emailAdvancedBuilderTour.${subPath}`;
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

export function destroyEmailAdvancedBuilderTour() {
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

function stepExists(key) {
  if (typeof document === 'undefined') return false;
  try {
    return Boolean(document.querySelector(SEL[key]));
  } catch {
    return false;
  }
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

function wireSidebarTabSync(steps, { setSidebarTab, onClearSelection, setBuilderStep }) {
  steps.forEach((step, index) => {
    const key = TOUR_STEP_KEYS[index];
    const tab = SIDEBAR_TAB_FOR_KEY[key];
    const userHook = step.onHighlightStarted;
    step.onHighlightStarted = (element, s, opts) => {
      if (typeof setBuilderStep === 'function') {
        flushSync(() => setBuilderStep('design'));
      }
      if (typeof onClearSelection === 'function') {
        flushSync(() => onClearSelection());
      }
      if (tab && typeof setSidebarTab === 'function') {
        flushSync(() => setSidebarTab(tab));
      }
      if (!element) {
        resyncTourStepHighlight(opts, SEL[key]);
      } else {
        scheduleDriverRefresh(opts?.driver);
      }
      userHook?.(element, s, opts);
    };
  });
}

function buildFullTourSteps(tourOpts, t, language) {
  const steps = TOUR_STEP_KEYS.filter((key) => stepExists(key) || key in SEL).map((key) => ({
    element: SEL[key],
    popover: {
      title: emailAdvancedBuilderTourT(t, `steps.${key}.title`, language),
      description: emailAdvancedBuilderTourT(t, `steps.${key}.description`, language),
      side: POPOVER_SIDE[key] || 'bottom',
      align: 'start',
    },
  }));
  wireSidebarTabSync(steps, tourOpts);
  return steps;
}

/**
 * @param {{
 *   setSidebarTab?: (tab: string) => void,
 *   onClearSelection?: () => void,
 *   setBuilderStep?: (step: 'design' | 'review') => void,
 *   t?: (key: string, fb?: string) => string,
 *   language?: string,
 * }} opts
 */
export function startFullEmailAdvancedBuilderTour(opts = {}) {
  destroyActiveDriver();

  const { t, language = 'en', ...tourOpts } = opts;
  const steps = buildFullTourSteps(tourOpts, t, language);
  if (!steps.length) return;

  const d = driver({
    ...getJyotiqDriverBaseConfig({
      showProgress: true,
      progressText: emailAdvancedBuilderTourT(t, 'progress', language),
      showButtons: ['next', 'previous', 'close'],
      nextBtnText: emailAdvancedBuilderTourT(t, 'next', language),
      prevBtnText: emailAdvancedBuilderTourT(t, 'back', language),
      doneBtnText: emailAdvancedBuilderTourT(t, 'done', language),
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
 * @param {Parameters<typeof startFullEmailAdvancedBuilderTour>[0]} [opts]
 */
export function highlightEmailAdvancedBuilderHelp(key, opts = {}) {
  if (!(key in SEL)) return;

  const { t, language = 'en', ...tourOpts } = opts;
  const tab = SIDEBAR_TAB_FOR_KEY[key];

  if (typeof tourOpts.setBuilderStep === 'function') {
    flushSync(() => tourOpts.setBuilderStep('design'));
  }
  if (typeof tourOpts.onClearSelection === 'function') {
    flushSync(() => tourOpts.onClearSelection());
  }
  if (tab && typeof tourOpts.setSidebarTab === 'function') {
    flushSync(() => tourOpts.setSidebarTab(tab));
  }

  destroyActiveDriver();

  const runHighlight = () => {
    const targetSel = SEL[key];
    if (typeof document !== 'undefined' && !document.querySelector(targetSel)) return;

    const d = driver({
      ...getJyotiqDriverBaseConfig({
        showProgress: false,
        showButtons: ['close'],
        nextBtnText: emailAdvancedBuilderTourT(t, 'next', language),
        prevBtnText: emailAdvancedBuilderTourT(t, 'back', language),
        doneBtnText: emailAdvancedBuilderTourT(t, 'done', language),
      }),
      steps: [],
      onDestroyed: () => {
        activeDriver = null;
      },
    });

    activeDriver = d;
    d.highlight({
      element: targetSel,
      popover: {
        title: emailAdvancedBuilderTourT(t, `steps.${key}.title`, language),
        description: emailAdvancedBuilderTourT(t, `steps.${key}.description`, language),
        side: POPOVER_SIDE[key] || 'bottom',
        align: 'start',
        showButtons: ['close'],
      },
    });
  };

  requestAnimationFrame(() => {
    requestAnimationFrame(runHighlight);
  });
}

/** Tour starts only via Hint (no autostart). */
export function useEmailAdvancedBuilderTourAutostart() {}

export const emailAdvancedBuilderHelpStep = Object.freeze({
  TOOLBAR: 'toolbar',
  CANVAS: 'canvas',
  SIDEBAR_TABS: 'sidebarTabs',
  CONTENT: 'content',
  ROWS: 'rows',
  SETTINGS: 'settings',
  REVIEW_FOOTER: 'reviewFooter',
});
