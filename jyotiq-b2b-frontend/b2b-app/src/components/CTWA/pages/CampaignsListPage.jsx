import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Megaphone,
  Plus,
  RefreshCw,
  LayoutGrid,
  Table,
  Calendar,
  ChevronRight,
} from 'lucide-react';
import PageWrapper, { ActionBtn } from '../../Layout/PageWrapper';
import { SpinnerPage, SubPageWrapper } from '../../ui';
import { useToast } from '../../shared/Toast';
import { getAdCampaignsList } from '../ctwaApi';
import CampaignStatusBadge from '../components/CampaignStatusBadge';
import { formatCtwaDate, formatObjective } from '../ctwaUtils';

export default function CampaignsListPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const fetchCampaigns = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getAdCampaignsList();
      setCampaigns(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(err.message || 'Failed to load campaigns');
      setCampaigns([]);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  const filtered = useMemo(() => {
    return campaigns.filter((c) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        (c.name || '').toLowerCase().includes(q) ||
        (c.id || '').includes(q) ||
        (c.objective || '').toLowerCase().includes(q);
      const status = (c.status || c.effective_status || '').toUpperCase();
      const matchesStatus = statusFilter === 'All' || status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [campaigns, searchQuery, statusFilter]);

  const openCampaign = (id) => {
    navigate(`/dashboard/ctwa/campaigns/${id}`);
  };

  if (loading) {
    return <SpinnerPage label="Loading campaigns…" />;
  }

  return (
    <PageWrapper
        title="Campaigns"
        subtitle="Manage your Click-to-WhatsApp and Meta ad campaigns"
        icon={Megaphone}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search campaigns…"
        headerRight={
          <>
            <ActionBtn onClick={fetchCampaigns} title="Refresh">
              <RefreshCw size={16} />
            </ActionBtn>
            <ActionBtn onClick={() => setViewMode('table')} active={viewMode === 'table'} title="Table view">
              <Table size={16} />
            </ActionBtn>
            <ActionBtn onClick={() => setViewMode('grid')} active={viewMode === 'grid'} title="Grid view">
              <LayoutGrid size={16} />
            </ActionBtn>
            <button
              type="button"
              onClick={() => navigate('/dashboard/ctwa/campaigns/create')}
              className="flex h-9 items-center gap-1.5 rounded-full bg-[#1d4ed8] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#1e40af]"
            >
              <Plus size={14} />
              New campaign
            </button>
          </>
        }
        contentClass="min-h-0"
      >
        <SubPageWrapper innerClassName="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {['All', 'ACTIVE', 'PAUSED'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                  statusFilter === s
                    ? 'bg-[#1d4ed8] text-white'
                    : 'bg-white text-[#54656f] border border-[#e9edef] hover:bg-[#f0f2f5]'
                }`}
              >
                {s === 'All' ? 'All' : s.charAt(0) + s.slice(1).toLowerCase()}
              </button>
            ))}
            <span className="ml-auto text-[12px] text-[#8696a0]">{filtered.length} campaigns</span>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#d1d7db] bg-white px-6 py-12 text-center">
              <p className="text-[13px] font-medium text-[#667781]">No campaigns found</p>
              <button
                type="button"
                onClick={() => navigate('/dashboard/ctwa/campaigns/create')}
                className="mt-3 text-[12px] font-semibold text-[#1d4ed8] hover:underline"
              >
                Create your first campaign
              </button>
            </div>
          ) : viewMode === 'table' ? (
            <div className="overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-sm">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#e9edef] bg-[#fafbfc] text-[11px] font-bold uppercase tracking-wide text-[#8696a0]">
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Objective</th>
                    <th className="px-4 py-3">Schedule</th>
                    <th className="px-4 py-3 w-10" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => openCampaign(c.id)}
                      className="cursor-pointer border-b border-[#f0f2f5] transition-colors hover:bg-[#f8fafc]"
                    >
                      <td className="px-4 py-3">
                        <p className="max-w-xs truncate font-semibold text-[#111b21]">{c.name}</p>
                        <p className="text-[11px] text-[#8696a0]">{c.id}</p>
                      </td>
                      <td className="px-4 py-3">
                        <CampaignStatusBadge status={c.status || c.effective_status} />
                      </td>
                      <td className="px-4 py-3 text-[#54656f]">{formatObjective(c.objective)}</td>
                      <td className="px-4 py-3 text-[12px] text-[#667781]">
                        {formatCtwaDate(c.start_time)}
                        {c.stop_time ? ` → ${formatCtwaDate(c.stop_time)}` : ''}
                      </td>
                      <td className="px-4 py-3 text-[#8696a0]">
                        <ChevronRight size={16} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => openCampaign(c.id)}
                  className="rounded-2xl border border-[#e9edef] bg-white p-4 text-left shadow-sm transition-all hover:border-[#93c5fd] hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="line-clamp-2 text-[13px] font-bold text-[#111b21]">{c.name}</p>
                    <CampaignStatusBadge status={c.status || c.effective_status} />
                  </div>
                  <p className="mt-2 text-[11px] text-[#8696a0]">{formatObjective(c.objective)}</p>
                  <div className="mt-3 flex items-center gap-1.5 text-[11px] text-[#667781]">
                    <Calendar size={12} />
                    {formatCtwaDate(c.start_time)}
                  </div>
                </button>
              ))}
            </div>
          )}
        </SubPageWrapper>
    </PageWrapper>
  );
}
