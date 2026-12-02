import React, { useRef } from 'react';
import { Plus, Mic, SendHorizonal, X, ImageIcon, Loader2 } from 'lucide-react';
import { useDesignStudioT } from '../designStudioI18n';

const PromptInput = ({
  activeScenario,
  value,
  onChange,
  onGenerate,
  onFileSelect,
  uploadedImageUrl,
  onClearImage,
  isUploading,
  uploadError,
  disabled,
}) => {
  const tx = useDesignStudioT();
  const fileInputRef = useRef(null);

  const placeholders = {
    prompt: tx('placeholderPrompt'),
    image_prompt: tx('placeholderImagePrompt'),
    draft: tx('placeholderDraft'),
  };

  const canGenerate =
    value.trim().length > 0 &&
    !disabled &&
    !isUploading &&
    (activeScenario !== 'image_prompt' || Boolean(uploadedImageUrl));

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && canGenerate) {
      onGenerate();
    }
  };

  return (
    <div className="rounded-2xl border border-[#e9edef] bg-white shadow-[0_1px_3px_rgba(11,20,26,0.06)]">
      {/* Image thumbnail (Scenario B) */}
      {uploadedImageUrl && (
        <div className="flex items-center gap-2 border-b border-[#f0f2f5] px-4 pt-3 pb-2">
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#e9edef]">
            <img src={uploadedImageUrl} alt={tx('uploadedAlt')} className="h-full w-full object-cover" />
          </div>
          <span className="flex-1 truncate text-[12px] text-[#667781]">{tx('imageReady')}</span>
          <button
            type="button"
            onClick={onClearImage}
            className="flex h-6 w-6 items-center justify-center rounded-full text-[#667781] hover:bg-[#f0f2f5] hover:text-[#e53935]"
          >
            <X size={13} strokeWidth={2.5} />
          </button>
        </div>
      )}

      {/* Upload error */}
      {uploadError && (
        <p className="border-b border-[#fdecea] bg-[#fdecea] px-4 py-2 text-[11px] text-[#e53935]">
          {uploadError}
        </p>
      )}

      {/* Textarea */}
      <div className="flex items-center gap-2 px-4 py-3">
        {/* Attach button */}
        <button
          type="button"
          title={activeScenario === 'image_prompt' ? tx('attachImage') : tx('attachFiles')}
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors
            ${activeScenario === 'image_prompt'
              ? 'bg-[#eff6ff] text-[#1d4ed8] hover:bg-[#dbeafe]'
              : 'text-[#8696a0] hover:bg-[#f0f2f5] hover:text-[#3b4a54]'
            } disabled:opacity-40`}
        >
          {isUploading
            ? <Loader2 size={16} className="animate-spin" />
            : <Plus size={17} strokeWidth={2.2} />
          }
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onFileSelect(file);
              e.target.value = '';
            }
          }}
        />

        {/* Prompt textarea */}
        <textarea
          className="flex-1 resize-none bg-transparent py-1.5 text-[13px] leading-relaxed text-[#111b21] outline-none placeholder:text-[#94a3b8]"
          placeholder={placeholders[activeScenario] || placeholders.prompt}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          disabled={disabled}
        />

        {/* Right controls */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            title={tx('voiceComingSoon')}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#8696a0] hover:bg-[#f0f2f5]"
          >
            <Mic size={16} strokeWidth={2} />
          </button>

          <button
            type="button"
            onClick={onGenerate}
            disabled={!canGenerate}
            title={
              activeScenario === 'image_prompt' && !uploadedImageUrl
                ? tx('uploadImageFirst')
                : tx('generateShortcut')
            }
            className={`flex h-9 w-9 items-center justify-center rounded-full shadow-md transition-all duration-150
              ${canGenerate
                ? 'bg-gradient-to-br from-[#7C5CFC] to-[#1d4ed8] text-white hover:scale-105 hover:shadow-[0_4px_12px_rgba(124,92,252,0.45)] active:scale-95'
                : 'bg-[#e9edef] text-[#94a3b8] cursor-not-allowed'
              }`}
          >
            <SendHorizonal size={16} strokeWidth={2.2} />
          </button>
        </div>
      </div>

      {/* Scenario B hint when no image yet */}
      {activeScenario === 'image_prompt' && !uploadedImageUrl && !isUploading && (
        <div className="flex items-center gap-2 border-t border-[#f0f2f5] px-4 py-2">
          <ImageIcon size={13} className="text-[#8696a0]" />
          <span className="text-[11px] text-[#8696a0]">
            {tx('attachImageHint')}
          </span>
        </div>
      )}
    </div>
  );
};

export default PromptInput;
