import React, { useMemo } from 'react';
import { RotateCcw } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import EmailSection from '../EmailSection';

function ColorReplaceRow({ slot, currentColor, isChanged, disabled, onReplace, compact, t }) {
  const pickerId = `email-color-${slot.id}`;

  return (
    <div
      className={`flex items-center gap-2 rounded-lg border ${
        isChanged ? 'border-[#bfdbfe] bg-[#f8fbff]' : 'border-[#e9edef] bg-[#fafbfc]'
      } ${compact ? 'p-1.5' : 'gap-3 rounded-xl p-2.5'}`}
    >
      <label
        htmlFor={pickerId}
        className={`relative shrink-0 cursor-pointer overflow-hidden rounded-md border border-[#e9edef] shadow-inner ${
          compact ? 'h-8 w-8' : 'h-12 w-12 rounded-lg'
        }`}
        style={{ backgroundColor: currentColor }}
        title={currentColor}
      >
        <input
          id={pickerId}
          type="color"
          value={currentColor}
          disabled={disabled}
          onInput={(e) => onReplace(slot, e.target.value)}
          onChange={(e) => onReplace(slot, e.target.value)}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        />
      </label>

      <div className="min-w-0 flex-1">
        <p
          className={`font-mono font-semibold uppercase text-[#111b21] ${
            compact ? 'text-[9px]' : 'text-[11px]'
          }`}
        >
          {currentColor}
        </p>
        {!compact ? (
          <p className="mt-0.5 text-[10px] text-[#8696a0]">
            {String(t('email.colorReplaceUsage')).replace('{{count}}', String(slot.count))}
          </p>
        ) : (
          <p className="mt-0.5 text-[9px] text-[#8696a0]">
            {String(t('email.colorReplaceUsage')).replace('{{count}}', String(slot.count))}
          </p>
        )}
        {isChanged ? (
          <p
            className={`flex items-center gap-1 text-[#667781] ${
              compact ? 'mt-0.5 text-[9px]' : 'mt-1 gap-1.5 text-[10px]'
            }`}
          >
            <span
              className="inline-block h-2.5 w-2.5 shrink-0 rounded border border-[#e9edef]"
              style={{ backgroundColor: slot.originalNormalized }}
              title={slot.originalNormalized}
            />
            <span className="truncate">
              {t('email.colorDefaultLabel')}:{' '}
              <span className="font-mono font-semibold">{slot.originalNormalized}</span>
            </span>
          </p>
        ) : null}
      </div>
    </div>
  );
}

function ColorGroup({ title, slots, replacements, disabled, onReplace, compact, t }) {
  if (!slots.length) return null;

  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
      <p
        className={`font-semibold uppercase tracking-wide text-[#667781] ${
          compact ? 'text-[9px]' : 'text-[10px]'
        }`}
      >
        {title}
      </p>
      <div className={compact ? 'space-y-1.5' : 'grid grid-cols-1 gap-2 lg:grid-cols-2'}>
        {slots.map((slot) => {
          const isChanged = Boolean(replacements[slot.id]);
          return (
            <ColorReplaceRow
              key={slot.id}
              slot={slot}
              currentColor={replacements[slot.id]?.toColor || slot.originalNormalized}
              isChanged={isChanged}
              disabled={disabled}
              onReplace={onReplace}
              compact={compact}
              t={t}
            />
          );
        })}
      </div>
    </div>
  );
}

export default function EmailTemplateColorReplacer({
  colorSlots,
  colorReplacements,
  hasColorChanges = false,
  disabled = false,
  compact = false,
  onColorReplace,
  onResetColors,
}) {
  const { t } = useLanguage();

  const groups = useMemo(
    () => ({
      backgrounds: colorSlots.filter((slot) => slot.category === 'background'),
      texts: colorSlots.filter((slot) => slot.category === 'text'),
      borders: colorSlots.filter((slot) => slot.category === 'border'),
    }),
    [colorSlots],
  );

  if (!colorSlots.length) return null;

  return (
    <EmailSection
      title={t('email.sectionColors')}
      subtitle={t('email.sectionColorsHint')}
      compact={compact}
      className="shrink-0"
    >
      {hasColorChanges ? (
        <div className={`${compact ? 'mb-2' : 'mb-3'} flex flex-wrap items-center justify-end`}>
          <button
            type="button"
            disabled={disabled}
            onClick={onResetColors}
            className={`inline-flex items-center justify-center gap-1 rounded-lg border border-[#e9edef] bg-white font-semibold text-[#54656f] transition-colors hover:border-[#bfdbfe] hover:bg-[#eff6ff] hover:text-[#1e40af] disabled:cursor-not-allowed disabled:opacity-50 ${
              compact ? 'h-7 w-full text-[10px]' : 'h-8 gap-1.5 px-3 text-[11px]'
            }`}
          >
            <RotateCcw size={compact ? 11 : 13} />
            {t('email.colorResetDefaults')}
          </button>
        </div>
      ) : null}

      <div className={compact ? 'space-y-3' : 'space-y-4'}>
        <ColorGroup
          title={t('email.colorGroupBackground')}
          slots={groups.backgrounds}
          replacements={colorReplacements}
          disabled={disabled}
          onReplace={onColorReplace}
          compact={compact}
          t={t}
        />
        <ColorGroup
          title={t('email.colorGroupText')}
          slots={groups.texts}
          replacements={colorReplacements}
          disabled={disabled}
          onReplace={onColorReplace}
          compact={compact}
          t={t}
        />
        <ColorGroup
          title={t('email.colorGroupBorder')}
          slots={groups.borders}
          replacements={colorReplacements}
          disabled={disabled}
          onReplace={onColorReplace}
          compact={compact}
          t={t}
        />
      </div>
    </EmailSection>
  );
}
