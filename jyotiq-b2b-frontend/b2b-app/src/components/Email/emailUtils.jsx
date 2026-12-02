const VARIABLE_TOKEN_RE = /\{\{([a-zA-Z][a-zA-Z0-9_]*)\}\}/g;

/** Unique variable names in document order from subject + body. */
export function extractEmailVariables(...texts) {
  const seen = new Set();
  const ordered = [];
  for (const text of texts) {
    const body = String(text || '');
    let match;
    const re = new RegExp(VARIABLE_TOKEN_RE.source, 'g');
    while ((match = re.exec(body)) !== null) {
      const key = match[1];
      if (!seen.has(key)) {
        seen.add(key);
        ordered.push(key);
      }
    }
  }
  return ordered;
}

export function highlightEmailVariables(text, variant = 'light') {
  if (!text) return '';
  const highlightClass =
    variant === 'dark'
      ? 'text-white font-semibold bg-white/25 px-0.5 rounded'
      : 'text-[#1e40af] font-semibold bg-[#dbeafe] px-0.5 rounded';
  const parts = String(text).split(/(\{\{[a-zA-Z][a-zA-Z0-9_]*\}\})/g);
  return parts.map((part, i) => {
    if (/^\{\{[a-zA-Z][a-zA-Z0-9_]*\}\}$/.test(part)) {
      return (
        <span key={i} className={highlightClass}>
          {part}
        </span>
      );
    }
    return part;
  });
}

export function buildVariablesObject(variableNames, valuesByName) {
  const out = {};
  for (const name of variableNames) {
    out[name] = String(valuesByName[name] ?? '').trim();
  }
  return out;
}

/** Merge-field keys filled from each recipient contact (not in step 1). */
export const CONTACT_AUTO_VARIABLE_KEYS = ['name'];

export function isContactAutoVariable(varName) {
  return CONTACT_AUTO_VARIABLE_KEYS.includes(String(varName || '').trim().toLowerCase());
}

/** Split template variables into contact-auto vs manually entered in step 1. */
export function partitionTemplateVariables(variableNames = []) {
  const contactAutoVariableNames = [];
  const manualVariableNames = [];
  for (const name of variableNames) {
    if (isContactAutoVariable(name)) {
      contactAutoVariableNames.push(name);
    } else {
      manualVariableNames.push(name);
    }
  }
  return { contactAutoVariableNames, manualVariableNames };
}

export function resolveContactAutoVariableValue(varName, recipient = {}) {
  const key = String(varName || '').trim().toLowerCase();
  if (key === 'name') {
    const fromRecipient = String(
      recipient.name ?? recipient.toName ?? recipient.contact_name ?? recipient.fullName ?? '',
    ).trim();
    if (fromRecipient) return fromRecipient;
    const email = String(recipient.email ?? recipient.toEmail ?? '').trim();
    if (email.includes('@')) return email.split('@')[0];
    return '';
  }
  return '';
}

/** Per-recipient merge values: contact-auto fields from recipient, others from global step-1 values. */
export function buildRecipientMergeVariables(variableNames, globalValues, recipient = {}) {
  const out = {};
  for (const varName of variableNames) {
    if (isContactAutoVariable(varName)) {
      const val = resolveContactAutoVariableValue(varName, recipient);
      if (val) out[varName] = val;
    } else {
      const val = String(globalValues[varName] ?? '').trim();
      if (val) out[varName] = val;
    }
  }
  return out;
}

/** Ordered sample values for live preview (contact-auto fields use recipient name). */
export function buildPreviewMergeValues(variableNames, globalValues, recipient = {}) {
  return variableNames.map((name) => {
    if (isContactAutoVariable(name)) {
      return resolveContactAutoVariableValue(name, recipient);
    }
    return String(globalValues[name] ?? '').trim();
  });
}
