import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  QrCode,
  RefreshCw,
  Loader2,
  Eye,
  Download,
  AlertTriangle,
  LayoutGrid,
  Table,
  Search,
  CheckCircle2,
  ShoppingCart,
  CalendarClock,
  Send,
} from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';
import PageWrapper, { ActionBtn } from '../../Layout/PageWrapper';
import { StatCard, StatCardRow, SubPageWrapper } from '../../ui';
import { useLanguage } from '../../../i18n';
import { useToast } from '../../shared/Toast';
import marketingService from '../../../services/marketingService';
import { createQrCode, extendQrCodeValidity, fetchTenantQrCodes, getDefaultQrValidityDates, sendQrCode } from '../../../services/qrCodeService';
import { getStoredUser } from '../../../utils/authSessionStorage.js';
import { getQrImageUrl } from '../../../utils/qrCodeNormalize.js';
import QrCodeViewModal from './QrCodeViewModal';
import QrCodeExtendValidityModal from './QrCodeExtendValidityModal';
import QrCodeSendModal from './QrCodeSendModal';
import QrCodeGeneratePanel from './QrCodeGeneratePanel';
import QrCodeCard from './QrCodeCard';
import { buildQrDownloadFilename, downloadQrImage } from './qrCodeDownload';
import { formatQrDate, getQrStatusConfig, getQrTypeConfig, normalizeWhatsappNumber } from './qrCodeUi';

const LOCALE_BY_LANG = { en: 'en-US', hi: 'hi-IN', pt: 'pt-BR', es: 'es-ES' };

function fillI18nTemplate(str, vars) {
  if (!str) return '';
  return String(str).replace(/\{(\w+)\}/g, (_, key) => (vars[key] != null ? String(vars[key]) : ''));
}

const QrCodesPage = () => {
  const { t, language } = useLanguage();
  const toast = useToast();
  const dateLocale = LOCALE_BY_LANG[language] || 'en-US';

  const [qrCodes, setQrCodes] = useState([]);
  const [whatsappNumbers, setWhatsappNumbers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState('grid');
  const [selectedQrType, setSelectedQrType] = useState('CATALOG');
  const [selectedWhatsappNumber, setSelectedWhatsappNumber] = useState('');
  const [startDate, setStartDate] = useState(() => getDefaultQrValidityDates().startDate);
  const [endDate, setEndDate] = useState(() => getDefaultQrValidityDates().endDate);
  const [viewQrCode, setViewQrCode] = useState(null);
  const [extendQrCode, setExtendQrCode] = useState(null);
  const [sendQrCodeRow, setSendQrCodeRow] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [extendingId, setExtendingId] = useState(null);
  const [sendingId, setSendingId] = useState(null);

  const marketingId = useMemo(() => getStoredUser()?.prmoto_id || '', []);

  const loadWhatsappNumbers = useCallback(async () => {
    try {
      const res = await marketingService.getWhatsappNumbers();
      const numbers = res?.data || res?.response || [];
      setWhatsappNumbers(numbers);

      if (numbers.length > 0) {
        const firstNumber = normalizeWhatsappNumber(numbers[0].phone_no || numbers[0].display_phone_number);
        setSelectedWhatsappNumber((current) => current || firstNumber);
      }
    } catch (err) {
      console.error('Failed to load WhatsApp numbers:', err);
    }
  }, []);

  const loadQrCodes = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      else setRefreshing(true);
      setError('');

      const list = await fetchTenantQrCodes();
      setQrCodes(list);
    } catch (err) {
      console.error('Failed to load QR codes:', err);
      setError(err?.message || t('whatsappQrCodes.loadError'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [t]);

  useEffect(() => {
    loadWhatsappNumbers();
    loadQrCodes();
  }, [loadQrCodes, loadWhatsappNumbers]);

  const stats = useMemo(() => ({
    total: qrCodes.length,
    active: qrCodes.filter((row) => String(row.status || '').toUpperCase() === 'ACTIVE').length,
    catalog: qrCodes.filter((row) => String(row.qrType || '').toUpperCase() === 'CATALOG').length,
    whatsapp: qrCodes.filter((row) => String(row.qrType || '').toUpperCase() === 'WHATSAPP').length,
  }), [qrCodes]);

  const typeTabs = useMemo(() => ([
    { key: 'ALL', label: t('whatsappQrCodes.filterAll'), count: stats.total },
    { key: 'CATALOG', label: t('whatsappQrCodes.typeCatalog'), count: stats.catalog },
    { key: 'WHATSAPP', label: t('whatsappQrCodes.typeWhatsapp'), count: stats.whatsapp },
  ]), [stats, t]);

  const filteredQrCodes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return qrCodes.filter((row) => {
      const matchesType =
        typeFilter === 'ALL'
        || String(row.qrType || '').toUpperCase() === typeFilter;

      if (!matchesType) return false;
      if (!query) return true;

      const haystack = [
        row.id,
        row.qrType,
        row.sourceValue,
        row.status,
        row.qrLink,
        row.qrCode,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [qrCodes, searchQuery, typeFilter]);

  const handleCreateQrCode = async () => {
    if (!selectedWhatsappNumber) {
      toast.error(t('whatsappQrCodes.numberRequired'));
      return;
    }

    try {
      setCreating(true);
      setError('');

      await createQrCode({
        qrType: selectedQrType,
        whatsappNumber: selectedWhatsappNumber,
        marketingId,
        startDate,
        endDate,
      });

      toast.success(t('whatsappQrCodes.createSuccess'));
      await loadQrCodes(true);
    } catch (err) {
      console.error('Failed to create QR code:', err);
      const message = err?.message || t('whatsappQrCodes.createError');
      setError(message);
      toast.error(message);
    } finally {
      setCreating(false);
    }
  };

  const handleDownload = async (row) => {
    const imageUrl = getQrImageUrl(row);
    if (!imageUrl) {
      toast.error(t('whatsappQrCodes.imageUnavailable'));
      return;
    }

    try {
      setDownloadingId(row.id);
      await downloadQrImage(imageUrl, buildQrDownloadFilename(row));
    } catch (err) {
      console.error('Failed to download QR code:', err);
      toast.error(err?.message || t('whatsappQrCodes.downloadError'));
    } finally {
      setDownloadingId(null);
    }
  };

  const handleOpenLink = (url) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleSendQr = async (contact, mobileNumber) => {
    const row = sendQrCodeRow;
    if (!row?.id) return;

    const qrUrl = getQrImageUrl(row);
    if (!qrUrl) {
      toast.error(t('whatsappQrCodes.imageUnavailable'));
      return;
    }

    try {
      setSendingId(row.id);
      setError('');

      await sendQrCode({ mobileNumber, qrUrl });
      toast.success(
        fillI18nTemplate(t('whatsappQrCodes.sendQrSuccess'), {
          name: contact?.contact_name || mobileNumber,
        }),
      );
      setSendQrCodeRow(null);
    } catch (err) {
      console.error('Failed to send QR code:', err);
      const message = err?.message || t('whatsappQrCodes.sendQrError');
      setError(message);
      toast.error(message);
    } finally {
      setSendingId(null);
    }
  };

  const handleExtendValidity = async (row, newEndDateTime) => {
    if (!row?.id || !newEndDateTime) return;

    try {
      setExtendingId(row.id);
      setError('');

      await extendQrCodeValidity(row.id, newEndDateTime, row.endDateTime);
      toast.success(t('whatsappQrCodes.extendSuccess'));

      const list = await fetchTenantQrCodes();
      setQrCodes(list);
      const refreshed = list.find((item) => String(item.id) === String(row.id));
      if (refreshed) {
        setViewQrCode((current) => (current?.id === row.id ? refreshed : current));
        setExtendQrCode((current) => (current?.id === row.id ? null : current));
      } else {
        setExtendQrCode(null);
      }
    } catch (err) {
      console.error('Failed to extend QR code validity:', err);
      const message = err?.message || t('whatsappQrCodes.extendError');
      setError(message);
      toast.error(message);
    } finally {
      setExtendingId(null);
    }
  };

  const headerRight = (
    <div className="flex items-center gap-1.5">
      <ActionBtn onClick={() => loadQrCodes(true)} title={t('whatsappQrCodes.refreshTitle')}>
        <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
      </ActionBtn>
      <ActionBtn onClick={() => setViewMode('table')} active={viewMode === 'table'} title={t('whatsappQrCodes.tableView')}>
        <Table size={16} />
      </ActionBtn>
      <ActionBtn onClick={() => setViewMode('grid')} active={viewMode === 'grid'} title={t('whatsappQrCodes.gridView')}>
        <LayoutGrid size={16} />
      </ActionBtn>
    </div>
  );

  return (
    <PageWrapper
      title={t('whatsappQrCodes.pageTitle')}
      subtitle={loading ? t('whatsappQrCodes.loadingSubtitle') : fillI18nTemplate(t('whatsappQrCodes.pageSubtitle'), { count: qrCodes.length })}
      icon={QrCode}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder={t('whatsappQrCodes.searchPlaceholder')}
      headerRight={headerRight}
      contentClass="overflow-hidden"
    >
      <SubPageWrapper innerClassName="space-y-3">
        {!loading && qrCodes.length > 0 ? (
          <StatCardRow columns={4}>
            <StatCard embedded icon={QrCode} label={t('whatsappQrCodes.statTotal')} value={stats.total} accent="brand" />
            <StatCard embedded icon={CheckCircle2} label={t('whatsappQrCodes.statActive')} value={stats.active} accent="teal" />
            <StatCard embedded icon={ShoppingCart} label={t('whatsappQrCodes.typeCatalog')} value={stats.catalog} accent="blue" />
            <StatCard embedded icon={FaWhatsapp} label={t('whatsappQrCodes.typeWhatsapp')} value={stats.whatsapp} accent="sky" />
          </StatCardRow>
        ) : null}

        <QrCodeGeneratePanel
          selectedQrType={selectedQrType}
          onQrTypeChange={setSelectedQrType}
          selectedWhatsappNumber={selectedWhatsappNumber}
          onWhatsappNumberChange={setSelectedWhatsappNumber}
          startDate={startDate}
          onStartDateChange={setStartDate}
          endDate={endDate}
          onEndDateChange={setEndDate}
          whatsappNumbers={whatsappNumbers}
          creating={creating}
          onGenerate={handleCreateQrCode}
        />

        {error ? (
          <div className="rounded-xl border border-[#fecaca] bg-[#fef2f2] px-3 py-2.5 text-[12px] text-[#b91c1c] flex items-start gap-2">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <section className="overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-[#e9edef] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1">
              {typeTabs.map(({ key, label, count }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTypeFilter(key)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors ${
                    typeFilter === key
                      ? 'bg-[#dbeafe] text-[#1e40af]'
                      : 'text-[#667781] hover:bg-[#f0f2f5] hover:text-[#111b21]'
                  }`}
                >
                  {label}
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                    typeFilter === key ? 'bg-white/80 text-[#1d4ed8]' : 'bg-[#f0f2f5] text-[#667781]'
                  }`}
                  >
                    {count}
                  </span>
                </button>
              ))}
            </div>
            <p className="text-[11px] font-medium text-[#8696a0]">
              {fillI18nTemplate(t('whatsappQrCodes.showingCount'), { count: filteredQrCodes.length })}
            </p>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-24">
              <Loader2 size={32} className="mb-3 animate-spin text-[#1d4ed8]" />
              <p className="text-[13px] font-medium text-[#667781]">{t('whatsappQrCodes.loading')}</p>
            </div>
          ) : filteredQrCodes.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-24 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f0f2f5] text-[#8696a0]">
                {searchQuery || typeFilter !== 'ALL' ? <Search size={28} /> : <QrCode size={28} />}
              </div>
              <p className="text-[15px] font-semibold text-[#111b21]">
                {searchQuery || typeFilter !== 'ALL'
                  ? t('whatsappQrCodes.emptyFilteredTitle')
                  : t('whatsappQrCodes.emptyTitle')}
              </p>
              <p className="mt-1 max-w-md text-[13px] text-[#667781]">
                {searchQuery || typeFilter !== 'ALL'
                  ? t('whatsappQrCodes.emptyFilteredDescription')
                  : t('whatsappQrCodes.emptyDescription')}
              </p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredQrCodes.map((row) => (
                <QrCodeCard
                  key={row.id}
                  row={row}
                  dateLocale={dateLocale}
                  downloading={downloadingId === row.id}
                  onView={setViewQrCode}
                  onDownload={handleDownload}
                  onSend={setSendQrCodeRow}
                  onOpenLink={handleOpenLink}
                  onExtendValidity={setExtendQrCode}
                />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left">
                <thead className="border-b border-[#e9edef] bg-[#f8fafc]">
                  <tr className="text-[10px] uppercase tracking-wide text-[#8696a0]">
                    <th className="px-4 py-3 font-semibold">{t('whatsappQrCodes.colPreview')}</th>
                    <th className="px-4 py-3 font-semibold">{t('whatsappQrCodes.colType')}</th>
                    <th className="px-4 py-3 font-semibold">{t('whatsappQrCodes.colSource')}</th>
                    <th className="px-4 py-3 font-semibold">{t('whatsappQrCodes.colStatus')}</th>
                    <th className="px-4 py-3 font-semibold">{t('whatsappQrCodes.colCreatedAt')}</th>
                    <th className="px-4 py-3 font-semibold text-right">{t('whatsappQrCodes.colActions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredQrCodes.map((row) => {
                    const imageUrl = getQrImageUrl(row);
                    const typeCfg = getQrTypeConfig(row.qrType);
                    const statusCfg = getQrStatusConfig(row.status);
                    const TypeIcon = typeCfg.icon;

                    return (
                      <tr
                        key={row.id}
                        className="border-b border-[#f0f2f5] last:border-b-0 hover:bg-[#fafbfc]"
                      >
                        <td className="px-4 py-3">
                          <button type="button" onClick={() => setViewQrCode(row)} className="block">
                            <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border border-[#e9edef] bg-[#f8fafc] p-1 transition-transform hover:scale-[1.03]">
                              {imageUrl ? (
                                <img src={imageUrl} alt="" className="h-full w-full object-contain" />
                              ) : (
                                <TypeIcon size={18} className="text-[#94a3b8]" />
                              )}
                            </div>
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${typeCfg.badge}`}>
                            <TypeIcon size={11} />
                            {typeCfg.labelKey ? t(typeCfg.labelKey) : row.qrType}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[12px] text-[#374151]">{row.sourceValue || '—'}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusCfg.badge}`}>
                            {row.status || '—'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[12px] text-[#667781]">{formatQrDate(row.createdAt, dateLocale)}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setViewQrCode(row)}
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#e9edef] px-2.5 text-[11px] font-semibold text-[#374151] hover:bg-[#f8fafc]"
                            >
                              <Eye size={13} />
                              {t('whatsappQrCodes.view')}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownload(row)}
                              disabled={downloadingId === row.id}
                              className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#1d4ed8] px-2.5 text-[11px] font-semibold text-white hover:bg-[#1e40af] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {downloadingId === row.id ? (
                                <Loader2 size={13} className="animate-spin" />
                              ) : (
                                <Download size={13} />
                              )}
                              {t('whatsappQrCodes.download')}
                            </button>
                            <button
                              type="button"
                              onClick={() => setSendQrCodeRow(row)}
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] px-2.5 text-[11px] font-semibold text-[#15803d] hover:bg-[#dcfce7]"
                            >
                              <Send size={13} />
                              {t('whatsappQrCodes.sendQr')}
                            </button>
                            {row.endDateTime ? (
                              <button
                                type="button"
                                onClick={() => setExtendQrCode(row)}
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#bfdbfe] bg-[#eff6ff] px-2.5 text-[11px] font-semibold text-[#1d4ed8] hover:bg-[#dbeafe]"
                              >
                                <CalendarClock size={13} />
                                {t('whatsappQrCodes.extendValidity')}
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </SubPageWrapper>

      <QrCodeViewModal
        open={Boolean(viewQrCode)}
        qrCode={viewQrCode}
        onClose={() => setViewQrCode(null)}
        onOpenExtendValidity={setExtendQrCode}
        onDownloadError={(err) => toast.error(err?.message || t('whatsappQrCodes.downloadError'))}
      />

      <QrCodeExtendValidityModal
        open={Boolean(extendQrCode)}
        qrCode={extendQrCode}
        extending={extendingId === extendQrCode?.id}
        onClose={() => {
          if (!extendingId) setExtendQrCode(null);
        }}
        onConfirm={handleExtendValidity}
      />

      <QrCodeSendModal
        open={Boolean(sendQrCodeRow)}
        qrCode={sendQrCodeRow}
        sending={Boolean(sendingId)}
        onClose={() => {
          if (!sendingId) setSendQrCodeRow(null);
        }}
        onSend={handleSendQr}
      />
    </PageWrapper>
  );
};

export default QrCodesPage;
