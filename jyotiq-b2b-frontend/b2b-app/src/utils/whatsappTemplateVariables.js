/**
 * WhatsApp template variable helpers (beta getTemplates shape).
 * Supports positional {{1}} and named {{customer_name}} / `variables` arrays.
 */

export function parseTemplateComponents(template) {
  if (!template?.components) return [];
  try {
    return typeof template.components === 'string'
      ? JSON.parse(template.components)
      : template.components || [];
  } catch {
    return [];
  }
}

export function parseTemplatesApiResponse(res) {
  if (res?.responseCode === '00' && Array.isArray(res?.response?.data)) {
    return res.response.data;
  }
  if (Array.isArray(res?.response?.data)) {
    return res.response.data;
  }
  if (Array.isArray(res?.data)) {
    return res.data;
  }
  return [];
}

function extractKeysFromText(namedText, positionalText, variablesArray) {
  if (Array.isArray(variablesArray) && variablesArray.length > 0) {
    return { keys: variablesArray.map(String), usesNamed: true };
  }
  const named = String(namedText || '');
  const namedMatches = [...named.matchAll(/\{\{([a-zA-Z_][a-zA-Z0-9_]*)\}\}/g)].map((m) => m[1]);
  if (namedMatches.length > 0) {
    return { keys: namedMatches, usesNamed: true };
  }
  const count = (String(positionalText || '').match(/\{\{\d+\}\}/g) || []).length;
  return {
    keys: Array.from({ length: count }, (_, i) => String(i + 1)),
    usesNamed: false,
  };
}

/** Body variable keys in send order (matches bodyParams array indices). */
export function getTemplateBodyVariables(template) {
  const components = parseTemplateComponents(template);
  const body = components.find((c) => c.type === 'BODY');
  if (!body) {
    return { keys: [], usesNamed: false, count: 0, examples: [] };
  }
  const { keys, usesNamed } = extractKeysFromText(
    body.named_text,
    body.text,
    body.variables ?? template?.variables
  );
  const examples = Array.isArray(body.example?.body_text?.[0]) ? body.example.body_text[0] : [];
  return { keys, usesNamed, count: keys.length, examples };
}

/** URL button ends with {{1}} (Meta dynamic URL — suffix supplied at send time). */
export function isDynamicUrlButton(btn) {
  if (!btn || btn.type !== 'URL') return false;
  const url = String(btn.url || '').trim();
  return /\{\{1\}\}$/.test(url) && !url.slice(0, -6).includes('{{');
}

export function getDynamicUrlButtonBase(url) {
  return String(url || '')
    .trim()
    .replace(/\{\{1\}\}$/, '');
}

/** Example suffix for {{1}} from template button example URL (e.g. ?mobile=919…). */
export function getDynamicUrlButtonSuffixExample(btn) {
  const base = getDynamicUrlButtonBase(btn?.url);
  const full = Array.isArray(btn?.example) ? String(btn.example[0] || '').trim() : '';
  if (!full) return '';
  if (base && full.startsWith(base)) return full.slice(base.length);
  return full;
}

function slugButtonColumnKey(text, index) {
  const slug = String(text || 'link')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 20);
  return slug ? `button_${slug}` : `button_url_${index + 1}`;
}

/**
 * Dynamic URL button slots on template (order matches BUTTONS component).
 * columnKey is used in bulk Excel; value is the URL suffix only (not full URL).
 */
export function getTemplateButtonUrlVariables(template) {
  const components = parseTemplateComponents(template);
  const buttonsComp = components.find((c) => c.type === 'BUTTONS');
  const buttons = buttonsComp?.buttons || [];
  const slots = [];
  buttons.forEach((btn, buttonIndex) => {
    if (!isDynamicUrlButton(btn)) return;
    slots.push({
      buttonIndex,
      buttonText: String(btn.text || '').trim() || `Button ${buttonIndex + 1}`,
      urlBase: getDynamicUrlButtonBase(btn.url),
      columnKey: slugButtonColumnKey(btn.text, slots.length),
      exampleSuffix: getDynamicUrlButtonSuffixExample(btn),
    });
  });
  return {
    slots,
    count: slots.length,
    columnKeys: slots.map((s) => s.columnKey),
    examples: slots.map((s) => s.exampleSuffix),
  };
}

/** Header text variable keys (excludes media header slot). */
export function getTemplateHeaderTextVariables(template) {
  const components = parseTemplateComponents(template);
  const header = components.find((c) => c.type === 'HEADER');
  if (!header?.text) {
    return { keys: [], usesNamed: false, count: 0 };
  }
  const { keys, usesNamed } = extractKeysFromText(header.named_text, header.text, header.variables);
  return { keys, usesNamed, count: keys.length };
}

/**
 * Bulk Excel: `number`, then variable columns in payload order
 * (header slots first, then body). Named templates use variable names as headers.
 */
export function getBulkExcelSpec(template) {
  const components = parseTemplateComponents(template);
  const headerComp = components.find((c) => c.type === 'HEADER');
  const bodyVars = getTemplateBodyVariables(template);
  const buttonUrlVars = getTemplateButtonUrlVariables(template);

  let headerSlots = 0;
  let headerColumnKeys = [];

  if (headerComp) {
    const mediaFormats = ['IMAGE', 'VIDEO', 'DOCUMENT'];
    if (mediaFormats.includes(headerComp.format)) {
      headerSlots = 1;
      headerColumnKeys = ['header_media'];
    } else if (headerComp.text) {
      const headerVars = getTemplateHeaderTextVariables(template);
      headerSlots = headerVars.count;
      headerColumnKeys = headerVars.keys.map((k, i) =>
        headerVars.usesNamed ? k : `var${i + 1}`
      );
    }
  }

  const bodyColumnKeys = bodyVars.keys.map((k, i) =>
    bodyVars.usesNamed ? k : `var${headerSlots + i + 1}`
  );

  const buttonColumnKeys = buttonUrlVars.columnKeys;
  const varHeaders = [...headerColumnKeys, ...bodyColumnKeys, ...buttonColumnKeys];
  const totalVarColumns = headerSlots + bodyVars.count + buttonUrlVars.count;

  return {
    headerSlots,
    bodySlots: bodyVars.count,
    buttonSlots: buttonUrlVars.count,
    buttonUrlSlots: buttonUrlVars.slots,
    totalVarColumns,
    varHeaders,
    columns: ['number', ...varHeaders],
    bodyUsesNamed: bodyVars.usesNamed,
    bodyKeys: bodyVars.keys,
    bodyExamples: bodyVars.examples,
    buttonExamples: buttonUrlVars.examples,
  };
}

/** Display text for previews (prefer named_text when named variables exist). */
export function getTemplateBodyDisplayText(template) {
  const components = parseTemplateComponents(template);
  const body = components.find((c) => c.type === 'BODY');
  if (!body) return '';
  const { usesNamed } = getTemplateBodyVariables(template);
  if (usesNamed && body.named_text) return body.named_text;
  return body.text || '';
}

/** Replace placeholders in body text for UI preview (does not mutate API payload order). */
export function fillBodyPreviewText(text, bodyParams, variableKeys, usesNamed) {
  if (!text) return '';
  let result = text;
  (variableKeys || []).forEach((key, idx) => {
    const val = bodyParams[idx];
    const display = val || (usesNamed ? `{{${key}}}` : `{{${idx + 1}}}`);
    if (usesNamed) {
      result = result.replace(new RegExp(`\\{\\{${escapeRegExp(key)}\\}\\}`, 'g'), display);
    }
    result = result.replace(new RegExp(`\\{\\{${idx + 1}\\}\\}`, 'g'), display);
  });
  return result;
}

function escapeRegExp(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const MEDIA_HEADER_FORMATS = ['IMAGE', 'VIDEO', 'DOCUMENT'];

/**
 * Build headerParams / bodyParams for executeTemplate (test send).
 * Order matches campaign launch: media or header text vars, then body vars.
 */
export function buildExecuteTemplateParams(
  template,
  headerParams = [],
  bodyParams = [],
  buttonParams = [],
) {
  const components = parseTemplateComponents(template);
  const headerComp = components.find((c) => c.type === 'HEADER');
  const bodyVars = getTemplateBodyVariables(template);
  const headerTextVars = getTemplateHeaderTextVariables(template);
  const buttonUrlVars = getTemplateButtonUrlVariables(template);
  const isMediaHeader =
    headerComp && MEDIA_HEADER_FORMATS.includes(headerComp.format);

  let finalHeaderParams = [];
  if (isMediaHeader) {
    const mediaUrl = String(headerParams[0] || '').trim();
    if (mediaUrl) finalHeaderParams = [mediaUrl];
  } else if (headerTextVars.count > 0) {
    finalHeaderParams = headerTextVars.keys.map((_, index) =>
      String(headerParams[index] || '').trim()
    );
  }

  const finalBodyParams = bodyVars.keys.map((_, index) =>
    String(bodyParams[index] || '').trim()
  );

  const finalButtonParams = buttonUrlVars.slots.map((_, index) =>
    String(buttonParams[index] || '').trim()
  );

  return {
    headerParams: finalHeaderParams,
    bodyParams: finalBodyParams,
    buttonParams: finalButtonParams,
    isMediaHeader: Boolean(isMediaHeader),
    requiresMediaHeader: Boolean(isMediaHeader),
    requiresButtonUrlParams: buttonUrlVars.count > 0,
    bodyVarCount: bodyVars.count,
    headerTextVarCount: headerTextVars.count,
    buttonUrlVarCount: buttonUrlVars.count,
  };
}
