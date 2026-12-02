import React from 'react';
import {
  ChevronDown,
  Lock,
  Mail,
  Phone,
  Shield,
  User,
  UserPlus,
} from 'lucide-react';
import { useLanguage } from '../../i18n';
import { Modal, Button } from '../ui';
import UserAddBillingStrip from './UserAddBillingStrip.jsx';

const FORM_ID = 'add-user-form';

const USER_ROLE_OPTIONS = [
  { labelKey: 'roleDeveloper', value: 'developer' },
  { labelKey: 'roleMarketing', value: 'marketing' },
  { labelKey: 'roleSales', value: 'sales' },
  { labelKey: 'roleOperation', value: 'operation' },
  { labelKey: 'roleSupport', value: 'support' },
];

const fieldClass =
  'w-full pl-9 pr-3 py-2.5 bg-[#f8fafc] border border-[#e9edef] focus:border-[#1d4ed8] focus:bg-white focus:ring-2 focus:ring-[#1d4ed8]/10 rounded-xl outline-none transition-all text-[13px] font-medium text-[#111b21] placeholder:text-[#8696a0]';

const AddUserModal = ({
  open,
  onClose,
  onSubmit,
  isSubmitting = false,
  formData,
  setFormData,
  userQuota,
  checkingQuota = false,
  quotaError = '',
  onRetryQuota,
}) => {
  const { t } = useLanguage();

  const tx = (key, vars = {}) => {
    let text = t(`users.${key}`);
    if (text === `users.${key}`) return key;
    Object.entries(vars).forEach(([name, value]) => {
      text = text.replace(`{${name}}`, String(value));
    });
    return text;
  };

  const handleClose = () => {
    if (!isSubmitting) onClose?.();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={
        <span className="inline-flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#dbeafe] text-[#1d4ed8]">
            <UserPlus size={15} strokeWidth={2.5} />
          </span>
          {t('users.addNewUser')}
        </span>
      }
      subtitle={t('users.createAssignDesc')}
      size="md"
      headerAccent
      closeOnBackdrop={!isSubmitting}
      bodyClassName="px-4 py-4 sm:px-5"
      footer={
        <>
          <Button variant="ghost" size="md" onClick={handleClose} disabled={isSubmitting}>
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            form={FORM_ID}
            variant="primary"
            size="md"
            loading={isSubmitting}
            disabled={isSubmitting}
          >
            {t('users.createAndAssign')}
          </Button>
        </>
      }
    >
      <UserAddBillingStrip
        userQuota={userQuota}
        loading={checkingQuota}
        error={quotaError}
        onRetry={onRetryQuota}
      />

      <form id={FORM_ID} onSubmit={onSubmit} className="space-y-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#667781] mb-2.5">
            {tx('modalSectionDetails')}
          </p>
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[#3b4a54] pl-0.5">
                {t('profile.fullName')}
              </label>
              <div className="relative group">
                <User
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8696a0] group-focus-within:text-[#1d4ed8] transition-colors pointer-events-none"
                  size={16}
                />
                <input
                  required
                  type="text"
                  placeholder="e.g. Suhas Suryavanshi"
                  className={fieldClass}
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#3b4a54] pl-0.5">
                  {t('profile.email')}
                </label>
                <div className="relative group">
                  <Mail
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8696a0] group-focus-within:text-[#1d4ed8] transition-colors pointer-events-none"
                    size={16}
                  />
                  <input
                    required
                    type="email"
                    placeholder="name@example.com"
                    className={fieldClass}
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#3b4a54] pl-0.5">
                  {t('profile.mobile')}
                </label>
                <div className="relative group">
                  <Phone
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8696a0] group-focus-within:text-[#1d4ed8] transition-colors pointer-events-none"
                    size={16}
                  />
                  <input
                    required
                    type="tel"
                    placeholder="e.g. 9168805979"
                    className={fieldClass}
                    value={formData.mobile}
                    onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-[#f0f2f5] pt-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#667781] mb-2.5">
            {tx('modalSectionAccess')}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[#3b4a54] pl-0.5">
                {t('users.role')}
              </label>
              <div className="relative group">
                <Shield
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8696a0] group-focus-within:text-[#1d4ed8] transition-colors pointer-events-none"
                  size={16}
                />
                <select
                  required
                  className={`${fieldClass} appearance-none cursor-pointer pr-9`}
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                >
                  {USER_ROLE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {t(`users.${option.labelKey}`)}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8696a0] pointer-events-none"
                  size={16}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[#3b4a54] pl-0.5">
                {t('users.setPasswordLabel')}
              </label>
              <div className="relative group">
                <Lock
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8696a0] group-focus-within:text-[#1d4ed8] transition-colors pointer-events-none"
                  size={16}
                />
                <input
                  required
                  type="password"
                  placeholder="••••••••"
                  className={fieldClass}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
              </div>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default AddUserModal;
