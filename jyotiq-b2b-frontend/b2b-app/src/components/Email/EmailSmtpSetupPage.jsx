import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Info, Mail, Server, Shield, UserCircle } from 'lucide-react';
import PageWrapper from '../Layout/PageWrapper';
import { Button, Card, SpinnerPage } from '../ui';
import { useLanguage } from '../../i18n';
import { useToast } from '../shared/Toast';
import { fetchEmailSmtpConfig, saveEmailSmtpConfig } from '../../services/emailSmtpService.js';
import {
  EMPTY_SMTP_FORM,
  isEmailSmtpConfigured,
  mapSmtpResponseToForm,
  validateSmtpForm,
} from '../../utils/emailSmtpAccess.js';

function SectionBlock({ icon: Icon, title, children }) {
  return (
    <div className="border-t border-[#f0f2f5] first:border-t-0 pt-4 first:pt-0">
      <div className="flex items-center gap-2 mb-3">
        {Icon && (
          <span className="w-7 h-7 rounded-md bg-[#f8fafc] border border-[#e9edef] flex items-center justify-center shrink-0 text-[#1e40af]">
            <Icon size={14} />
          </span>
        )}
        <p className="text-[12px] font-semibold text-[#111b21]">{title}</p>
      </div>
      {children}
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  disabled,
  hint,
  error,
  autoComplete,
}) {
  return (
    <div>
      <label className="block text-[11px] font-medium text-[#667781] mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete={autoComplete}
        className={`w-full px-3 py-2 rounded-lg border bg-white text-[12px] text-[#111b21] placeholder:text-[#aebac1] outline-none focus:ring-2 focus:ring-[#1d4ed8]/20 disabled:bg-[#f8fafc] ${
          error ? 'border-red-300 focus:border-red-400' : 'border-[#e9edef] focus:border-[#93c5fd]'
        }`}
      />
      {error && <p className="text-[10px] text-red-600 mt-0.5">{error}</p>}
      {hint && !error && (
        <p className="text-[10px] text-[#8696a0] mt-0.5 flex items-start gap-1">
          <Info size={10} className="shrink-0 mt-0.5" />
          {hint}
        </p>
      )}
    </div>
  );
}

function ToggleField({ label, checked, onChange, disabled }) {
  return (
    <label className="flex items-center justify-between gap-3 cursor-pointer">
      <span className="text-[12px] text-[#111b21]">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative shrink-0 w-10 h-5 rounded-full transition-colors disabled:opacity-50 ${
          checked ? 'bg-[#1d4ed8]' : 'bg-[#cbd5e1]'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </label>
  );
}

const EmailSmtpSetupPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { t } = useLanguage();

  const st = (key, fallback) => t(`email.smtpSetup.${key}`, fallback);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_SMTP_FORM });
  const [fieldErrors, setFieldErrors] = useState({});

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchEmailSmtpConfig();
      const configured = isEmailSmtpConfigured(data);
      setIsEdit(configured);
      setForm(configured ? mapSmtpResponseToForm(data.response) : { ...EMPTY_SMTP_FORM });
    } catch (err) {
      setIsEdit(false);
      setForm({ ...EMPTY_SMTP_FORM });
      toast.error(err?.message || t('email.smtpSetup.loadError', 'Failed to load email settings.'));
    } finally {
      setLoading(false);
    }
  }, [t, toast]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const errorMessages = useMemo(
    () => ({
      required: st('errorRequired', 'This field is required.'),
      invalid: st('errorInvalid', 'Please enter a valid value.'),
    }),
    [st],
  );

  const resolveFieldError = (code) => (code ? errorMessages[code] || errorMessages.invalid : '');

  const handleSubmit = async (event) => {
    event.preventDefault();

    const errors = validateSmtpForm(form, { isEdit });
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      toast.error(st('validationError', 'Please fix the highlighted fields.'));
      return;
    }

    setSaving(true);
    try {
      const data = await saveEmailSmtpConfig({
        smtpHost: form.smtpHost,
        smtpPort: Number(form.smtpPort),
        smtpUser: form.smtpUser,
        smtpPassword: form.smtpPassword,
        fromName: form.fromName,
        fromEmail: form.fromEmail,
        useSsl: form.useSsl,
      });

      if (data?.responseCode && data.responseCode !== '00') {
        throw new Error(data.responseMessage || st('saveError', 'Failed to save email settings.'));
      }

      toast.success(
        isEdit
          ? st('updateSuccess', 'Email settings updated successfully.')
          : st('saveSuccess', 'Email setup completed. You can now use Email Marketing.'),
      );
      navigate('/dashboard/email/templates', { replace: true });
    } catch (err) {
      toast.error(err?.message || st('saveError', 'Failed to save email settings.'));
    } finally {
      setSaving(false);
    }
  };

  const pageTitle = isEdit
    ? st('editTitle', 'Email Settings')
    : st('setupTitle', 'Connect Your Email');
  const pageSubtitle = isEdit
    ? st('editSubtitle', 'Update SMTP credentials and sender details for your campaigns')
    : st(
        'setupSubtitle',
        'Configure your SMTP server to send email templates and campaigns from your business address',
      );

  if (loading) {
    return (
      <PageWrapper title={pageTitle} subtitle={pageSubtitle} icon={Mail}>
        <SpinnerPage label={st('loading', 'Loading email settings…')} />
      </PageWrapper>
    );
  }

  return (
    <PageWrapper title={pageTitle} subtitle={pageSubtitle} icon={Mail}>
      <div className="flex-1 overflow-y-auto bg-[#f0f2f5] p-3 sm:p-5">
        <div className="max-w-[720px] mx-auto space-y-4">
          {!isEdit && (
            <Card padding="md" className="border-[#e9edef] shadow-sm bg-gradient-to-br from-[#eff6ff] to-white">
              <p className="text-[12px] text-[#334155] leading-relaxed">
                {st(
                  'intro',
                  'Before you create templates or send campaigns, connect the email account that will deliver your messages. For Gmail, use an App Password with SMTP on port 587.',
                )}
              </p>
            </Card>
          )}

          <form onSubmit={handleSubmit}>
            <Card padding="md" className="border-[#e9edef] shadow-sm space-y-1">
              <SectionBlock icon={Server} title={st('sectionServer', 'SMTP Server')}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <TextField
                    label={st('fieldHost', 'SMTP host')}
                    value={form.smtpHost}
                    onChange={(v) => setField('smtpHost', v)}
                    placeholder="smtp.gmail.com"
                    disabled={saving}
                    error={resolveFieldError(fieldErrors.smtpHost)}
                  />
                  <TextField
                    label={st('fieldPort', 'SMTP port')}
                    value={form.smtpPort}
                    onChange={(v) => setField('smtpPort', v)}
                    placeholder="587"
                    type="number"
                    disabled={saving}
                    error={resolveFieldError(fieldErrors.smtpPort)}
                    hint={st('portHint', '587 for TLS (recommended). Use 465 with SSL enabled.')}
                  />
                </div>
                <div className="mt-3">
                  <ToggleField
                    label={st('fieldUseSsl', 'Use SSL')}
                    checked={form.useSsl}
                    onChange={(v) => setField('useSsl', v)}
                    disabled={saving}
                  />
                </div>
              </SectionBlock>

              <SectionBlock icon={Shield} title={st('sectionCredentials', 'SMTP Credentials')}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <TextField
                    label={st('fieldUser', 'SMTP username / email')}
                    value={form.smtpUser}
                    onChange={(v) => setField('smtpUser', v)}
                    placeholder="you@yourbusiness.com"
                    type="email"
                    disabled={saving}
                    autoComplete="username"
                    error={resolveFieldError(fieldErrors.smtpUser)}
                  />
                  <TextField
                    label={st('fieldPassword', 'SMTP password')}
                    value={form.smtpPassword}
                    onChange={(v) => setField('smtpPassword', v)}
                    placeholder={isEdit ? st('passwordEditPh', 'Leave blank to keep current') : '••••••••'}
                    type="password"
                    disabled={saving}
                    autoComplete="new-password"
                    error={resolveFieldError(fieldErrors.smtpPassword)}
                    hint={
                      isEdit
                        ? st('passwordEditHint', 'Only enter a password if you want to change it.')
                        : st('passwordHint', 'For Gmail, use a 16-character App Password — not your login password.')
                    }
                  />
                </div>
              </SectionBlock>

              <SectionBlock icon={UserCircle} title={st('sectionSender', 'Sender Details')}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <TextField
                    label={st('fieldFromName', 'From name')}
                    value={form.fromName}
                    onChange={(v) => setField('fromName', v)}
                    placeholder={st('fromNamePh', 'e.g. GrovIT')}
                    disabled={saving}
                    error={resolveFieldError(fieldErrors.fromName)}
                  />
                  <TextField
                    label={st('fieldFromEmail', 'From email')}
                    value={form.fromEmail}
                    onChange={(v) => setField('fromEmail', v)}
                    placeholder="support@yourbusiness.com"
                    type="email"
                    disabled={saving}
                    error={resolveFieldError(fieldErrors.fromEmail)}
                    hint={st('fromEmailHint', 'Recipients will see this as the sender address.')}
                  />
                </div>
              </SectionBlock>
            </Card>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 mt-4">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  navigate(isEdit ? '/dashboard/email/templates' : '/dashboard/dashboard-view')
                }
                disabled={saving}
              >
                {isEdit ? st('cancelEdit', 'Back to templates') : st('backToDashboard', 'Back to dashboard')}
              </Button>
              <Button type="submit" variant="primary" size="sm" disabled={saving}>
                {saving
                  ? st('saving', 'Saving…')
                  : isEdit
                    ? st('saveChanges', 'Save changes')
                    : st('completeSetup', 'Complete setup')}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PageWrapper>
  );
};

export default EmailSmtpSetupPage;
