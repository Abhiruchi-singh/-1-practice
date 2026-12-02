import { useId } from 'react';
import { RADIUS_OPTIONS } from '../constants/searchForm';

const RadiusRadioCircle = ({ selected }) => (
  <span
    aria-hidden
    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
      selected
        ? 'border-[#1d4ed8] bg-white'
        : 'border-[#cbd5e1] bg-white group-hover:border-[#93c5fd]'
    }`}
  >
    {selected ? <span className="h-2 w-2 rounded-full bg-[#1d4ed8]" /> : null}
  </span>
);

const RadiusSelect = ({ value, onChange, getLabel, hint }) => {
  const groupName = useId();

  return (
    <div>
      <div
        role="radiogroup"
        aria-label={getLabel('radiusLabel')}
        className="flex flex-wrap gap-x-4 gap-y-2.5 sm:gap-x-5"
      >
        {RADIUS_OPTIONS.map((option) => {
          const selected = Number(value) === option.value;
          const label = getLabel(option.labelKey);
          const inputId = `${groupName}-${option.value}`;

          return (
            <label
              key={option.value}
              htmlFor={inputId}
              className={`group inline-flex cursor-pointer items-center gap-2 text-[13px] transition-colors ${
                selected ? 'font-medium text-[#1e40af]' : 'text-[#475569] hover:text-[#1e40af]'
              }`}
            >
              <input
                type="radio"
                id={inputId}
                name={groupName}
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              <RadiusRadioCircle selected={selected} />
              {label}
            </label>
          );
        })}
      </div>

      {hint ? (
        <p className="mt-2 text-[11px] leading-relaxed text-[#64748b]">
          {hint}
        </p>
      ) : null}
    </div>
  );
};

export default RadiusSelect;
