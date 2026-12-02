import * as XLSX from 'xlsx';

const NAME_ALIASES = ['contact name', 'contact_name', 'name', 'customer name', 'customer_name'];
const NUMBER_ALIASES = [
  'contact number',
  'contact_number',
  'phone',
  'mobile',
  'phone number',
  'phone_number',
  'mobile number',
  'mobile_number',
  'number',
];

const normalizeHeader = (value) =>
  String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ');

const findColumnKey = (headers, aliases) => {
  for (const header of headers) {
    if (aliases.includes(normalizeHeader(header))) return header;
  }
  return null;
};

const normalizePhone = (value) => String(value ?? '').replace(/\D/g, '');

/**
 * @param {Record<string, unknown>[]} rows
 */
export function parseSmsContactRows(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return [];

  const headers = Object.keys(rows[0] || {});
  const nameKey = findColumnKey(headers, NAME_ALIASES);
  const numberKey = findColumnKey(headers, NUMBER_ALIASES);

  if (!numberKey) {
    throw new Error('Excel must include a contact number column (e.g. contact_number, phone, mobile).');
  }

  const contacts = [];
  const seen = new Set();

  rows.forEach((row, index) => {
    const contactNumber = normalizePhone(row[numberKey]);
    const contactName = String(nameKey ? row[nameKey] ?? '' : '').trim();

    if (!contactNumber) return;

    if (contactNumber.length < 10) {
      throw new Error(`Row ${index + 2}: invalid phone number "${row[numberKey]}".`);
    }

    if (seen.has(contactNumber)) return;
    seen.add(contactNumber);

    contacts.push({
      contact_name: contactName || `Contact ${contacts.length + 1}`,
      contact_number: contactNumber,
    });
  });

  if (contacts.length === 0) {
    throw new Error('No valid contacts found in the uploaded file.');
  }

  return contacts;
}

/**
 * @param {File} file
 */
export async function parseSmsContactsFromExcelFile(file) {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return [];
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
  return parseSmsContactRows(rows);
}

export function downloadSmsCampaignSampleExcel() {
  const rows = [
    { contact_name: 'Suhas', contact_number: '9168805979' },
    { contact_name: 'Rahul', contact_number: '9876543210' },
  ];
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Contacts');
  XLSX.writeFile(workbook, 'sms-campaign-contacts-sample.xlsx');
}
