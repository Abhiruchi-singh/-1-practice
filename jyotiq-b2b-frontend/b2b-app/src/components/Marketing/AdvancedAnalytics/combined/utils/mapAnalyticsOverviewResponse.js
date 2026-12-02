import { parseAnalyticsNumber } from '../../utils/analyticsNormalize.js';

/**
 * Normalizes the getAnalyticsOverview API response into a flat per-channel
 * shape the combined dashboard can render directly.
 *
 * Response shape (per channel):
 *   { counts, calculated, percentages, campaign, availability }
 *
 * Mapped shape (per channel):
 *   { channel, totalCampaigns, audienceSize, sent, delivered, read,
 *     responded, failed, pending, clicked, availability,
 *     deliveryRate, readRate, responseRate, failureRate,
 *     notDelivered, notRead, notResponded }
 *
 * Notes:
 *  - "audienceSize" uses counts.uploaded (the total contacts targeted).
 *  - "sent" uses counts.sent (messages actually dispatched).
 *  - "pending" uses calculated.notSent.
 *  - "availability" is passed through so the UI can grey out metrics the
 *    backend reports as unavailable for a given channel (e.g. SMS has no
 *    delivered/read).
 *  - Rate fields (deliveryRate, readRate, etc.) are computed from real
 *    counts so the detailed view never shows fabricated percentages.
 */

const num = (v) => parseAnalyticsNumber(v);

const pct = (part, whole) => {
  if (!whole || whole <= 0) return 0;
  return Math.round((part / whole) * 1000) / 10; // one decimal place
};

function mapChannel(channelKey, channelData) {
  if (!channelData || typeof channelData !== 'object') return null;

  const counts = channelData.counts || {};
  const calc = channelData.calculated || {};
  const campaign = channelData.campaign || {};
  const availability = channelData.availability || {};

  const audienceSize = num(counts.uploaded);
  const sent = num(counts.sent);
  const delivered = num(counts.delivered);
  const read = num(counts.read);
  const responded = num(counts.responded);
  const failed = num(counts.failed);
  const clicked = num(counts.clicked);

  return {
    channelKey,
    channel: campaign.channel || channelKey,
    totalCampaigns: num(campaign.totalCampaigns),
    audienceSize,
    sent,
    delivered,
    read,
    responded,
    failed,
    pending: num(calc.notSent),
    clicked,
    notDelivered: num(calc.notDelivered),
    notRead: num(calc.notRead),
    notResponded: num(calc.notResponded),
    // Real rates computed from actual counts
    deliveryRate: pct(delivered, audienceSize),
    readRate: pct(read, delivered),
    responseRate: pct(responded, delivered),
    failureRate: pct(failed, audienceSize),
    clickRate: pct(clicked, delivered),
    availability,
  };
}

/**
 * Maps the full getAnalyticsOverview response into an array of channel cards
 * (whatsapp, sms, email), skipping channels that are entirely absent.
 */
export function mapAnalyticsOverview(data) {
  if (!data || typeof data !== 'object') return [];

  const channels = data.channels || {};
  const order = ['whatsapp', 'sms', 'email'];
  const result = [];

  order.forEach((key) => {
    if (channels[key]) {
      const mapped = mapChannel(key, channels[key]);
      if (mapped) result.push(mapped);
    }
  });

  return result;
}
