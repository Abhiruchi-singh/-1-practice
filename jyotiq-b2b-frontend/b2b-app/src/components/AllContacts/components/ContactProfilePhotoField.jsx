import { useRef, useState } from 'react';
import { Camera, Loader2, Trash2, User } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { useFeedbackPopup } from '../../shared/feedbackPopup';
import { formatAllContactsText } from '../utils/allContactsText';
import {
  CONTACT_PROFILE_IMAGE_ACCEPT,
  uploadContactProfileImage,
  validateContactProfileImageFile,
} from '../utils/contactProfileImageUpload';

const ContactProfilePhotoField = ({
  value,
  onChange,
  disabled = false,
  variant = 'default',
}) => {
  const { t } = useLanguage();
  const ac = (key, replacements = {}) => formatAllContactsText(t, key, replacements);
  const popup = useFeedbackPopup();
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [previewError, setPreviewError] = useState(false);

  const displayUrl = value && !previewError ? value : '';
  const isInline = variant === 'inline';
  const isCompact = variant === 'compact';

  const handleFile = async (file) => {
    if (!file || disabled || uploading) return;

    const validationError = validateContactProfileImageFile(file);
    if (validationError === 'invalidType') {
      popup.error(ac('photo.toastType'));
      if (inputRef.current) inputRef.current.value = '';
      return;
    }
    if (validationError === 'maxSize') {
      popup.error(ac('photo.toastSize'));
      if (inputRef.current) inputRef.current.value = '';
      return;
    }
    if (validationError) {
      popup.error(ac('photo.toastType'));
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    setUploading(true);
    setPreviewError(false);
    try {
      const url = await uploadContactProfileImage(file);
      onChange(url);
      popup.success(ac('photo.toastUploaded'));
    } catch (err) {
      popup.error(ac('photo.toastFailed'));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleRemove = (event) => {
    event?.preventDefault();
    event?.stopPropagation();
    if (disabled || uploading) return;
    onChange('');
    setPreviewError(false);
    if (inputRef.current) inputRef.current.value = '';
    popup.info(ac('photo.toastRemoved'));
  };

  const openPicker = () => {
    if (disabled || uploading) return;
    inputRef.current?.click();
  };

  const sizeClass = isInline ? 'w-[72px] h-[72px]' : isCompact ? 'w-[76px] h-[76px]' : 'w-[88px] h-[88px]';
  const shapeClass = isInline ? 'rounded-full' : 'rounded-2xl';
  const iconSize = isInline ? 26 : isCompact ? 22 : 26;
  const actionLabel = displayUrl ? ac('photo.change') : ac('photo.upload');

  const avatar = (
    <div className={`relative shrink-0 ${isInline ? '' : isCompact ? '' : 'mx-auto sm:mx-0'}`}>
      <div
        className={`relative ${sizeClass} ${shapeClass} overflow-hidden transition-all duration-200 ${
          displayUrl
            ? 'ring-2 ring-[#93c5fd] ring-offset-1 ring-offset-white shadow-sm'
            : isInline
              ? 'border-2 border-dashed border-[#cbd5e1] bg-[#f8fafc] group-hover:border-[#60a5fa] group-hover:bg-[#f0f9ff]'
              : 'shadow-[0_2px_8px_rgba(29,78,216,0.08)] ring-1 ring-[#dbeafe] bg-gradient-to-br from-[#f0f9ff] via-[#eff6ff] to-[#e0f2fe]'
        }`}
      >
        {displayUrl ? (
          <img src={displayUrl} alt="" className="h-full w-full object-cover" onError={() => setPreviewError(true)} />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <User size={iconSize} strokeWidth={1.5} className="text-[#94a3b8] group-hover:text-[#3b82f6] transition-colors" />
          </div>
        )}

        {!uploading && displayUrl && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0f172a]/0 opacity-0 transition-all group-hover:bg-[#0f172a]/40 group-hover:opacity-100">
            <Camera size={18} className="text-white" strokeWidth={2} />
          </div>
        )}

        {!uploading && !displayUrl && isInline && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#1d4ed8]/0 opacity-0 transition-all group-hover:bg-[#1d4ed8]/8 group-hover:opacity-100">
            <Camera size={16} className="text-[#1d4ed8]" strokeWidth={2} />
          </div>
        )}

        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/90">
            <Loader2 size={22} className="text-[#1d4ed8] animate-spin" />
          </div>
        )}
      </div>

      {displayUrl && !uploading && (
        <button
          type="button"
          onClick={handleRemove}
          disabled={disabled}
          className="absolute -right-0.5 -top-0.5 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#ea0038] shadow-md ring-1 ring-[#e9edef] hover:bg-[#fff5f5] transition-colors"
          aria-label={ac('photo.remove')}
        >
          <Trash2 size={11} strokeWidth={2.5} />
        </button>
      )}
    </div>
  );

  const fileInput = (
    <input
      ref={inputRef}
      type="file"
      accept={CONTACT_PROFILE_IMAGE_ACCEPT}
      disabled={disabled || uploading}
      className="sr-only"
      onChange={(e) => handleFile(e.target.files?.[0])}
    />
  );

  if (isInline) {
    return (
      <div className="flex w-[92px] flex-col items-center gap-1">
        <label
          title={actionLabel}
          className={`group relative block ${
            disabled || uploading ? 'pointer-events-none opacity-50' : 'cursor-pointer'
          }`}
        >
          {avatar}
          {fileInput}
        </label>
        <span className="w-full text-center text-[9px] font-medium leading-tight text-[#8696a0]">
          {actionLabel}
        </span>
      </div>
    );
  }

  if (isCompact) {
    return (
      <div className="flex flex-col items-center gap-2">
        <label
          className={`group relative block rounded-2xl ${
            disabled || uploading ? 'pointer-events-none opacity-50' : 'cursor-pointer'
          }`}
        >
          {avatar}
          {fileInput}
        </label>
        <div className="text-center">
          <p className="text-[11px] font-semibold text-[#334155]">{ac('photo.profilePicture')}</p>
          <p className="mt-0.5 text-[10px] text-[#94a3b8]">{actionLabel}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#e9edef] bg-[#fafbfc] p-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <label
          className={`group relative mx-auto shrink-0 rounded-2xl sm:mx-0 ${
            disabled || uploading ? 'pointer-events-none opacity-50' : 'cursor-pointer'
          }`}
        >
          {avatar}
          {fileInput}
        </label>
        <div className="min-w-0 flex-1 text-center sm:text-left">
          <p className="text-[13px] font-semibold text-[#111b21]">{ac('photo.profilePicture')}</p>
          <p className="mt-0.5 text-[11px] text-[#667781]">{ac('photo.hint')}</p>
          <button
            type="button"
            onClick={openPicker}
            disabled={disabled || uploading}
            className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#e9edef] bg-white px-3.5 text-[12px] font-semibold text-[#1e40af] transition-colors hover:border-[#93c5fd] hover:bg-[#eff6ff] disabled:opacity-50"
          >
            {uploading ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
            {actionLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ContactProfilePhotoField;
