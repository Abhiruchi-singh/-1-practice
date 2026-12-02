import * as XLSX from 'xlsx';

const COLUMN_ALIASES = {
  templateName: [
    'template name',
    'template_name',
    'templatename',
    'name',
    'template',
  ],
  dltTemplateId: [
    'dlt template id',
    'dlt_template_id',
    'dlttemplateid',
    'template id',
    'template_id',
    'templateid',
    'dlt id',
    'dlt_id',
  ],
  message: [
    'message',
    'template message',
    'template_message',
    'content',
    'sms text',
    'sms_text',
    'body',
  ],
  messageType: [
    'message type',
    'message_type',
    'messagetype',
    'template type',
    'template_type',
    'type',
    'category',
  ],
  variables: [
    'variables',
    'variable',
    'variable names',
    'variable_names',
    'params',
    'parameters',
  ],
};

const normalizeHeader = (value) =>
  String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ');

const findColumnKey = (headers, field) => {
  const aliases = COLUMN_ALIASES[field] || [];
  for (const header of headers) {
    const normalized = normalizeHeader(header);
    if (aliases.includes(normalized)) return header;
  }
  return null;
};

const parseVariablesCell = (value) => {
  if (value == null || value === '') return [];
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
  const text = String(value).trim();
  if (!text) return [];
  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) return parsed.map((v) => String(v).trim()).filter(Boolean);
  } catch {
    // fall through
  }
  return text.split(/[,;|]/).map((v) => v.trim()).filter(Boolean);
};

const normalizeMessageType = (value) => {
  const raw = String(value ?? '').trim().toUpperCase().replace(/\s+/g, '_');
  if (!raw) return 'SERVICE_IMPLICIT';
  if (raw.includes('PROMO')) return 'PROMOTIONAL';
  if (raw.includes('EXPLICIT')) return 'SERVICE_EXPLICIT';
  if (raw.includes('IMPLICIT')) return 'SERVICE_IMPLICIT';
  return raw;
};

/**
 * Parse DLT panel Excel rows into bulk-import API payload items.
 * @param {Record<string, unknown>[]} rows
 */
export function parseSmsTemplateRows(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return [];

  const headers = Object.keys(rows[0] || {});
  const templateNameKey = findColumnKey(headers, 'templateName');
  const dltTemplateIdKey = findColumnKey(headers, 'dltTemplateId');
  const messageKey = findColumnKey(headers, 'message');
  const messageTypeKey = findColumnKey(headers, 'messageType');
  const variablesKey = findColumnKey(headers, 'variables');

  if (!templateNameKey || !dltTemplateIdKey || !messageKey) {
    throw new Error(
      'Excel must include Template Name, DLT Template ID, and Message columns (DLT panel export format).',
    );
  }

  const templates = [];
  const errors = [];

  rows.forEach((row, index) => {
    const rowNum = index + 2;
    const templateName = String(row[templateNameKey] ?? '').trim();
    const dltTemplateId = String(row[dltTemplateIdKey] ?? '').trim();
    const message = String(row[messageKey] ?? '').trim();
    const messageType = normalizeMessageType(messageTypeKey ? row[messageTypeKey] : '');
    const variables = variablesKey ? parseVariablesCell(row[variablesKey]) : [];

    if (!templateName && !dltTemplateId && !message) return;

    if (!templateName || !dltTemplateId || !message) {
      errors.push(`Row ${rowNum}: missing template name, DLT ID, or message`);
      return;
    }

    templates.push({
      templateName,
      dltTemplateId,
      message,
      variables,
      messageType,
    });
  });

  if (errors.length > 0) {
    throw new Error(errors.slice(0, 3).join('\n'));
  }

  if (templates.length === 0) {
    throw new Error('No valid template rows found in the uploaded file.');
  }

  return templates;
}

/**
 * @param {File} file
 * @returns {Promise<import('../services/smsService.js').default extends never ? never : object[]>}
 */
export async function parseSmsTemplatesFromExcelFile(file) {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return [];
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
  return parseSmsTemplateRows(rows);
}

export function downloadSmsTemplateSampleExcel() {
  const rows = [
    {
      'Template Name': 'Request Submission',
      'DLT Template ID': '1007426605292832961',
      Message:
        'Your request has been received and is being processed. Thank you for your patience. - ASTRO RAAGA AI SOLUTIONS PRIVATE LIMITED',
      'Message Type': 'SERVICE_IMPLICIT',
      Variables: '',
    },
    {
      'Template Name': 'OTP Verification',
      'DLT Template ID': '1007426605292832962',
      Message: 'Your OTP is {#var#}. Do not share it with anyone. - ASTRO RAAGA AI SOLUTIONS PRIVATE LIMITED',
      'Message Type': 'SERVICE_IMPLICIT',
      Variables: 'otp',
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'DLT Templates');
  XLSX.writeFile(workbook, 'sms-dlt-template-sample.xlsx');
}
