import React, { useMemo } from 'react';
import {
  Globe,
  Image as ImageIcon,
  MessageSquare,
  Phone,
  PlayCircle,
  FileText,
} from 'lucide-react';
import {
  parseTemplateComponents,
  getTemplateBodyVariables,
  getTemplateBodyDisplayText,
  fillBodyPreviewText,
} from '../../utils/whatsappTemplateVariables';
import { useLanguage } from '../../i18n';

const LOCALE_BY_LANG = {
  en: 'en-US',
  hi: 'hi-IN',
  pt: 'pt-BR',
  es: 'es-ES',
};

const WHATSAPP_WALLPAPER =
  'url("https://w0.peakpx.com/wallpaper/580/630/HD-wallpaper-whatsapp-bg-cool-dark-graphy-pattern.jpg")';

const getSafeUrl = (url) => {
  if (!url || typeof url !== 'string') return null;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('/')) {
    return url;
  }
  return null;
};

const parseJsonArray = (value) => {
  if (Array.isArray(value)) return value;
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const highlightPlaceholders = (text) => {
  if (!text) return null;
  const parts = text.split(/(\{\{\d+\}\}|\{\{[a-zA-Z_][a-zA-Z0-9_]*\}\})/g);
  return parts.map((part, index) => {
    if (/^\{\{(\d+|[a-zA-Z_][a-zA-Z0-9_]*)\}\}$/.test(part)) {
      return (
        <span
          key={index}
          className="rounded bg-[#f0f2f5] px-0.5 font-medium text-[#667781]"
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={index}>{part}</React.Fragment>;
  });
};

const ButtonIcon = ({ type }) => {
  if (type === 'PHONE_NUMBER') return <Phone size={12} className="text-[#027eb5]" />;
  if (type === 'QUICK_REPLY') return <MessageSquare size={12} className="text-[#027eb5]" />;
  return <Globe size={12} className="text-[#027eb5]" />;
};

/**
 * Shared WhatsApp Template Preview Component.
 * @param {Object} props
 * @param {Object} props.template - The template object.
 * @param {Object} props.campaign - Optional campaign object for values.
 * @param {String} props.variant - 'phone' (default) or 'inline'.
 * @param {Boolean} props.compact - Whether to make the layout slightly smaller.
 * @param {Boolean} props.scrollable - Whether to make the phone frame scrollable.
 * @param {String} props.label - Optional label for phone frame.
 */
const WhatsAppTemplatePreview = ({
  template,
  campaign,
  className = '',
  label,
  variant = 'phone',
  compact = false,
  scrollable = false,
}) => {
  const { t, language } = useLanguage();
  const dateLocale = LOCALE_BY_LANG[language] || 'en-US';
  const frameWidth = compact ? 280 : 320;
  const bubbleWidth = variant === 'inline' ? '100%' : (compact ? 248 : 280);

  const preview = useMemo(() => {
    if (!template) {
      return {
        hasTemplate: false,
        bodyText: '',
        headerImageUrl: null,
        headerFormat: null,
        headerText: null,
        footerText: null,
        buttons: [],
      };
    }

    const components = parseTemplateComponents(template);
    const header = components.find((c) => c.type === 'HEADER');
    const footer = components.find((c) => c.type === 'FOOTER');
    const buttonsComp = components.find((c) => c.type === 'BUTTONS');
    const buttons = buttonsComp?.buttons || components.filter((c) => c.type === 'BUTTON');

    const headerParams = parseJsonArray(campaign?.header_params);
    const bodyParams = parseJsonArray(campaign?.body_params);
    const bodyVars = getTemplateBodyVariables(template);

    const effectiveBodyParams = bodyVars.keys.map(
      (_, idx) => bodyParams[idx] || bodyVars.examples[idx] || '',
    );

    const rawBodyText = getTemplateBodyDisplayText(template);
    const bodyText = fillBodyPreviewText(
      rawBodyText,
      effectiveBodyParams,
      bodyVars.keys,
      bodyVars.usesNamed,
    );

    const headerImageUrl = getSafeUrl(
      headerParams[0] ||
      header?.example?.header_handle?.[0] ||
      null
    );

    return {
      hasTemplate: true,
      bodyText,
      headerImageUrl,
      headerFormat: header?.format || null,
      headerText: header?.format === 'TEXT' ? header.text : null,
      footerText: footer?.text || null,
      buttons,
    };
  }, [template, campaign]);

  const sentTime = useMemo(() => {
    const dateStr = campaign?.campaign_start || campaign?.indate;
    if (!dateStr) return t('whatsappLogs.previewSampleTime') || '10:00 AM';
    return new Date(dateStr).toLocaleTimeString(dateLocale, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  }, [campaign, dateLocale, t]);

  const innerContent = (
    <div
      className={`relative overflow-hidden rounded-xl bg-white shadow-[0_1px_0.5px_rgba(0,0,0,0.13)] ${variant === 'phone' ? 'mx-auto rounded-tl-none' : 'rounded-tr-none'}`}
      style={{ width: bubbleWidth }}
    >
      {variant === 'phone' && (
        <div className="absolute left-0 top-0 h-0 w-0 -translate-x-[6px] border-r-[7px] border-t-[7px] border-r-white border-t-transparent" aria-hidden />
      )}
      {!preview.hasTemplate ? (
        <div className="px-3 py-4 text-center text-[12px] text-[#667781]">
          Template content unavailable
        </div>
      ) : (
        <>
          {preview.headerFormat && ['IMAGE', 'VIDEO', 'DOCUMENT'].includes(preview.headerFormat) ? (
            <div className="bg-[#f0f2f5]">
              {preview.headerImageUrl ? (
                <>
                  {preview.headerFormat === 'IMAGE' && (
                    <img
                      src={preview.headerImageUrl}
                      alt="Template header"
                      className={`block h-auto w-full object-cover ${compact ? 'max-h-[110px]' : 'max-h-[160px]'}`}
                    />
                  )}
                  {preview.headerFormat === 'VIDEO' && (
                    <video
                      src={preview.headerImageUrl}
                      controls
                      className={`block h-auto w-full object-cover bg-black ${compact ? 'max-h-[110px]' : 'max-h-[160px]'}`}
                    />
                  )}
                  {preview.headerFormat === 'DOCUMENT' && (
                    <div className="flex flex-col items-center justify-center p-4 border-b border-[#d1d7db] text-[#111b21]">
                      <div className="w-10 h-10 bg-white rounded-lg shadow-sm flex items-center justify-center mb-2">
                        <FileText size={20} className="text-[#e53935]" />
                      </div>
                      <a href={preview.headerImageUrl} target="_blank" rel="noreferrer" className="text-[12px] font-medium text-[#027eb5] hover:underline">
                        View Document
                      </a>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex aspect-[1.91/1] flex-col items-center justify-center gap-1.5 text-[#667781]">
                  {preview.headerFormat === 'IMAGE' && <ImageIcon size={28} />}
                  {preview.headerFormat === 'VIDEO' && <PlayCircle size={28} />}
                  {preview.headerFormat === 'DOCUMENT' && <FileText size={28} />}
                  <span className="text-[10px] font-medium">{preview.headerFormat}</span>
                </div>
              )}
            </div>
          ) : null}

          {preview.headerText ? (
            <div className="border-b border-[#f0f2f5] px-3 pt-3 pb-2">
              <p className="text-[13px] font-semibold leading-snug text-[#111b21]">
                {preview.headerText}
              </p>
            </div>
          ) : null}

          <div className={compact ? 'px-2.5 py-2' : 'px-3 py-2.5'}>
            <p className={`whitespace-pre-wrap leading-[1.4] text-[#111b21] ${compact ? 'text-[12px]' : 'text-[13.5px]'}`}>
              {highlightPlaceholders(preview.bodyText)}
            </p>

            {preview.footerText ? (
              <p className={`leading-snug text-[#667781] ${compact ? 'mt-1 text-[10px]' : 'mt-1.5 text-[11px]'}`}>
                {preview.footerText}
              </p>
            ) : null}

            <p className={`text-right text-[#8696a0] ${compact ? 'mt-1 text-[9px]' : 'mt-1.5 text-[10px]'}`}>{sentTime}</p>
          </div>

          {preview.buttons.length > 0 ? (
            <div className="divide-y divide-[#f0f2f5] border-t border-[#f0f2f5]">
              {preview.buttons.map((btn, idx) => (
                <div
                  key={idx}
                  className={`flex items-center justify-center gap-1.5 ${compact ? 'px-2 py-1.5' : 'px-3 py-2.5'}`}
                >
                  <ButtonIcon type={btn.type} />
                  <span className={`font-medium text-[#027eb5] ${compact ? 'text-[11px]' : 'text-[13px]'}`}>
                    {btn.text}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
        </>
      )}
    </div>
  );

  if (variant === 'inline') {
    return (
      <div className={`flex flex-col ${className}`.trim()}>
        {innerContent}
      </div>
    );
  }

  // Phone variant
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
            backgroundImage: WHATSAPP_WALLPAPER,
            backgroundSize: `${frameWidth}px`,
            backgroundPosition: 'top center',
          }}
        >
          {innerContent}
        </div>
      </div>
    </div>
  );
};

export const findCampaignTemplate = (templates, campaign) => {
  if (!campaign || !Array.isArray(templates) || templates.length === 0) return null;
  const templateId = campaign.template_id;
  const metaId = campaign.template_meta_id;
  return (
    templates.find(
      (tpl) =>
        tpl.name === templateId ||
        String(tpl.id) === String(templateId) ||
        String(tpl.id) === String(metaId) ||
        String(tpl.templateId) === String(metaId),
    ) || null
  );
};

export default WhatsAppTemplatePreview;
