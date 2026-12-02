import * as XLSX from 'xlsx';

function sheetFromRows(rows) {
  if (!Array.isArray(rows) || !rows.length) {
    return XLSX.utils.aoa_to_sheet([['No data']]);
  }
  return XLSX.utils.json_to_sheet(rows);
}

function summaryToRow(summary) {
  if (!summary || typeof summary !== 'object') return [];
  return [summary];
}

function stamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
}

export function downloadCombinedAnalyticsReport({
  summary,
  dailyTrend,
  campaignList,
  templatePerf,
  funnel,
  activityLog,
  dateRangeLabel,
}) {
  const workbook = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    workbook,
    sheetFromRows(summaryToRow(summary)),
    'Summary',
  );

  XLSX.utils.book_append_sheet(
    workbook,
    sheetFromRows(Array.isArray(dailyTrend) ? dailyTrend : []),
    'Daily Trend',
  );

  XLSX.utils.book_append_sheet(
    workbook,
    sheetFromRows(Array.isArray(campaignList) ? campaignList : []),
    'Campaigns',
  );

  XLSX.utils.book_append_sheet(
    workbook,
    sheetFromRows(Array.isArray(templatePerf) ? templatePerf : []),
    'Templates',
  );

  XLSX.utils.book_append_sheet(
    workbook,
    sheetFromRows(Array.isArray(funnel) ? funnel : []),
    'Funnel',
  );

  XLSX.utils.book_append_sheet(
    workbook,
    sheetFromRows(Array.isArray(activityLog) ? activityLog : []),
    'Activity Log',
  );

  const safeRange = String(dateRangeLabel || 'report')
    .replace(/[<>:"/\\|?*]/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 40);

  XLSX.writeFile(workbook, `combined_analytics_${safeRange || stamp()}.xlsx`);
}
