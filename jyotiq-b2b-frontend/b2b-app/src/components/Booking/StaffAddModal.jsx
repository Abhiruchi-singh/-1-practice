import React, { useEffect, useMemo, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { Modal, Button } from '../ui';
import { useLanguage } from '../../i18n';
import { useFeedbackPopup } from '../shared/feedbackPopup';
import slotManagementService from '../../services/slotManagementService';

const DEFAULT_STAFF_COLOR = '#4F98A3';

const fieldClass =
  'h-10 w-full px-3 rounded-xl border border-[#e2e8f0] bg-white text-[13px] font-medium text-[#111b21] shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/12 disabled:opacity-50 disabled:bg-[#f8fafc]';

export default function StaffAddModal({ open, onClose, onCreated }) {
  const { t } = useLanguage();
  const popup = useFeedbackPopup();
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  const previewInitial = useMemo(() => {
    const trimmed = name.trim();
    return trimmed ? trimmed.charAt(0).toUpperCase() : '?';
  }, [name]);

  useEffect(() => {
    if (!open) return;
    setName('');
    setSaving(false);
  }, [open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      popup.error(t('booking.staffNameRequired'));
      return;
    }

    try {
      setSaving(true);
      const created = await slotManagementService.createResource({
        name: trimmed,
        resource_type: 'ASTROLOGER',
        description: '',
        color: DEFAULT_STAFF_COLOR,
        is_owner: 0,
        status: 'ACTIVE',
      });
      onCreated?.(created);
      onClose();
    } catch (err) {
      console.error('Failed to create staff', err);
      popup.error(err.message || t('booking.staffAddError'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('booking.addNewStaff')}
      subtitle={t('booking.addStaffHint')}
      size="sm"
      headerAccent
      bodyClassName="px-4 py-4"
      footer={
        <>
          <Button type="button" variant="secondary" size="sm" onClick={onClose} disabled={saving}>
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            form="staff-add-form"
            size="sm"
            loading={saving}
            disabled={!name.trim()}
          >
            {t('booking.addStaff')}
          </Button>
        </>
      }
    >
      <form id="staff-add-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl border border-[#e9edef] bg-gradient-to-r from-[#eff6ff] to-white px-3 py-3">
          <span
            className="w-11 h-11 rounded-full shrink-0 flex items-center justify-center text-white text-[15px] font-bold shadow-[0_2px_8px_rgba(29,78,216,0.2)] ring-2 ring-white"
            style={{ backgroundColor: DEFAULT_STAFF_COLOR }}
          >
            {previewInitial}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[#1d4ed8]">
              <UserPlus size={14} strokeWidth={2.2} />
              <p className="text-[11px] font-bold uppercase tracking-wide">{t('booking.createStaff')}</p>
            </div>
            <p className="text-[11px] text-[#667781] mt-0.5 leading-snug">{t('booking.addStaffModalHint')}</p>
          </div>
        </div>

        <div>
          <label htmlFor="staff-add-name" className="block text-[11px] font-semibold text-[#54656f] mb-1.5">
            {t('booking.staffName')} <span className="text-rose-500">*</span>
          </label>
          <input
            id="staff-add-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('booking.staffNamePlaceholder')}
            className={fieldClass}
            autoFocus
            disabled={saving}
            autoComplete="off"
          />
        </div>
      </form>
    </Modal>
  );
}
