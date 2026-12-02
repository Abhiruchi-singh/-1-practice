import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  Loader2,
  Upload,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import marketingService from '../../../services/marketingService';
import { useLanguage } from '../../../i18n';
import { useFeedbackPopup } from '../../shared/feedbackPopup';
import { TAB_PANEL_CLASS } from '../constants/layoutClasses';
import { BULK_ACCEPT } from '../constants/bulkUpload';
import {
  downloadBasicBulkSampleTemplate,
  downloadFullDetailsBulkSampleTemplate,
  parseBulkRows,
} from '../utils/bulkParse';
import { formatAllContactsText } from '../utils/allContactsText';
import { BulkColumnGuide, BulkSampleDownloadCards } from '../components/BulkUploadHelpers';
import { TabPanelHeader, TabPanelFooter } from '../components/TabPanel';
import { BULK_MAX_BYTES } from '../constants/bulkUpload';

const INVALID_REASON_KEYS = {
  empty_phone_number: 'bulk.reasonEmptyPhone',
  invalid_length: 'bulk.reasonInvalidLength',
  repeated_dummy_digits: 'bulk.reasonDummyDigits',
  sequential_dummy_digits: 'bulk.reasonSequential',
  invalid_phone_format: 'bulk.reasonInvalidFormat',
};

const BulkUploadView = ({ onCancel, onSuccess }) => {
  const { t } = useLanguage();
  const ac = (key, replacements = {}) => formatAllContactsText(t, key, replacements);
  const popup = useFeedbackPopup();
  const fileInputRef = useRef(null);
  const [parseLoading, setParseLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [parsedContacts, setParsedContacts] = useState([]);
  const [skippedRowCount, setSkippedRowCount] = useState(0);
  const [uploadSummary, setUploadSummary] = useState(null);
  const [showInvalidList, setShowInvalidList] = useState(false);

  const isBusy = parseLoading || submitLoading;

  const invalidReasonLabel = (reason) => ac(INVALID_REASON_KEYS[reason] || 'bulk.reasonUnknown');

  const resetFileInput = () => {
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const clearSelection = () => {
    setSelectedFile(null);
    setParsedContacts([]);
    setSkippedRowCount(0);
    setUploadSummary(null);
    setShowInvalidList(false);
    resetFileInput();
  };

  // After a successful import the summary card stays on screen; exiting then
  // must go through onSuccess so the contact list refreshes.
  const handleExit = () => {
    if (uploadSummary) {
      onSuccess?.();
    } else {
      onCancel?.();
    }
  };

  const parseFile = (file) => {
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['csv', 'xlsx', 'xls'].includes(ext || '')) {
      popup.error(ac('bulk.invalidFileType'));
      resetFileInput();
      return;
    }
    if (file.size > BULK_MAX_BYTES) {
      popup.error(ac('bulk.fileTooLarge'));
      resetFileInput();
      return;
    }

    setSelectedFile(file);
    setParsedContacts([]);
    setSkippedRowCount(0);
    setUploadSummary(null);
    setShowInvalidList(false);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        setParseLoading(true);
        const wb = XLSX.read(evt.target.result, { type: 'binary' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(ws);
        const nonEmptyRows = data.filter((row) =>
          Object.values(row).some((v) => v !== undefined && v !== null && String(v).trim() !== ''),
        );
        const formatted = parseBulkRows(data);
        setSkippedRowCount(Math.max(0, nonEmptyRows.length - formatted.length));

        if (formatted.length === 0) {
          popup.error(ac('bulk.noValidContacts'));
          clearSelection();
          return;
        }

        setParsedContacts(formatted);
        popup.success(ac('bulk.readyToUpload'));
      } catch {
        popup.error(ac('bulk.couldNotRead'));
        clearSelection();
      } finally {
        setParseLoading(false);
      }
    };
    reader.onerror = () => {
      popup.error(ac('bulk.couldNotRead'));
      setParseLoading(false);
      clearSelection();
    };
    reader.readAsBinaryString(file);
  };

  const handleSubmit = async () => {
    if (parsedContacts.length === 0) {
      popup.error(ac('bulk.uploadBeforeSubmit'));
      return;
    }

    try {
      setSubmitLoading(true);
      const res = await marketingService.uploadBulkContact(parsedContacts);
      if (res.responseCode === '00') {
        const summary = {
          fileName: selectedFile?.name || '',
          imported: typeof res.validCount === 'number' ? res.validCount : parsedContacts.length,
          duplicates: typeof res.duplicateCount === 'number' ? res.duplicateCount : 0,
          invalid: typeof res.invalidCount === 'number' ? res.invalidCount : 0,
          invalidNumbers: Array.isArray(res.invalidNumbers) ? res.invalidNumbers : [],
          skippedRows: skippedRowCount,
          deadCount: typeof res.deadCount === 'number'
            ? res.deadCount
            : (Array.isArray(res.deadNumbers) ? res.deadNumbers.length : 0),
          deadNumbers: Array.isArray(res.deadNumbers) ? res.deadNumbers : [],
        };
        const attentionCount = summary.duplicates + summary.invalid + summary.deadCount + summary.skippedRows;
        if (attentionCount > 0) {
          popup.warning(ac('bulk.importPartial', { imported: summary.imported, skipped: attentionCount }));
        } else {
          popup.success(ac('bulk.importSuccess', { count: summary.imported }));
        }
        setUploadSummary(summary);
        setSelectedFile(null);
        setParsedContacts([]);
        setSkippedRowCount(0);
        resetFileInput();
      } else {
        popup.error(res.responseMessage || ac('bulk.importFailed'));
      }
    } catch {
      popup.error(ac('bulk.importFailed'));
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) parseFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) parseFile(file);
  };

  return (
    <div className={`${TAB_PANEL_CLASS} flex flex-col h-full`}>
      <TabPanelHeader
        icon={<FileSpreadsheet size={20} />}
        title={ac('bulk.title')}
        subtitle={ac('bulk.subtitle')}
        onClose={handleExit}
      />

      <div className="flex-1 min-h-0 flex flex-col p-5 gap-3 relative overflow-y-auto">
        {isBusy && (
          <div className="absolute inset-0 bg-white/90 backdrop-blur-sm z-10 flex flex-col items-center justify-center gap-2">
            <Loader2 size={32} className="text-[#1d4ed8] animate-spin" />
            <p className="text-[12px] font-medium text-[#667781]">
              {submitLoading
                ? ac('bulk.importing', { count: parsedContacts.length })
                : ac('bulk.readingFile')}
            </p>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept={BULK_ACCEPT}
          onChange={handleFileChange}
          disabled={isBusy}
        />

        <BulkSampleDownloadCards
          disabled={isBusy}
          onDownloadBasic={downloadBasicBulkSampleTemplate}
          onDownloadFull={downloadFullDetailsBulkSampleTemplate}
        />

        {uploadSummary ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="rounded-xl border border-emerald-200 bg-[#f0fdf4] shrink-0 p-5"
          >
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-white border border-emerald-200 flex items-center justify-center shrink-0 shadow-sm">
                <CheckCircle2 size={22} className="text-emerald-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold text-[#111b21]">{ac('bulk.summaryTitle')}</p>
                {uploadSummary.fileName && (
                  <p className="truncate text-[11px] text-[#667781] mt-0.5">{uploadSummary.fileName}</p>
                )}
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <div className="rounded-lg bg-white border border-emerald-200 px-2.5 py-2 text-center">
                    <p className="text-[15px] font-bold text-emerald-700">{uploadSummary.imported}</p>
                    <p className="text-[9px] font-semibold uppercase tracking-wide text-emerald-700">{ac('bulk.statImported')}</p>
                  </div>
                  <div className="rounded-lg bg-white border border-amber-200 px-2.5 py-2 text-center">
                    <p className="text-[15px] font-bold text-amber-700">{uploadSummary.duplicates}</p>
                    <p className="text-[9px] font-semibold uppercase tracking-wide text-amber-700">{ac('bulk.statDuplicates')}</p>
                  </div>
                  <div className="rounded-lg bg-white border border-rose-200 px-2.5 py-2 text-center">
                    <p className="text-[15px] font-bold text-rose-700">{uploadSummary.invalid}</p>
                    <p className="text-[9px] font-semibold uppercase tracking-wide text-rose-700">{ac('bulk.statInvalid')}</p>
                  </div>
                  <div className="rounded-lg bg-white border border-slate-200 px-2.5 py-2 text-center">
                    <p className="text-[15px] font-bold text-slate-600">{uploadSummary.skippedRows}</p>
                    <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-500">{ac('bulk.statSkipped')}</p>
                  </div>
                  {uploadSummary.deadCount > 0 && (
                    <div className="rounded-lg bg-white border border-slate-300 px-2.5 py-2 text-center">
                      <p className="text-[15px] font-bold text-slate-700">{uploadSummary.deadCount}</p>
                      <p className="text-[9px] font-semibold uppercase tracking-wide text-slate-600">{ac('bulk.statDead')}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {uploadSummary.invalidNumbers.length > 0 && (
              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => setShowInvalidList((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-rose-700 hover:text-rose-800"
                >
                  {showInvalidList ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  {showInvalidList
                    ? ac('bulk.hideInvalid')
                    : ac('bulk.viewInvalid', { count: uploadSummary.invalidNumbers.length })}
                </button>
                {showInvalidList && (
                  <ul className="mt-2 max-h-44 overflow-y-auto rounded-lg border border-rose-200 bg-white divide-y divide-rose-100">
                    {uploadSummary.invalidNumbers.map((item, idx) => (
                      <li key={`${item.contactNumber}-${idx}`} className="flex items-center justify-between gap-2 px-3 py-1.5">
                        <span className="text-[11px] font-mono text-[#111b21] truncate">{item.contactNumber}</span>
                        <span className="text-[10px] font-medium text-rose-600 shrink-0">{invalidReasonLabel(item.reason)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {uploadSummary.deadNumbers.length > 0 && (
              <ul className="mt-2 max-h-32 overflow-y-auto rounded-lg border border-slate-200 bg-white divide-y divide-slate-100">
                {uploadSummary.deadNumbers.map((item, idx) => (
                  <li key={`dead-${item.contactNumber || idx}`} className="flex items-center gap-2 px-3 py-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                    <span className="text-[11px] font-mono text-[#111b21] truncate">{item.contactNumber}</span>
                    <span className="text-[10px] font-medium text-slate-500 shrink-0">{ac('bulk.statDead')}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={clearSelection}
                className="px-3 py-1.5 text-[11px] font-semibold text-[#667781] hover:text-[#1d4ed8] bg-white rounded-lg border border-[#e9edef] transition-colors"
              >
                {ac('bulk.uploadAnother')}
              </button>
              <button
                type="button"
                onClick={handleExit}
                className="px-4 py-1.5 text-[12px] font-semibold text-white bg-[#1d4ed8] hover:bg-[#1e40af] rounded-lg transition-colors"
              >
                {ac('bulk.done')}
              </button>
            </div>
          </motion.div>
        ) : parsedContacts.length > 0 && selectedFile ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="rounded-xl border border-[#93c5fd] bg-[#f0f9ff] shrink-0 p-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-white border border-[#93c5fd] flex items-center justify-center shrink-0 shadow-sm">
                  <CheckCircle2 size={22} className="text-[#1e40af]" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-semibold text-[#111b21]">{ac('bulk.fileReadyTitle')}</p>
                  <p className="text-[12px] text-[#667781] mt-1 leading-relaxed">
                    {ac('bulk.fileReadyHintBefore')}{' '}
                    <span className="font-semibold text-[#1d4ed8]">{ac('bulk.submit')}</span>
                    {' '}{ac('bulk.fileReadyHintAfter')}
                  </p>
                  <div className="mt-3 flex items-center gap-2.5 rounded-lg bg-white border border-[#e9edef] px-3 py-2.5">
                    <FileSpreadsheet size={16} className="text-[#1d4ed8] shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-medium text-[#111b21]">{selectedFile.name}</p>
                      <p className="text-[11px] text-[#667781] mt-0.5">
                        {ac('bulk.validated', { count: parsedContacts.length })}
                      </p>
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          {parsedContacts.filter((c) => c.optIn === 1).length} Opted In
                        </span>
                        <span className="inline-flex items-center gap-1 rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          {parsedContacts.filter((c) => c.optIn === null).length} Consent Pending
                        </span>
                        <span className="inline-flex items-center gap-1 rounded bg-rose-50 border border-rose-200 px-1.5 py-0.5 text-[10px] font-medium text-rose-700">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                          {parsedContacts.filter((c) => c.optIn === 0).length} Opted Out
                        </span>
                        {skippedRowCount > 0 && (
                          <span className="inline-flex items-center gap-1 rounded bg-orange-50 border border-orange-200 px-1.5 py-0.5 text-[10px] font-medium text-orange-700">
                            <AlertTriangle size={10} />
                            {ac('bulk.skippedRowsHint', { count: skippedRowCount })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isBusy}
                className="shrink-0 self-start px-3 py-1.5 text-[11px] font-semibold text-[#667781] hover:text-[#1e40af] bg-white rounded-lg border border-[#e9edef] transition-colors disabled:opacity-60"
              >
                {ac('bulk.changeFile')}
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors shrink-0 ${
              dragActive
                ? 'border-[#1d4ed8] bg-[#eff6ff]'
                : 'border-[#cbd5e1] bg-[#f8fafc] hover:border-[#93c5fd] hover:bg-[#f0f9ff]'
            } ${isBusy ? 'pointer-events-none opacity-60' : ''}`}
          >
            <motion.div className="w-11 h-11 rounded-xl bg-white border border-[#e9edef] flex items-center justify-center mx-auto mb-3 shadow-sm">
              <Upload size={20} className="text-[#1d4ed8]" />
            </motion.div>
            <p className="text-[13px] font-semibold text-[#111b21]">{ac('bulk.dragDrop')}</p>
            <p className="text-[11px] text-[#667781] mt-0.5 mb-3">{ac('bulk.orChoose')}</p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isBusy}
              className="inline-flex items-center gap-2 bg-[#1d4ed8] hover:bg-[#1e40af] text-white px-4 py-2 rounded-lg text-[12px] font-semibold cursor-pointer transition-colors disabled:opacity-60"
            >
              <Upload size={13} />
              {ac('bulk.chooseFile')}
            </button>
            <p className="text-[10px] text-[#94a3b8] mt-2">{ac('bulk.fileTypesHint')}</p>
          </motion.div>
        )}

        <BulkColumnGuide />
      </div>

      <TabPanelFooter>
        <button
          type="button"
          onClick={handleExit}
          disabled={isBusy}
          className="px-4 py-2 text-[13px] text-[#667781] hover:text-[#111b21] transition-colors disabled:opacity-60"
        >
          {ac('bulk.backToContacts')}
        </button>
        {parsedContacts.length > 0 && (
          <button
            type="button"
            onClick={clearSelection}
            disabled={isBusy}
            className="px-4 py-2 text-[13px] text-[#667781] hover:text-[#111b21] transition-colors disabled:opacity-60"
          >
            {ac('bulk.clearFile')}
          </button>
        )}
        {!uploadSummary && (
        <button
          type="button"
          onClick={handleSubmit}
          disabled={isBusy || parsedContacts.length === 0}
          className="flex items-center gap-2 h-9 px-5 bg-[#1d4ed8] hover:bg-[#1e40af] text-white rounded-lg text-[13px] font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitLoading ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              {ac('bulk.submitting')}
            </>
          ) : (
            <>
              <Upload size={14} />
              {ac('bulk.submit')}
            </>
          )}
        </button>
        )}
      </TabPanelFooter>
    </div>
  );
};

export default BulkUploadView;
