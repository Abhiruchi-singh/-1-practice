import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Mail,
  Send,
  Loader2,
  Link2,
  AlertTriangle,
  History,
  Inbox,
  RefreshCw,
  MailOpen,
  MousePointerClick,
  Video,
  Bell,
  Pencil,
  ChevronDown,
  Braces,
} from 'lucide-react';
import { useLanguage } from '../../i18n';
import { useToast } from '../shared/Toast';
import emailService from '../../services/emailService';
import emailLogsService from '../../services/emailLogsService';
import EmailRichTextEditor from '../Email/create/EmailRichTextEditor';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Escape a string for safe insertion into HTML text content. */
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Escape a string for safe use as an HTML attribute value (e.g. href). */
function escapeAttr(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;');
}

/* ─────────────────────── booking variables ─────────────────────── */

/**
 * Build the variable map from a booking + astrologer name.
 * Each value is a plain string (not HTML-escaped here — escaping happens at insert time).
 */
function buildVariables(booking, astrologerName, t) {
  const meetLink = String(booking?.meet_link || '').trim();
  return {
    customer_name: String(booking?.name || t('bookingComposeEmail.clientFallback')),
    astrologer_name: String(astrologerName || t('bookingComposeEmail.astrologerFallback')),
    booking_id: String(booking?.booking_id ?? booking?.s_no ?? booking?.pk_id ?? ''),
    consultation_date: String(booking?.scheduled_date || ''),
    consultation_time: String(booking?.scheduled_time || ''),
    duration: booking?.duration ? String(booking.duration) : '',
    google_meet_link: meetLink,
  };
}

/** Variable metadata for the insert-variable dropdown (label + token). */
const VARIABLE_DEFS = [
  { token: 'customer_name', labelKey: 'bookingComposeEmail.varCustomerName' },
  { token: 'astrologer_name', labelKey: 'bookingComposeEmail.varAstrologerName' },
  { token: 'booking_id', labelKey: 'bookingComposeEmail.varBookingId' },
  { token: 'consultation_date', labelKey: 'bookingComposeEmail.varConsultationDate' },
  { token: 'consultation_time', labelKey: 'bookingComposeEmail.varConsultationTime' },
  { token: 'duration', labelKey: 'bookingComposeEmail.varDuration' },
  { token: 'google_meet_link', labelKey: 'bookingComposeEmail.varGoogleMeetLink' },
];

/* ─────────────────────── email templates ─────────────────────── */

/**
 * Template 1: Google Meet Link
 * Shares the meet link + consultation details.
 */
function buildMeetLinkTemplate(vars, t) {
  const v = (k) => escapeHtml(vars[k] || '');
  const meetLink = vars.google_meet_link;
  const meetLinkHtml = meetLink
    ? `<p><a href="${escapeAttr(meetLink)}">${escapeHtml(meetLink)}</a></p>`
    : `<p>${escapeHtml(t('bookingComposeEmail.noMeetLinkPlaceholder'))}</p>`;

  const subject = t('bookingComposeEmail.tmplMeetLinkSubject');

  const body = [
    `<p>${t('bookingComposeEmail.tmplSalutation').replace('{name}', v('customer_name'))}</p>`,
    `<p>${t('bookingComposeEmail.tmplMeetLinkIntro').replace('{name}', v('astrologer_name'))}</p>`,
    `<p><strong>${t('bookingComposeEmail.tmplConsultationDetails')}</strong></p>`,
    `<ul>`,
    `<li><strong>${t('bookingComposeEmail.tmplFieldDate')}:</strong> ${v('consultation_date')}</li>`,
    `<li><strong>${t('bookingComposeEmail.tmplFieldTime')}:</strong> ${v('consultation_time')}</li>`,
    `<li><strong>${t('bookingComposeEmail.tmplFieldDuration')}:</strong> ${v('duration')}</li>`,
    `<li><strong>${t('bookingComposeEmail.tmplFieldBookingId')}:</strong> ${v('booking_id')}</li>`,
    `</ul>`,
    `<p><strong>${t('bookingComposeEmail.tmplMeetLinkLabel')}:</strong></p>`,
    meetLinkHtml,
    `<p>${t('bookingComposeEmail.tmplMeetLinkNote')}</p>`,
    `<p>${t('bookingComposeEmail.tmplLookingForward')}</p>`,
    `<p>${t('bookingComposeEmail.tmplRegards')}</p>`,
    `<p>${v('astrologer_name')}</p>`,
  ].join('');

  return { subject, body };
}

/**
 * Template 2: Consultation Reminder
 * Reminds the customer about the upcoming consultation.
 */
function buildReminderTemplate(vars, t) {
  const v = (k) => escapeHtml(vars[k] || '');
  const meetLink = vars.google_meet_link;
  const meetLinkHtml = meetLink
    ? `<p><a href="${escapeAttr(meetLink)}">${escapeHtml(meetLink)}</a></p>`
    : `<p>${escapeHtml(t('bookingComposeEmail.noMeetLinkPlaceholder'))}</p>`;

  const subject = t('bookingComposeEmail.tmplReminderSubject').replace(
    '{date}',
    v('consultation_date'),
  );

  const body = [
    `<p>${t('bookingComposeEmail.tmplSalutation').replace('{name}', v('customer_name'))}</p>`,
    `<p>${t('bookingComposeEmail.tmplReminderIntro').replace('{name}', v('astrologer_name'))}</p>`,
    `<p><strong>${t('bookingComposeEmail.tmplFieldDate')}:</strong> ${v('consultation_date')}</p>`,
    `<p><strong>${t('bookingComposeEmail.tmplFieldTime')}:</strong> ${v('consultation_time')}</p>`,
    `<p><strong>${t('bookingComposeEmail.tmplFieldDuration')}:</strong> ${v('duration')}</p>`,
    `<p><strong>${t('bookingComposeEmail.tmplMeetLinkLabel')}:</strong></p>`,
    meetLinkHtml,
    `<p>${t('bookingComposeEmail.tmplReminderNote')}</p>`,
    `<p>${t('bookingComposeEmail.tmplLookingForward')}</p>`,
    `<p>${t('bookingComposeEmail.tmplRegards')}</p>`,
    `<p>${v('astrologer_name')}</p>`,
  ].join('');

  return { subject, body };
}

/**
 * Template 3: Custom Email
 * Editable body with a recommended default. Variables are resolved.
 */
function buildCustomTemplate(vars, t) {
  const v = (k) => escapeHtml(vars[k] || '');

  const subject = t('bookingComposeEmail.tmplCustomSubject');

  const body = [
    `<p>${t('bookingComposeEmail.tmplSalutation').replace('{name}', v('customer_name'))}</p>`,
    `<p>${t('bookingComposeEmail.tmplCustomPlaceholder')}</p>`,
    `<p>${t('bookingComposeEmail.tmplRegards')}</p>`,
    `<p>${v('astrologer_name')}</p>`,
  ].join('');

  return { subject, body };
}

/** Template registry — id, icon, label, description, builder. */
function getTemplateDefinitions(t) {
  return [
    {
      id: 'meet_link',
      icon: Video,
      labelKey: 'bookingComposeEmail.tmplMeetLinkLabel_short',
      descKey: 'bookingComposeEmail.tmplMeetLinkDesc',
      build: (vars) => buildMeetLinkTemplate(vars, t),
    },
    {
      id: 'reminder',
      icon: Bell,
      labelKey: 'bookingComposeEmail.tmplReminderLabel_short',
      descKey: 'bookingComposeEmail.tmplReminderDesc',
      build: (vars) => buildReminderTemplate(vars, t),
    },
    {
      id: 'custom',
      icon: Pencil,
      labelKey: 'bookingComposeEmail.tmplCustomLabel_short',
      descKey: 'bookingComposeEmail.tmplCustomDesc',
      build: (vars) => buildCustomTemplate(vars, t),
    },
  ];
}

/* ─────────────────────── email history tab ─────────────────────── */

const STATUS_STYLES = {
  sent: 'bg-blue-50 text-blue-700 border-blue-200',
  delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  failed: 'bg-rose-50 text-rose-700 border-rose-200',
  bounced: 'bg-rose-50 text-rose-700 border-rose-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  opened: 'bg-violet-50 text-violet-700 border-violet-200',
  clicked: 'bg-violet-50 text-violet-700 border-violet-200',
};

function formatLogDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Email History tab content — fetches and displays delivery logs for the recipient. */
function EmailHistoryTab({ recipientEmail }) {
  const { t } = useLanguage();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [userFound, setUserFound] = useState(true);

  const fetchLogs = async () => {
    const email = String(recipientEmail || '').trim();
    if (!EMAIL_REGEX.test(email)) {
      setError(t('bookingComposeEmail.historyNoEmail'));
      setLogs([]);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const result = await emailLogsService.fetchEmailLogsByEmail({
        email,
        limit: 50,
        offset: 0,
        includeCampaigns: true,
        status: 'sent',
      });
      const all = [...result.transactional, ...result.campaigns].sort((a, b) => {
        const da = a.sentAt ? new Date(a.sentAt).getTime() : 0;
        const db = b.sentAt ? new Date(b.sentAt).getTime() : 0;
        return db - da;
      });
      setLogs(all);
      setUserFound(result.userFound);
    } catch (err) {
      setError(err?.message || t('bookingComposeEmail.historyError'));
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      const email = String(recipientEmail || '').trim();
      if (!EMAIL_REGEX.test(email)) {
        if (!cancelled) {
          setError(t('bookingComposeEmail.historyNoEmail'));
          setLogs([]);
        }
        return;
      }
      try {
        if (!cancelled) {
          setLoading(true);
          setError(null);
        }
        const result = await emailLogsService.fetchEmailLogsByEmail({
          email,
          limit: 50,
          offset: 0,
          includeCampaigns: true,
          status: 'sent',
        });
        if (cancelled) return;
        const all = [...result.transactional, ...result.campaigns].sort((a, b) => {
          const da = a.sentAt ? new Date(a.sentAt).getTime() : 0;
          const db = b.sentAt ? new Date(b.sentAt).getTime() : 0;
          return db - da;
        });
        setLogs(all);
        setUserFound(result.userFound);
      } catch (err) {
        if (cancelled) return;
        setError(err?.message || t('bookingComposeEmail.historyError'));
        setLogs([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [recipientEmail, t]);

  if (loading) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-slate-400">
        <Loader2 size={24} className="animate-spin text-[#1d4ed8]" />
        <p className="text-[12px] font-medium">{t('bookingComposeEmail.historyLoading')}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 py-12 px-4 text-center">
        <AlertTriangle size={24} className="text-rose-400" />
        <p className="text-[12px] font-medium text-rose-600">{error}</p>
        <button
          type="button"
          onClick={fetchLogs}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
        >
          <RefreshCw size={12} /> {t('bookingComposeEmail.historyRetry')}
        </button>
      </div>
    );
  }

  if (!userFound && logs.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12 px-4 text-center">
        <Inbox size={28} className="text-slate-300" />
        <p className="text-[12px] font-medium text-slate-500">
          {t('bookingComposeEmail.historyUserNotFound')}
        </p>
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12 px-4 text-center">
        <Inbox size={28} className="text-slate-300" />
        <p className="text-[12px] font-medium text-slate-500">
          {t('bookingComposeEmail.historyEmpty')}
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center justify-between px-1 pb-2">
        <p className="text-[11px] font-semibold text-slate-500">
          {t('bookingComposeEmail.historyCount').replace('{count}', String(logs.length))}
        </p>
        <button
          type="button"
          onClick={fetchLogs}
          className="inline-flex items-center gap-1 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          title={t('bookingComposeEmail.historyRefresh')}
        >
          <RefreshCw size={13} />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto custom-scrollbar pr-1">
        {logs.map((log) => {
          const isCampaign = log.source === 'campaign';
          const statusKey = String(log.status || 'sent').toLowerCase();
          const statusStyle = STATUS_STYLES[statusKey] || STATUS_STYLES.sent;
          return (
            <div
              key={`${log.source}-${log.id}`}
              className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-semibold text-slate-900">
                    {log.subject || t('bookingComposeEmail.historyNoSubject')}
                  </p>
                  <p className="mt-0.5 truncate text-[10px] text-slate-500">
                    {t('bookingComposeEmail.historyTo').replace('{email}', log.email)}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase ${statusStyle}`}
                >
                  {statusKey}
                </span>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Mail size={10} />
                  {formatLogDate(log.sentAt)}
                </span>
                {isCampaign ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-1.5 py-0.5 font-semibold text-violet-700">
                    {t('bookingComposeEmail.historySourceCampaign')}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-1.5 py-0.5 font-semibold text-blue-700">
                    {t('bookingComposeEmail.historySourceTransactional')}
                  </span>
                )}
                {isCampaign && log.campaignName && (
                  <span className="truncate font-medium text-slate-600">
                    {t('bookingComposeEmail.historyCampaign').replace('{name}', log.campaignName)}
                  </span>
                )}
                {!isCampaign && log.templateName && (
                  <span className="truncate font-medium text-slate-600">
                    {t('bookingComposeEmail.historyTemplate').replace('{name}', log.templateName)}
                  </span>
                )}
              </div>

              {isCampaign && (log.openCount > 0 || log.clickCount > 0) && (
                <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px]">
                  {log.openCount > 0 && (
                    <span className="inline-flex items-center gap-1 font-semibold text-violet-700">
                      <MailOpen size={11} />
                      {t('bookingComposeEmail.historyOpens').replace('{count}', String(log.openCount))}
                    </span>
                  )}
                  {log.clickCount > 0 && (
                    <span className="inline-flex items-center gap-1 font-semibold text-blue-700">
                      <MousePointerClick size={11} />
                      {t('bookingComposeEmail.historyClicks').replace('{count}', String(log.clickCount))}
                    </span>
                  )}
                </div>
              )}

              {log.error && (
                <p className="mt-2 rounded-lg bg-rose-50 px-2 py-1 text-[10px] font-medium text-rose-600">
                  {log.error}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─────────────────────── variable insert dropdown ─────────────────────── */

/** Dropdown to insert a booking variable at the cursor in the rich text editor. */
function VariableInsertDropdown({ variables, onInsert, t }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const handleSelect = (token) => {
    onInsert(token);
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-slate-600 transition-colors hover:bg-slate-50"
        title={t('bookingComposeEmail.insertVariableTitle')}
      >
        <Braces size={11} />
        {t('bookingComposeEmail.insertVariable')}
        <ChevronDown size={10} />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-20 mt-1 w-52 rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
          {VARIABLE_DEFS.map((def) => {
            const value = variables[def.token] || '';
            const label = t(def.labelKey);
            return (
              <button
                key={def.token}
                type="button"
                onClick={() => handleSelect(def.token)}
                disabled={!value}
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[11px] transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="font-semibold text-slate-700">{label}</span>
                <span className="truncate text-[10px] text-slate-400">
                  {value ? `{{${def.token}}}` : '—'}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────── main drawer ─────────────────────── */

/**
 * Right-side slide-over drawer to compose and send a custom email to a booking's client.
 * Two tabs: "New Email" (compose + send with 3 templates) and "Email History" (delivery logs).
 */
export default function ComposeEmailDrawer({ isOpen, booking, onClose, astrologerName }) {
  const { t } = useLanguage();
  const toast = useToast();
  const editorRef = useRef(null);

  const variables = booking
    ? buildVariables(booking, astrologerName, t)
    : {};

  const templates = getTemplateDefinitions(t);

  // Default to the "meet_link" template (most common use case after booking).
  const [selectedTemplate, setSelectedTemplate] = useState('meet_link');
  const [activeTab, setActiveTab] = useState('compose');
  const [toEmail, setToEmail] = useState(() => booking?.booking_user_email || '');
  const [toName, setToName] = useState(() => booking?.name || '');

  const initialEmail = (() => {
    if (!booking) return { subject: '', body: '' };
    const tmpl = templates.find((x) => x.id === 'meet_link');
    return tmpl ? tmpl.build(variables) : { subject: '', body: '' };
  })();

  const [subject, setSubject] = useState(() => initialEmail.subject);
  const [bodyHtml, setBodyHtml] = useState(() => initialEmail.body);
  const [sending, setSending] = useState(false);

  const meetLink = booking?.meet_link || '';
  const hasEmail = Boolean(booking?.booking_user_email);
  const isCustomTemplate = selectedTemplate === 'custom';

  // Close on Escape.
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  /** Apply a template: sets subject + body from the template builder. */
  const handleSelectTemplate = (tmplId) => {
    const tmpl = templates.find((x) => x.id === tmplId);
    if (!tmpl) return;
    setSelectedTemplate(tmplId);
    const result = tmpl.build(variables);
    setSubject(result.subject);
    setBodyHtml(result.body);
  };

  /** Insert a booking variable's resolved value at the cursor. */
  const handleInsertVariable = (token) => {
    const value = variables[token];
    if (!value) return;
    editorRef.current?.focus();
    // For the meet link, insert as a clickable <a> tag; otherwise plain text.
    if (token === 'google_meet_link' && value) {
      const linkHtml = `<a href="${escapeAttr(value)}">${escapeHtml(value)}</a>`;
      try {
        document.execCommand('insertHTML', false, linkHtml);
        return;
      } catch {
        // fall through to plain text
      }
    }
    editorRef.current?.insertText(value);
  };

  /** Insert the meeting link as a clickable <a> at the cursor. */
  const handleInsertMeetingLink = () => {
    if (!meetLink) return;
    handleInsertVariable('google_meet_link');
  };

  const canSend =
    !sending &&
    EMAIL_REGEX.test(toEmail.trim()) &&
    subject.trim().length > 0 &&
    bodyHtml.trim().length > 0;

  const handleSend = async () => {
    const email = toEmail.trim();
    if (!EMAIL_REGEX.test(email)) {
      toast.error(t('bookingComposeEmail.errorInvalidEmail'));
      return;
    }
    if (!subject.trim() || !bodyHtml.trim()) {
      toast.error(t('bookingComposeEmail.errorEmptyFields'));
      return;
    }

    try {
      setSending(true);
      await emailService.sendRawEmail({
        toEmail: email,
        toName: toName.trim(),
        subject: subject.trim(),
        bodyHtml,
      });
      toast.success(t('bookingComposeEmail.sendSuccess'));
      onClose();
    } catch (err) {
      toast.error(err?.message || t('bookingComposeEmail.sendError'));
    } finally {
      setSending(false);
    }
  };

  if (!isOpen || !booking) return null;

  const TAB_BTN_BASE =
    'flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-bold transition-all';
  const tabCompose = activeTab === 'compose';

  return createPortal(
    <div className="fixed inset-0 z-[120] flex" role="dialog" aria-modal="true">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="relative ml-auto flex h-full w-full max-w-md flex-col bg-white shadow-2xl animate-in slide-in-from-right duration-300">
        {/* Header — fixed at top */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#dbeafe] text-[#1d4ed8]">
              <Mail size={17} />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-[14px] font-bold text-slate-900">
                {t('bookingComposeEmail.drawerTitle')}
              </h3>
              <p className="truncate text-[11px] text-slate-500">
                {booking.name || t('bookingComposeEmail.clientFallback')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            aria-label={t('bookingComposeEmail.close')}
          >
            <X size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex shrink-0 items-center gap-1 border-b border-slate-200 bg-[#f8fafc] px-3 py-2">
          <button
            type="button"
            onClick={() => setActiveTab('compose')}
            className={`${TAB_BTN_BASE} ${
              tabCompose
                ? 'bg-[#1d4ed8] text-white shadow-sm'
                : 'text-slate-500 hover:bg-white hover:text-slate-800'
            }`}
          >
            <Mail size={13} />
            {t('bookingComposeEmail.tabNewEmail')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            disabled={!hasEmail}
            className={`${TAB_BTN_BASE} ${
              !tabCompose
                ? 'bg-[#1d4ed8] text-white shadow-sm'
                : 'text-slate-500 hover:bg-white hover:text-slate-800'
            } disabled:cursor-not-allowed disabled:opacity-40`}
          >
            <History size={13} />
            {t('bookingComposeEmail.tabEmailHistory')}
          </button>
        </div>

        {/* Tab content */}
        {tabCompose ? (
          <>
            {/* New Email body — single scroll container, header/tabs/footer are fixed */}
            <div className="drawer-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-3">
              <div className="flex flex-col gap-3">
                {!hasEmail && (
                  <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-800">
                    <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                    <span>{t('bookingComposeEmail.noEmailWarning')}</span>
                  </div>
                )}

                {!meetLink && (
                  <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-800">
                    <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                    <span>{t('bookingComposeEmail.noMeetingLinkWarning')}</span>
                  </div>
                )}

                {/* Template selector */}
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold text-slate-700">
                    {t('bookingComposeEmail.templateLabel')}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {templates.map((tmpl) => {
                      const Icon = tmpl.icon;
                      const isActive = selectedTemplate === tmpl.id;
                      return (
                        <button
                          key={tmpl.id}
                          type="button"
                          onClick={() => handleSelectTemplate(tmpl.id)}
                          className={`flex flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 text-center transition-all ${
                            isActive
                              ? 'border-[#1d4ed8] bg-[#dbeafe] text-[#1d4ed8] shadow-sm'
                              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                          }`}
                          title={t(tmpl.descKey)}
                        >
                          <Icon size={16} className="shrink-0" />
                          <span className="text-[10px] font-bold leading-tight">
                            {t(tmpl.labelKey)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-[10px] text-slate-400">
                    {t(templates.find((x) => x.id === selectedTemplate)?.descKey || '')}
                  </p>
                </div>

                {/* Recipient */}
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    {t('bookingComposeEmail.toLabel')}
                  </label>
                  <input
                    type="email"
                    value={toEmail}
                    onChange={(e) => setToEmail(e.target.value)}
                    placeholder={t('bookingComposeEmail.toPlaceholder')}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[12px] text-slate-900 outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#bfdbfe]/80"
                  />
                </div>

                {/* Recipient name */}
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    {t('bookingComposeEmail.toNameLabel')}
                  </label>
                  <input
                    type="text"
                    value={toName}
                    onChange={(e) => setToName(e.target.value)}
                    placeholder={t('bookingComposeEmail.toNamePlaceholder')}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[12px] text-slate-900 outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#bfdbfe]/80"
                  />
                </div>

                {/* Subject */}
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    {t('bookingComposeEmail.subjectLabel')}
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder={t('bookingComposeEmail.subjectPlaceholder')}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[12px] text-slate-900 outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#bfdbfe]/80"
                  />
                </div>

                {/* Body — editor with fixed min-height; the outer container scrolls */}
                <div>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <label className="block text-[11px] font-semibold text-slate-700">
                      {t('bookingComposeEmail.bodyLabel')}
                    </label>
                    <div className="flex items-center gap-1.5">
                      {/* Variable insert — only shown for custom template */}
                      {isCustomTemplate && (
                        <VariableInsertDropdown
                          variables={variables}
                          onInsert={handleInsertVariable}
                          t={t}
                        />
                      )}
                      {/* Quick insert meeting link — shown for all templates */}
                      <button
                        type="button"
                        onClick={handleInsertMeetingLink}
                        disabled={!meetLink}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#bfdbfe] bg-[#dbeafe] px-2 py-1 text-[10px] font-bold text-[#1d4ed8] transition-colors hover:bg-[#bfdbfe] disabled:cursor-not-allowed disabled:opacity-40"
                        title={t('bookingComposeEmail.insertMeetingLinkTitle')}
                      >
                        <Link2 size={11} />
                        {t('bookingComposeEmail.insertMeetingLink')}
                      </button>
                    </div>
                  </div>
                  <EmailRichTextEditor
                    ref={editorRef}
                    value={bodyHtml}
                    onChange={setBodyHtml}
                    placeholder={t('bookingComposeEmail.bodyPlaceholder')}
                    hideFooterHint
                  />
                </div>
              </div>
            </div>

            {/* Footer (compose only) — fixed at bottom */}
            <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-200 bg-white px-4 py-3">
              <button
                type="button"
                onClick={onClose}
                disabled={sending}
                className="rounded-xl border border-slate-200 px-4 py-2 text-[12px] font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                {t('bookingComposeEmail.cancel')}
              </button>
              <button
                type="button"
                onClick={handleSend}
                disabled={!canSend}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1d4ed8] px-4 py-2 text-[12px] font-bold text-white shadow-sm transition-colors hover:bg-[#1e40af] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {sending ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    {t('bookingComposeEmail.sending')}
                  </>
                ) : (
                  <>
                    <Send size={14} />
                    {t('bookingComposeEmail.send')}
                  </>
                )}
              </button>
            </div>
          </>
        ) : (
          /* Email History body */
          <div className="drawer-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-3">
            <EmailHistoryTab recipientEmail={toEmail} />
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
