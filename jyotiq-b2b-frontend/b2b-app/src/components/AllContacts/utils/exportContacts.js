import { getContactColumnValue } from './contactFormatters';

const escapeCsvCell = (value) => {
  const text = String(value ?? '');
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
};

const exportContactsToCsv = (contacts, columns, filename = 'contacts.csv', getColumnLabel) => {
  if (!Array.isArray(contacts) || contacts.length === 0 || !Array.isArray(columns) || columns.length === 0) {
    return;
  }

  const header = columns
    .map((column) => {
      const label = getColumnLabel
        ? getColumnLabel(column)
        : column.label || column.labelKey || column.id;
      return escapeCsvCell(label);
    })
    .join(',');
  const rows = contacts.map((contact) =>
    columns
      .map((column) => escapeCsvCell(getContactColumnValue(contact, column)))
      .join(','),
  );

  const csv = [header, ...rows].join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

export { exportContactsToCsv };
