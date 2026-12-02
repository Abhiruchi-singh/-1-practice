/**
 * Shared Driver.js options — JyotiQ brand (see src/design/tokens.js + index.css @theme).
 * Import side-effect CSS once from createTemplateTour.js (or main).
 */

import { colors } from '../design/tokens';

/** Popover class applied to all app tours for themed chrome in driverTheme.css */
export const JYOTIQ_DRIVER_POPOVER_CLASS = 'jyotiq-driver-popover';

export function getJyotiqDriverBaseConfig(overrides = {}) {
  return {
    popoverClass: JYOTIQ_DRIVER_POPOVER_CLASS,
    overlayColor: colors.textPrimary,
    overlayOpacity: 0.52,
    stageRadius: 12,
    stagePadding: 8,
    animate: true,
    smoothScroll: true,
    allowClose: true,
    overlayClickBehavior: 'close',
    nextBtnText: 'Next',
    prevBtnText: 'Back',
    doneBtnText: 'Done',
    // highlight() never sets popover.onCloseClick; drive() does. Global handler makes × work.
    onCloseClick: (_element, _step, { driver }) => {
      driver?.destroy();
    },
    ...overrides,
  };
}
