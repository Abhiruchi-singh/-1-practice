import { CUSTOM_PRESET } from '../mappers/formFieldPresets.js';
import CustomDropdown from './CustomDropdown.jsx';

/**
 * Dropdown of related presets + Custom… that reveals a free-text field.
 * `presetKey` / `valueKey` are form field names (e.g. productBenefitPreset / productBenefit).
 */
export default function PresetOrCustomField({
  label,
  presetKey,
  valueKey,
  presets = [],
  form,
  updateForm,
  placeholder = '',
  maxLength,
  rows,
  selectPlaceholder = 'Select an option',
}) {
  const preset = form?.[presetKey] ?? '';
  const value = form?.[valueKey] ?? '';
  const isCustom = preset === CUSTOM_PRESET;
  const Input = rows != null ? 'textarea' : 'input';

  const handlePresetChange = (nextPreset) => {
    if (nextPreset === CUSTOM_PRESET) {
      updateForm({ [presetKey]: CUSTOM_PRESET });
      return;
    }
    if (!nextPreset) {
      updateForm({ [presetKey]: '', [valueKey]: '' });
      return;
    }
    updateForm({
      [presetKey]: nextPreset,
      [valueKey]: maxLength != null ? String(nextPreset).slice(0, maxLength) : nextPreset,
    });
  };

  return (
    <div>
      <label className="mb-2 block text-[13px] font-semibold text-[#334155]">
        {label}
      </label>
      <CustomDropdown
        value={preset}
        onChange={handlePresetChange}
        options={[
          { value: '', label: selectPlaceholder },
          ...presets,
          { value: CUSTOM_PRESET, label: 'Custom…' }
        ]}
        placeholder={selectPlaceholder}
      />

      {isCustom ? (
        <Input
          className={
            rows != null
              ? 'mt-3 w-full rounded-xl border-2 border-[#e2e8f0] bg-white px-4 py-3.5 text-[14px] leading-relaxed text-[#0f172a] outline-none transition-all duration-200 shadow-sm placeholder:text-[#94a3b8] focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1]/10 focus:shadow-md hover:border-[#6366f1] hover:shadow-md resize-none font-medium'
              : 'mt-3 h-12 w-full rounded-xl border-2 border-[#e2e8f0] bg-white px-4 text-[14px] text-[#0f172a] outline-none transition-all duration-200 shadow-sm placeholder:text-[#94a3b8] focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1]/10 focus:shadow-md hover:border-[#6366f1] hover:shadow-md font-medium'
          }
          rows={rows}
          maxLength={maxLength}
          value={value}
          placeholder={placeholder}
          onChange={(e) => updateForm({ [valueKey]: e.target.value, [presetKey]: CUSTOM_PRESET })}
        />
      ) : null}

      {isCustom && maxLength != null ? (
        <div className="mt-2 flex items-center justify-between">
          <p className="text-[12px] text-[#64748b]">
            {String(value || '').trim().length}/{maxLength} characters
          </p>
          {String(value || '').trim().length > maxLength * 0.8 && (
            <p className="text-[11px] text-[#f59e0b]">
              {maxLength - String(value || '').trim().length} characters remaining
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
