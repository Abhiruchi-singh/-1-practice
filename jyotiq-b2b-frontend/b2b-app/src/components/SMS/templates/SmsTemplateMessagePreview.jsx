import React, { useMemo } from 'react';
import { MessageSquare } from 'lucide-react';

const SMS_WALLPAPER =
  'url("https://w0.peakpx.com/wallpaper/580/630/HD-wallpaper-whatsapp-bg-cool-dark-graphy-pattern.jpg")';

const highlightSmsPlaceholders = (text) => {
  if (!text) return null;
  const parts = String(text).split(/(\{#[^#]+#\}|\{\{[^}]+\}\})/g);
  return parts.map((part, index) => {
    if (/^\{#[^#]+#\}$/.test(part) || /^\{\{[^}]+\}\}$/.test(part)) {
      return (
        <span key={index} className="rounded bg-[#f0f2f5] px-0.5 font-medium text-[#667781]">
          {part}
        </span>
      );
    }
    return <React.Fragment key={index}>{part}</React.Fragment>;
  });
};

/**
 * Phone-style SMS message preview — aligned with WhatsApp template preview framing.
 */
export default function SmsTemplateMessagePreview({
  template,
  className = '',
  label,
  compact = false,
  scrollable = false,
}) {
  const frameWidth = compact ? 280 : 320;
  const bubbleWidth = compact ? 248 : 280;

  const preview = useMemo(() => {
    const message = String(template?.message ?? '').trim();
    const variables = Array.isArray(template?.variables) ? template.variables : [];
    return {
      hasContent: Boolean(message),
      message,
      variables,
      senderLabel: template?.templateName || template?.template_name || 'SMS',
    };
  }, [template]);

  const sentTime = useMemo(
    () =>
      new Date().toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }),
    [],
  );

  return (
    <div className={`flex flex-col ${compact ? 'items-stretch' : 'items-center'} ${className}`.trim()}>
      {label && !compact ? (
        <p
          className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8696a0]"
          style={{ width: frameWidth }}
        >
          {label}
        </p>
      ) : null}

      <div
        className={`mx-auto shrink-0 overflow-hidden rounded-2xl border border-[#d1d7db] bg-[#efeae2] ${compact ? 'shadow-sm' : 'shadow-md'}`}
        style={{ width: frameWidth }}
      >
        <div
          className={`${compact ? 'px-2.5 py-2.5' : 'px-3 py-3'} ${scrollable ? 'max-h-[min(52vh,440px)] overflow-y-auto overscroll-contain' : ''}`}
          style={{
            backgroundImage: SMS_WALLPAPER,
            backgroundSize: `${frameWidth}px`,
            backgroundPosition: 'top center',
          }}
        >
          <div
            className="relative mx-auto overflow-hidden rounded-xl rounded-tl-none bg-white shadow-[0_1px_0.5px_rgba(0,0,0,0.13)]"
            style={{ width: bubbleWidth }}
          >
            <div
              className="absolute left-0 top-0 h-0 w-0 -translate-x-[6px] border-r-[7px] border-t-[7px] border-r-white border-t-transparent"
              aria-hidden
            />
            {!preview.hasContent ? (
              <div className="flex flex-col items-center justify-center gap-2 px-3 py-6 text-center">
                <MessageSquare size={22} className="text-[#d1d7db]" />
                <p className="text-[12px] text-[#667781]">Template content unavailable</p>
              </div>
            ) : (
              <div className={compact ? 'px-2.5 py-2' : 'px-3 py-2.5'}>
                <p
                  className={`whitespace-pre-wrap leading-[1.45] text-[#111b21] ${compact ? 'text-[12px]' : 'text-[13.5px]'}`}
                >
                  {highlightSmsPlaceholders(preview.message)}
                </p>
                <p
                  className={`text-right text-[#8696a0] ${compact ? 'mt-1 text-[9px]' : 'mt-1.5 text-[10px]'}`}
                >
                  {sentTime}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
