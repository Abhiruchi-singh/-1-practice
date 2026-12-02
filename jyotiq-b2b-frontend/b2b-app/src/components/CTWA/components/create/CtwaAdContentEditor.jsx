import React, { useRef, useState } from 'react';
import { FaWhatsapp } from 'react-icons/fa';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Loader2,
  Plus,
  Trash2,
  Type,
  Video,
} from 'lucide-react';
import { useToast } from '../../../shared/Toast';
import {
  fileToDataUrl,
  getB2bUploadedUrl,
  getB2bUploadMessage,
  isB2bUploadSuccess,
  uploadB2bFileDataUrl,
} from '../../../../services/b2bUploadService';
import {
  META_AD_LIMITS,
  getCtasForObjective,
  isImageFile,
  isMp4VideoFile,
  isVideoDataUrl,
} from '../../ctwaUtils';

const MEDIA_OPTIONS = [
  { value: 'IMAGE', label: 'Photo', hint: 'JPG or PNG · max 8 MB', icon: ImageIcon },
  { value: 'VIDEO', label: 'Video', hint: 'MP4 · max 16 MB', icon: Video },
  { value: 'NONE', label: 'No media', hint: 'Text-only ad', icon: Type },
];

const fieldClass =
  'w-full rounded-lg border border-[#e9edef] bg-white px-3 py-2.5 text-[12px] text-[#111b21] placeholder:text-[#8696a0] outline-none transition-colors focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/10';

function CharCounter({ value, max }) {
  const len = (value || '').length;
  const over = len > max;
  return (
    <p className={`text-right text-[10px] ${over ? 'font-semibold text-rose-500' : 'text-[#8696a0]'}`}>
      {len}/{max}
    </p>
  );
}

function WhereHint({ children }) {
  return (
    <p className="text-[10px] leading-relaxed text-[#8696a0]">
      <span className="font-semibold text-[#667781]">Shows in preview →</span> {children}
    </p>
  );
}

function StepBlock({ step, title, subtitle, done, children }) {
  return (
    <div className="overflow-hidden rounded-xl border border-[#e9edef] bg-white">
      <div className="flex items-start gap-3 border-b border-[#f0f2f5] bg-[#fafbfc] px-4 py-3">
        <div
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
            done ? 'bg-[#22c55e] text-white' : 'bg-[#e2e8f0] text-[#64748b]'
          }`}
        >
          {done ? <Check size={14} strokeWidth={3} /> : step}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold text-[#111b21]">{title}</p>
          {subtitle && <p className="mt-0.5 text-[10px] leading-relaxed text-[#667781]">{subtitle}</p>}
        </div>
      </div>
      <div className="space-y-4 p-4">{children}</div>
    </div>
  );
}

export default function CtwaAdContentEditor({ creative, onChange, objective = 'OUTCOME_TRAFFIC' }) {
  const toast = useToast();
  const fileInputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showOptional, setShowOptional] = useState(
    () =>
      Boolean(
        creative.headline?.trim() ||
          creative.description?.trim() ||
          creative.linkDescription?.trim(),
      ),
  );

  const update = (patch) => onChange({ ...creative, ...patch });

  const ctas = getCtasForObjective(objective);
  const isCtwa = objective === 'OUTCOME_TRAFFIC';
  const mediaFormat = creative.mediaFormat || 'IMAGE';
  const mediaUrl = mediaFormat === 'VIDEO' ? creative.videoUrl : creative.imageUrl;
  const previewSrc = creative.mediaLocalPreview || mediaUrl;

  const step1Done = Boolean(creative.adName?.trim());
  const step2Done =
    mediaFormat === 'NONE' || Boolean(mediaUrl);
  const step3Done = (creative.primaryText?.trim() || '').length >= 10;
  const step4Done = Boolean(creative.callToAction);

  const clearMedia = () => {
    if (creative.mediaLocalPreview?.startsWith('blob:')) {
      URL.revokeObjectURL(creative.mediaLocalPreview);
    }
    update({
      imageUrl: '',
      videoUrl: '',
      mediaFileName: '',
      mediaLocalPreview: '',
    });
  };

  const handleFormatChange = (nextFormat) => {
    if (nextFormat === mediaFormat) return;
    clearMedia();
    const patch = { mediaFormat: nextFormat };
    if (nextFormat !== 'NONE' && isCtwa) {
      patch.callToAction = 'WHATSAPP_MESSAGE';
    }
    update(patch);
  };

  const handleMediaUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (mediaFormat === 'IMAGE') {
      if (!isImageFile(file)) {
        toast.error('Please use a JPG or PNG photo.');
        if (event.target) event.target.value = '';
        return;
      }
      if (file.size > META_AD_LIMITS.imageMaxBytes) {
        toast.error('Photo must be 8 MB or smaller.');
        if (event.target) event.target.value = '';
        return;
      }
    }

    if (mediaFormat === 'VIDEO') {
      if (!isMp4VideoFile(file)) {
        toast.error('Please use an MP4 video file.');
        if (event.target) event.target.value = '';
        return;
      }
      if (file.size > META_AD_LIMITS.videoMaxBytes) {
        toast.error('Video must be 16 MB or smaller.');
        if (event.target) event.target.value = '';
        return;
      }
    }

    const localPreview = URL.createObjectURL(file);
    update({ mediaLocalPreview: localPreview, mediaFileName: file.name });

    setIsUploading(true);
    try {
      const fileDataUrl = await fileToDataUrl(file);

      if (mediaFormat === 'VIDEO' && !isVideoDataUrl(fileDataUrl)) {
        toast.error('Invalid video. Please upload a valid MP4 file.');
        clearMedia();
        return;
      }

      const fileType = mediaFormat === 'VIDEO' ? 'video' : 'image';
      const result = await uploadB2bFileDataUrl(fileDataUrl, fileType);
      if (!isB2bUploadSuccess(result)) {
        toast.error(getB2bUploadMessage(result.data) || 'Upload failed. Try again.');
        clearMedia();
        return;
      }

      const uploadedUrl = getB2bUploadedUrl(result.data);
      if (!uploadedUrl) {
        toast.error('Upload worked but no file link came back. Try again.');
        clearMedia();
        return;
      }

      update({
        mediaFileName: file.name,
        mediaLocalPreview: localPreview,
        imageUrl: mediaFormat === 'IMAGE' ? uploadedUrl : '',
        videoUrl: mediaFormat === 'VIDEO' ? uploadedUrl : '',
      });
      toast.success(`${mediaFormat === 'VIDEO' ? 'Video' : 'Photo'} added successfully.`);
    } catch (error) {
      console.error('CTWA media upload error:', error);
      toast.error(error?.message || 'Upload failed. Check your connection.');
      clearMedia();
    } finally {
      setIsUploading(false);
      if (event.target) event.target.value = '';
    }
  };

  const hasOptionalFilled =
    creative.headline?.trim() ||
    creative.description?.trim() ||
    creative.whatsappGreeting?.trim() ||
    creative.linkDescription?.trim();

  return (
    <div className="space-y-4">
      {/* Simple guide */}
      <div className="rounded-xl border border-[#dbeafe] bg-gradient-to-r from-[#eff6ff] to-[#f8fafc] px-4 py-3">
        <p className="text-[11px] font-bold text-[#1e40af]">4 parts to complete your ad</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {[
            { n: 1, label: 'Name', done: step1Done },
            { n: 2, label: 'Media', done: step2Done },
            { n: 3, label: 'Message', done: step3Done },
            { n: 4, label: 'Button', done: step4Done },
          ].map((s, i) => (
            <React.Fragment key={s.n}>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-semibold ${
                  s.done ? 'bg-[#dcfce7] text-[#16a34a]' : 'bg-white text-[#64748b] ring-1 ring-[#e2e8f0]'
                }`}
              >
                {s.done && <Check size={9} strokeWidth={3} />}
                {s.n}. {s.label}
              </span>
              {i < 3 && <span className="text-[9px] text-[#cbd5e1]">→</span>}
            </React.Fragment>
          ))}
        </div>
        <p className="mt-2 text-[10px] text-[#667781]">
          Watch the ad preview on the right — it updates as you type.
        </p>
      </div>

      {/* 1 — Name */}
      <StepBlock
        step={1}
        title="Name your ad"
        subtitle="Only for you and your team — customers won't see this."
        done={step1Done}
      >
        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-[#111b21]">Ad name</label>
          <input
            type="text"
            value={creative.adName}
            onChange={(e) => update({ adName: e.target.value })}
            placeholder="e.g. Summer WhatsApp Promo"
            maxLength={META_AD_LIMITS.adName}
            className={fieldClass}
            autoFocus
          />
        </div>
      </StepBlock>

      {/* 2 — Media */}
      <StepBlock
        step={2}
        title="Add a photo or video"
        subtitle="This is the big visual people see in their Facebook or Instagram feed."
        done={step2Done}
      >
        <div className="flex flex-wrap gap-2">
          {MEDIA_OPTIONS.map((opt) => {
            const OptIcon = opt.icon;
            const active = mediaFormat === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleFormatChange(opt.value)}
                className={`flex min-w-[88px] flex-1 flex-col items-center gap-1 rounded-xl border-2 px-3 py-2.5 transition-all sm:max-w-[120px] ${
                  active
                    ? 'border-[#1d4ed8] bg-[#eff6ff]'
                    : 'border-[#e9edef] bg-white hover:border-[#93c5fd]'
                }`}
              >
                <OptIcon size={18} className={active ? 'text-[#1d4ed8]' : 'text-[#8696a0]'} />
                <span className={`text-[11px] font-bold ${active ? 'text-[#1d4ed8]' : 'text-[#111b21]'}`}>
                  {opt.label}
                </span>
                <span className="text-[8px] text-[#8696a0]">{opt.hint}</span>
              </button>
            );
          })}
        </div>

        {mediaFormat !== 'NONE' && (
          <div className="space-y-2">
            <WhereHint>The large image or video in the middle of your ad.</WhereHint>
            {mediaUrl ? (
              <div className="overflow-hidden rounded-xl border border-[#86efac] bg-[#f0fdf4]">
                <div className="relative aspect-square max-h-[200px] w-full overflow-hidden bg-[#f0f2f5]">
                  {mediaFormat === 'VIDEO' ? (
                    <video src={previewSrc} className="h-full w-full object-cover" controls muted playsInline />
                  ) : (
                    <img src={previewSrc} alt="Ad preview" className="h-full w-full object-cover" />
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 px-3 py-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <CheckCircle2 size={14} className="shrink-0 text-[#16a34a]" />
                    <p className="truncate text-[11px] font-semibold text-[#15803d]">
                      {creative.mediaFileName || 'File added'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={clearMedia}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 size={11} />
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <div
                className={`relative rounded-xl border-2 border-dashed p-5 text-center transition-all ${
                  isUploading ? 'border-[#93c5fd] bg-[#eff6ff]' : 'border-[#e9edef] bg-[#f8fafc] hover:border-[#1d4ed8]'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  className="absolute inset-0 cursor-pointer opacity-0"
                  accept={mediaFormat === 'VIDEO' ? '.mp4,video/mp4' : 'image/jpeg,image/png,image/jpg'}
                  onChange={handleMediaUpload}
                  disabled={isUploading}
                />
                {isUploading ? (
                  <div className="flex flex-col items-center gap-2">
                    <Loader2 size={22} className="animate-spin text-[#1d4ed8]" />
                    <p className="text-[11px] font-semibold text-[#1d4ed8]">Uploading…</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#dbeafe] text-[#1d4ed8]">
                      <Plus size={18} />
                    </div>
                    <p className="text-[12px] font-bold text-[#111b21]">
                      Tap to upload {mediaFormat === 'VIDEO' ? 'video' : 'photo'}
                    </p>
                    <p className="text-[10px] text-[#8696a0]">
                      {MEDIA_OPTIONS.find((o) => o.value === mediaFormat)?.hint}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </StepBlock>

      {/* 3 — Message */}
      <StepBlock
        step={3}
        title="Write your message"
        subtitle="Tell people why they should tap your ad."
        done={step3Done}
      >
        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-[#111b21]">
            Main message <span className="text-rose-500">*</span>
          </label>
          <WhereHint>Text above the photo — the first thing people read.</WhereHint>
          <textarea
            value={creative.primaryText}
            onChange={(e) => update({ primaryText: e.target.value })}
            placeholder="e.g. Need expert advice? Chat with us on WhatsApp — free consultation, reply in minutes!"
            className={`${fieldClass} mt-1.5 min-h-[88px] resize-y py-3 leading-relaxed`}
            maxLength={META_AD_LIMITS.primaryText + 20}
          />
          <CharCounter value={creative.primaryText} max={META_AD_LIMITS.primaryText} />
        </div>

        <button
          type="button"
          onClick={() => setShowOptional((v) => !v)}
          className="flex w-full items-center justify-between rounded-lg border border-[#e9edef] bg-[#f8fafc] px-3 py-2.5 text-left transition-colors hover:bg-[#f1f5f9]"
        >
          <span className="text-[11px] font-semibold text-[#54656f]">
            More text (optional)
            {hasOptionalFilled && (
              <span className="ml-1.5 rounded bg-[#dbeafe] px-1.5 py-0.5 text-[9px] font-bold text-[#1d4ed8]">
                Added
              </span>
            )}
          </span>
          {showOptional ? <ChevronUp size={14} className="text-[#8696a0]" /> : <ChevronDown size={14} className="text-[#8696a0]" />}
        </button>

        {showOptional && (
          <div className="space-y-4 rounded-lg border border-[#f0f2f5] bg-[#fafbfc] p-3">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-[#111b21]">Short title</label>
              <WhereHint>Bold line below the photo.</WhereHint>
              <input
                type="text"
                value={creative.headline}
                onChange={(e) => update({ headline: e.target.value })}
                placeholder="e.g. Free WhatsApp Consultation"
                maxLength={META_AD_LIMITS.headline}
                className={`${fieldClass} mt-1`}
              />
              <CharCounter value={creative.headline} max={META_AD_LIMITS.headline} />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-[#111b21]">Extra line</label>
              <WhereHint>Smaller text under the title.</WhereHint>
              <input
                type="text"
                value={creative.description}
                onChange={(e) => update({ description: e.target.value })}
                placeholder="e.g. We reply within 5 minutes"
                maxLength={META_AD_LIMITS.description}
                className={`${fieldClass} mt-1`}
              />
              <CharCounter value={creative.description} max={META_AD_LIMITS.description} />
            </div>
            {objective === 'LINK_CLICKS' && (
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-[#111b21]">Link text</label>
                <input
                  type="text"
                  value={creative.linkDescription}
                  onChange={(e) => update({ linkDescription: e.target.value })}
                  placeholder="e.g. Visit our website"
                  maxLength={META_AD_LIMITS.linkDescription}
                  className={fieldClass}
                />
                <CharCounter value={creative.linkDescription} max={META_AD_LIMITS.linkDescription} />
              </div>
            )}
          </div>
        )}
      </StepBlock>

      {/* 4 — Button */}
      <StepBlock
        step={4}
        title={isCtwa ? 'Set the WhatsApp button' : 'Set the button'}
        subtitle={
          isCtwa
            ? 'Choose what the green button says when people tap your ad.'
            : 'Choose what the button says below your ad.'
        }
        done={step4Done}
      >
        {isCtwa && (
          <div className="flex items-center gap-2 rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] px-3 py-2">
            <FaWhatsapp size={16} className="shrink-0 text-[#25D366]" />
            <p className="text-[10px] leading-relaxed text-[#166534]">
              Tapping this button opens WhatsApp so people can message your business directly.
            </p>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-[#111b21]">Button text</label>
          <WhereHint>The clickable button at the bottom of the ad.</WhereHint>
          <select
            value={creative.callToAction}
            onChange={(e) => update({ callToAction: e.target.value })}
            className={`${fieldClass} mt-1`}
          >
            {ctas.map((cta) => (
              <option key={cta.value} value={cta.value}>
                {cta.label}
              </option>
            ))}
          </select>
        </div>

        {isCtwa && (
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-[#111b21]">
              Pre-filled WhatsApp message <span className="font-normal text-[#8696a0]">(optional)</span>
            </label>
            <p className="text-[10px] text-[#8696a0]">
              When someone taps the ad, this text appears in their chat box — they can edit it before sending.
            </p>
            <textarea
              value={creative.whatsappGreeting}
              onChange={(e) => update({ whatsappGreeting: e.target.value })}
              placeholder="e.g. Hi! I saw your ad and would like to know more."
              className={`${fieldClass} min-h-[64px] resize-y py-3`}
              maxLength={META_AD_LIMITS.whatsappGreeting}
            />
            <CharCounter value={creative.whatsappGreeting} max={META_AD_LIMITS.whatsappGreeting} />
          </div>
        )}
      </StepBlock>
    </div>
  );
}
