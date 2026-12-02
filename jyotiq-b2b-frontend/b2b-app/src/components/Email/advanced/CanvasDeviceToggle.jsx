import React from 'react';
import { Monitor, Smartphone } from 'lucide-react';
import { useLanguage } from '../../../i18n';
const flatBtn = (active) =>
  `flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
    active
      ? 'bg-[#1d4ed8]/14 text-[#1d4ed8]'
      : 'text-[#5c6670] hover:bg-[#0000000a]'
  }`;

export default function CanvasDeviceToggle({ device, onDeviceChange, variant = 'flat' }) {
  const { t } = useLanguage();

  if (variant !== 'flat') {
    return null;
  }

  return (
    <div
      className="flex items-center"
      role="group"
      aria-label={t('email.advancedBuilder.previewMode')}
    >
      <button
        type="button"
        className={flatBtn(device === 'desktop')}
        onClick={() => onDeviceChange('desktop')}
        title={t('email.advancedBuilder.desktopPreview')}
        aria-pressed={device === 'desktop'}
      >
        <Monitor size={16} strokeWidth={2} aria-hidden />
      </button>
      <button
        type="button"
        className={flatBtn(device === 'mobile')}
        onClick={() => onDeviceChange('mobile')}
        title={t('email.advancedBuilder.mobilePreview')}
        aria-pressed={device === 'mobile'}
      >
        <Smartphone size={16} strokeWidth={2} aria-hidden />
      </button>
    </div>
  );
}
