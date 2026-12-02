import * as XLSX from 'xlsx';

/**
 * @param {unknown} res
 * @returns {Record<string, unknown>[]}
 */
export function parseWhatsappLogsResponse(res) {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  const list = res.data ?? res.response?.data ?? res.response;
  return Array.isArray(list) ? list : [];
}

/**
 * @param {Record<string, unknown> | null | undefined} campaign
 * @returns {boolean}
 */
export function hasBackendExcelUrl(campaign) {
  const url = campaign?.excel_url;
  return typeof url === 'string' && url.trim().length > 0;
}

/**
 * @param {string} name
 * @returns {string}
 */
function sanitizeFileName(name) {
  return String(name || 'campaign')
    .trim()
    .replace(/[<>:"/\\|?*]/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 80) || 'campaign';
}

/**
 * @param {string | number | Date | null | undefined} value
 * @param {string} dateLocale
 * @returns {string}
 */
function formatLogTimestamp(value, dateLocale) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString(dateLocale);
}

/**
 * @param {Record<string, unknown>[]} logs
 * @param {Record<string, unknown>} campaign
 * @param {{ dateLocale?: string, labels?: Record<string, string> }} [opts]
 */
export function downloadWhatsappCampaignLogsExcel(logs, campaign, opts = {}) {
  const { dateLocale = 'en-US', labels = {} } = opts;
  const columns = [
    labels.recipientName || 'Recipient Name',
    labels.phone || 'Phone',
    labels.status || 'Status',
    labels.template || 'Template',
    labels.timestamp || 'Timestamp',
    labels.errorCode || 'Error Code',
    labels.errorMessage || 'Error Message',
    labels.messageCategory || 'Message Category',
    labels.messageId || 'Message ID',
  ];

  const templateFallback =
    campaign?.template_id || campaign?.template_name || '';

  const rows = (Array.isArray(logs) ? logs : []).map((log) => [
    log.contact_name || log.name || labels.unknownRecipient || 'Unknown',
    log.contact || log.phone || '',
    log.status || log.state || '',
    log.template_name || templateFallback || '',
    formatLogTimestamp(log.indate || log.timestamp, dateLocale),
    log.error_code || '',
    log.error || '',
    log.message_category || log.category || '',
    log.message_id || '',
  ]);

  const ws = XLSX.utils.aoa_to_sheet([columns, ...rows]);
  ws['!cols'] = columns.map((header) => ({
    wch: Math.min(Math.max(String(header).length, 12), 36),
  }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Recipient Logs');

  const fileName = `${sanitizeFileName(campaign?.campaign_name)}_logs.xlsx`;
  XLSX.writeFile(wb, fileName);
}

/**
 * @param {Record<string, unknown>} log
 * @param {{ dateLocale?: string, labels?: Record<string, string> }} [opts]
 */
export function downloadWhatsappMessageLogExcel(log, opts = {}) {
  const { dateLocale = 'en-US', labels = {} } = opts;
  const columns = [
    labels.recipientName || 'Recipient Name',
    labels.phone || 'Phone',
    labels.template || 'Template',
    labels.category || 'Category',
    labels.status || 'Status',
    labels.errorCode || 'Error Code',
    labels.errorMessage || 'Error Message',
    labels.sentAt || 'Sent At',
    labels.messageId || 'Message ID',
    labels.auditId || 'Audit ID',
  ];

  const row = [
    log.contact_name || log.name || labels.unknownRecipient || 'Unknown',
    log.contact || log.phone || '',
    log.template_name || log.templateName || '',
    log.message_category || log.category || '',
    log.status || log.state || '',
    log.error_code || '',
    log.error || '',
    formatLogTimestamp(log.indate || log.timestamp || log.created_at, dateLocale),
    log.message_id || '',
    log.id != null ? String(log.id) : '',
  ];

  const ws = XLSX.utils.aoa_to_sheet([columns, row]);
  ws['!cols'] = columns.map((header) => ({
    wch: Math.min(Math.max(String(header).length, 12), 36),
  }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Message Log');

  const contactPart = sanitizeFileName(log.contact || log.contact_name || 'message');
  const fileName = `whatsapp_message_${contactPart}_${log.id || 'log'}.xlsx`;
  XLSX.writeFile(wb, fileName);
}
