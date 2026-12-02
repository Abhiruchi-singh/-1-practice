import React, { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCopy,
  Link2,
  LogOut,
  Plus,
  QrCode,
  RefreshCw,
  Star,
  Tag,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  getInfluencerId,
  getInfluencerToken,
  getInfluencerUser,
} from '../utils/influencerSessionStorage.js';
import { influencerLogout } from '../services/influencerAuthService.js';
import {
  createReferralCode,
  getReferralCodes,
  getTenants,
} from '../services/influencerApiService.js';
import grovitLogo from '../../assets/grovit-logo.png';
import { downloadQrImage } from '../../components/Marketing/QrCodes/qrCodeDownload';
import { useLanguage } from '../../i18n';
import InfluencerLanguageSwitcher from '../components/InfluencerLanguageSwitcher.jsx';
import OfferDatePicker from '../../components/Catalogue3/OfferDatePicker.jsx';

/* ─── Design tokens (identical to main app dashboard) ─────────────────────── */
const PAGE_BG =
  'radial-gradient(ellipse 120% 80% at 50% -20%, rgba(219,234,254,0.45) 0%, transparent 50%), #f8fafc';
const CARD =
  'rounded-[16px] bg-white border border-[#e8ecf2]/80 shadow-[0_2px_8px_rgba(15,23,42,0.04)]';
const INPUT_CLS =
  'w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-[13px] text-slate-800 ' +
  'placeholder:text-slate-300 outline-none focus:ring-2 focus:ring-[#0076c0]/25 focus:border-[#0076c0] transition-all';
const LABEL_CLS = 'block text-[12px] font-medium text-slate-500 mb-1.5';
const FIELD = 'min-w-0';
const SECTION_TITLE = 'text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3';

const NS = 'influencerDashboard';

/** Resolve influencerDashboard.* keys with optional {var} placeholders. */
const useInfluencerT = () => {
  const { t } = useLanguage();
  return useCallback(
    (key, vars) => {
      let value = t(`${NS}.${key}`);
      if (vars && typeof value === 'string') {
        Object.entries(vars).forEach(([k, v]) => {
          value = value.replaceAll(`{${k}}`, String(v ?? ''));
        });
      }
      return value;
    },
    [t],
  );
};

/* ─── Sub-components ───────────────────────────────────────────────────────── */

const AvatarInitials = ({ name, size = 'md' }) => {
  const initial = name?.[0]?.toUpperCase() ?? 'I';
  const cls =
    size === 'lg' ? 'w-14 h-14 text-xl rounded-2xl' : 'w-9 h-9 text-sm rounded-[10px]';
  return (
    <div
      className={`${cls} flex items-center justify-center font-bold text-white shrink-0
        bg-gradient-to-br from-[#0076c0] to-[#4f46e5] shadow-sm`}
    >
      {initial}
    </div>
  );
};

/* Copies the referral code text */
const CopyCodeButton = ({ code }) => {
  const it = useInfluencerT();
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <button
      onClick={handleCopy}
      title={it('copyCode')}
      className="p-1 rounded-md text-slate-400 hover:text-[#0076c0] hover:bg-[#f0f6ff] transition-all"
    >
      {copied ? <CheckCircle2 size={13} className="text-emerald-500" /> : <ClipboardCopy size={13} />}
    </button>
  );
};

/* Copies the full referral link URL */
const CopyLinkButton = ({ url }) => {
  const it = useInfluencerT();
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    if (!url) return;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };
  return (
    <button
      onClick={handleCopy}
      disabled={!url}
      title={url ? it('copyReferralLink') : it('noLinkAvailable')}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-semibold border transition-all whitespace-nowrap
        ${copied
          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
          : url
            ? 'bg-[#f0f6ff] border-blue-100 text-[#0076c0] hover:bg-[#dbeafe] hover:border-blue-200'
            : 'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed'
        }`}
    >
      {copied
        ? <><CheckCircle2 size={12} />{it('copied')}</>
        : <><Link2 size={12} />{it('copyLink')}</>}
    </button>
  );
};

/* QR code modal — shows the referral QR image full-size */
const QRModal = ({ code, qrUrl, onClose }) => {
  const it = useInfluencerT();
  const [dlState,   setDlState]   = useState('idle'); // 'idle'|'loading'|'done'|'error'
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError,  setImgError]  = useState(false);

  /* Lock body scroll while open */
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  /* Close on Escape */
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  /*
   * Uses the same downloadQrImage utility as the main WhatsApp QR-codes page.
   * That utility routes grovit.ai image URLs through /image-proxy (same-origin),
   * which bypasses all CORS restrictions and guarantees the download works.
   */
  const handleDownload = async () => {
    if (!qrUrl || dlState === 'loading') return;
    setDlState('loading');
    try {
      await downloadQrImage(qrUrl, `referral-qr-${code}.png`);
      setDlState('done');
      setTimeout(() => setDlState('idle'), 3000);
    } catch {
      setDlState('error');
      setTimeout(() => setDlState('idle'), 3000);
    }
  };

  const dlLabel =
    dlState === 'loading' ? it('downloading') :
    dlState === 'done' ? it('downloaded') :
    dlState === 'error' ? it('retry') :
    it('downloadQr');

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      >
        {/* Backdrop */}
        <button
          type="button"
          aria-label={it('closeAria')}
          className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
          onClick={onClose}
        />

        {/* Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 16 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          onClick={(e) => e.stopPropagation()}
          className="relative z-10 bg-white rounded-2xl shadow-2xl w-full max-w-xs flex flex-col overflow-hidden"
        >
          {/* ── Header ── */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-blue-50">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#dbeafe] flex items-center justify-center">
                <QrCode size={17} className="text-[#1d4ed8]" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">{it('qrHeader')}</p>
                <p className="font-mono font-bold text-[16px] text-slate-800 tracking-widest mt-0.5">{code}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white transition-all"
            >
              <X size={16} />
            </button>
          </div>

          {/* ── QR Image ── */}
          <div className="p-5">
            <div className="rounded-xl border border-slate-100 bg-gradient-to-b from-slate-50 to-blue-50/40 p-4">
              <div className="aspect-square w-full rounded-xl bg-white flex items-center justify-center overflow-hidden shadow-[0_8px_24px_-12px_rgba(15,23,42,0.2)]">
                {qrUrl && !imgError ? (
                  <>
                    {!imgLoaded && (
                      <svg className="animate-spin w-7 h-7 text-slate-300" viewBox="0 0 24 24" fill="none">
                        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity="0.3" />
                        <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                      </svg>
                    )}
                    {/* No crossOrigin attr — intentional. See qrCodeDownload.js for download CORS handling. */}
                    <img
                      src={qrUrl}
                      alt={it('qrAlt', { code })}
                      className={`w-full h-full object-contain transition-opacity duration-300 ${imgLoaded ? 'opacity-100' : 'opacity-0 absolute'}`}
                      onLoad={() => setImgLoaded(true)}
                      onError={() => setImgError(true)}
                    />
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-2 text-slate-300 p-6">
                    <QrCode size={48} />
                    <p className="text-[12px] text-center">{imgError ? it('qrLoadError') : it('qrNotAvailable')}</p>
                  </div>
                )}
              </div>
            </div>
            <p className="mt-3 text-[12px] text-slate-400 text-center leading-relaxed">
              {it('qrScanHint', { code })}
            </p>
          </div>

          {/* ── Footer ── */}
          <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-100 bg-slate-50">
            <button
              onClick={onClose}
              className="h-9 px-4 rounded-lg text-[13px] font-semibold text-slate-500 hover:bg-slate-100 transition-colors"
            >
              {it('close')}
            </button>
            {qrUrl && (
              <button
                onClick={handleDownload}
                disabled={dlState === 'loading'}
                className={`inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-[13px] font-semibold whitespace-nowrap transition-all ${
                  dlState === 'done'    ? 'bg-emerald-500 text-white' :
                  dlState === 'error'   ? 'bg-red-500 text-white hover:bg-red-600' :
                  dlState === 'loading' ? 'bg-slate-200 text-slate-400 cursor-not-allowed' :
                  'bg-[#1d4ed8] text-white hover:bg-[#1e40af]'
                }`}
              >
                {dlState === 'loading' ? (
                  <svg className="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity="0.3" />
                    <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                ) : dlState === 'done' ? (
                  <CheckCircle2 size={14} />
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"
                    fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                )}
                {dlLabel}
              </button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

const SkeletonRow = ({ cols }) => (
  <tr className="animate-pulse">
    {Array.from({ length: cols }).map((_, i) => (
      <td key={i} className="px-4 py-3.5">
        <div className="h-4 bg-slate-100 rounded-full w-3/4" />
      </td>
    ))}
  </tr>
);

const EmptyRow = ({ cols, message }) => (
  <tr>
    <td colSpan={cols} className="px-4 py-10 text-center text-slate-400 text-[13px]">
      {message}
    </td>
  </tr>
);

const ErrorRow = ({ cols, message, onRetry }) => {
  const it = useInfluencerT();
  return (
    <tr>
      <td colSpan={cols} className="px-4 py-10 text-center">
        <p className="text-red-500 text-[13px] mb-2">{message}</p>
        {onRetry && (
          <button onClick={onRetry} className="text-[12px] text-[#0076c0] font-semibold hover:underline">
            {it('tryAgain')}
          </button>
        )}
      </td>
    </tr>
  );
};

const TH = ({ children, className = '', align = 'left' }) => (
  <th
    className={`px-4 py-3 text-[11px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap ${
      align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left'
    } ${className}`}
  >
    {children}
  </th>
);

const TD = ({ children, className = '', align = 'left' }) => (
  <td
    className={`px-4 py-3.5 align-middle ${
      align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left'
    } ${className}`}
  >
    {children}
  </td>
);

/* ─── Create-code inline form ──────────────────────────────────────────────── */

/** YYYY-MM-DD for <input type="date"> and API payload. */
const toDateInputValue = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const defaultValidFrom = () => toDateInputValue(new Date());
const defaultValidUntil = () => {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return toDateInputValue(d);
};

/** Slice API date/datetime down to local YYYY-MM-DD for display. */
const formatApiDate = (value) => {
  if (!value) return '—';
  const s = String(value);
  if (s.includes('T')) {
    const d = new Date(s);
    if (!Number.isNaN(d.getTime())) return toDateInputValue(d);
  }
  return s.slice(0, 10);
};

/** Currency symbol for the influencer dashboard — Portuguese uses Brazilian Real. */
const currencySymbolForLanguage = (language) => (language === 'pt' ? 'R$' : '₹');

/** Format a money amount with the active language's currency symbol. */
const formatMoney = (amount, language) => {
  const symbol = currencySymbolForLanguage(language);
  const n = Number(amount);
  const value = Number.isFinite(n) ? n : amount;
  return symbol === 'R$' ? `${symbol} ${value}` : `${symbol}${value}`;
};

const formatDiscountLabel = (type, value, cap, it, language = 'en') => {
  if (type == null && (value == null || value === 0)) return '—';
  const n = Number(value) || 0;
  if (String(type).toUpperCase() === 'PERCENTAGE') {
    const base = it('discountPercent', { value: n });
    return cap != null
      ? `${base} (${it('discountCap', { amount: formatMoney(cap, language) })})`
      : base;
  }
  if (String(type).toUpperCase() === 'FIXED') {
    return it('discountFixed', { amount: formatMoney(n, language) });
  }
  return String(value ?? '—');
};

/**
 * Generates a random referral code like "GROV7X2K".
 * Uses a 4-letter prefix from the tenant name (if available) + 4 random alphanumeric chars.
 */
const generateCode = (tenantName) => {
  const prefix = tenantName
    ? tenantName.replace(/[^a-zA-Z]/g, '').slice(0, 4).toUpperCase().padEnd(3, 'X')
    : 'REF';
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}${suffix}`;
};

const EMPTY_CREATE_FORM = {
  code: '',
  discountType: 'PERCENTAGE',
  discountValue: '20',
  maxDiscountCap: '500',
  usageLimit: '100',
  perCustomerLimit: '1',
  validFrom: '',
  validUntil: '',
};

/**
 * CreateCodePanel
 *
 * Creates a referral code with the full backend payload:
 * { tenantId, influencerId, code, discountType, discountValue, maxDiscountCap,
 *   usageLimit, perCustomerLimit, validFrom, validUntil }
 *
 * Props:
 *   onCreated       — called after a code is successfully created
 *   influencerId    — number, from session
 *   selectedTenant  — { id, name, ... } | null
 */
const CreateCodePanel = ({ onCreated, influencerId, selectedTenant }) => {
  const it = useInfluencerT();
  const { language } = useLanguage();
  const currencySymbol = currencySymbolForLanguage(language);
  const dateLocale =
    language === 'hi' ? 'hi-IN' :
    language === 'es' ? 'es-ES' :
    language === 'pt' ? 'pt-BR' :
    'en-US';
  const [open, setOpen]       = useState(false);
  const [form, setForm]       = useState(() => ({
    ...EMPTY_CREATE_FORM,
    validFrom: defaultValidFrom(),
    validUntil: defaultValidUntil(),
  }));
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [success, setSuccess] = useState('');

  const token = getInfluencerToken();

  const resetForm = () => {
    setForm({
      ...EMPTY_CREATE_FORM,
      validFrom: defaultValidFrom(),
      validUntil: defaultValidUntil(),
    });
  };

  const handleToggle = () => {
    setOpen((o) => !o);
    setError('');
    setSuccess('');
  };

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError('');
  };

  const handleValidFromChange = (validFrom) => {
    setForm((prev) => {
      const next = { ...prev, validFrom };
      if (next.validUntil && validFrom && validFrom > next.validUntil) {
        next.validUntil = validFrom;
      }
      return next;
    });
    setError('');
  };

  const handleRandomize = () => {
    setField('code', generateCode(selectedTenant?.name));
  };

  const validateForm = () => {
    if (!selectedTenant?.id) return it('noBusinessSelected');
    if (!influencerId) return it('noInfluencerId');

    const code = form.code.trim().toUpperCase();
    if (!code) return it('codeRequired');

    const discountValue = Number(form.discountValue);
    if (!Number.isFinite(discountValue) || discountValue <= 0) {
      return it('discountValueRequired');
    }
    if (form.discountType === 'PERCENTAGE' && discountValue > 100) {
      return it('discountValueMaxPercent');
    }

    const maxDiscountCap = Number(form.maxDiscountCap);
    if (!Number.isFinite(maxDiscountCap) || maxDiscountCap < 0) {
      return it('maxDiscountCapRequired');
    }

    const usageLimit = Number(form.usageLimit);
    if (!Number.isFinite(usageLimit) || usageLimit < 1) {
      return it('usageLimitRequired');
    }

    const perCustomerLimit = Number(form.perCustomerLimit);
    if (!Number.isFinite(perCustomerLimit) || perCustomerLimit < 1) {
      return it('perCustomerLimitRequired');
    }

    if (!form.validFrom) return it('validFromRequired');
    if (!form.validUntil) return it('validUntilRequired');
    if (form.validUntil < form.validFrom) return it('validUntilBeforeFrom');

    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    const trimmed = form.code.trim().toUpperCase();
    setLoading(true);
    try {
      await createReferralCode(token, {
        tenantId: Number(selectedTenant.id),
        influencerId: Number(influencerId),
        code: trimmed,
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        maxDiscountCap: Number(form.maxDiscountCap),
        usageLimit: Number(form.usageLimit),
        perCustomerLimit: Number(form.perCustomerLimit),
        validFrom: form.validFrom,
        validUntil: form.validUntil,
      });
      setSuccess(it('codeCreated', { code: trimmed }));
      resetForm();
      onCreated?.();
      setTimeout(() => { setSuccess(''); setOpen(false); }, 2000);
    } catch (err) {
      setError(err.message || it('createCodeError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`${CARD} overflow-hidden`}>
      <button
        type="button"
        onClick={handleToggle}
        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-slate-50/60 transition-colors"
      >
        <span className="flex items-center gap-2.5 text-[14px] font-semibold text-slate-800">
          <span className="w-8 h-8 rounded-xl bg-[#f0f6ff] flex items-center justify-center">
            <Plus size={15} className="text-[#0076c0]" />
          </span>
          {it('createNewCode')}
        </span>
        {open
          ? <ChevronUp size={16} className="text-slate-400" />
          : <ChevronDown size={16} className="text-slate-400" />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <form onSubmit={handleSubmit} className="px-5 pb-5 border-t border-[#f0f4f8] space-y-5 pt-5">

              <AnimatePresence>
                {error && (
                  <motion.div key="err" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-red-50 text-red-600 text-[13px]">
                    <X size={14} className="mt-0.5 shrink-0" />{error}
                  </motion.div>
                )}
                {success && (
                  <motion.div key="ok" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-emerald-50 text-emerald-700 text-[13px]">
                    <CheckCircle2 size={14} className="mt-0.5 shrink-0" />{success}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Code */}
              <div>
                <label className={LABEL_CLS}>{it('referralCodeLabel')}</label>
                <div className="flex gap-2">
                  <input
                    className={`${INPUT_CLS} flex-1 font-mono tracking-widest uppercase`}
                    value={form.code}
                    onChange={(e) => setField('code', e.target.value.toUpperCase().replace(/\s/g, ''))}
                    placeholder={it('codePlaceholder')}
                    maxLength={30}
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    onClick={handleRandomize}
                    title={it('randomizeTitle')}
                    className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-[13px] font-medium text-slate-600
                      hover:border-[#0076c0]/40 hover:text-[#0076c0] hover:bg-[#f8fbff] transition-all
                      inline-flex items-center gap-1.5 shrink-0"
                  >
                    <RefreshCw size={13} />
                    {it('randomize')}
                  </button>
                </div>
              </div>

              {/* Discount */}
              <div>
                <p className={SECTION_TITLE}>{it('sectionDiscount')}</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className={FIELD}>
                    <label className={LABEL_CLS}>{it('discountTypeLabel')}</label>
                    <select
                      className={INPUT_CLS}
                      value={form.discountType}
                      onChange={(e) => setField('discountType', e.target.value)}
                    >
                      <option value="PERCENTAGE">{it('discountTypePercentage')}</option>
                      <option value="FIXED">{it('discountTypeFixed')}</option>
                    </select>
                  </div>
                  <div className={FIELD}>
                    <label className={LABEL_CLS}>{it('discountValueLabel')}</label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        className={`${INPUT_CLS} ${form.discountType === 'PERCENTAGE' ? 'pr-9' : 'pr-12'}`}
                        value={form.discountValue}
                        onChange={(e) => setField('discountValue', e.target.value)}
                        placeholder={form.discountType === 'PERCENTAGE' ? '20' : '100'}
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] font-semibold text-slate-400">
                        {form.discountType === 'PERCENTAGE' ? '%' : currencySymbol}
                      </span>
                    </div>
                  </div>
                  <div className={FIELD}>
                    <label className={LABEL_CLS}>{it('maxDiscountCapLabel')}</label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        className={`${INPUT_CLS} pr-12`}
                        value={form.maxDiscountCap}
                        onChange={(e) => setField('maxDiscountCap', e.target.value)}
                        placeholder="500"
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] font-semibold text-slate-400">
                        {currencySymbol}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Limits & validity */}
              <div>
                <p className={SECTION_TITLE}>{it('sectionLimits')}</p>
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <div className={FIELD}>
                    <label className={LABEL_CLS}>{it('usageLimitLabel')}</label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      className={INPUT_CLS}
                      value={form.usageLimit}
                      onChange={(e) => setField('usageLimit', e.target.value)}
                      placeholder="100"
                    />
                  </div>
                  <div className={FIELD}>
                    <label className={LABEL_CLS}>{it('perCustomerLimitLabel')}</label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      className={INPUT_CLS}
                      value={form.perCustomerLimit}
                      onChange={(e) => setField('perCustomerLimit', e.target.value)}
                      placeholder="1"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className={FIELD}>
                    <label className={LABEL_CLS}>{it('validFromLabel')}</label>
                    <OfferDatePicker
                      value={form.validFrom}
                      onChange={handleValidFromChange}
                      placeholder={it('pickStartDate')}
                      ariaLabel={it('validFromLabel')}
                      chooseDateLabel={it('chooseDate')}
                      prevMonthLabel={it('prevMonth')}
                      nextMonthLabel={it('nextMonth')}
                      dateLocale={dateLocale}
                      panelId="influencer-referral-valid-from"
                    />
                  </div>
                  <div className={FIELD}>
                    <label className={LABEL_CLS}>{it('validUntilLabel')}</label>
                    <OfferDatePicker
                      value={form.validUntil}
                      onChange={(validUntil) => setField('validUntil', validUntil)}
                      placeholder={it('pickEndDate')}
                      minDate={form.validFrom || undefined}
                      ariaLabel={it('validUntilLabel')}
                      chooseDateLabel={it('chooseDate')}
                      prevMonthLabel={it('prevMonth')}
                      nextMonthLabel={it('nextMonth')}
                      dateLocale={dateLocale}
                      panelId="influencer-referral-valid-until"
                    />
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
                <p className={`text-[12px] ${!selectedTenant?.id ? 'text-amber-600' : 'text-slate-400'}`}>
                  {!selectedTenant?.id
                    ? it('selectBusinessHint')
                    : it('createFormHint', { business: selectedTenant.name || '—' })}
                </p>
                <button
                  type="submit"
                  disabled={loading || !selectedTenant?.id}
                  className={`inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl
                    text-[13px] font-semibold text-white bg-[#0076c0] hover:bg-[#0066a8]
                    shadow-[0_4px_12px_-4px_rgba(0,118,192,0.45)] transition-all
                    ${loading || !selectedTenant?.id ? 'opacity-55 cursor-not-allowed pointer-events-none' : ''}`}
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
                        <circle cx="12" cy="12" r="10" stroke="white" strokeWidth="3" strokeOpacity="0.3" />
                        <path d="M12 2a10 10 0 0 1 10 10" stroke="white" strokeWidth="3" strokeLinecap="round" />
                      </svg>
                      {it('creating')}
                    </>
                  ) : (
                    <><Plus size={14} />{it('createCode')}</>
                  )}
                </button>
              </div>

            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* ─── Referral Codes Table ─────────────────────────────────────────────────── */
const ReferralCodesTable = ({ codes, loading, error, onRefresh }) => {
  const it = useInfluencerT();
  const { language } = useLanguage();
  const [qrEntry, setQrEntry] = useState(null); // { code, qrUrl }

  const COL_COUNT = 6;

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.22 }}
        className={CARD}
      >
        {/* Table header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#f0f4f8]">
          <h2 className="text-[15px] font-bold text-slate-800 flex items-center gap-2">
            <Tag size={15} className="text-[#0076c0]" />
            {it('referralCodes')}
            {!loading && codes.length > 0 && (
              <span className="ml-1 inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#f0f6ff] border border-blue-100 text-[#0076c0] text-[10px] font-bold">
                {codes.length}
              </span>
            )}
          </h2>
          <button
            onClick={onRefresh}
            disabled={loading}
            className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-400 hover:text-[#0076c0] transition-colors disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            {it('refresh')}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-[13px] table-fixed min-w-[880px]">
            <colgroup>
              <col className="w-14" />
              <col className="w-[18%]" />
              <col className="w-[18%]" />
              <col className="w-[14%]" />
              <col className="w-[16%]" />
              <col />
            </colgroup>
            <thead className="bg-[#fafbfd] border-b border-[#f0f4f8]">
              <tr>
                <TH align="center">{it('colIndex')}</TH>
                <TH>{it('colReferralCode')}</TH>
                <TH>{it('colDiscount')}</TH>
                <TH>{it('colTimesUsed')}</TH>
                <TH>{it('colValidity')}</TH>
                <TH align="right" className="pr-6">{it('colActions')}</TH>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f5f7fa]">
              {loading && <SkeletonRow cols={COL_COUNT} />}

              {!loading && error && (
                <ErrorRow cols={COL_COUNT} message={error} onRetry={onRefresh} />
              )}

              {!loading && !error && codes.length === 0 && (
                <EmptyRow cols={COL_COUNT} message={it('emptyCodes')} />
              )}

              {!loading && !error && codes.map((c, idx) => {
                const usageCount = Number(c.usageCount) || 0;
                const usageLimit = c.usageLimit != null ? Number(c.usageLimit) : null;
                const usagePct   = usageLimit ? Math.min(100, Math.round((usageCount / usageLimit) * 100)) : 0;

                return (
                  <tr key={c.id ?? `${c.code}-${idx}`} className="hover:bg-[#fafbfd] transition-colors">

                    <TD align="center">
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-100 text-slate-500 font-bold text-[12px]">
                        {idx + 1}
                      </span>
                    </TD>

                    <TD>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono font-bold text-[12px] tracking-widest text-slate-800 bg-[#f0f6ff] border border-blue-100 px-2.5 py-1 rounded-lg truncate">
                          {c.code}
                        </span>
                        <CopyCodeButton code={c.code} />
                      </div>
                      {c.status && (
                        <span className={`mt-1.5 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          c.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700'
                            : c.status === 'EXPIRED'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-slate-100 text-slate-500'
                        }`}>
                          {(() => {
                            const key = `status${c.status}`;
                            const translated = it(key);
                            return translated === `${NS}.${key}` ? c.status : translated;
                          })()}
                        </span>
                      )}
                    </TD>

                    <TD>
                      <p className="text-[13px] font-semibold text-slate-700 leading-snug">
                        {formatDiscountLabel(c.discountType, c.discountValue, c.maxDiscountCap, it, language)}
                      </p>
                      {c.perCustomerLimit != null && (
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {it('perCustomerShort', { count: c.perCustomerLimit })}
                        </p>
                      )}
                    </TD>

                    <TD>
                      <div className="flex flex-col gap-1.5 max-w-[140px]">
                        <div className="flex items-baseline gap-0.5">
                          <span className="font-bold text-slate-800">{usageCount}</span>
                          <span className="text-[11px] text-slate-400">
                            /{usageLimit != null ? usageLimit : '∞'}
                          </span>
                        </div>
                        {usageLimit != null && (
                          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                usagePct >= 90 ? 'bg-red-400' :
                                usagePct >= 60 ? 'bg-amber-400' :
                                'bg-emerald-400'
                              }`}
                              style={{ width: `${usagePct}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </TD>

                    <TD>
                      <div className="text-[12px] text-slate-600 leading-relaxed">
                        <p>{formatApiDate(c.validFrom)}</p>
                        <p className="text-slate-400">→ {formatApiDate(c.validUntil)}</p>
                      </div>
                    </TD>

                    <TD align="right" className="pr-6">
                      <div className="inline-flex items-center justify-end gap-2 flex-nowrap">
                        <CopyLinkButton url={c.referralLinkUrl} />
                        <button
                          onClick={() => setQrEntry({ code: c.code, qrUrl: c.referralQrUrl })}
                          title={it('viewQrTitle')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold border bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:border-slate-300 transition-all whitespace-nowrap"
                        >
                          <QrCode size={12} />
                          {it('viewQrCode')}
                        </button>
                      </div>
                    </TD>

                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* QR Modal */}
      {qrEntry && (
        <QRModal
          code={qrEntry.code}
          qrUrl={qrEntry.qrUrl}
          onClose={() => setQrEntry(null)}
        />
      )}
    </>
  );
};

/* ─── Main Dashboard Page ──────────────────────────────────────────────────── */
const InfluencerDashboard = () => {
  const it = useInfluencerT();
  const user        = getInfluencerUser();
  const token       = getInfluencerToken();
  // influencerId comes directly from the login response (user.id) — no API call needed
  const influencerId = getInfluencerId();
  const firstName   = user?.fullName?.split(' ')[0] ?? it('fallbackName');

  const [codes, setCodes]               = useState([]);
  const [codesLoading, setCodesLoading] = useState(true);
  const [codesError, setCodesError]     = useState('');

  /* Tenants — fetched once on mount */
  const [tenants, setTenants]             = useState([]);
  const [tenantsLoading, setTenantsLoading] = useState(true);
  const [tenantsError, setTenantsError]     = useState('');
  /* Single selected tenant — shared across the whole page */
  const [selectedTenant, setSelectedTenant] = useState(null);

  /* ── Fetch tenants — auto-select the first one ── */
  const fetchTenants = useCallback(async () => {
    if (!token) return;
    setTenantsLoading(true);
    setTenantsError('');
    try {
      const data = await getTenants(token);
      setTenants(data);
      if (data.length > 0) {
        setSelectedTenant((prev) => prev ?? data[0]);
      }
    } catch (err) {
      setTenantsError(err.message || it('loadTenantsError'));
    } finally {
      setTenantsLoading(false);
    }
    // `it` omitted from deps on purpose — avoids refetch flash on language switch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  /* ── Fetch referral codes ── */
  const fetchData = useCallback(async () => {
    if (!token) return;
    setCodesLoading(true);
    setCodesError('');
    try {
      const data = await getReferralCodes(token, {
        tenantId:     selectedTenant?.id ?? undefined,
        influencerId: influencerId ?? undefined,
        status:       'ACTIVE',
      });
      setCodes(data);
    } catch (err) {
      setCodesError(err.message || it('loadCodesError'));
    } finally {
      setCodesLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, influencerId, selectedTenant]);

  useEffect(() => {
    fetchTenants();
    fetchData();
  }, [fetchTenants, fetchData]);

  const totalCodes = codes.length;
  const statusLabel = user?.status
    ? (() => {
        const key = `status${user.status}`;
        const translated = it(key);
        return translated === `${NS}.${key}` ? user.status : translated;
      })()
    : it('statusActive');

  return (
    <div className="min-h-screen" style={{ background: PAGE_BG, fontFamily: 'var(--font-primary)' }}>

      {/* ── Sticky navbar ──────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-[#e8ecf2]/80 shadow-[0_1px_4px_rgba(15,23,42,0.04)]">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/">
            <img src={grovitLogo} alt="GrovIT" className="h-8 w-auto object-contain" draggable={false} />
          </Link>

          <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f0f6ff] border border-blue-100 text-[#0076c0] text-[11px] font-bold uppercase tracking-wider">
            <Star size={11} fill="currentColor" />
            {it('portalBadge')}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 ml-auto">
            <InfluencerLanguageSwitcher />

            <div className="hidden sm:block h-5 w-px bg-slate-200 shrink-0" aria-hidden />

            <AvatarInitials name={user?.fullName} size="sm" />
            <div className="hidden sm:block min-w-0">
              <p className="text-[13px] font-semibold text-slate-800 leading-tight truncate max-w-[160px]">
                {user?.fullName ?? it('fallbackName')}
              </p>
              <p className="text-[11px] text-slate-400 truncate max-w-[160px]">{user?.email ?? ''}</p>
            </div>
            <button
              onClick={influencerLogout}
              className="ml-1 flex items-center gap-1.5 px-3 py-2 rounded-xl text-[13px] font-semibold text-slate-500 hover:text-red-500 hover:bg-red-50 transition-all"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">{it('signOut')}</span>
            </button>
          </div>
        </div>
      </header>

      {/* ── Main ───────────────────────────────────────────────────────── */}
      <main className="max-w-6xl mx-auto px-6 py-10 space-y-8">

        {/* Welcome banner */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative overflow-hidden rounded-[20px] bg-gradient-to-r from-[#0076c0] to-[#4f46e5] p-8 text-white shadow-[0_8px_32px_rgba(0,118,192,0.22)]"
        >
          <div className="absolute -top-12 -right-12 w-[240px] h-[240px] rounded-full bg-white/[0.06]" />
          <div className="absolute -bottom-14 -right-6 w-[180px] h-[180px] rounded-full bg-white/[0.04]" />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-1.5 bg-white/[0.15] border border-white/20 text-white/90 text-[11px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-full mb-4">
                <Star size={11} fill="currentColor" />
                {it('portalBadge')}
              </div>
              <h1 className="text-[28px] font-bold text-white leading-tight mb-1" style={{ fontFamily: 'var(--font-primary)' }}>
                {it('welcomeBack', { name: firstName })}
              </h1>
              <p className="text-white/70 text-[14px]">{it('welcomeSubtitle')}</p>
            </div>

            <div className="flex items-center gap-4 bg-white/10 border border-white/20 rounded-2xl px-5 py-4 shrink-0">
              <AvatarInitials name={user?.fullName} size="lg" />
              <div>
                <p className="text-[15px] font-bold text-white leading-tight">{user?.fullName ?? '—'}</p>
                <p className="text-white/60 text-[12px] mt-0.5">{user?.email ?? '—'}</p>
                <span className="mt-2 inline-flex items-center gap-1 bg-emerald-400/20 border border-emerald-300/30 text-emerald-200 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {statusLabel}
                </span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* ── Business selector + Active Codes — compact unified bar ── */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.05 }}
          className={`${CARD} px-5 py-3.5 flex items-center gap-4`}
        >
          {/* Business icon */}
          <div className="w-8 h-8 rounded-lg bg-[#f0f6ff] flex items-center justify-center shrink-0">
            <Building2 size={15} className="text-[#0076c0]" />
          </div>

          {/* Label */}
          <span className="text-[12px] font-semibold text-slate-400 whitespace-nowrap shrink-0">{it('business')}</span>

          {/* Dropdown */}
          <div className="relative flex-1 min-w-0">
            {tenantsLoading ? (
              <div className="h-8 w-40 bg-slate-100 rounded-lg animate-pulse" />
            ) : tenantsError ? (
              <p className="text-[12px] text-red-500 truncate">{tenantsError}</p>
            ) : tenants.length === 0 ? (
              <p className="text-[12px] text-amber-600">{it('noBusinesses')}</p>
            ) : (
              <div className="relative">
                <select
                  value={selectedTenant?.id ?? ''}
                  onChange={(e) => {
                    const tenant = tenants.find((x) => String(x.id) === e.target.value);
                    setSelectedTenant(tenant ?? null);
                  }}
                  className="w-full h-9 rounded-lg border border-slate-200 bg-slate-50 text-[13px] font-semibold text-slate-800 appearance-none cursor-pointer outline-none focus:ring-2 focus:ring-[#0076c0]/30 focus:border-[#0076c0] transition-all"
                  style={{ paddingLeft: '0.75rem', paddingRight: '2rem' }}
                >
                  {tenants.map((tenant) => (
                    <option key={tenant.id} value={String(tenant.id)}>{tenant.name}</option>
                  ))}
                </select>
                <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            )}
          </div>

          {/* Mapping status badge */}
          {selectedTenant?.mappingStatus && (
            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border whitespace-nowrap shrink-0 ${
              selectedTenant.mappingStatus === 'ACTIVE'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                : 'bg-slate-100 text-slate-500 border-slate-200'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                selectedTenant.mappingStatus === 'ACTIVE' ? 'bg-emerald-500' : 'bg-slate-400'
              }`} />
              {(() => {
                const key = `status${selectedTenant.mappingStatus}`;
                const translated = it(key);
                return translated === `${NS}.${key}` ? selectedTenant.mappingStatus : translated;
              })()}
            </span>
          )}

          {/* Divider */}
          <div className="w-px h-7 bg-slate-200 shrink-0" />

          {/* Active codes KPI */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#0076c0] to-[#2563eb] flex items-center justify-center shadow-[0_2px_8px_-2px_rgba(0,118,192,0.4)]">
              <Tag size={14} className="text-white" />
            </div>
            <div>
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider leading-none">{it('activeCodes')}</p>
              {codesLoading
                ? <div className="mt-1 h-5 w-6 bg-slate-100 rounded animate-pulse" />
                : <p className="text-[20px] font-extrabold text-slate-800 leading-none tabular-nums mt-0.5">{totalCodes}</p>
              }
            </div>
          </div>
        </motion.div>

        {/* Create code panel — receives selected tenant from page-level dropdown */}
        <CreateCodePanel
          onCreated={fetchData}
          influencerId={influencerId}
          selectedTenant={selectedTenant}
        />

        {/* Referral Codes table */}
        <ReferralCodesTable
          codes={codes}
          loading={codesLoading}
          error={codesError}
          onRefresh={fetchData}
        />

      </main>

    </div>
  );
};

export default InfluencerDashboard;
