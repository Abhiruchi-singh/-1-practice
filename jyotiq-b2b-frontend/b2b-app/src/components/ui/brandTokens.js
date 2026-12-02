/**
 * UI-layer access to brand tokens (single source: src/design/tokens.js + index.css @theme).
 */

export { colors, cls, radius, shadow, font, spacing, typography } from '../../design/tokens';

/** Primary scale — mirrors @theme --color-brand* (for inline styles / charts) */
export const brandScale = {
  DEFAULT: '#1d4ed8',
  dark: '#1e40af',
  xdark: '#1e3a8a',
  light: '#dbeafe',
  soft: '#eff6ff',
  ring: '#93c5fd',
  border: '#bfdbfe',
};
