import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Layers,
  Megaphone,
  Plus,
  RefreshCw,
  Target,
  Users,
} from 'lucide-react';
import PageWrapper, { ActionBtn } from '../../Layout/PageWrapper';
import { SpinnerPage, SubPageWrapper } from '../../ui';
import { useToast } from '../../shared/Toast';
import { getAdAccountDetails, getAdCampaignDetails, getCampaignAdsets } from '../ctwaApi';
import CampaignStatusBadge from '../components/CampaignStatusBadge';
import AdSetsPanel from '../components/AdSetsPanel';
import AdsPlaceholder from '../components/AdsPlaceholder';
import CreateAdSetModal from '../components/CreateAdSetModal';
import { formatCtwaDate, formatObjective } from '../ctwaUtils';

function StatCard({ icon: Icon, label, value, accent }) {
  return (
    <div className={`rounded-xl border p-3.5 ${accent || 'border-[#e9edef] bg-white'}`}>
      <div className="flex items-start gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#eff6ff] text-[#1d4ed8]">
          <Icon size={15} />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#8696a0]">{label}</p>
          <p className="mt-0.5 truncate text-[13px] font-bold text-[#111b21]">{value}</p>
        </div>
      </div>
    </div>
  );
}

export default function CampaignDetailPage() {
  const { campaignId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [campaign, setCampaign] = useState(null);
  const [adSets, setAdSets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adSetsLoading, setAdSetsLoading] = useState(true);
  const [showCreateAdSet, setShowCreateAdSet] = useState(false);
  const [accountCurrency, setAccountCurrency] = useState('INR');

  const fetchCampaign = useCallback(async () => {
    if (!campaignId) return;
    try {
      setLoading(true);
      const data = await getAdCampaignDetails(campaignId);
      setCampaign(data);
    } catch (err) {
      toast.error(err.message || 'Failed to load campaign');
      setCampaign(null);
    } finally {
      setLoading(false);
    }
  }, [campaignId, toast]);

  const fetchAdSets = useCallback(async () => {
    if (!campaignId) return;
    try {
      setAdSetsLoading(true);
      const data = await getCampaignAdsets(campaignId);
      setAdSets(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(err.message || 'Failed to load audience groups');
      setAdSets([]);
    } finally {
      setAdSetsLoading(false);
    }
  }, [campaignId, toast]);

  const refreshAll = useCallback(() => {
    fetchCampaign();
    fetchAdSets();
  }, [fetchCampaign, fetchAdSets]);

  useEffect(() => {
    refreshAll();
    getAdAccountDetails()
      .then((account) => {
        if (account?.currency) setAccountCurrency(account.currency.toUpperCase());
      })
      .catch(() => {});
  }, [refreshAll]);

  const handleAdSetCreated = () => {
    toast.success('Audience group created successfully');
    fetchAdSets();
  };

  if (loading) {
    return <SpinnerPage label="Loading campaign…" />;
  }

  const status = campaign?.status || campaign?.effective_status;
  const createdLabel = campaign?.created_time ? formatCtwaDate(campaign.created_time) : '—';

  return (
    <>
      <PageWrapper
        title={campaign?.name || 'Campaign'}
        subtitle="Campaign overview · audience groups · ads"
        icon={Megaphone}
        headerRight={
          <>
            <ActionBtn onClick={() => navigate('/dashboard/ctwa/campaigns')} title="Back to campaigns">
              <ArrowLeft size={16} />
            </ActionBtn>
            <ActionBtn onClick={refreshAll} title="Refresh">
              <RefreshCw size={16} />
            </ActionBtn>
            <button
              type="button"
              onClick={() => setShowCreateAdSet(true)}
              className="flex h-9 items-center gap-1.5 rounded-full bg-[#1d4ed8] px-3.5 text-[12px] font-semibold text-white shadow-sm transition-colors hover:bg-[#1e40af]"
            >
              <Plus size={14} />
              Add audience group
            </button>
          </>
        }
        contentClass="min-h-0"
      >
        <SubPageWrapper innerClassName="space-y-5">
          {/* Overview hero */}
          {campaign && (
            <div className="overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-sm">
              <div className="border-b border-[#f0f2f5] bg-gradient-to-r from-[#eff6ff] via-white to-[#f8fafc] px-4 py-4 sm:px-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <CampaignStatusBadge status={status} />
                      <span className="rounded-full bg-[#f0f2f5] px-2 py-0.5 text-[10px] font-semibold text-[#667781]">
                        {formatObjective(campaign.objective)}
                      </span>
                    </div>
                    <h2 className="mt-2 truncate text-[18px] font-bold text-[#111b21]">{campaign.name}</h2>
                    <p className="mt-1 font-mono text-[10px] text-[#8696a0]">ID: {campaignId}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard icon={Target} label="Goal" value={formatObjective(campaign.objective)} />
                <StatCard
                  icon={Users}
                  label="Audience groups"
                  value={adSetsLoading ? '…' : String(adSets.length)}
                />
                <StatCard icon={Calendar} label="Created" value={createdLabel} />
                <StatCard
                  icon={Layers}
                  label="Buying type"
                  value={campaign.buying_type || 'Auction'}
                />
              </div>
            </div>
          )}

          {/* Audience groups */}
          <section className="overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0f2f5] px-4 py-3.5 sm:px-5">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1d4ed8] text-white">
                  <Users size={15} />
                </div>
                <div>
                  <h2 className="text-[14px] font-bold text-[#111b21]">Audience groups</h2>
                  <p className="text-[10px] text-[#667781]">Who sees your ad, budget & schedule</p>
                </div>
                <span className="rounded-full bg-[#eff6ff] px-2 py-0.5 text-[11px] font-bold text-[#1d4ed8]">
                  {adSets.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateAdSet(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#bfdbfe] bg-[#eff6ff] px-2.5 py-1.5 text-[11px] font-semibold text-[#1d4ed8] transition-colors hover:bg-[#dbeafe]"
              >
                <Plus size={13} />
                Add group
              </button>
            </div>
            <div className="p-4 sm:p-5">
              <AdSetsPanel
                adSets={adSets}
                loading={adSetsLoading}
                accountCurrency={accountCurrency}
                onCreateClick={() => setShowCreateAdSet(true)}
              />
            </div>
          </section>

          {/* Ads */}
          <section className="overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-sm">
            <div className="flex items-center gap-2 border-b border-[#f0f2f5] px-4 py-3.5 sm:px-5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1d4ed8] text-white">
                <Megaphone size={15} />
              </div>
              <div>
                <h2 className="text-[14px] font-bold text-[#111b21]">Ads</h2>
                <p className="text-[10px] text-[#667781]">Photos, messages & WhatsApp button</p>
              </div>
            </div>
            <div className="p-4 sm:p-5">
              <AdsPlaceholder />
            </div>
          </section>
        </SubPageWrapper>
      </PageWrapper>

      <CreateAdSetModal
        open={showCreateAdSet}
        onClose={() => setShowCreateAdSet(false)}
        campaignId={campaignId}
        campaignName={campaign?.name}
        adSetCount={adSets.length}
        onCreated={handleAdSetCreated}
      />
    </>
  );
}
