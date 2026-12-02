import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, RefreshCw, ArrowRight } from 'lucide-react';
import PageWrapper, { ActionBtn } from '../../Layout/PageWrapper';
import { SpinnerPage, SubPageWrapper } from '../../ui';
import { useToast } from '../../shared/Toast';
import { getAdAccountDetails } from '../ctwaApi';
import AccountDetailsCard from '../components/AccountDetailsCard';

export default function AccountOverviewPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchAccount = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getAdAccountDetails();
      setAccount(data);
    } catch (err) {
      toast.error(err.message || 'Failed to load ad account');
      setAccount(null);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchAccount();
  }, [fetchAccount]);

  if (loading) {
    return <SpinnerPage label="Loading ad account…" />;
  }

  return (
    <PageWrapper
      title="Ad Account"
      subtitle="Your connected Meta ad account for Click-to-WhatsApp campaigns"
      icon={Building2}
      headerRight={
        <ActionBtn onClick={fetchAccount} title="Refresh">
          <RefreshCw size={16} />
        </ActionBtn>
      }
      contentClass="min-h-0"
    >
      <SubPageWrapper innerClassName="space-y-4">
        <AccountDetailsCard account={account} />
        <div className="rounded-2xl border border-[#e9edef] bg-white p-5 shadow-sm">
          <h3 className="text-[14px] font-bold text-[#111b21]">Next step</h3>
          <p className="mt-1 text-[13px] text-[#667781]">
            View and manage your CTWA campaigns, or create a new one.
          </p>
          <button
            type="button"
            onClick={() => navigate('/dashboard/ctwa/campaigns')}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#1d4ed8] px-4 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#1e40af]"
          >
            Go to Campaigns
            <ArrowRight size={14} />
          </button>
        </div>
      </SubPageWrapper>
    </PageWrapper>
  );
}
