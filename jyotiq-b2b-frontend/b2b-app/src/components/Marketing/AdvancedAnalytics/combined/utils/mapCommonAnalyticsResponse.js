const CHANNEL_LABELS = {
  whatsapp: 'WhatsApp',
  sms: 'SMS',
  email: 'Email',
};

const numberOrNull = (value) => {
  if (value == null || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const validRate = (rate) => {
  const value = numberOrNull(rate?.value);
  return value != null && value >= 0 && value <= 100 ? value : null;
};

function mapSummary(overall, channels) {
  if (!overall) return null;
  const counts = overall.counts || {};
  const rates = overall.rates || {};
  const hasPartialDelivery = Object.values(channels || {}).some((channel) => {
    const channelCounts = channel?.counts || {};
    return (numberOrNull(channelCounts.uploaded) ?? 0) > 0 && numberOrNull(channelCounts.delivered) == null;
  });
  return {
    total_campaigns: numberOrNull(overall.totalCampaigns) ?? 0,
    total_submitted: numberOrNull(counts.uploaded),
    total_delivered: numberOrNull(counts.delivered),
    total_read: numberOrNull(counts.read),
    total_responded: numberOrNull(counts.responded),
    total_clicked: numberOrNull(counts.clicked),
    total_failed: numberOrNull(counts.failed),
    delivery_rate_pct: hasPartialDelivery ? null : validRate(rates.deliveryRate),
    read_rate_pct: hasPartialDelivery ? null : validRate(rates.readRate),
    response_rate_pct: validRate(rates.responseRate),
    click_rate_pct: hasPartialDelivery ? null : validRate(rates.clickRate),
    failure_rate_pct: validRate(rates.failureRate),
    rate_reasons: {
      delivery: rates.deliveryRate?.reason || null,
      read: rates.readRate?.reason || null,
      response: rates.responseRate?.reason || null,
      click: rates.clickRate?.reason || null,
      failure: rates.failureRate?.reason || (numberOrNull(rates.failureRate?.value) > 100 ? 'DENOMINATOR_UNVERIFIED' : null),
    },
  };
}

function aggregateTrendPoint(point) {
  const channelRows = Object.entries(point || {})
    .filter(([key, value]) => key !== 'date' && value && typeof value === 'object')
    .map(([, value]) => value);
  const sum = (key) => channelRows.reduce((total, row) => total + (numberOrNull(row[key]) ?? 0), 0);
  const has = (key) => channelRows.some((row) => numberOrNull(row[key]) != null);
  const uploaded = sum('uploaded');
  const delivered = sum('delivered');
  const read = sum('read');
  const responded = sum('responded');
  const clicked = sum('clicked');
  const failed = sum('failed');

  return {
    campaign_date: point.date,
    campaigns_run: 0,
    submitted: uploaded,
    delivered: has('delivered') ? delivered : null,
    read: has('read') ? read : null,
    responded: has('responded') ? responded : null,
    clicked: has('clicked') ? clicked : null,
    failed,
    delivery_rate_pct: uploaded > 0 && delivered != null && delivered <= uploaded && Number.isFinite((delivered / uploaded) * 100) ? (delivered / uploaded) * 100 : null,
    read_rate_pct: delivered > 0 && read != null && read <= delivered && Number.isFinite((read / delivered) * 100) ? (read / delivered) * 100 : null,
  };
}

function mapCampaign(row) {
  const counts = row?.counts || {};
  const rates = row?.rates || {};
  return {
    campaign_id: row?.campaignId,
    campaign_name: row?.campaignName,
    campaign_start: row?.campaignStart,
    channel: row?.channel,
    template_id: row?.templateId,
    submitted: numberOrNull(counts.uploaded),
    delivered: numberOrNull(counts.delivered),
    read: numberOrNull(counts.read),
    responded: numberOrNull(counts.responded),
    clicked: numberOrNull(counts.clicked),
    failed: numberOrNull(counts.failed),
    delivery_rate_pct: validRate(rates.deliveryRate),
    read_rate_pct: validRate(rates.readRate),
    response_rate_pct: validRate(rates.responseRate),
    click_rate_pct: validRate(rates.clickRate),
    failure_rate_pct: validRate(rates.failureRate),
    estimated_cost: numberOrNull(row?.estimatedCost),
  };
}

function mapTemplate(row) {
  const counts = row?.counts || {};
  const rates = row?.rates || {};
  return {
    template_id: row?.templateId,
    channel: row?.channel,
    campaigns_run: numberOrNull(row?.campaignsRun) ?? 0,
    total_submitted: numberOrNull(counts.uploaded),
    total_delivered: numberOrNull(counts.delivered),
    total_read: numberOrNull(counts.read),
    total_responded: numberOrNull(counts.responded),
    total_clicked: numberOrNull(counts.clicked),
    total_failed: numberOrNull(counts.failed),
    delivery_rate_pct: validRate(rates.deliveryRate),
    read_rate_pct: validRate(rates.readRate),
    response_rate_pct: validRate(rates.responseRate),
    click_rate_pct: validRate(rates.clickRate),
    failure_rate_pct: validRate(rates.failureRate),
    cost_per_delivered: numberOrNull(row?.costPerDelivered),
  };
}

function mapFunnelRow(row) {
  const counts = row?.counts || {};
  return {
    campaign_id: row?.campaignId,
    campaign_name: row?.campaignName,
    stage_uploaded: numberOrNull(counts.uploaded) ?? 0,
    stage_delivered: numberOrNull(counts.delivered) ?? 0,
    stage_read: numberOrNull(counts.read),
    stage_responded: numberOrNull(counts.responded),
    stage_clicked: numberOrNull(counts.clicked),
    stage_failed: numberOrNull(counts.failed),
  };
}

function mapChannels(channels) {
  return Object.entries(channels || {}).map(([channelKey, channel]) => {
    const counts = channel.counts || {};
    const rates = channel.rates || {};
    const uploaded = numberOrNull(counts.uploaded) ?? 0;
    const delivered = numberOrNull(counts.delivered);
    const read = numberOrNull(counts.read);
    const responded = numberOrNull(counts.responded);
    const clicked = numberOrNull(counts.clicked);
    const failed = numberOrNull(counts.failed);
    return {
      channelKey,
      channel: CHANNEL_LABELS[channelKey] || channelKey,
      totalCampaigns: numberOrNull(channel.totalCampaigns) ?? 0,
      audienceSize: uploaded,
      delivered,
      read,
      responded,
      clicked,
      failed,
      deliveryRate: validRate(rates.deliveryRate),
      readRate: validRate(rates.readRate),
      responseRate: validRate(rates.responseRate),
      clickRate: validRate(rates.clickRate),
      failureRate: validRate(rates.failureRate),
      rateReasons: {
        delivery: rates.deliveryRate?.reason || null,
        read: rates.readRate?.reason || null,
        response: rates.responseRate?.reason || null,
        click: rates.clickRate?.reason || null,
        failure: rates.failureRate?.reason || (numberOrNull(rates.failureRate?.value) > 100 ? 'DENOMINATOR_UNVERIFIED' : null),
      },
      availability: {
        delivered: delivered != null,
        read: read != null,
        responded: responded != null,
        clicked: clicked != null,
        failed: failed != null,
      },
    };
  });
}

export function mapCommonAnalyticsResponse(data) {
  const campaignRows = Array.isArray(data?.topCampaigns) ? data.topCampaigns : [];
  const templateRows = Array.isArray(data?.topTemplates) ? data.topTemplates : [];
  return {
    asOf: data?.asOf || data?.as_of || data?.lastUpdated || data?.generatedAt || null,
    timezone: data?.timezone || null,
    summary: mapSummary(data?.overall, data?.channels),
    dailyTrend: Array.isArray(data?.trend) ? data.trend.map(aggregateTrendPoint) : [],
    campaignList: campaignRows.map(mapCampaign),
    templatePerf: templateRows.map(mapTemplate),
    funnel: data?.overall ? [mapFunnelRow({ counts: data.overall.counts })] : [],
    channels: mapChannels(data?.channels),
    campaignDetail: data?.campaignDetail || null,
    templateDetail: data?.templateDetail || null,
    audienceDetail: data?.audienceDetail || null,
    period: data?.period || null,
  };
}
