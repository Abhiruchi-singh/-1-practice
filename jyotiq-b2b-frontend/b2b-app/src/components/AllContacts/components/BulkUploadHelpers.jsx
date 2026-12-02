import { Download, FileSpreadsheet } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { BULK_COLUMN_SPECS, BULK_FULL_COLUMN_SPECS } from '../constants/bulkUpload';
import { formatAllContactsText } from '../utils/allContactsText';

const BULK_COL_LABEL_KEYS = {
  'Full Name': 'bulk.colFullName',
  Phone: 'bulk.colPhone',
  'Country Code': 'bulk.colCountryCode',
  Email: 'bulk.colEmail',
  Gender: 'bulk.colGender',
  Tags: 'bulk.colTags',
  Age: 'bulk.colAge',
  City: 'bulk.colCity',
  State: 'bulk.colState',
  Language: 'bulk.colLanguage',
  'Income Range': 'bulk.colIncomeRange',
  Channel: 'bulk.colChannel',
  Domain: 'bulk.colDomain',
  Device: 'bulk.colDevice',
  Product: 'bulk.colProduct',
  'Opt-in': 'bulk.colOptIn',
  Source: 'bulk.colSource',
  'Lead Score': 'bulk.colLeadScore',
  'Lifecycle Stage': 'bulk.colLifecycleStage',
  'Date of Birth': 'bulk.colDateOfBirth',
};

const statusLabelKey = (status) => (status === 'Required' ? 'bulk.required' : 'bulk.optional');

const BulkColumnGuide = () => {
  const { t } = useLanguage();
  const ac = (key, replacements = {}) => formatAllContactsText(t, key, replacements);
  const colLabel = (col) => ac(BULK_COL_LABEL_KEYS[col] || 'bulk.colFullName');

  return (
    <div className="rounded-lg border border-[#e9edef] bg-[#f8fafc] px-3 py-2 shrink-0">
      <p className="text-[10px] font-semibold text-[#667781] mb-1.5">{ac('bulk.requiredColumns')}</p>
      <div className="flex flex-wrap gap-1.5">
        {BULK_COLUMN_SPECS.map(([col, status]) => (
          <span
            key={col}
            className="inline-flex items-center gap-1 rounded-md border border-[#e9edef] bg-white px-2 py-0.5 text-[10px]"
          >
            <span className="font-medium text-[#111b21]">{colLabel(col)}</span>
            <span className={`font-semibold ${status === 'Required' ? 'text-[#1d4ed8]' : 'text-[#94a3b8]'}`}>
              {ac(statusLabelKey(status))}
            </span>
          </span>
        ))}
      </div>
      <p className="text-[10px] font-semibold text-[#667781] mt-2 mb-1.5">{ac('bulk.fullTemplate')}</p>
      <div className="flex flex-wrap gap-1.5">
        {BULK_FULL_COLUMN_SPECS.map(([col, status]) => (
          <span
            key={col}
            className="inline-flex items-center gap-1 rounded-md border border-[#e9edef] bg-white px-2 py-0.5 text-[10px]"
          >
            <span className="font-medium text-[#111b21]">{colLabel(col)}</span>
            <span className="font-semibold text-[#94a3b8]">{ac(statusLabelKey(status))}</span>
          </span>
        ))}
      </div>
      <p className="text-[10px] text-[#94a3b8] mt-1.5 leading-snug">
        {ac('bulk.tipPhone')}
      </p>
      <p className="text-[10px] text-[#94a3b8] mt-1 leading-snug">
        {ac('bulk.tipCountryCode')}
      </p>
      <p className="text-[10px] text-[#94a3b8] mt-1 leading-snug">
        {ac('bulk.tipTags')}
      </p>
    </div>
  );
};

const BulkSampleDownloadCards = ({ disabled, onDownloadBasic, onDownloadFull }) => {
  const { t } = useLanguage();
  const ac = (key, replacements = {}) => formatAllContactsText(t, key, replacements);

  return (
    <div className="rounded-lg border border-[#e9edef] bg-white divide-y divide-[#e9edef] shrink-0 overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 p-2.5 sm:px-3 sm:py-2.5">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="w-7 h-7 rounded-md bg-[#eff6ff] flex items-center justify-center shrink-0">
            <FileSpreadsheet size={14} className="text-[#1d4ed8]" />
          </div>
          <div className="min-w-0">
            <p className="text-[12px] font-semibold text-[#111b21] leading-tight">
              {ac('bulk.sampleBasicTitle')}
            </p>
            <p className="text-[10px] text-[#667781] leading-snug mt-0.5">
              {ac('bulk.sampleBasicDesc')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDownloadBasic}
          disabled={disabled}
          className="inline-flex items-center justify-center gap-1.5 h-8 px-3 bg-[#1d4ed8] hover:bg-[#1e40af] text-white rounded-md text-[11px] font-semibold whitespace-nowrap transition-colors disabled:opacity-60 sm:shrink-0"
        >
          <Download size={13} strokeWidth={2.4} className="shrink-0" />
          {ac('bulk.downloadSample')}
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-2 p-2.5 sm:px-3 sm:py-2.5 bg-[#f8fbff]">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="w-7 h-7 rounded-md bg-white border border-[#bfdbfe] flex items-center justify-center shrink-0">
            <FileSpreadsheet size={14} className="text-[#1e40af]" />
          </div>
          <div className="min-w-0">
            <p className="text-[12px] font-semibold text-[#111b21] leading-tight">
              {ac('bulk.sampleFullTitle')}
            </p>
            <p className="text-[10px] text-[#667781] leading-snug mt-0.5">
              {ac('bulk.sampleFullDesc')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDownloadFull}
          disabled={disabled}
          className="inline-flex items-center justify-center gap-1.5 h-8 px-3 bg-white hover:bg-[#eff6ff] text-[#1e40af] border border-[#93c5fd] rounded-md text-[11px] font-semibold whitespace-nowrap transition-colors disabled:opacity-60 sm:shrink-0"
        >
          <Download size={13} strokeWidth={2.4} className="shrink-0" />
          {ac('bulk.downloadSample')}
        </button>
      </div>
    </div>
  );
};

export { BulkColumnGuide, BulkSampleDownloadCards };
