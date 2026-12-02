const CONTACT_TABLE_GRID =
  'grid grid-cols-[40px_32px_152px_minmax(140px,1fr)_minmax(168px,220px)_minmax(100px,1fr)_auto] gap-0';

const EMPTY_CELL = '-';

const ALL_CONTACTS_COLUMNS = [
  { id: 'contact_name', labelKey: 'columns.name', minWidth: 150, sortable: true },
  { id: 'contact_number', labelKey: 'columns.phone', minWidth: 200, format: 'phone' },
  { id: 'opt_in', label: 'Marketing Consent', labelKey: 'columns.optIn', minWidth: 130, format: 'optIn', sortable: true },
  { id: 'contact_email', labelKey: 'columns.email', minWidth: 190 },
  { id: 'gender', labelKey: 'columns.gender', minWidth: 90 },
  { id: 'tags', labelKey: 'columns.tags', minWidth: 160, format: 'tags' },
  { id: 'age', labelKey: 'columns.age', minWidth: 70, format: 'number' },
  { id: 'city', labelKey: 'columns.city', minWidth: 120 },
  { id: 'state', labelKey: 'columns.state', minWidth: 130 },
  { id: 'income_range', labelKey: 'columns.incomeRange', minWidth: 130 },
  { id: 'source', labelKey: 'columns.source', minWidth: 100 },
  { id: 'lead_score', labelKey: 'columns.leadScore', minWidth: 100, format: 'number' },
  { id: 'lifecycle_stage', labelKey: 'columns.lifecycleStage', minWidth: 140 },
  { id: 'date_of_birth', labelKey: 'columns.dateOfBirth', minWidth: 130, format: 'date' },
  { id: 'label', labelKey: 'columns.label', minWidth: 110 },
  { id: 'last_conversation', labelKey: 'columns.lastConversation', minWidth: 190 },
  { id: 'indate', labelKey: 'columns.created', minWidth: 160, format: 'datetime' },
  { id: 'update', labelKey: 'columns.updated', minWidth: 160, format: 'datetime' },
];

const ALL_CONTACTS_HEAD_CELL =
  'px-3 py-2.5 text-[11px] font-semibold text-[#667781] whitespace-nowrap border-b border-[#e9edef] bg-[#f8fafc]';
const ALL_CONTACTS_BODY_CELL =
  'px-3 py-2.5 text-[12px] whitespace-nowrap border-b border-[#f0f2f5] align-middle';
const ALL_CONTACTS_STICKY_HEAD = `${ALL_CONTACTS_HEAD_CELL} sticky top-0 z-30`;
const ALL_CONTACTS_STICKY_BODY = `${ALL_CONTACTS_BODY_CELL} sticky z-10`;
const ALL_CONTACTS_STICKY_CORNER_HEAD = `${ALL_CONTACTS_STICKY_HEAD} z-40`;
const ALL_CONTACTS_STICKY_CORNER_BODY = `${ALL_CONTACTS_STICKY_BODY} z-20`;

export {
  CONTACT_TABLE_GRID,
  EMPTY_CELL,
  ALL_CONTACTS_COLUMNS,
  ALL_CONTACTS_HEAD_CELL,
  ALL_CONTACTS_BODY_CELL,
  ALL_CONTACTS_STICKY_HEAD,
  ALL_CONTACTS_STICKY_BODY,
  ALL_CONTACTS_STICKY_CORNER_HEAD,
  ALL_CONTACTS_STICKY_CORNER_BODY,
};
