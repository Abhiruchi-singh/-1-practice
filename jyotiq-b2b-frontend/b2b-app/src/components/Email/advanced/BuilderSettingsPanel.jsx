import React from 'react';
import { AlignCenter, AlignLeft, Settings2 } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import {
  ColorControl,
  InspectorField,
  InspectorSection,
  inspectorInputClass,
} from './InspectorUi';

const WIDTH_PRESETS = [560, 600, 650];

const FONT_OPTIONS = [
  { value: 'Arial, Helvetica, sans-serif', label: 'Arial' },
  { value: 'Georgia, serif', label: 'Georgia' },
  { value: "'Trebuchet MS', Helvetica, sans-serif", label: 'Trebuchet MS' },
  { value: 'Verdana, Geneva, sans-serif', label: 'Verdana' },
];

function LayoutAlignControl({ value, onChange }) {
  const { t } = useLanguage();
  const options = [
    { id: 'left', icon: AlignLeft, label: t('email.advancedBuilder.align_left') },
    { id: 'center', icon: AlignCenter, label: t('email.advancedBuilder.align_center') },
  ];

  return (
    <div
      className="flex gap-1 rounded-lg bg-[#f3f4f6] p-1"
      role="group"
      aria-label={t('email.advancedBuilder.contentAlign')}
    >
      {options.map(({ id, icon: Icon, label }) => {
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            title={label}
            aria-pressed={active}
            onClick={() => onChange(id)}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-2 text-[11px] font-semibold transition-colors ${
              active
                ? 'bg-white text-[#1d4ed8] shadow-sm ring-1 ring-[#bfdbfe]'
                : 'text-[#6b7280] hover:bg-white/60 hover:text-[#111b21]'
            }`}
          >
            <Icon size={15} strokeWidth={2} aria-hidden />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default function BuilderSettingsPanel({ settings, onUpdateSettings }) {
  const { t } = useLanguage();
  const patch = onUpdateSettings;

  return (
    <div className="flex flex-col">
      <div className="border-b border-[#e5e7eb] bg-gradient-to-r from-[#eff6ff] to-white px-4 py-3">
        <div className="flex items-start gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1d4ed8] text-white">
            <Settings2 size={18} strokeWidth={2} />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#1d4ed8]">
              {t('email.advancedBuilder.tabSettings')}
            </p>
            <p className="mt-0.5 text-[10px] leading-relaxed text-[#667781]">
              {t('email.advancedBuilder.settingsIntro')}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-5 p-4">
        <InspectorSection title={t('email.advancedBuilder.settingsSectionLayout')}>
          <InspectorField
            label={t('email.advancedBuilder.contentWidth')}
            hint={t('email.advancedBuilder.contentWidthHint')}
          >
            <div className="flex items-center justify-between gap-2 rounded-lg border border-[#e5e7eb] bg-[#fafbfc] px-3 py-2">
              <span className="text-[10px] font-medium text-[#64748b]">
                {t('email.advancedBuilder.settingsWidthLabel')}
              </span>
              <span className="text-[15px] font-bold tabular-nums text-[#1d4ed8]">
                {settings.contentWidth}
                <span className="text-[11px] font-semibold text-[#64748b]">px</span>
              </span>
            </div>
            <input
              type="range"
              min={480}
              max={700}
              step={10}
              value={settings.contentWidth}
              onChange={(e) => patch({ contentWidth: Number(e.target.value) })}
              className="mt-2 h-2 w-full cursor-pointer accent-[#1d4ed8]"
              aria-valuemin={480}
              aria-valuemax={700}
              aria-valuenow={settings.contentWidth}
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {WIDTH_PRESETS.map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => patch({ contentWidth: w })}
                  className={`rounded-md border px-2.5 py-1 text-[10px] font-bold tabular-nums transition-colors ${
                    settings.contentWidth === w
                      ? 'border-[#1d4ed8] bg-[#eff6ff] text-[#1e40af]'
                      : 'border-[#e5e7eb] bg-white text-[#64748b] hover:border-[#bfdbfe]'
                  }`}
                >
                  {w}px
                </button>
              ))}
            </div>
          </InspectorField>

          <InspectorField
            label={t('email.advancedBuilder.contentAlign')}
            hint={t('email.advancedBuilder.contentAlignHint')}
          >
            <LayoutAlignControl
              value={settings.contentAlign}
              onChange={(contentAlign) => patch({ contentAlign })}
            />
          </InspectorField>
        </InspectorSection>

        <InspectorSection title={t('email.advancedBuilder.settingsSectionColors')}>
          <InspectorField
            label={t('email.advancedBuilder.backgroundColor')}
            hint={t('email.advancedBuilder.backgroundColorHint')}
          >
            <ColorControl
              value={settings.backgroundColor}
              onChange={(backgroundColor) => patch({ backgroundColor })}
            />
          </InspectorField>

          <InspectorField
            label={t('email.advancedBuilder.contentBackground')}
            hint={t('email.advancedBuilder.contentBackgroundHint')}
          >
            <ColorControl
              value={settings.contentBackgroundColor}
              onChange={(contentBackgroundColor) => patch({ contentBackgroundColor })}
            />
          </InspectorField>

          <InspectorField
            label={t('email.advancedBuilder.linkColor')}
            hint={t('email.advancedBuilder.linkColorHint')}
          >
            <ColorControl
              value={settings.linkColor}
              onChange={(linkColor) => patch({ linkColor })}
            />
          </InspectorField>
        </InspectorSection>

        <InspectorSection title={t('email.advancedBuilder.settingsSectionTypography')}>
          <InspectorField
            label={t('email.advancedBuilder.defaultFont')}
            hint={t('email.advancedBuilder.defaultFontHint')}
          >
            <select
              className={inspectorInputClass}
              value={settings.defaultFontFamily}
              onChange={(e) => patch({ defaultFontFamily: e.target.value })}
              style={{ fontFamily: settings.defaultFontFamily }}
            >
              {FONT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} style={{ fontFamily: opt.value }}>
                  {opt.label}
                </option>
              ))}
            </select>
          </InspectorField>
        </InspectorSection>
      </div>
    </div>
  );
}
