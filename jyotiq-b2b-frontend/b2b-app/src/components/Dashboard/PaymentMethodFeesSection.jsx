import React, { useCallback, useEffect, useState } from 'react';
import { CreditCard, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { Card, Button, Badge, Modal } from '../ui';
import { useLanguage } from '../../i18n';
import { useToast } from '../shared/Toast';
import {
  PAYMENT_METHOD_FEE_METHODS,
  PAYMENT_METHOD_FEE_STATUSES,
  PAYMENT_METHOD_FEE_TYPES,
  deleteTenantPaymentMethodFee,
  listTenantPaymentMethodFees,
  upsertTenantPaymentMethodFee,
} from '../../services/tenantPaymentMethodFeesService';

const INPUT_CLASS =
  'w-full px-2.5 py-1.5 rounded-lg border border-[#e9edef] bg-white text-[12px] text-[#111b21] outline-none focus:ring-2 focus:ring-[#1877F2]/20 focus:border-[#93c5fd]';

const EMPTY_FORM = {
  paymentMethod: 'QR',
  feeType: 'PERCENTAGE',
  feeValue: '2.50',
  status: 'ACTIVE',
};

function formatFeeDisplay(fee) {
  const value = Number(fee.feeValue);
  const safe = Number.isFinite(value) ? value : 0;
  if (fee.feeType === 'PERCENTAGE') {
    return `${safe}%`;
  }
  return String(safe);
}

const PaymentMethodFeesSection = ({ tenantId }) => {
  const { t } = useLanguage();
  const toast = useToast();

  const pt = (key, fallback) => {
    const v = t(`profile.${key}`);
    return v && v !== `profile.${key}` ? v : fallback;
  };

  const [fees, setFees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMethod, setEditingMethod] = useState(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [deletingMethod, setDeletingMethod] = useState(null);

  const methodOptions = PAYMENT_METHOD_FEE_METHODS.map((code) => ({
    value: code,
    label: pt(`feeMethod_${code}`, code.replaceAll('_', ' ')),
  }));

  const loadFees = useCallback(
    async (silent = false) => {
      if (!tenantId) {
        setFees([]);
        setLoading(false);
        return;
      }
      if (!silent) setLoading(true);
      setError('');
      try {
        const rows = await listTenantPaymentMethodFees(tenantId);
        setFees(rows);
      } catch (err) {
        setFees([]);
        setError(err?.message || pt('feeLoadFailed', 'Failed to load payment method fees.'));
      } finally {
        setLoading(false);
      }
    },
    [tenantId, t],
  );

  useEffect(() => {
    loadFees(false);
  }, [loadFees]);

  const openCreate = () => {
    setEditingMethod(null);
    setForm({ ...EMPTY_FORM });
    setModalOpen(true);
  };

  const openEdit = (fee) => {
    setEditingMethod(fee.paymentMethod);
    setForm({
      paymentMethod: fee.paymentMethod,
      feeType: fee.feeType || 'PERCENTAGE',
      feeValue: String(fee.feeValue ?? ''),
      status: fee.status || 'ACTIVE',
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingMethod(null);
    setForm({ ...EMPTY_FORM });
  };

  const handleSave = async () => {
    if (!tenantId) return;
    if (!form.paymentMethod) {
      toast.error(
        pt('fieldRequired', '{field} is required.').replace(
          '{field}',
          pt('feePaymentMethod', 'Payment method'),
        ),
      );
      return;
    }
    if (form.feeValue === '' || form.feeValue == null) {
      toast.error(
        pt('fieldRequired', '{field} is required.').replace(
          '{field}',
          pt('feeValue', 'Fee value'),
        ),
      );
      return;
    }

    setSaving(true);
    try {
      await upsertTenantPaymentMethodFee({
        tenantId,
        paymentMethod: form.paymentMethod,
        feeType: form.feeType,
        feeValue: form.feeValue,
        status: form.status,
      });
      toast.success(
        editingMethod
          ? pt('feeUpdateSuccess', 'Payment method fee updated.')
          : pt('feeSaveSuccess', 'Payment method fee saved.'),
      );
      setModalOpen(false);
      setEditingMethod(null);
      await loadFees(true);
    } catch (err) {
      toast.error(err?.message || pt('feeSaveFailed', 'Failed to save payment method fee.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (paymentMethod) => {
    if (!tenantId || !paymentMethod) return;
    const ok = window.confirm(
      pt(
        'feeDeleteConfirm',
        'Remove the fee for {method}?',
      ).replace('{method}', paymentMethod),
    );
    if (!ok) return;

    setDeletingMethod(paymentMethod);
    try {
      await deleteTenantPaymentMethodFee(tenantId, paymentMethod);
      toast.success(pt('feeDeleteSuccess', 'Payment method fee removed.'));
      await loadFees(true);
    } catch (err) {
      toast.error(err?.message || pt('feeDeleteFailed', 'Failed to remove payment method fee.'));
    } finally {
      setDeletingMethod(null);
    }
  };

  if (!tenantId) return null;

  return (
    <>
      <Card padding="md" className="!px-4 !py-3 sm:!px-5">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <CreditCard size={14} className="text-[#1e40af] shrink-0" />
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#54656f]">
                {pt('paymentMethodFees', 'Payment method fees')}
              </h3>
            </div>
            <p className="text-[11px] text-[#8696a0] mt-1 leading-relaxed">
              {pt(
                'paymentMethodFeesHint',
                'Configure surcharge fees applied per payment method during catalogue checkout.',
              )}
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={openCreate} className="shrink-0 self-start">
            <Plus size={14} />
            {pt('feeAdd', 'Add fee')}
          </Button>
        </div>

        {error && (
          <div className="mb-3 rounded-lg border border-[#f9dddb] bg-[#fdecea] px-3 py-2 text-[11px] text-[#e53935]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-[12px] text-[#8696a0]">
            <Loader2 size={16} className="animate-spin text-[#1e40af]" />
            {pt('feeLoading', 'Loading fees…')}
          </div>
        ) : fees.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#e9edef] bg-[#f8fafc] px-4 py-6 text-center">
            <p className="text-[12px] font-semibold text-[#54656f]">
              {pt('feeEmptyTitle', 'No payment method fees yet')}
            </p>
            <p className="text-[11px] text-[#8696a0] mt-1">
              {pt('feeEmptyDesc', 'Add a fee for QR, card, or other payment methods.')}
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-[#e9edef]">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-[#f8fafc] border-b border-[#e9edef]">
                  <th className="px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-[#8696a0]">
                    {pt('feePaymentMethod', 'Payment method')}
                  </th>
                  <th className="px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-[#8696a0]">
                    {pt('feeType', 'Fee type')}
                  </th>
                  <th className="px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-[#8696a0]">
                    {pt('feeValue', 'Fee value')}
                  </th>
                  <th className="px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-[#8696a0]">
                    {pt('feeStatus', 'Status')}
                  </th>
                  <th className="px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-[#8696a0] text-right">
                    {pt('feeActions', 'Actions')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {fees.map((fee) => (
                  <tr
                    key={fee.paymentMethod}
                    className="border-b border-[#f0f2f5] last:border-0 hover:bg-[#fafbfc]"
                  >
                    <td className="px-3 py-2.5 text-[12px] font-semibold text-[#111b21]">
                      {pt(`feeMethod_${fee.paymentMethod}`, fee.paymentMethod.replaceAll('_', ' '))}
                    </td>
                    <td className="px-3 py-2.5 text-[12px] text-[#54656f]">
                      {pt(`feeType_${fee.feeType}`, fee.feeType)}
                    </td>
                    <td className="px-3 py-2.5 text-[12px] font-semibold tabular-nums text-[#111b21]">
                      {formatFeeDisplay(fee)}
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge
                        variant={fee.status === 'ACTIVE' ? 'success' : 'neutral'}
                        size="sm"
                      >
                        {pt(`feeStatus_${fee.status}`, fee.status)}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(fee)}
                          disabled={Boolean(deletingMethod)}
                        >
                          <Pencil size={13} />
                          {pt('feeEdit', 'Edit')}
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleDelete(fee.paymentMethod)}
                          loading={deletingMethod === fee.paymentMethod}
                          disabled={Boolean(deletingMethod)}
                        >
                          <Trash2 size={13} />
                          {pt('feeDelete', 'Remove')}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={
          editingMethod
            ? pt('feeEditTitle', 'Edit payment method fee')
            : pt('feeAddTitle', 'Add payment method fee')
        }
        subtitle={pt(
          'feeModalSub',
          'Saved fees are used when collecting catalogue payments.',
        )}
        size="md"
        headerAccent
        bodyClassName="px-4 py-3 sm:px-5 space-y-3"
        footer={
          <>
            <Button variant="ghost" size="md" onClick={closeModal} disabled={saving}>
              {pt('cancel', 'Cancel')}
            </Button>
            <Button variant="primary" size="md" onClick={handleSave} loading={saving} disabled={saving}>
              {pt('saveChanges', 'Save changes')}
            </Button>
          </>
        }
      >
        <div>
          <label className="block text-[11px] font-semibold text-[#54656f] mb-1">
            {pt('feePaymentMethod', 'Payment method')}
          </label>
          <select
            className={INPUT_CLASS}
            value={form.paymentMethod}
            disabled={Boolean(editingMethod) || saving}
            onChange={(e) => setForm((prev) => ({ ...prev, paymentMethod: e.target.value }))}
          >
            {methodOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#54656f] mb-1">
            {pt('feeType', 'Fee type')}
          </label>
          <select
            className={INPUT_CLASS}
            value={form.feeType}
            disabled={saving}
            onChange={(e) => setForm((prev) => ({ ...prev, feeType: e.target.value }))}
          >
            {PAYMENT_METHOD_FEE_TYPES.map((type) => (
              <option key={type} value={type}>
                {pt(`feeType_${type}`, type)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#54656f] mb-1">
            {pt('feeValue', 'Fee value')}
            {form.feeType === 'PERCENTAGE' ? ' (%)' : ''}
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            className={INPUT_CLASS}
            value={form.feeValue}
            disabled={saving}
            onChange={(e) => setForm((prev) => ({ ...prev, feeValue: e.target.value }))}
            placeholder={form.feeType === 'PERCENTAGE' ? '2.50' : '0'}
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-[#54656f] mb-1">
            {pt('feeStatus', 'Status')}
          </label>
          <select
            className={INPUT_CLASS}
            value={form.status}
            disabled={saving}
            onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
          >
            {PAYMENT_METHOD_FEE_STATUSES.map((status) => (
              <option key={status} value={status}>
                {pt(`feeStatus_${status}`, status)}
              </option>
            ))}
          </select>
        </div>
      </Modal>
    </>
  );
};

export default PaymentMethodFeesSection;
