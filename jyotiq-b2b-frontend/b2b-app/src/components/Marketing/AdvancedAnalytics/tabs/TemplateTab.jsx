import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { REPORT_TYPES, ANALYTICS_BASE_PATH } from '../constants.js';
import { useCampaignAnalytics } from '../hooks/useCampaignAnalytics.js';
import { useAnalyticsContext } from '../context/AnalyticsContext.jsx';
import {
  TemplateCostChart,
  TemplateDeliveryChart,
  TemplateRatesChart,
  TemplateTopDeliveredChart,
} from '../charts/TemplateCharts.jsx';
import AnalyticsPageShell from '../components/AnalyticsPageShell.jsx';
import AnalyticsSection from '../components/AnalyticsSection.jsx';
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
  formatCost,
  formatCount,
  formatPercent,
  parseAnalyticsNumber,
} from '../utils/analyticsNormalize.js';

export default function TemplateTab() {
  const navigate = useNavigate();
  const { tx, setTemplateId, triggerRefresh } = useAnalyticsContext();
  const { data, loading, error } = useCampaignAnalytics(REPORT_TYPES.TEMPLATE_PERF);

  const rows = useMemo(() => {
    if (!Array.isArray(data)) return [];
    return [...data].sort(
      (a, b) =>
        parseAnalyticsNumber(b.total_delivered) - parseAnalyticsNumber(a.total_delivered),
    );
  }, [data]);

  const handleViewCampaigns = (template) => {
    setTemplateId(template);
    navigate(`${ANALYTICS_BASE_PATH}/campaigns`);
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
        <AnalyticsEmpty message={tx('emptyTemplates', 'No template performance data for this selection.')} />
      </AnalyticsPageShell>
    );
  }

  return (
    <AnalyticsPageShell>
      <AnalyticsSection
        title={tx('sectionTemplateCharts', 'Template performance')}
        description={tx('sectionTemplateChartsDesc', 'Delivery volume, rates, and cost efficiency')}
      >
        <div className="grid gap-4 xl:grid-cols-2">
          <TemplateTopDeliveredChart rows={rows} tx={tx} />
          <TemplateRatesChart rows={rows} tx={tx} />
        </div>
        <div className="mt-4">
          <TemplateDeliveryChart rows={rows} tx={tx} />
        </div>
        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          <TemplateCostChart rows={rows} tx={tx} />
        </div>
      </AnalyticsSection>

      <AnalyticsDataTable
        title={tx('templateTableTitle', 'All templates')}
        subtitle={tx('templateTableSubtitle', 'Compare template metrics and jump to related campaigns')}
      >
        <table className="w-full min-w-[880px] text-left">
          <thead>
            <tr className={TABLE_HEAD}>
              <th className="px-4 py-3">{tx('colTemplate')}</th>
              <th className="px-3 py-3">{tx('colCategory')}</th>
              <th className="px-3 py-3 text-right">{tx('colCampaignsUsed')}</th>
              <th className="px-3 py-3 text-right">{tx('colSubmitted')}</th>
              <th className="px-3 py-3 text-right">{tx('colDelivered')}</th>
              <th className="px-3 py-3 text-right">{tx('colRead')}</th>
              <th className="px-3 py-3 text-right">{tx('colDeliveryRate')}</th>
              <th className="px-3 py-3 text-right">{tx('colReadRate')}</th>
              <th className="px-3 py-3 text-right">{tx('colCost')}</th>
              <th className="px-3 py-3 text-right">{tx('costPerDeliveredShort', 'CPD')}</th>
              <th className="px-3 py-3">{tx('colActions')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.template_id} className={TABLE_ROW}>
                <td className={`${TABLE_CELL} font-semibold text-slate-900`}>{row.template_id}</td>
                <td className={TABLE_CELL}>{row.template_category || '—'}</td>
                <td className={TABLE_CELL_NUM}>{formatCount(row.campaigns_used)}</td>
                <td className={TABLE_CELL_NUM}>{formatCount(row.total_submitted)}</td>
                <td className={TABLE_CELL_NUM}>{formatCount(row.total_delivered)}</td>
                <td className={TABLE_CELL_NUM}>{formatCount(row.total_read)}</td>
                <td className={TABLE_CELL_NUM}>{formatPercent(row.delivery_rate_pct)}</td>
                <td className={TABLE_CELL_NUM}>{formatPercent(row.read_rate_pct)}</td>
                <td className={TABLE_CELL_NUM}>{formatCost(row.total_cost)}</td>
                <td className={TABLE_CELL_NUM}>{formatCost(row.cost_per_delivered)}</td>
                <td className={TABLE_CELL}>
                  <button
                    type="button"
                    onClick={() => handleViewCampaigns(row.template_id)}
                    className="rounded-lg px-2.5 py-1 text-[11px] font-semibold text-blue-600 transition-colors hover:bg-blue-50"
                  >
                    {tx('colCampaign', 'Campaign')}s
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </AnalyticsDataTable>
    </AnalyticsPageShell>
  );
}
