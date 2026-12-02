import React from 'react';
import { Layers } from 'lucide-react';
import { Button, Card } from '../ui';

function ChoiceOption({ label, variant, onClick }) {
  return (
    <Button variant={variant} size="sm" onClick={onClick}>
      {label}
    </Button>
  );
}

function OrDivider({ label }) {
  return (
    <span className="text-[11px] font-semibold lowercase text-[#8696a0] px-0.5">
      {label}
    </span>
  );
}

export default function ServiceLayerEmptyChoice({
  title,
  description,
  addVariantLabel,
  addSubServiceLabel,
  addProviderLabel,
  onAddVariant,
  onAddSubService,
  onAddProvider,
  backLabel,
  onBack,
  orLabel = 'or',
  showAddProvider = true,
  showAddVariant = true,
  showAddSubService = true,
}) {
  const choices = [
    showAddProvider && addProviderLabel && onAddProvider
      ? { key: 'provider', label: addProviderLabel, variant: 'primary', onClick: onAddProvider }
      : null,
    showAddVariant && addVariantLabel && onAddVariant
      ? { key: 'variant', label: addVariantLabel, variant: 'secondary', onClick: onAddVariant }
      : null,
    showAddSubService && addSubServiceLabel && onAddSubService
      ? { key: 'subservice', label: addSubServiceLabel, variant: 'secondary', onClick: onAddSubService }
      : null,
  ].filter(Boolean);

  return (
    <Card className="rounded-3xl" padding="lg">
      <div className="flex flex-col items-center justify-center py-16 px-6 text-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-[#f0f2f5] border border-[#e9edef] flex items-center justify-center">
          <Layers size={28} className="text-[#8696a0]" strokeWidth={1.5} />
        </div>
        <div>
          <p className="text-[13px] font-semibold text-[#111b21]">{title}</p>
          {description ? (
            <p className="text-[11px] text-[#667781] mt-1 max-w-sm leading-relaxed">{description}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {choices.map((choice, index) => (
            <React.Fragment key={choice.key}>
              {index > 0 ? <OrDivider label={orLabel} /> : null}
              <ChoiceOption
                label={choice.label}
                variant={choice.variant}
                onClick={choice.onClick}
              />
            </React.Fragment>
          ))}
        </div>
        {backLabel && onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="text-[11px] font-semibold text-[#667781] hover:text-[#111b21] transition-colors"
          >
            {backLabel}
          </button>
        ) : null}
      </div>
    </Card>
  );
}
