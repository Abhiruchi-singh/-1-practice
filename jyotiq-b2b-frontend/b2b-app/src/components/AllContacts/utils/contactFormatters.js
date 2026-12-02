import { EMPTY_CELL } from '../constants/contactColumns';

const parseContactTags = (raw) => {
  if (Array.isArray(raw)) return raw;
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    return raw.startsWith('[')
      ? JSON.parse(raw)
      : raw.split(',').map((tag) => tag.trim()).filter(Boolean);
  } catch {
    return [];
  }
};

const isEmptyContactValue = (value) => {
  if (value === null || value === undefined) return true;
  if (typeof value === 'number' && Number.isNaN(value)) return true;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed === '' || trimmed === 'NA' || trimmed === '{}' || trimmed === '[]';
  }
  return false;
};

const formatContactCellValue = (value) => (isEmptyContactValue(value) ? EMPTY_CELL : String(value));

const formatContactDate = (value) => {
  if (isEmptyContactValue(value)) return EMPTY_CELL;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return EMPTY_CELL;
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
};

const formatContactDateTime = (value) => {
  if (isEmptyContactValue(value)) return EMPTY_CELL;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return EMPTY_CELL;
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatContactTags = (tags) => {
  const list = Array.isArray(tags) ? tags.filter(Boolean) : [];
  return list.length > 0 ? list.join(', ') : EMPTY_CELL;
};

const formatContactOptIn = (value) => {
  if (value === 1 || value === '1' || value === true) return 'Opted In';
  if (value === 0 || value === '0' || value === false) return 'Opted Out';
  return 'Consent Pending';
};

const formatContactNumber = (value) => {
  if (value === null || value === undefined) return EMPTY_CELL;
  return String(value);
};

const getContactColumnValue = (contact, column) => {
  const raw = column.getValue
    ? column.getValue(contact)
    : column.id === 'opt_in'
      ? (contact?.opt_in ?? contact?.optIn)
      : contact[column.id];

  switch (column.format) {
    case 'tags':
      return formatContactTags(parseContactTags(contact.tags));
    case 'date':
      return formatContactDate(raw);
    case 'datetime':
      return formatContactDateTime(raw);
    case 'optIn':
      return formatContactOptIn(raw);
    case 'number':
      return formatContactNumber(raw);
    default:
      return formatContactCellValue(raw);
  }
};

export {
  parseContactTags,
  isEmptyContactValue,
  formatContactCellValue,
  formatContactDate,
  formatContactDateTime,
  formatContactTags,
  formatContactOptIn,
  formatContactNumber,
  getContactColumnValue,
};
