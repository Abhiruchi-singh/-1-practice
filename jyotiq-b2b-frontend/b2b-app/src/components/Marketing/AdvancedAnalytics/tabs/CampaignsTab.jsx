import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Filter } from 'lucide-react';
import { REPORT_TYPES, ANALYTICS_BASE_PATH } from '../constants.js';
import { useCampaignAnalytics } from '../hooks/useCampaignAnalytics.js';
import { useAnalyticsContext } from '../context/AnalyticsContext.jsx';
import {
  CampaignEngagementChart,
  CampaignHealthChart,
  CampaignVolumeBreakdownChart,
  CampaignVolumeChart,
} from '../charts/CampaignCharts.jsx';
import AnalyticsPageShell from '../components/AnalyticsPageShell.jsx';
import AnalyticsSection from '../components/AnalyticsSection.jsx';
import AnalyticsSearchInput from '../components/AnalyticsSearchInput.jsx';
import AnalyticsDataTable, {
  TABLE_CELL,
  TABLE_CELL_NUM,
  TABLE_HEAD,
  TABLE_ROW,
} from '../components/AnalyticsDataTable.jsx';
import {
  AnalyticsEmpty,
  AnalyticsError,
  AnalyticsLoading,
} from '../components/AnalyticsStates.jsx';
import {
  formatAnalyticsDate,
  formatCost,
  formatCount,
  formatPercent,
  healthBadgeClass,
} from '../utils/analyticsNormalize.js';

export default function CampaignsTab() {
  const navigate = useNavigate();
  const { tx, language, triggerRefresh } = useAnalyticsContext();
  const { data, loading, error } = useCampaignAnalytics(REPORT_TYPES.CAMPAIGN_LIST);
  const [search, setSearch] = useState('');

  const rows = useMemo(() => {
    if (!Array.isArray(data)) return [];
    const q = search.trim().toLowerCase();
    if (!q) return data;
    return data.filter(
      (r) =>
        String(r.campaign_name || '').toLowerCase().includes(q) ||
        String(r.template_id || '').toLowerCase().includes(q) ||
        String(r.channel || '').toLowerCase().includes(q),
    );
  }, [data, search]);

  if (loading) {
    return (
      <AnalyticsPageShell>
        <AnalyticsLoading label={tx('loading', 'Loading analytics…')} />
      </AnalyticsPageShell>
    );
  }

  if (error) {
    return (
      <AnalyticsPageShell>
        <AnalyticsError
          title={tx('errorTitle', 'Unable to load analytics')}
          message={error}
          onRetry={triggerRefresh}
          retryLabel={tx('retry', 'Retry')}
        />
      </AnalyticsPageShell>
    );
  }

  if (!Array.isArray(data) || !data.length) {
    return (
      <AnalyticsPageShell>
        <AnalyticsEmpty message={tx('emptyCampaignsList', 'No campaigns found for this selection.')} />
      </AnalyticsPageShell>
    );
  }

  return (
    <AnalyticsPageShell>
      <AnalyticsSection
        title={tx('sectionCampaignCharts', 'Campaign performance')}
        description={tx('sectionCampaignChartsDesc', 'Volume, health, and engagement at a glance')}
      >
        <div className="grid gap-4 xl:grid-cols-2">
          <CampaignVolumeChart rows={data} tx={tx} />
          <CampaignHealthChart rows={data} tx={tx} />
        </div>
        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          <CampaignEngagementChart rows={data} tx={tx} />
          <CampaignVolumeBreakdownChart rows={data} tx={tx} />
        </div>
      </AnalyticsSection>

      <AnalyticsDataTable
        title={tx('campaignTableTitle', 'All campaigns')}
        subtitle={tx('campaignTableSubtitle', 'Search and drill into individual campaign funnels')}
        toolbar={
          <>
            <AnalyticsSearchInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tx('searchCampaigns', 'Search campaigns or templates…')}
              className="w-full sm:w-72"
            />
            <span className="whitespace-nowrap text-[12px] text-slate-400">
              {rows.length} {tx('colCampaign', 'Campaign').toLowerCase()}s
            </span>
          </>
        }
      >
        {!rows.length ? (
          <div className="p-8">
            <AnalyticsEmpty message={tx('noSearchResults', 'No campaigns match your search.')} />
          </div>
        ) : (
          <table className="w-full min-w-[900px] text-left">
            <thead>
              <tr className={TABLE_HEAD}>
                <th className="px-4 py-3">{tx('colCampaign')}</th>
                <th className="px-3 py-3">{tx('colChannel')}</th>
                <th className="px-3 py-3">{tx('colTemplate')}</th>
                <th className="px-3 py-3 text-right">{tx('colSubmitted')}</th>
                <th className="px-3 py-3 text-right">{tx('colDelivered')}</th>
                <th className="px-3 py-3 text-right">{tx('colRead')}</th>
                <th className="px-3 py-3 text-right">{tx('colDeliveryRate')}</th>
                <th className="px-3 py-3 text-right">{tx('colReadRate')}</th>
                <th className="px-3 py-3 text-right">{tx('colCost')}</th>
                <th className="px-3 py-3">{tx('colHealth')}</th>
                <th className="px-3 py-3">{tx('colActions')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const healthKey = String(row.health_status || 'MODERATE').toUpperCase();
                const healthLabel = tx(`health${healthKey}`, healthKey);
                return (
                  <tr key={row.campaign_id} className={TABLE_ROW}>
                    <td className={TABLE_CELL}>
                      <p className="font-semibold text-slate-900">
                        {row.campaign_name || tx('unknownCampaign')}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {formatAnalyticsDate(row.campaign_start, language)}
                      </p>
                    </td>
                    <td className={TABLE_CELL}>{row.channel || '—'}</td>
                    <td className={TABLE_CELL}>{row.template_id || '—'}</td>
                    <td className={TABLE_CELL_NUM}>{formatCount(row.submitted)}</td>
                    <td className={TABLE_CELL_NUM}>{formatCount(row.delivered)}</td>
                    <td className={TABLE_CELL_NUM}>{formatCount(row.read)}</td>
                    <td className={TABLE_CELL_NUM}>{formatPercent(row.delivery_rate_pct)}</td>
                    <td className={TABLE_CELL_NUM}>{formatPercent(row.read_rate_pct)}</td>
                    <td className={TABLE_CELL_NUM}>{formatCost(row.estimated_cost)}</td>
                    <td className={TABLE_CELL}>
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${healthBadgeClass(row.health_status)}`}
                      >
                        {healthLabel}
                      </span>
                    </td>
                    <td className={TABLE_CELL}>
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`${ANALYTICS_BASE_PATH}/funnel?campaign=${row.campaign_id}`)
                        }
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-blue-600 transition-colors hover:bg-blue-50"
                      >
                        <Filter size={12} />
                        {tx('viewFunnel', 'View funnel')}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </AnalyticsDataTable>
    </AnalyticsPageShell>
  );
}
