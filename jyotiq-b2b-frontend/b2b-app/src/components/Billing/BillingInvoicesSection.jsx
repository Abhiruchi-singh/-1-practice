import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, ExternalLink, Receipt, XCircle } from 'lucide-react';
import { Badge, Button, Card } from '../ui';
import BillingSectionHeader from './BillingSectionHeader.jsx';
import { BillingInvoicesSectionSkeleton } from './BillingSectionSkeletons.jsx';
import { fetchInvoicesList } from '../../services/invoiceService.js';
import {
  formatInvoiceAmount,
  formatInvoiceDate,
  formatInvoiceStatusLabel,
  invoiceStatusVariant,
} from '../../utils/invoiceDisplay.js';

function InvoiceRow({ invoice, bt }) {
  const statusVariant = invoiceStatusVariant(invoice.status);
  const hasDownload = Boolean(invoice.downloadUrl);

  return (
    <tr className="border-b border-[#f0f2f5] last:border-0 hover:bg-[#f8fafc]/80 transition-colors">
      <td className="px-4 py-3 min-w-[140px]">
        <p className="text-[13px] font-semibold text-[#111b21] tabular-nums">
          {invoice.number || '—'}
        </p>
        {invoice.id != null && (
          <p className="text-[10px] text-[#8696a0] font-mono mt-0.5 hidden lg:block">
            ID {invoice.id}
          </p>
        )}
      </td>
      <td className="px-4 py-3 min-w-[160px] hidden md:table-cell">
        <p className="text-[13px] font-medium text-[#111b21] truncate max-w-[240px]">
          {invoice.description || '—'}
        </p>
        {invoice.sourceRef && (
          <p className="text-[11px] text-[#8696a0] font-mono mt-0.5 truncate max-w-[240px]">
            {invoice.sourceRef}
          </p>
        )}
      </td>
      <td className="px-4 py-3 whitespace-nowrap">
        <p className="text-[13px] text-[#111b21] tabular-nums">{formatInvoiceDate(invoice.issuedAt)}</p>
        {invoice.sentAt && (
          <p className="text-[11px] text-[#8696a0] mt-0.5">
            {bt('invoiceSent', 'Sent')} {formatInvoiceDate(invoice.sentAt)}
          </p>
        )}
      </td>
      <td className="px-4 py-3 text-right whitespace-nowrap">
        <p className="text-[13px] font-semibold text-[#111b21] tabular-nums">
          {formatInvoiceAmount(invoice)}
        </p>
        {invoice.paidAt && (
          <p className="text-[11px] text-[#8696a0] mt-0.5">
            {bt('invoicePaid', 'Paid')} {formatInvoiceDate(invoice.paidAt)}
          </p>
        )}
      </td>
      <td className="px-4 py-3 w-[120px]">
        <Badge variant={statusVariant} size="sm" dot={statusVariant === 'success'}>
          {formatInvoiceStatusLabel(invoice.status)}
        </Badge>
      </td>
      <td className="px-4 py-3 w-[100px] text-right">
        {hasDownload ? (
          <a
            href={invoice.downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#1d4ed8] hover:text-[#1e40af] transition-colors"
          >
            <Download size={14} />
            <span className="hidden sm:inline">{bt('invoicePdf', 'PDF')}</span>
            <ExternalLink size={12} className="opacity-60" />
          </a>
        ) : (
          <span className="text-[12px] text-[#8696a0]">—</span>
        )}
      </td>
    </tr>
  );
}

const BillingInvoicesSection = ({ refreshKey = 0, bt }) => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [invoices, setInvoices] = useState([]);

  const loadInvoices = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');

      try {
        const list = await fetchInvoicesList();
        setInvoices(Array.isArray(list) ? list : []);
      } catch (err) {
        setError(err?.message || bt('invoicesLoadError', 'Failed to load invoices.'));
        setInvoices([]);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [bt],
  );

  useEffect(() => {
    loadInvoices(refreshKey > 0);
  }, [loadInvoices, refreshKey]);

  const summary = useMemo(() => {
    const paid = invoices.filter((inv) => invoiceStatusVariant(inv.status) === 'success').length;
    const pending = invoices.filter((inv) => {
      const variant = invoiceStatusVariant(inv.status);
      return variant === 'warning' || variant === 'danger';
    }).length;
    return { total: invoices.length, paid, pending };
  }, [invoices]);

  if (loading) {
    return <BillingInvoicesSectionSkeleton />;
  }

  return (
    <Card padding="none" className="border-[#e9edef] shadow-sm overflow-hidden w-full">
      <BillingSectionHeader
        icon={Receipt}
        title={bt('invoicesTitle', 'Invoice history')}
        description={bt(
          'invoicesDesc',
          'View and download invoices for your subscription and add-on purchases.',
        )}
      >
        <Badge variant="brand" size="sm">
          {summary.total} {bt('invoicesTotal', 'invoices')}
        </Badge>
      </BillingSectionHeader>

      {error ? (
        <div className="px-5 py-8 sm:px-6 text-center">
          <XCircle size={28} className="mx-auto text-[#e53935] mb-2" />
          <p className="text-[13px] font-semibold text-[#111b21] mb-3">{error}</p>
          <Button variant="primary" size="sm" onClick={() => loadInvoices(false)}>
            {bt('tryAgain', 'Try again')}
          </Button>
        </div>
      ) : invoices.length === 0 ? (
        <div className="px-5 py-12 sm:px-6 text-center">
          <Receipt size={28} className="mx-auto text-[#8696a0] mb-2" />
          <p className="text-[13px] text-[#667781]">
            {bt('noInvoices', 'No invoices found for this account yet.')}
          </p>
        </div>
      ) : (
        <>
          <div className="px-5 py-4 sm:px-6 border-b border-[#f0f2f5] bg-[#f8fafc]/40">
            <div className="flex flex-wrap gap-4 text-[12px] text-[#667781]">
              <span>
                <span className="font-semibold text-[#111b21]">{summary.paid}</span>{' '}
                {bt('invoicesPaid', 'paid')}
              </span>
              <span>
                <span className="font-semibold text-[#111b21]">{summary.pending}</span>{' '}
                {bt('invoicesPending', 'pending or overdue')}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[720px]">
              <thead>
                <tr className="bg-[#f8fafc] text-[10px] font-bold uppercase tracking-wider text-[#8696a0]">
                  <th className="px-4 py-2.5 font-semibold">{bt('invoiceNumber', 'Invoice')}</th>
                  <th className="px-4 py-2.5 font-semibold hidden md:table-cell">
                    {bt('invoiceDescription', 'Description')}
                  </th>
                  <th className="px-4 py-2.5 font-semibold">{bt('invoiceDate', 'Date')}</th>
                  <th className="px-4 py-2.5 font-semibold text-right">{bt('invoiceAmount', 'Amount')}</th>
                  <th className="px-4 py-2.5 font-semibold">{bt('invoiceStatus', 'Status')}</th>
                  <th className="px-4 py-2.5 font-semibold text-right">{bt('invoiceDownload', 'Download')}</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <InvoiceRow key={invoice.id ?? invoice.number} invoice={invoice} bt={bt} />
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Card>
  );
};

export default BillingInvoicesSection;
