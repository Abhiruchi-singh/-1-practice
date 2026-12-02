import * as XLSX from 'xlsx';
import { getMetaExampleValueForAttribute } from './templateAttributes';

/** @typedef {{ email: string, name: string, variables: Record<string, string>, member_id?: string }} EmailRecipient */

/**
 * Excel columns for bulk email upload: email, then manual template variable names.
 * Contact fields such as {{name}} are not included — they are filled from contact data at send time.
 * @param {string[]} variableNames
 */
export function getEmailBulkExcelSpec(variableNames = []) {
  const vars = Array.isArray(variableNames) ? variableNames.filter(Boolean) : [];
  const columns = ['email', ...vars];
  return {
    columns,
    variableNames: vars,
    totalVarColumns: vars.length,
  };
}

/**
 * Build sample row values for download template.
 * @param {string[]} variableNames
 */
export function getEmailBulkExcelSampleValues(variableNames = []) {
  return variableNames.map((name) => getMetaExampleValueForAttribute({ attrKey: name }) || `Example_${name}`);
}

/**
 * Parse first worksheet from an Excel File into recipients.
 * @param {File} file
 * @param {string[]} variableNames
 * @returns {Promise<EmailRecipient[]>}
 */
export async function parseEmailRecipientsFromExcelFile(file, variableNames = []) {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) return [];
  const sheet = wb.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
  return parseEmailRecipientRows(rows, variableNames);
}

/**
 * @param {Record<string, unknown>[]} rows
 * @param {string[]} variableNames
 * @returns {EmailRecipient[]}
 */
export function parseEmailRecipientRows(rows, variableNames = []) {
  if (!Array.isArray(rows) || !rows.length) return [];

  const normalizeKey = (k) =>
    String(k || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '_');

  const vars = Array.isArray(variableNames) ? variableNames : [];

  return rows
    .map((row) => {
      if (!row || typeof row !== 'object') return null;

      const byNorm = {};
      Object.entries(row).forEach(([k, v]) => {
        byNorm[normalizeKey(k)] = v;
      });

      const email = String(
        byNorm.email ?? byNorm.contact_email ?? byNorm['e-mail'] ?? row.email ?? row.Email ?? '',
      ).trim();

      if (!email || !email.includes('@')) return null;

      const name = String(
        byNorm.name ??
          byNorm.full_name ??
          byNorm.fullname ??
          byNorm.contact_name ??
          row.name ??
          row.Name ??
          '',
      ).trim() || email.split('@')[0];

      const variables = {};
      vars.forEach((varName) => {
        const nk = normalizeKey(varName);
        const val =
          row[varName] ??
          row[varName.toUpperCase()] ??
          byNorm[nk] ??
          byNorm[varName] ??
          '';
        if (String(val).trim()) variables[varName] = String(val).trim();
      });

      return { email, name, variables };
    })
    .filter(Boolean);
}

/**
 * Map API contact row to email recipient (contacts without email are excluded upstream).
 * @param {Record<string, unknown>} contact
 * @returns {EmailRecipient | null}
 */
export function mapContactToEmailRecipient(contact) {
  if (!contact || typeof contact !== 'object') return null;

  const email = String(
    contact.contact_email ?? contact.email ?? contact.Email ?? contact.contactEmail ?? '',
  ).trim();

  if (!email || !email.includes('@')) return null;

  const name = String(
    contact.contact_name ?? contact.fullName ?? contact.name ?? contact.contactName ?? '',
  ).trim() || email.split('@')[0];

  const member_id = contact.id ?? contact.member_id ?? contact.memberId ?? email;

  return {
    member_id: String(member_id),
    email,
    name,
    variables: {},
  };
}

export function contactHasEmail(contact) {
  const email = String(
    contact?.contact_email ?? contact?.email ?? contact?.Email ?? contact?.contactEmail ?? '',
  ).trim();
  return email.length > 0 && email.includes('@');
}

/**
 * Download sample xlsx for email campaign recipients.
 * @param {{ templateName?: string, variableNames?: string[], contactAutoVariableNames?: string[] }} opts
 */
export function downloadEmailCampaignSampleExcel({
  templateName = 'template',
  variableNames = [],
  contactAutoVariableNames = [],
} = {}) {
  const { columns, variableNames: vars } = getEmailBulkExcelSpec(variableNames);
  const sampleVars = getEmailBulkExcelSampleValues(vars);
  const sampleRow = ['recipient@example.com', ...sampleVars];

  const dataSheet = XLSX.utils.aoa_to_sheet([columns, sampleRow]);
  dataSheet['!cols'] = columns.map((h) => ({
    wch: Math.min(Math.max(String(h).length, 12), 28),
  }));

  const guideRows = [
    ['Field', 'Description'],
    ['email', 'Recipient email address (required).'],
  ];

  const autoName = contactAutoVariableNames.some((v) => String(v).trim().toLowerCase() === 'name');
  if (autoName) {
    guideRows.push([
      '{{name}}',
      'Filled automatically from each contact’s name — do not add a name column to this sheet.',
    ]);
  }

  guideRows.push(
    ...vars.map((col) => [
      col,
      `Per-recipient value for {{${col}}} — filled for each row when the campaign sends.`,
    ]),
  );
  const guideSheet = XLSX.utils.aoa_to_sheet(guideRows);
  guideSheet['!cols'] = [{ wch: 12 }, { wch: 72 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, dataSheet, 'Recipients');
  XLSX.utils.book_append_sheet(wb, guideSheet, 'Column guide');

  const safeName = String(templateName || 'template')
    .trim()
    .replace(/[<>:"/\\|?*]/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 80);

  XLSX.writeFile(wb, `email_campaign_recipients_${safeName || 'template'}.xlsx`);
}
