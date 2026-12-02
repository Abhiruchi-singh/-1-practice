import React, { useEffect, useState } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import Modal from '../ui/Modal.jsx';
import { Button } from '../ui';
import tenantService from '../../services/tenantService.js';
import { setAuthItem } from '../../utils/authSessionStorage.js';
import { getDefaultTenantFormValues, invalidateBusinessProfileCache } from '../../utils/businessProfile.js';

const INPUT_CLASS =
  'w-full px-4 py-3 rounded-xl border border-[#e9edef] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8] focus:border-transparent transition-all text-sm text-[#111b21] placeholder:text-[#8696a0]';
const LABEL_CLASS = 'block text-xs font-bold text-[#667781] mb-1.5 uppercase tracking-wide';

/**
 * Modal form to create a tenant via POST /tenants (same fields as pricing checkout step 2).
 */
const BusinessProfileSetupModal = ({ open, onClose, onComplete, bt }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [randomSuffix] = useState(() => Math.floor(100 + Math.random() * 900));
  const [tenantForm, setTenantForm] = useState(getDefaultTenantFormValues);

  useEffect(() => {
    if (open) {
      setError('');
      setTenantForm(getDefaultTenantFormValues());
    }
  }, [open]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'tenantName') {
      const codeBase = value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      setTenantForm((prev) => ({
        ...prev,
        tenantName: value,
        tenantCode: value ? `${codeBase}${randomSuffix}` : '',
      }));
    } else {
      setTenantForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const mobileRegex = /^\d{10}$/;

    if (!tenantForm.tenantName.trim()) {
      setError(bt('businessProfileBrandRequired', 'Brand name is required.'));
      setLoading(false);
      return;
    }
    if (!tenantForm.legalName.trim()) {
      setError(bt('businessProfileLegalRequired', 'Legal entity name is required.'));
      setLoading(false);
      return;
    }
    if (!emailRegex.test(tenantForm.email)) {
      setError(bt('businessProfileEmailInvalid', 'Please enter a valid business email.'));
      setLoading(false);
      return;
    }
    if (!mobileRegex.test(tenantForm.mobile)) {
      setError(
        bt('businessProfileMobileInvalid', 'Please enter a valid 10-digit business mobile number.'),
      );
      setLoading(false);
      return;
    }

    try {
      const res = await tenantService.onboarding(tenantForm);
      let business = res?.data?.id != null ? res.data : null;

      if (!business) {
        const accRes = await tenantService.getBusinessAccount();
        const fromMy = Array.isArray(accRes.data) ? accRes.data[0] : accRes.data;
        if (fromMy?.id != null) business = fromMy;
      }

      if (!business?.id) {
        throw new Error(
          bt('businessProfileCreateFailed', 'Unable to create business profile. Please try again.'),
        );
      }

      setAuthItem('business', JSON.stringify(business));
      invalidateBusinessProfileCache();
      onComplete?.(business);
    } catch (err) {
      setError(err?.message || bt('businessProfileCreateFailed', 'Failed to create business profile.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onClose}
      closeOnBackdrop={!loading}
      title={bt('businessProfileModalTitle', 'Complete business profile')}
      subtitle={bt(
        'businessProfileModalSubtitle',
        'Tell us about your organization to access billing and subscription features.',
      )}
      size="md"
      headerAccent
      bodyClassName="px-5 py-5 sm:px-6"
    >
      {error ? (
        <div className="mb-4 rounded-xl border border-[#f9dddb] bg-[#fff5f5] px-4 py-3 text-[13px] font-medium text-[#b91c1c]">
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={LABEL_CLASS} htmlFor="bp-tenantName">
            {bt('businessProfileBrandName', 'Brand name')}
          </label>
          <input
            id="bp-tenantName"
            required
            type="text"
            name="tenantName"
            value={tenantForm.tenantName}
            onChange={handleChange}
            className={INPUT_CLASS}
            placeholder={bt('businessProfileBrandPlaceholder', 'Your business name')}
            disabled={loading}
          />
          {tenantForm.tenantCode ? (
            <p className="mt-1.5 text-[10px] text-[#8696a0] font-mono">
              {bt('businessProfileWorkspaceCode', 'Workspace code')}:{' '}
              <span className="text-[#1d4ed8] font-bold">{tenantForm.tenantCode}</span>
            </p>
          ) : null}
        </div>

        <div>
          <label className={LABEL_CLASS} htmlFor="bp-legalName">
            {bt('businessProfileLegalName', 'Legal entity name')}
          </label>
          <input
            id="bp-legalName"
            required
            type="text"
            name="legalName"
            value={tenantForm.legalName}
            onChange={handleChange}
            className={INPUT_CLASS}
            placeholder={bt('businessProfileLegalPlaceholder', 'Full legal company name')}
            disabled={loading}
          />
        </div>

        <div>
          <label className={LABEL_CLASS} htmlFor="bp-email">
            {bt('businessProfileEmail', 'Business email')}
          </label>
          <input
            id="bp-email"
            required
            type="email"
            name="email"
            value={tenantForm.email}
            onChange={handleChange}
            className={INPUT_CLASS}
            disabled={loading}
          />
        </div>

        <div>
          <label className={LABEL_CLASS} htmlFor="bp-mobile">
            {bt('businessProfileMobile', 'Business mobile')}
          </label>
          <input
            id="bp-mobile"
            required
            type="tel"
            name="mobile"
            value={tenantForm.mobile}
            onChange={handleChange}
            className={INPUT_CLASS}
            placeholder="10-digit number"
            disabled={loading}
          />
        </div>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" size="md" onClick={onClose} disabled={loading}>
            {bt('businessProfileCancel', 'Cancel')}
          </Button>
          <Button type="submit" variant="primary" size="md" loading={loading}>
            {loading
              ? bt('businessProfileSubmitting', 'Creating profile…')
              : bt('businessProfileSubmit', 'Save & continue')}
            {!loading ? <ArrowRight size={16} /> : null}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default BusinessProfileSetupModal;
