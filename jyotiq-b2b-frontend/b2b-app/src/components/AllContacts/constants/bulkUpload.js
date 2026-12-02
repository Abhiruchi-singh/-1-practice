const BULK_COLUMN_SPECS = [
  ['Full Name', 'Optional'],
  ['Phone', 'Required'],
  ['Country Code', 'Optional'],
  ['Email', 'Optional'],
  ['Gender', 'Optional'],
  ['Tags', 'Optional'],
  ['Opt-in', 'Optional'],
];

const BULK_FULL_COLUMN_SPECS = [
  ['Age', 'Optional'],
  ['City', 'Optional'],
  ['State', 'Optional'],
  ['Language', 'Optional'],
  ['Income Range', 'Optional'],
  ['Channel', 'Optional'],
  ['Domain', 'Optional'],
  ['Device', 'Optional'],
  ['Product', 'Optional'],
  ['Opt-in', 'Optional'],
  ['Source', 'Optional'],
  ['Lead Score', 'Optional'],
  ['Lifecycle Stage', 'Optional'],
  ['Date of Birth', 'Optional'],
];

const BULK_ACCEPT = '.csv,.xlsx,.xls';
const BULK_MAX_BYTES = 5 * 1024 * 1024;

const BULK_BASIC_TEMPLATE_HEADERS = ['Full Name', 'Phone', 'Country Code', 'Email', 'Gender', 'Tags', 'Opt-in'];

const BULK_FULL_TEMPLATE_HEADERS = [
  'Full Name',
  'Phone',
  'Country Code',
  'Email',
  'Gender',
  'Tags',
  'Age',
  'City',
  'State',
  'Language',
  'Income Range',
  'Channel',
  'Domain',
  'Device',
  'Product',
  'Opt-in',
  'Source',
  'Lead Score',
  'Lifecycle Stage',
  'Date of Birth',
];

export {
  BULK_COLUMN_SPECS,
  BULK_FULL_COLUMN_SPECS,
  BULK_ACCEPT,
  BULK_MAX_BYTES,
  BULK_BASIC_TEMPLATE_HEADERS,
  BULK_FULL_TEMPLATE_HEADERS,
};
