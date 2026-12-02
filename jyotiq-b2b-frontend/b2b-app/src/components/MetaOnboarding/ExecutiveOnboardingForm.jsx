import React from 'react';
import { Globe, MessageCircle, Briefcase, Info } from 'lucide-react';
import FacebookIcon from './FacebookIcon.jsx';
import { Card, Button } from '../ui';

function SectionBlock({ icon: Icon, title, children }) {
  return (
    <div className="border-t border-[#f0f2f5] first:border-t-0 pt-3 first:pt-0">
      <div className="flex items-center gap-2 mb-2.5">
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
          checked ? 'bg-[#1877F2]' : 'bg-[#cbd5e1]'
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

function TextField({ label, value, onChange, placeholder, type = 'text', disabled, hint }) {
  return (
    <div>
      <label className="block text-[11px] font-medium text-[#667781] mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className="w-full px-3 py-2 rounded-lg border border-[#e9edef] bg-white text-[12px] text-[#111b21] placeholder:text-[#aebac1] outline-none focus:ring-2 focus:ring-[#1877F2]/20 focus:border-[#93c5fd] disabled:bg-[#f8fafc]"
      />
      {hint && (
        <p className="text-[10px] text-[#8696a0] mt-0.5 flex items-start gap-1">
          <Info size={10} className="shrink-0 mt-0.5" />
          {hint}
        </p>
      )}
    </div>
  );
}

const ExecutiveOnboardingForm = ({ form, setField, mt, saving, onSave, onBack }) => (
  <div className="space-y-3">
    <Card padding="md" className="border-[#e9edef] shadow-sm space-y-3">
      <SectionBlock icon={FacebookIcon} title={mt('facebookPageTitle', 'Facebook Page')}>
        <ToggleField
          label={mt('hasFacebookPage', 'I have a Facebook Page')}
          checked={form.hasFacebookPage}
          onChange={(v) => setField('hasFacebookPage', v)}
          disabled={saving}
        />
        {form.hasFacebookPage && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
            <TextField
              label={mt('facebookPageName', 'Page name')}
              value={form.facebookPageName}
              onChange={(v) => setField('facebookPageName', v)}
              placeholder={mt('facebookPageNamePh', 'e.g. Sharma Astrology')}
              disabled={saving}
            />
            <TextField
              label={mt('facebookPageUrl', 'Page link (optional)')}
              value={form.facebookPageUrl}
              onChange={(v) => setField('facebookPageUrl', v)}
              placeholder="https://facebook.com/yourpage"
              type="url"
              disabled={saving}
            />
          </div>
        )}
      </SectionBlock>

      <SectionBlock icon={FacebookIcon} title={mt('facebookAccountTitle', 'Facebook Login (optional)')}>
        <ToggleField
          label={mt('hasFacebookAccount', 'I have a Facebook login')}
          checked={form.hasFacebookAccount}
          onChange={(v) => setField('hasFacebookAccount', v)}
          disabled={saving}
        />
        {form.hasFacebookAccount && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
            <TextField
              label={mt('facebookEmail', 'Facebook email')}
              value={form.facebookEmail}
              onChange={(v) => setField('facebookEmail', v)}
              placeholder="you@example.com"
              type="email"
              disabled={saving}
            />
            <TextField
              label={mt('facebookPasswordHint', 'Password hint (not real password)')}
              value={form.facebookPasswordHint}
              onChange={(v) => setField('facebookPasswordHint', v)}
              placeholder={mt('passwordHintPlaceholder', 'e.g. starts with S')}
              disabled={saving}
              hint={mt('passwordHintHelp', 'Hint only — never enter your actual password.')}
            />
          </div>
        )}
      </SectionBlock>

      <SectionBlock icon={Globe} title={mt('websiteTitle', 'Website (optional)')}>
        <ToggleField
          label={mt('hasWebsite', 'I have a website')}
          checked={form.hasWebsite}
          onChange={(v) => setField('hasWebsite', v)}
          disabled={saving}
        />
        {form.hasWebsite && (
          <div className="mt-3">
            <TextField
              label={mt('websiteUrl', 'Website address')}
              value={form.websiteUrl}
              onChange={(v) => setField('websiteUrl', v)}
              placeholder="https://yourbusiness.com"
              type="url"
              disabled={saving}
            />
          </div>
        )}
      </SectionBlock>

      <SectionBlock icon={MessageCircle} title={mt('whatsappTitle', 'WhatsApp Number')}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextField
            label={mt('whatsappPhone', 'Phone number')}
            value={form.whatsappPhone}
            onChange={(v) => setField('whatsappPhone', v)}
            placeholder="+91 98765 43210"
            type="tel"
            disabled={saving}
            hint={mt('whatsappPhoneHelp', 'Include country code (+91 for India)')}
          />
          <TextField
            label={mt('whatsappBusinessName', 'Business name on WhatsApp')}
            value={form.whatsappBusinessName}
            onChange={(v) => setField('whatsappBusinessName', v)}
            placeholder={mt('whatsappBusinessNamePh', 'e.g. Sharma Astrology')}
            disabled={saving}
          />
        </div>
      </SectionBlock>

      <SectionBlock icon={Briefcase} title={mt('businessManagerTitle', 'Business Manager ID (optional)')}>
        <TextField
          label={mt('metaBusinessManagerId', 'ID if you already have one')}
          value={form.metaBusinessManagerId}
          onChange={(v) => setField('metaBusinessManagerId', v)}
          placeholder={mt('businessManagerPh', 'Leave blank — executive team will create it')}
          disabled={saving}
        />
      </SectionBlock>
    </Card>

    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
      <Button variant="secondary" size="sm" onClick={onBack} disabled={saving}>
        {mt('backToOverview', 'Back to overview')}
      </Button>
      <Button variant="primary" size="sm" onClick={onSave} disabled={saving}>
        {saving ? mt('saving', 'Submitting…') : mt('submitForReview', 'Submit to executive team')}
      </Button>
    </div>
  </div>
);

export default ExecutiveOnboardingForm;
