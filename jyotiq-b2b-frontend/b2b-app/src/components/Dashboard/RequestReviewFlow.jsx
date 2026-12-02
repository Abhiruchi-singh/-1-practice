import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search, MessageCircle, Mail, Smartphone, CheckCircle2,
  Lightbulb, Loader2, Send, ChevronDown, X,
} from 'lucide-react';
import { useToast } from '../shared/Toast';
import reviewService from '../../services/reviewService';
import marketingService from '../../services/marketingService';
import PageWrapper from '../Layout/PageWrapper';
import { SubPageWrapper } from '../ui';
import { useLanguage } from '../../i18n';
import { getAuthItem } from '../../utils/authSessionStorage.js';
import { getFeedbackReviewBaseUrl } from '../../config/apiEndpoints.js';

const SESSION_OPTIONS = ['PLR Session', 'Astrology Consultancy', 'Numerology'];
const CONTACTS_PAGE_SIZE = 500;
const FEEDBACK_LINK_BASE = getFeedbackReviewBaseUrl();
const MOBILE_MIN_DIGITS = 10;

const normalizeMobileDigits = (value) => String(value ?? '').replace(/\D/g, '');

const isValidMobile = (value) => {
  const digits = normalizeMobileDigits(value);
  return digits.length >= MOBILE_MIN_DIGITS;
};

const isValidSessionType = (value) => SESSION_OPTIONS.includes(value);

const getContactInitial = (name) => {
  const trimmed = String(name ?? '').trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : '?';
};

const normalizeSearchContact = (contact, t) => {
  const mobile = String(contact?.contact_number ?? contact?.mobile ?? '').trim();
  const name = (contact?.contact_name || contact?.name || mobile || t('reviews.unnamedContact')).trim();
  return {
    id: contact?.id ?? contact?.contact_id,
    name,
    mobile,
    email: (contact?.contact_email ?? contact?.email ?? '').trim(),
    gender: contact?.gender ?? null,
  };
};

// ── Client Search Dropdown (getContacts API) ──────────────────────────────────
const UserSearchDropdown = ({ onSelect, error, onBlur }) => {
  const { t } = useLanguage();
  const [contacts, setContacts] = useState([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [fetchError, setFetchError] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    const fetchContacts = async () => {
      const userid = marketingService.getUserIdFromToken();
      if (!userid) {
        setFetchError(t('reviews.unableToLoadClientsSignIn'));
        setContacts([]);
        return;
      }

      try {
        setLoadingContacts(true);
        setFetchError(null);
        const data = await marketingService.getContacts(1, CONTACTS_PAGE_SIZE);
        if (cancelled) return;

        const success =
          data?.responseCode === '00' ||
          data?.success === true ||
          Array.isArray(data?.data);

        if (!success) {
          setFetchError(data?.responseMessage || t('reviews.failedToLoadClients'));
          setContacts([]);
          return;
        }

        const raw = Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data?.contacts)
            ? data.contacts
            : [];

        setContacts(
          raw
            .map((c) => normalizeSearchContact(c, t))
            .filter((c) => c.id != null && c.mobile),
        );
      } catch (err) {
        if (!cancelled) {
          console.error('Failed to fetch contacts:', err);
          setFetchError(t('reviews.unableToLoadClients'));
          setContacts([]);
        }
      } finally {
        if (!cancelled) setLoadingContacts(false);
      }
    };

    fetchContacts();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setIsOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.mobile.includes(query.trim()) ||
        c.email.toLowerCase().includes(q),
    );
  }, [contacts, query]);

  const handleSelect = (contact) => {
    onSelect({ name: contact.name, mobile: contact.mobile });
    setQuery(contact.name);
    setIsOpen(false);
  };

  const handleClear = () => {
    setQuery('');
    onSelect({ name: '', mobile: '' });
  };

  return (
    <div ref={wrapperRef} className="relative">
      <div className="relative">
        {loadingContacts
          ? <Loader2 className="absolute left-3 top-1/2 -translate-y-1/2 text-[#1d4ed8] animate-spin" size={14} />
          : <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8696a0]" size={14} />
        }
        <input
          id="client-search"
          type="text"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setIsOpen(true); }}
          onFocus={() => setIsOpen(true)}
          onBlur={onBlur}
          placeholder={t('reviews.searchClientPlaceholder')}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'client-search-error' : undefined}
          className={`w-full rounded-xl border bg-[#f0f2f5] py-2.5 pl-9 pr-8 text-[13px] font-medium text-[#111b21] outline-none transition-all placeholder:text-[#8696a0] focus:bg-white focus:ring-2 ${
            error
              ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
              : 'border-[#e9edef] focus:border-[#1d4ed8] focus:ring-[#1d4ed8]/20'
          }`}
        />
        {query && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#8696a0] transition-all hover:bg-[#f0f2f5] hover:text-[#111b21]"
          >
            <X size={12} />
          </button>
        )}
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-52 overflow-hidden overflow-y-auto rounded-xl border border-[#e9edef] bg-white shadow-lg">
          {loadingContacts ? (
            <div className="flex items-center justify-center gap-2 px-4 py-4 text-[12px] text-[#667781]">
              <Loader2 className="animate-spin" size={14} /> {t('reviews.loadingClients')}
            </div>
          ) : fetchError ? (
            <div className="px-4 py-4 text-center text-[12px] font-medium text-red-600">{fetchError}</div>
          ) : filtered.length === 0 ? (
            <div className="px-4 py-4 text-center text-[12px] font-medium text-[#667781]">{t('reviews.noClientsFound')}</div>
          ) : (
            filtered.map((contact) => (
              <button
                type="button"
                key={contact.id}
                onClick={() => handleSelect(contact)}
                className="flex w-full items-center gap-2.5 border-b border-[#f0f2f5] px-3 py-2.5 text-left transition-colors last:border-0 hover:bg-[#f8fafc]"
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#dbeafe] text-[11px] font-semibold text-[#1e40af] ring-1 ring-[#93c5fd]">
                  {getContactInitial(contact.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-semibold text-[#111b21]">{contact.name}</p>
                  <p className="truncate text-[10px] text-[#8696a0]">
                    +{contact.mobile}
                    {contact.email && (
                      <>
                        <span className="mx-1 text-[#d1d7db]">·</span>
                        {contact.email}
                      </>
                    )}
                  </p>
                </div>
                {contact.gender && (
                  <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${
                    contact.gender === 'Female' ? 'bg-pink-50 text-pink-600' : 'bg-[#f0f2f5] text-[#54656f]'
                  }`}>
                    {contact.gender}
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};

// ── Session Dropdown ──────────────────────────────────────────────────────────
const SessionDropdown = ({ value, onChange, error, onBlur, inputId = 'session-type' }) => {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setIsOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={wrapperRef} className="relative">
      <button
        id={inputId}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        onBlur={onBlur}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? 'session-type-error' : undefined}
        className={`flex w-full items-center justify-between rounded-xl border bg-[#f0f2f5] px-3 py-2.5 text-left text-[13px] font-medium text-[#111b21] outline-none transition-all focus:ring-2 ${
          error
            ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
            : 'border-[#e9edef] focus:border-[#1d4ed8] focus:ring-[#1d4ed8]/20'
        }`}
      >
        <span className={value ? 'text-[#111b21]' : 'text-[#8696a0]'}>
          {value || t('reviews.selectSessionTypePlaceholder')}
        </span>
        <ChevronDown size={14} className={`text-[#8696a0] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-labelledby={inputId}
          className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-[#e9edef] bg-white shadow-lg"
        >
          {SESSION_OPTIONS.map((opt) => (
            <button
              type="button"
              role="option"
              aria-selected={value === opt}
              key={opt}
              onClick={() => { onChange(opt); setIsOpen(false); }}
              className={`flex w-full items-center justify-between border-b border-[#f0f2f5] px-3 py-2.5 text-left text-[12px] font-medium transition-colors last:border-0 hover:bg-[#f8fafc] ${
                value === opt ? 'bg-[#dbeafe] text-[#1e40af]' : 'text-[#111b21]'
              }`}
            >
              {opt}
              {value === opt && <CheckCircle2 size={14} className="text-[#1d4ed8]" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// ── Step Header ───────────────────────────────────────────────────────────────
const StepHeader = ({ number, title }) => (
  <div className="mb-4 flex items-center gap-3">
    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1d4ed8] text-[11px] font-semibold text-white shadow-sm">
      {number}
    </div>
    <h2 className="text-[14px] font-semibold text-[#111b21]">{title}</h2>
  </div>
);

// ── Main Component ────────────────────────────────────────────────────────────
const RequestReviewFlow = () => {
  const { t } = useLanguage();
  const toast = useToast();
  const [clientName, setClientName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [sessionName, setSessionName] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errors, setErrors] = useState({});

  const tenantId = useMemo(() => {
    try {
      const businessStr = getAuthItem('business');
      const business = businessStr ? JSON.parse(businessStr) : {};
      return business?.id ?? 1;
    } catch {
      return 1;
    }
  }, []);

  const feedbackLink = useMemo(() => {
    const params = new URLSearchParams({ id: String(tenantId) });
    const trimmedName = clientName.trim();
    if (trimmedName) params.set('name', trimmedName);
    return `${FEEDBACK_LINK_BASE}?${params.toString()}`;
  }, [tenantId, clientName]);

  const clearError = (field) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const invalidMobileMessage = t('reviews.invalidWhatsappNumber').replace('{min}', MOBILE_MIN_DIGITS);

  const validateForm = () => {
    const next = {};
    const trimmedName = clientName.trim();
    const mobileDigits = normalizeMobileDigits(mobileNumber);

    if (!trimmedName) {
      next.client = t('reviews.pleaseSelectClient');
    }
    if (!isValidMobile(mobileNumber)) {
      next.mobile = invalidMobileMessage;
    }
    if (!sessionName.trim()) {
      next.session = t('reviews.sessionTypeRequired');
    } else if (!isValidSessionType(sessionName)) {
      next.session = t('reviews.selectValidSessionType');
    }

    setErrors(next);
    return { valid: Object.keys(next).length === 0, fieldErrors: next };
  };

  const handleUserSelect = ({ name, mobile }) => {
    setClientName(name);
    setMobileNumber(mobile);
    clearError('client');
    clearError('mobile');
  };

  const handleSessionChange = (value) => {
    setSessionName(value);
    clearError('session');
  };

  const handleSendRequest = async (e) => {
    e?.preventDefault?.();
    if (isSending) return;
    const { valid, fieldErrors } = validateForm();
    if (!valid) {
      toast.error(
        fieldErrors.client ||
          fieldErrors.mobile ||
          fieldErrors.session ||
          t('reviews.completeRequiredFields'),
      );
      return;
    }

    const mobileDigits = normalizeMobileDigits(mobileNumber);

    try {
      setIsSending(true);
      const payload = {
        mobileNumber: mobileDigits,
        sessionName,
        feedbackLink,
        tenantId,
      };
      const res = await reviewService.requestReview(payload);

      if (res && (res.responseCode === '00' || res.responseCode === 200)) {
        toast.success(t('reviews.reviewRequestSentSuccess'));
        setErrors({});
      } else {
        toast.error(res?.responseMessage || t('reviews.failedToSendRequest'));
      }
    } catch (err) {
      console.error(err);
      toast.error(t('reviews.errorSendingRequest'));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <PageWrapper
      title={t('reviews.requestFlowTitle')}
      subtitle={t('reviews.requestFlowSubtitle')}
      icon={Send}
      contentClass="min-h-0"
    >
      <SubPageWrapper innerClassName="space-y-3">
          <div className="rounded-2xl border border-[#e9edef] bg-white p-4 shadow-sm md:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
              <div className="min-w-0 lg:max-w-md">
                <h3 className="text-[13px] font-semibold text-[#111b21]">{t('reviews.requestStatistics')}</h3>
                <p className="mt-1 text-[11px] leading-relaxed text-[#667781]">
                  {t('reviews.performanceStatsIntro')}{' '}
                  <span className="font-semibold text-[#1e40af]">{t('reviews.performanceStatsBetter')}</span> {t('reviews.performanceStatsSuffix')}
                </p>
              </div>
              <div className="w-full shrink-0 lg:max-w-sm xl:max-w-md">
                <div className="mb-1.5 flex items-end justify-between gap-4">
                  <span className="text-[11px] font-medium text-[#667781]">{t('reviews.responseRate')}</span>
                  <span className="text-2xl font-semibold tabular-nums text-[#1e40af]">68%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#f0f2f5]">
                  <div className="h-full w-[68%] rounded-full bg-[#1d4ed8]" />
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-start gap-3 xl:flex-row">
            <form
              id="request-review-form"
              noValidate
              onSubmit={handleSendRequest}
              className="w-full flex-1 space-y-3"
            >
              <div className="rounded-2xl border border-[#e9edef] bg-white p-4 shadow-sm md:p-5">
                <StepHeader number="1" title={t('reviews.clientSessionDetailsStep')} />

                <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-1.5 md:col-span-2">
                    <label htmlFor="client-search" className="ml-0.5 text-[11px] font-medium text-[#667781]">
                      {t('reviews.searchClientLabel')} <span className="text-red-500" aria-hidden>*</span>
                    </label>
                    <UserSearchDropdown
                      onSelect={handleUserSelect}
                      error={errors.client}
                      onBlur={() => {
                        if (!clientName.trim()) {
                          setErrors((prev) => ({ ...prev, client: t('reviews.pleaseSelectClient') }));
                        }
                      }}
                    />
                    {errors.client && (
                      <p id="client-search-error" role="alert" className="ml-0.5 text-[11px] font-medium text-red-600">
                        {errors.client}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="mobile-number" className="ml-0.5 text-[11px] font-medium text-[#667781]">
                      {t('reviews.mobileWhatsappLabel')} <span className="text-red-500" aria-hidden>*</span>
                    </label>
                    <div className="relative">
                      <Smartphone className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8696a0]" size={13} />
                      <input
                        id="mobile-number"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel"
                        required
                        value={mobileNumber}
                        onChange={(e) => {
                          setMobileNumber(e.target.value);
                          clearError('mobile');
                        }}
                        onBlur={(e) => {
                          if (!isValidMobile(e.target.value)) {
                            setErrors((prev) => ({
                              ...prev,
                              mobile: invalidMobileMessage,
                            }));
                          }
                        }}
                        placeholder={t('reviews.autoFilledFromClient')}
                        aria-invalid={Boolean(errors.mobile)}
                        aria-describedby={errors.mobile ? 'mobile-number-error' : undefined}
                        className={`w-full rounded-xl border bg-[#f0f2f5] py-2.5 pl-9 pr-3 text-[13px] font-medium text-[#111b21] outline-none transition-all placeholder:text-[#8696a0] focus:bg-white focus:ring-2 ${
                          errors.mobile
                            ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                            : 'border-[#e9edef] focus:border-[#1d4ed8] focus:ring-[#1d4ed8]/20'
                        }`}
                      />
                    </div>
                    {errors.mobile && (
                      <p id="mobile-number-error" role="alert" className="ml-0.5 text-[11px] font-medium text-red-600">
                        {errors.mobile}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="session-type" className="ml-0.5 text-[11px] font-medium text-[#667781]">
                      {t('reviews.sessionTypeLabel')} <span className="text-red-500" aria-hidden>*</span>
                    </label>
                    <SessionDropdown
                      inputId="session-type"
                      value={sessionName}
                      onChange={handleSessionChange}
                      error={errors.session}
                      onBlur={() => {
                        if (!sessionName.trim()) {
                          setErrors((prev) => ({ ...prev, session: t('reviews.sessionTypeRequired') }));
                        } else if (!isValidSessionType(sessionName)) {
                          setErrors((prev) => ({
                            ...prev,
                            session: t('reviews.selectValidSessionType'),
                          }));
                        }
                      }}
                    />
                    {errors.session && (
                      <p id="session-type-error" role="alert" className="ml-0.5 text-[11px] font-medium text-red-600">
                        {errors.session}
                      </p>
                    )}
                  </div>
                </div>

                {clientName && (
                  <div className="flex items-center justify-between rounded-xl border border-[#93c5fd] bg-[#dbeafe] p-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-white bg-white text-[11px] font-semibold text-[#1e40af] shadow-sm ring-1 ring-[#93c5fd]">
                        {clientName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[12px] font-semibold text-[#111b21]">{clientName}</p>
                        <p className="mt-0.5 text-[10px] text-[#667781]">
                          {mobileNumber && <span>{mobileNumber}</span>}
                          {sessionName && <span className="ml-1.5">· {sessionName}</span>}
                        </p>
                      </div>
                    </div>
                    <CheckCircle2 size={18} className="shrink-0 text-[#1d4ed8]" />
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[#e9edef] bg-white p-4 shadow-sm md:p-5">
                <StepHeader number="2" title={t('reviews.communicationChannelStep')} />
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  <button
                    type="button"
                    className="flex scale-[1.01] flex-col items-center justify-center gap-2 rounded-xl border-2 border-[#1d4ed8] bg-white p-3 text-[11px] font-semibold text-[#1e40af] shadow-sm ring-1 ring-[#93c5fd] transition-all sm:p-4"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1d4ed8] text-white shadow-md">
                      <MessageCircle size={18} />
                    </div>
                    WhatsApp
                  </button>
                  <button
                    type="button"
                    disabled
                    className="flex cursor-not-allowed flex-col items-center justify-center gap-2 rounded-xl border border-[#e9edef] bg-[#f0f2f5] p-3 text-[11px] font-semibold text-[#8696a0] opacity-50 sm:p-4"
                  >
                    <Smartphone size={16} />
                    SMS
                    <span className="-mt-1 text-[9px] font-medium text-[#8696a0]">{t('reviews.comingSoon')}</span>
                  </button>
                  <button
                    type="button"
                    disabled
                    className="flex cursor-not-allowed flex-col items-center justify-center gap-2 rounded-xl border border-[#e9edef] bg-[#f0f2f5] p-3 text-[11px] font-semibold text-[#8696a0] opacity-50 sm:p-4"
                  >
                    <Mail size={16} />
                    {t('reviews.emailChannel')}
                    <span className="-mt-1 text-[9px] font-medium text-[#8696a0]">{t('reviews.comingSoon')}</span>
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-[#e9edef] bg-white p-4 shadow-sm md:p-5">
                <StepHeader number="3" title={t('reviews.messagePreviewStep')} />

                <div className="mb-4 rounded-xl border border-[#e9edef] bg-[#efeae2] p-4 text-[12px] leading-relaxed text-[#3b4a54]">
                  {t('reviews.messagePreviewGreeting')}{' '}
                  <span className="font-semibold text-[#1e40af]">{clientName || '[Client]'}</span>
                  {t('reviews.messagePreviewThanksPrefix')}{' '}
                  <span className="font-semibold text-[#1e40af]">{sessionName || '[Session]'}</span>
                  {' '}{t('reviews.messagePreviewSessionSuffix')}{' '}
                  <span className="break-all font-medium text-[#027eb5] underline">{feedbackLink}</span>
                </div>

                <button
                  type="submit"
                  disabled={isSending}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1d4ed8] py-3 text-[14px] font-semibold text-white shadow-md transition-all hover:bg-[#1e40af] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSending ? (
                    <>
                      <Loader2 className="animate-spin" size={16} /> {t('reviews.sendingEllipsis')}
                    </>
                  ) : (
                    <>
                      <Send size={15} /> {t('reviews.sendReviewRequest')}
                    </>
                  )}
                </button>
              </div>
            </form>

            <div className="w-full space-y-3 xl:w-[320px] xl:shrink-0">
              <div className="mx-auto w-full max-w-[min(280px,100%)]">
                <div className="relative overflow-hidden rounded-[1.75rem] border-[5px] border-[#2a3942] bg-[#111b21] p-2 shadow-xl">
                  <div
                    className="pointer-events-none absolute left-1/2 top-0 z-20 h-3 w-14 -translate-x-1/2 rounded-b-lg bg-[#111b21]"
                    aria-hidden
                  />
                  {/* Portrait device frame ≈ 9 : 19.5 (common smartphone) */}
                  <div className="relative flex aspect-[9/19.5] w-full flex-col overflow-hidden rounded-[1.2rem] bg-[#efeae2]">
                    <div className="flex shrink-0 items-center gap-2 bg-[#1e3a8a] px-3 pb-2.5 pt-6">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/25 bg-[#dfe5e7] text-[10px] font-semibold text-[#54656f]">
                        {clientName ? clientName.charAt(0).toUpperCase() : 'J'}
                      </div>
                      <div className="min-w-0">
                        <h4 className="truncate text-[11px] font-semibold text-white">GrovIT Assistant</h4>
                        <p className="text-[8px] font-medium text-[#93c5fd]">Online</p>
                      </div>
                    </div>

                    <div className="flex min-h-0 flex-1 flex-col justify-end overflow-y-auto p-2.5 sm:p-3">
                      <div className="ml-4 max-w-[92%] self-end rounded-lg rounded-tr-none bg-white p-2.5 shadow-sm sm:ml-6 sm:p-3">
                        <h5 className="mb-0.5 text-[9px] font-semibold text-[#3b82f6] sm:text-[10px]">GrovIT</h5>
                        <p className="text-[9px] leading-relaxed text-[#3b4a54] sm:text-[10px]">
                          Hi {clientName || '[Client]'}, thank you for your {sessionName || '[Session]'} session. Please share your feedback here:{' '}
                          <span className="break-all text-[#027eb5]">{feedbackLink}</span>
                        </p>
                        <p className="mt-1 text-right text-[7px] text-[#8696a0] sm:text-[8px]">14:02</p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 border-t border-black/5 bg-[#f0f2f5] p-2">
                      <div className="h-7 flex-1 rounded-full border border-[#e9edef] bg-white sm:h-8" />
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1d4ed8] text-white shadow-sm sm:h-8 sm:w-8">
                        <MessageCircle size={13} fill="currentColor" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="relative overflow-hidden rounded-2xl border border-[#93c5fd] bg-[#dbeafe] p-4 text-[#1e40af]">
                <div className="mb-2 flex items-center gap-2">
                  <Lightbulb size={15} className="text-[#1e40af]" />
                  <h4 className="text-[12px] font-semibold text-[#111b21]">Expert tip</h4>
                </div>
                <p className="text-[11px] font-medium leading-relaxed text-[#3b4a54]">
                  Messages mentioning the{' '}
                  <span className="font-semibold text-[#1e40af]">specific session type</span> get{' '}
                  <span className="rounded bg-[#1d4ed8] px-1.5 py-0.5 text-[10px] font-semibold text-white">15% higher</span>{' '}
                  engagement.
                </p>
              </div>
            </div>
          </div>
      </SubPageWrapper>
    </PageWrapper>
  );
};

export default RequestReviewFlow;