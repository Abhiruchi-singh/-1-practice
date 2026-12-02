import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Button, Modal } from '../ui';
import { createDuration } from './catalogue2Api';
import { useCatalogue2T } from './catalogue2I18n';

const fieldLabel = 'block text-[12px] font-medium text-slate-600 mb-1';
const inputClass =
  'w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-900 shadow-sm placeholder:text-slate-400 transition-[border,box-shadow] focus:border-[#93c5fd] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/20';

export default function AddDurationModal({ open = true, serviceId, serviceName, onClose, onSaved }) {
  const tx = useCatalogue2T();
  const [saving, setSaving] = useState(false);
  const [durationMinutes, setDurationMinutes] = useState('');

  const submit = async () => {
    const mins = Number(durationMinutes);
    if (!mins || mins <= 0) {
      toast.error(tx('invalidDuration', 'Enter a valid duration in minutes'));
      return;
    }
    setSaving(true);
    try {
      await createDuration({ serviceId, durationMinutes: mins });
      toast.success(tx('durationAdded', 'Duration added successfully'));
      onSaved?.();
    } catch (e) {
      toast.error(e.message || tx('addDurationFailed', 'Failed to add duration'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={tx('addDurationTitle', 'Add Duration')}
      subtitle={tx('addDurationSubtitle', 'Add a new duration option for "{name}".', {
        name: serviceName || tx('thisService', 'this service'),
      })}
      size="md"
      headerAccent
      zIndexClass="z-[1200]"
      footer={
        <>
          <Button variant="secondary" size="sm" type="button" onClick={onClose} disabled={saving}>
            {tx('cancel', 'Cancel')}
          </Button>
          <Button variant="primary" size="sm" type="button" onClick={submit} disabled={saving} loading={saving}>
            {tx('saveDuration', 'Save Duration')}
          </Button>
        </>
      }
    >
      <div className="space-y-4 bg-[#fafbfc]/80 px-4 py-4">
        <div>
          <label className={fieldLabel}>
            {tx('durationMinutes', 'Duration (minutes)')}{' '}
            <span className="font-bold text-red-500 normal-case tracking-normal">*</span>
          </label>
          <input
            className={inputClass}
            type="number"
            min={1}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(e.target.value)}
            placeholder={tx('durationPlaceholder', 'e.g. 30, 60, 90')}
            autoComplete="off"
          />
          <p className="mt-1.5 text-[10px] text-slate-500">
            {tx('durationHint', 'Common values: 15, 30, 45, 60, 90, 120 minutes')}
          </p>
        </div>
      </div>
    </Modal>
  );
}
