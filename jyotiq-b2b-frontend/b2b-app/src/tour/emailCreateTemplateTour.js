/**
 * Create Email Template page — Driver.js full tour + per-section highlight help.
 * Copy in i18n `emailCreateTemplateTour.*`; targets use [data-tour="et-*"].
 */

import { useEffect, useRef } from 'react';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import './driverTheme.css';
import { getJyotiqDriverBaseConfig } from './driverBaseConfig.js';
import tourEn from '../i18n/translations/emailCreateTemplateTour.en.js';
import tourHi from '../i18n/translations/emailCreateTemplateTour.hi.js';
import tourPt from '../i18n/translations/emailCreateTemplateTour.pt.js';
import tourEs from '../i18n/translations/emailCreateTemplateTour.es.js';

const TOUR_COPY_BY_LANG = {
  en: tourEn,
  hi: tourHi,
  pt: tourPt,
  es: tourEs,
};

const STORAGE_STATE = 'jyotiq.tour.emailCreateTemplate.v1.state';

const SEL = {
  details: '[data-tour="et-details"]',
  body: '[data-tour="et-body"]',
  preview: '[data-tour="et-preview"]',
};

const TOUR_STEP_KEYS = ['details', 'body', 'preview'];

function getNested(obj, path) {
  return path.split('.').reduce((acc, k) => (acc == null ? undefined : acc[k]), obj);
}

/**
 * @param {((key: string, fallback?: string) => string) | undefined} t
 * @param {string} subPath
 * @param {string} [language]
 */
export function emailTourT(t, subPath, language = 'en') {
  const fullKey = `emailCreateTemplateTour.${subPath}`;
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

export function destroyEmailCreateTemplateTour() {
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
 * @param {((key: string, fallback?: string) => string) | undefined} t
 * @param {string} language
 */
function buildFullTourSteps(t, language) {
  return TOUR_STEP_KEYS.map((key) => ({
    element: SEL[key],
    popover: {
      title: emailTourT(t, `steps.${key}.title`, language),
      description: emailTourT(t, `steps.${key}.description`, language),
      side: key === 'preview' ? 'left' : 'bottom',
      align: 'start',
    },
    onHighlightStarted: (_el, _s, opts) => {
      scheduleDriverRefresh(opts?.driver);
    },
  }));
}

/**
 * @param {{ t?: (key: string, fb?: string) => string, language?: string }} opts
 */
export function startFullEmailCreateTemplateTour({ t, language = 'en' } = {}) {
  destroyActiveDriver();

  let reachedFinalHighlight = false;
  const steps = buildFullTourSteps(t, language);
  const last = steps.length - 1;
  const lastUserHighlighted = steps[last].onHighlighted;
  steps[last].onHighlighted = (el, s, opts) => {
    reachedFinalHighlight = true;
    lastUserHighlighted?.(el, s, opts);
  };

  const d = driver({
    ...getJyotiqDriverBaseConfig({
      showProgress: true,
      progressText: emailTourT(t, 'progress', language),
      showButtons: ['next', 'previous', 'close'],
      nextBtnText: emailTourT(t, 'next', language),
      prevBtnText: emailTourT(t, 'back', language),
      doneBtnText: emailTourT(t, 'done', language),
    }),
    steps,
    onDestroyed: () => {
      activeDriver = null;
      try {
        localStorage.setItem(STORAGE_STATE, reachedFinalHighlight ? 'full' : 'closed');
      } catch {
        /* private mode */
      }
    },
  });

  activeDriver = d;
  d.drive();
}

/**
 * @param {string} key
 * @param {{ t?: (k: string, fb?: string) => string, language?: string }} [opts]
 */
export function highlightEmailCreateTemplateHelp(key, opts = {}) {
  if (!(key in SEL)) return;

  const { t, language = 'en' } = opts;
  destroyActiveDriver();

  const d = driver({
    ...getJyotiqDriverBaseConfig({
      showProgress: false,
      showButtons: ['close'],
      nextBtnText: emailTourT(t, 'next', language),
      prevBtnText: emailTourT(t, 'back', language),
      doneBtnText: emailTourT(t, 'done', language),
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
      title: emailTourT(t, `steps.${key}.title`, language),
      description: emailTourT(t, `steps.${key}.description`, language),
      side: key === 'preview' ? 'left' : 'bottom',
      align: 'start',
      showButtons: ['close'],
    },
  });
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
 * @param {(key: string, fallback?: string) => string} t
 * @param {string} language
 */
export function useEmailCreateTemplateTourAutostart(t, language) {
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
      if (cancelled) return;
      startFullEmailCreateTemplateTour({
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

export const emailCreateTemplateHelpStep = Object.freeze({
  DETAILS: 'details',
  BODY: 'body',
  PREVIEW: 'preview',
});
