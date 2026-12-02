import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, LayoutTemplate } from 'lucide-react';
import { REPORT_TYPES } from '../constants.js';
import { useCampaignAnalytics } from '../hooks/useCampaignAnalytics.js';
import { useAnalyticsContext } from '../context/AnalyticsContext.jsx';
import {
  FunnelCampaignComparison,
  FunnelDropoffChart,
  FunnelHero,
  FunnelInsightsPanel,
  FunnelKpiStrip,
  FunnelStageVolumeChart,
  FunnelStepConversionChart,
} from '../charts/FunnelCharts.jsx';
import AnalyticsPageShell from '../components/AnalyticsPageShell.jsx';
import AnalyticsSection from '../components/AnalyticsSection.jsx';
import AnalyticsDataTable, {
  TABLE_CELL,
  TABLE_CELL_NUM,
  TABLE_HEAD,
  TABLE_ROW,
} from '../components/AnalyticsDataTable.jsx';
import { CARD_SHELL } from '../charts/chartTheme.js';
import {
  AnalyticsEmpty,
  AnalyticsError,
  AnalyticsLoading,
} from '../components/AnalyticsStates.jsx';
import {
  aggregateFunnelRows,
  findBiggestFunnelDrop,
  formatAnalyticsDate,
  formatCount,
} from '../utils/analyticsNormalize.js';

export default function FunnelTab() {
  const [searchParams, setSearchParams] = useSearchParams();
  const campaignParam = searchParams.get('campaign') || '';
  const { tx, language, triggerRefresh } = useAnalyticsContext();
  const { data, loading, error } = useCampaignAnalytics(REPORT_TYPES.FUNNEL);
  const [selectedId, setSelectedId] = useState(campaignParam);

  useEffect(() => {
    if (campaignParam) setSelectedId(campaignParam);
  }, [campaignParam]);

  const rows = useMemo(() => (Array.isArray(data) ? data : []), [data]);

  const selectedRow = useMemo(() => {
    if (!selectedId) return null;
    return rows.find((r) => String(r.campaign_id) === String(selectedId)) || null;
  }, [rows, selectedId]);

  const aggregateRow = useMemo(() => aggregateFunnelRows(rows), [rows]);

  const handleSelect = (id) => {
    setSelectedId(id);
    if (id) {
      setSearchParams({ campaign: id }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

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

  if (!rows.length) {
    return (
      <AnalyticsPageShell>
        <AnalyticsEmpty message={tx('emptyFunnel', 'No funnel data for this selection.')} />
      </AnalyticsPageShell>
    );
  }

  const activeRow = selectedRow || aggregateRow;
  const isAggregate = !selectedRow;

  const subtitle = selectedRow
    ? selectedRow.campaign_name || tx('unknownCampaign', 'Unnamed campaign')
    : tx('funnelAggregateLabel', 'Aggregated across all campaigns');

  return (
    <AnalyticsPageShell>
      <div className={`${CARD_SHELL} flex flex-wrap items-center gap-x-5 gap-y-4 p-5`}>
        <div className="flex min-w-[200px] flex-1 flex-col gap-1.5">
          <label
            className="text-[11px] font-semibold uppercase tracking-wider text-slate-500"
            htmlFor="funnel-campaign-select"
          >
            {tx('filterCampaign', 'Campaign')}
          </label>
          <select
            id="funnel-campaign-select"
            value={selectedId}
            onChange={(e) => handleSelect(e.target.value)}
            className="h-10 w-full max-w-md rounded-xl border border-slate-200 bg-white px-3 text-[13px] text-slate-700 shadow-sm focus:border-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-100"
          >
            <option value="">{tx('funnelAllCampaigns', 'All campaigns (aggregate)')}</option>
            {rows.map((r) => (
              <option key={r.campaign_id} value={String(r.campaign_id)}>
                {r.campaign_name || tx('unknownCampaign')} (#{r.campaign_id})
              </option>
            ))}
          </select>
        </div>

        {selectedRow ? (
          <div className="flex flex-wrap gap-4 text-[12px] text-slate-500">
            {selectedRow.template_id ? (
              <span className="inline-flex items-center gap-1.5">
                <LayoutTemplate size={14} className="text-slate-400" />
                {selectedRow.template_id}
              </span>
            ) : null}
            {selectedRow.campaign_start ? (
              <span className="inline-flex items-center gap-1.5">
                <Calendar size={14} className="text-slate-400" />
                {formatAnalyticsDate(selectedRow.campaign_start, language)}
              </span>
            ) : null}
          </div>
        ) : (
          <span className="text-[12px] text-slate-400">
            {rows.length} {tx('colCampaign', 'Campaign').toLowerCase()}s ·{' '}
            {tx('funnelAggregateLabel', 'Aggregated view')}
          </span>
        )}
      </div>

      {activeRow ? (
        <>
          <FunnelKpiStrip row={activeRow} tx={tx} />

          <AnalyticsSection
            title={tx('sectionFunnelFlow', 'Conversion flow')}
            description={tx('sectionFunnelFlowDesc', 'Stage-by-stage volume and efficiency')}
          >
            <div className="grid gap-4 xl:grid-cols-3">
              <div className="xl:col-span-2">
                <FunnelHero row={activeRow} tx={tx} subtitle={subtitle} />
              </div>
              <FunnelInsightsPanel row={activeRow} tx={tx} />
            </div>
          </AnalyticsSection>

          <AnalyticsSection
            title={tx('sectionFunnelAnalysis', 'Stage analysis')}
            description={tx('sectionFunnelAnalysisDesc', 'Volumes, conversions, and drop-offs')}
          >
            <div className="grid gap-4 xl:grid-cols-2">
              <FunnelStageVolumeChart row={activeRow} tx={tx} />
              <FunnelStepConversionChart row={activeRow} tx={tx} />
            </div>
            <div className="mt-4">
              <FunnelDropoffChart row={activeRow} tx={tx} />
            </div>
          </AnalyticsSection>
        </>
      ) : null}

      {isAggregate ? (
        <>
          <AnalyticsSection
            title={tx('sectionFunnelCompare', 'Campaign comparison')}
            description={tx('sectionFunnelCompareDesc', 'Compare funnel performance across campaigns')}
          >
            <FunnelCampaignComparison rows={rows} tx={tx} />
          </AnalyticsSection>

          <AnalyticsDataTable
            title={tx('funnelTableTitle', 'All campaigns')}
            subtitle={tx('funnelTableSubtitle', 'Select a campaign to inspect its full conversion funnel')}
          >
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className={TABLE_HEAD}>
                  <th className="px-4 py-3">{tx('colCampaign')}</th>
                  <th className="px-3 py-3">{tx('colTemplate')}</th>
                  <th className="px-3 py-3 text-right">{tx('funnelSubmitted')}</th>
                  <th className="px-3 py-3 text-right">{tx('funnelDelivered')}</th>
                  <th className="px-3 py-3 text-right">{tx('funnelRead')}</th>
                  <th className="px-3 py-3">{tx('colBiggestDrop')}</th>
                  <th className="px-3 py-3">{tx('colActions')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.campaign_id} className={TABLE_ROW}>
                    <td className={TABLE_CELL}>
                      <p className="font-semibold text-slate-900">
                        {row.campaign_name || tx('unknownCampaign')}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {formatAnalyticsDate(row.campaign_start, language)}
                      </p>
                    </td>
                    <td className={TABLE_CELL}>{row.template_id || '—'}</td>
                    <td className={TABLE_CELL_NUM}>{formatCount(row.stage1_submitted)}</td>
                    <td className={TABLE_CELL_NUM}>{formatCount(row.stage4_delivered)}</td>
                    <td className={TABLE_CELL_NUM}>{formatCount(row.stage5_read)}</td>
                    <td className={TABLE_CELL}>{findBiggestFunnelDrop(row, tx)}</td>
                    <td className={TABLE_CELL}>
                      <button
                        type="button"
                        onClick={() => handleSelect(String(row.campaign_id))}
                        className="rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-600 transition-colors hover:bg-blue-100"
                      >
                        {tx('viewFunnel', 'View funnel')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </AnalyticsDataTable>
        </>
      ) : null}
    </AnalyticsPageShell>
  );
}
