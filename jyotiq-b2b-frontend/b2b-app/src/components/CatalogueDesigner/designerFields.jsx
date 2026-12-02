import React from 'react';
import { fieldLabel, inputClass, textareaClass } from '../Catalogue3/formStyles';

export function ColorField({ label, hint, value, onChange }) {
  return (
    <div className="cd-field">
      <label className="cd-field-label">{label}</label>
      {hint && <p className="cd-field-hint">{hint}</p>}
      <div className="cd-color-row">
        <label className="cd-color-swatch">
          <input type="color" value={value || '#1d4ed8'} onChange={(e) => onChange(e.target.value)} />
        </label>
        <input type="text" value={value || ''} onChange={(e) => onChange(e.target.value)} className={inputClass} />
      </div>
    </div>
  );
}

export function ToggleField({ label, hint, checked, onChange }) {
  return (
    <label className="cd-field cd-toggle">
      <div>
        <span className="cd-toggle-text">{label}</span>
        {hint && <p className="cd-field-hint" style={{ marginTop: 4, marginBottom: 0 }}>{hint}</p>}
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 shrink-0 rounded border-[var(--color-border-light)] text-[var(--color-brand)] focus:ring-[var(--color-brand-ring)]"
      />
    </label>
  );
}

export function TextField({ label, hint, value, onChange, type = 'text' }) {
  return (
    <div className="cd-field">
      <label className="cd-field-label">{label}</label>
      {hint && <p className="cd-field-hint">{hint}</p>}
      <input type={type} value={value || ''} onChange={(e) => onChange(e.target.value)} className={inputClass} />
    </div>
  );
}

export function TextAreaField({ label, hint, value, onChange }) {
  return (
    <div className="cd-field">
      <label className="cd-field-label">{label}</label>
      {hint && <p className="cd-field-hint">{hint}</p>}
      <textarea value={value || ''} onChange={(e) => onChange(e.target.value)} className={textareaClass} />
    </div>
  );
}

export function PaletteStrip({ config }) {
  const dots = [
    config?.primary_color,
    config?.secondary_color,
    config?.background_color,
    config?.card_bg_color,
    config?.pay_button_color,
  ].filter(Boolean);

  if (!dots.length) return null;

  return (
    <div className="cd-palette-strip" aria-hidden>
      {dots.map((color) => (
        <span key={color} className="cd-palette-dot" style={{ backgroundColor: color }} />
      ))}
    </div>
  );
}
