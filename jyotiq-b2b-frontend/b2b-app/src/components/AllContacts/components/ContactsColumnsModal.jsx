import { useMemo } from 'react';
import { Check } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import ModalShell from './ModalShell';
import { ALL_CONTACTS_COLUMNS } from '../constants/contactColumns';
import { formatAllContactsText } from '../utils/allContactsText';

const STORAGE_KEY = 'allContacts.visibleColumns';

const DEFAULT_VISIBLE_COLUMN_IDS = ALL_CONTACTS_COLUMNS.map((column) => column.id);

const loadVisibleColumnIds = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_VISIBLE_COLUMN_IDS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_VISIBLE_COLUMN_IDS;
    const valid = parsed.filter((id) => DEFAULT_VISIBLE_COLUMN_IDS.includes(id));
    if (valid.length === 0) return DEFAULT_VISIBLE_COLUMN_IDS;
    if (!valid.includes('opt_in')) {
      const phoneIdx = valid.indexOf('contact_number');
      if (phoneIdx !== -1) valid.splice(phoneIdx + 1, 0, 'opt_in');
      else valid.push('opt_in');
      saveVisibleColumnIds(valid);
    }
    return valid;
  } catch {
    return DEFAULT_VISIBLE_COLUMN_IDS;
  }
};

const saveVisibleColumnIds = (ids) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
};

const ContactsColumnsModal = ({
  open,
  onClose,
  visibleColumnIds,
  onChange,
  title,
  resetLabel,
  doneLabel,
}) => {
  const { t } = useLanguage();
  const ac = (key, replacements = {}) => formatAllContactsText(t, key, replacements);
  const visibleSet = useMemo(() => new Set(visibleColumnIds), [visibleColumnIds]);

  const toggleColumn = (columnId) => {
    if (visibleSet.has(columnId)) {
      if (visibleSet.size <= 1) return;
      const next = visibleColumnIds.filter((id) => id !== columnId);
      onChange(next);
      saveVisibleColumnIds(next);
      return;
    }
    const next = [...visibleColumnIds, columnId];
    onChange(next);
    saveVisibleColumnIds(next);
  };

  const handleReset = () => {
    onChange(DEFAULT_VISIBLE_COLUMN_IDS);
    saveVisibleColumnIds(DEFAULT_VISIBLE_COLUMN_IDS);
  };

  if (!open) return null;

  return (
    <ModalShell
      title={title}
      onClose={onClose}
      footer={(
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="text-[12px] font-semibold text-[#667781] hover:text-[#1e40af] transition-colors"
          >
            {resetLabel}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center rounded-lg bg-[#1d4ed8] px-4 text-[12px] font-semibold text-white hover:bg-[#1e40af] transition-colors"
          >
            {doneLabel}
          </button>
        </div>
      )}
    >
      <div className="grid grid-cols-1 gap-1.5 p-4 sm:grid-cols-2 sm:p-5">
        {ALL_CONTACTS_COLUMNS.map((column) => {
          const checked = visibleSet.has(column.id);
          return (
            <button
              key={column.id}
              type="button"
              onClick={() => toggleColumn(column.id)}
              className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                checked
                  ? 'border-[#93c5fd] bg-[#eff6ff] text-[#1e40af]'
                  : 'border-[#e9edef] bg-white text-[#111b21] hover:bg-[#f8fafc]'
              }`}
            >
              <span className="text-[12px] font-medium">
                {column.labelKey ? ac(column.labelKey) : column.label || column.id}
              </span>
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                  checked ? 'border-[#1d4ed8] bg-[#1d4ed8]' : 'border-[#cbd5e1] bg-white'
                }`}
              >
                {checked ? <Check size={10} className="text-white" strokeWidth={3} /> : null}
              </span>
            </button>
          );
        })}
      </div>
    </ModalShell>
  );
};

export {
  ContactsColumnsModal,
  loadVisibleColumnIds,
  saveVisibleColumnIds,
  DEFAULT_VISIBLE_COLUMN_IDS,
};
