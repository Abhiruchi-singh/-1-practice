import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  XCircle,
} from 'lucide-react';
import { colors } from '../../../design/tokens';

/**
 * Visual + behavioral defaults per feedback type.
 * Success uses brand blue (not green) per JyotiQ design tokens.
 */
export const FEEDBACK_TYPES = ['success', 'error', 'warning', 'info', 'loading', 'confirm'];

/** Optional auto-close duration when a caller explicitly opts in. */
export const DEFAULT_AUTO_CLOSE_MS = 3000;

export const TYPE_CONFIG = {
  success: {
    Icon: CheckCircle2,
    defaultTitle: 'Success',
    accent: 'bg-[#1d4ed8]',
    gradient: 'from-[#1d4ed8] via-[#3b82f6] to-[#93c5fd]',
    iconWrap: 'bg-[#eff6ff] text-[#1e40af] ring-1 ring-[#bfdbfe]',
    progressBar: 'bg-[#1d4ed8]',
    primaryBtn: 'bg-[#1d4ed8] hover:bg-[#1e40af] active:bg-[#1e3a8a] text-white',
    defaultAutoClose: false,
    showClose: true,
  },
  error: {
    Icon: XCircle,
    defaultTitle: 'Something went wrong',
    accent: 'bg-[#e53935]',
    gradient: 'from-[#ef4444] via-[#e53935] to-[#f87171]',
    iconWrap: 'bg-[#fdecea] text-[#e53935] ring-1 ring-[#f9dddb]',
    progressBar: 'bg-[#e53935]',
    primaryBtn: 'bg-[#1d4ed8] hover:bg-[#1e40af] active:bg-[#1e3a8a] text-white',
    defaultAutoClose: false,
    showClose: true,
  },
  warning: {
    Icon: AlertTriangle,
    defaultTitle: 'Please check',
    accent: 'bg-[#f59e0b]',
    gradient: 'from-[#f59e0b] via-[#f59e0b] to-[#fbbf24]',
    iconWrap: 'bg-[#fef3c7] text-[#b45309] ring-1 ring-amber-200',
    progressBar: 'bg-[#f59e0b]',
    primaryBtn: 'bg-[#1d4ed8] hover:bg-[#1e40af] active:bg-[#1e3a8a] text-white',
    defaultAutoClose: false,
    showClose: true,
  },
  info: {
    Icon: Info,
    defaultTitle: 'Notice',
    accent: 'bg-[#3b82f6]',
    gradient: 'from-[#0ea5e9] via-[#3b82f6] to-[#93c5fd]',
    iconWrap: 'bg-[#eff6ff] text-[#1d4ed8] ring-1 ring-[#bfdbfe]',
    progressBar: 'bg-[#3b82f6]',
    primaryBtn: 'bg-[#1d4ed8] hover:bg-[#1e40af] active:bg-[#1e3a8a] text-white',
    defaultAutoClose: false,
    showClose: true,
  },
  loading: {
    Icon: Loader2,
    defaultTitle: 'Please wait',
    accent: 'bg-[#1d4ed8]',
    gradient: 'from-[#1d4ed8] via-[#3b82f6] to-[#93c5fd]',
    iconWrap: 'bg-[#eff6ff] text-[#1d4ed8] ring-1 ring-[#bfdbfe]',
    progressBar: 'bg-[#1d4ed8]',
    primaryBtn: 'bg-[#1d4ed8] hover:bg-[#1e40af] active:bg-[#1e3a8a] text-white',
    defaultAutoClose: false,
    showClose: false,
    iconSpin: true,
  },
  confirm: {
    Icon: AlertCircle,
    defaultTitle: 'Confirm action',
    accent: 'bg-[#1d4ed8]',
    gradient: 'from-[#1d4ed8] via-[#3b82f6] to-[#93c5fd]',
    iconWrap: 'bg-[#eff6ff] text-[#1e40af] ring-1 ring-[#bfdbfe]',
    progressBar: 'bg-[#1d4ed8]',
    primaryBtn: 'bg-[#1d4ed8] hover:bg-[#1e40af] active:bg-[#1e3a8a] text-white',
    dangerBtn: 'bg-[#e53935] hover:bg-[#dc2626] active:bg-[#b91c1c] text-white',
    defaultAutoClose: false,
    showClose: true,
  },
};

export const BRAND = {
  textPrimary: colors.textPrimary,
  textSecondary: colors.textSecondary,
  textMuted: colors.textMuted,
  border: colors.borderLight,
  panel: colors.bgMuted,
};

export const DEFAULT_LABELS = {
  ok: 'Got it',
  cancel: 'Cancel',
  confirm: 'Confirm',
};
