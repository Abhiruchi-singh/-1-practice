/** Actual media URL sent with a template message (from getWhatsappConversation). */
export function resolveSentTemplateHeaderUrl(msg) {
  const templateHeader = msg?.template_header;
  if (Array.isArray(templateHeader) && templateHeader.length > 0) {
    const url = String(templateHeader[0] || '').trim();
    if (url) return url;
  }
  if (typeof templateHeader === 'string' && templateHeader.trim()) {
    return templateHeader.trim();
  }
  return null;
}

const extractHeaderParameterUrl = (header, headerFormat) => {
  const param = header?.parameters?.[0];
  if (!param) return null;

  if (headerFormat === 'IMAGE') {
    return param.image?.link || param.link || null;
  }
  if (headerFormat === 'VIDEO') {
    return param.video?.link || param.link || null;
  }
  if (headerFormat === 'DOCUMENT') {
    return param.document?.link || param.link || null;
  }
  return null;
};

/** Parse Meta WhatsApp template object from getWhatsappConversation API. */
export function parseWhatsappTemplatePayload(rawMessage, sentHeaderUrl = null) {
  if (!rawMessage || typeof rawMessage !== 'object') return null;
  const components = Array.isArray(rawMessage.components) ? rawMessage.components : [];
  if (!components.length) return null;

  const find = (type) =>
    components.find((c) => String(c.type).toUpperCase() === type);

  const header = find('HEADER');
  const body = find('BODY');
  const footer = find('FOOTER');
  const buttonsBlock = find('BUTTONS');

  let headerUrl = sentHeaderUrl || null;
  let headerFormat = null;
  if (header) {
    headerFormat = String(header.format || 'TEXT').toUpperCase();
    if (!headerUrl) {
      const parameterUrl = extractHeaderParameterUrl(header, headerFormat);
      if (parameterUrl) {
        headerUrl = parameterUrl;
      } else if (headerFormat === 'IMAGE' || headerFormat === 'VIDEO') {
        headerUrl = header.example?.header_handle?.[0] || null;
      }
    }
  }

  let bodyText = body?.text || '';
  if (body?.parameters && Array.isArray(body.parameters)) {
    body.parameters.forEach((param, idx) => {
      const val = param.text ?? param.payload ?? '';
      bodyText = bodyText.replace(`{{${idx + 1}}}`, val);
    });
  }

  const footerText = footer?.text || '';
  const buttons = (buttonsBlock?.buttons || []).map((btn) => ({
    text: btn.text || '',
    url: btn.url || '',
    type: btn.type || 'QUICK_REPLY',
  }));

  return {
    templateName: rawMessage.name || '',
    headerUrl,
    headerFormat,
    bodyText,
    footerText,
    buttons,
  };
}

/** Parse interactive_message_template from getWhatsappConversation API. */
export function parseInteractiveMessageTemplate(msg) {
  const template = msg?.interactive_message_template;
  if (!template || typeof template !== 'object') return null;

  const bodyText = template.body || msg?.message || '';
  const footerText = template.footer || '';
  const buttons = (Array.isArray(template.buttons) ? template.buttons : []).map((btn) => ({
    text: btn.title || btn.text || '',
    url: btn.url || '',
    type: btn.type || (btn.url ? 'URL' : 'QUICK_REPLY'),
  }));

  if (!bodyText && !footerText && !buttons.length) return null;

  return {
    templateName: '',
    headerUrl: null,
    headerFormat: null,
    bodyText,
    footerText,
    buttons,
  };
}
