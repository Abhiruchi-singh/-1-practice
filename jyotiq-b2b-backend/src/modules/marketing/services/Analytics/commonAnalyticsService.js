/**
 * Cross-channel common analytics for WhatsApp, SMS and Email.
 * Response shape matches the unified analytics API spec (v3.0).
 */

const db = require('../../config/db');

const CHANNELS = ['whatsapp', 'sms', 'email'];
const TOP_LIMIT = 10;

// Consent-ask template (migrations-017): its log rows are excluded from
// campaign delivery metrics. Interpolated into static SQL below, so strip
// to template-name-safe characters ([a-z0-9_] per Meta's naming rules).
const CONSENT_LOG_TEMPLATE = String(process.env.CAMPAIGN_CONSENT_TEMPLATE || 'whatsapp_consent').replace(/[^A-Za-z0-9_]/g, '');

// AA Task #8 — Single Canonical Source of Truth for WhatsApp Analytics
// ─────────────────────────────────────────────────────────────────────
// Live `aks_whatsapp_logs` sticky flags are the canonical delivery source
// for all three analytics paths (Funnel, Overview/Trends/Top, Filtered).
//
// Design rules enforced here:
//  1. UPLOADED / DUPLICATE come from `aks_campaign_analytics` rollup only
//     (no per-log equivalent; rollup is the definitive audience record).
//  2. All other delivery metrics (sent, delivered, read, failed, responded,
//     submitted/dispatched_mobiles) come EXCLUSIVELY from live log flags when
//     any log rows exist for that campaign. Only when a campaign has ZERO log
//     rows (legacy/pre-logging campaign) do we fall back to the rollup value.
//     This prevents inflated rollup counts from ever overriding accurate live
//     flag counts via GREATEST().
//  3. "read implies delivered" is enforced identically in every path:
//     delivered = IFNULL(wl.delivered,0) + (IFNULL(wl.read,0) > 0 cases).
//     The canonical expression below reflects this.
//  4. All paths share the SAME junk-contact filter for submitted/dispatched.
//  5. Source 3 (filtered by audience/contact) uses wcc.status strictly as a
//     fallback for recipients that have NO matching log row (wl IS NULL).
//     When a log row exists, the live flag wins unconditionally.
//  6. WHATSAPP_LOG_TOTALS_JOIN and WHATSAPP_LOG_RECIPIENT_JOIN both exclude
//     consent-ask template rows so consent messages do not pollute delivery
//     metrics — identical filter in Funnel (getCampaignFunnelAnalytics) and
//     here.

/**
 * Per-campaign live flag aggregates from aks_whatsapp_logs.
 * Also computes `dispatched_mobiles` using the identical junk-contact filter
 * that getCampaignFunnelAnalytics (Source 1) uses, so submitted counts are
 * consistent across all three paths.
 */
const WHATSAPP_LOG_TOTALS_JOIN = `
         LEFT JOIN (
             SELECT campaign_id,
                    COUNT(*) AS log_count,
                    MAX(COALESCE(\`update\`, indate)) AS max_event_at,
                    COUNT(DISTINCT CASE
                        WHEN contact IS NOT NULL
                         AND TRIM(contact) <> ''
                         AND TRIM(contact) <> '0'
                         AND LOWER(TRIM(contact)) NOT IN ('campaign', 'null', 'undefined')
                         AND (
                             LOWER(IFNULL(status, '')) NOT IN ('submitted', 'skipped', 'pending', 'queued')
                             OR IFNULL(accepted, 0) > 0
                             OR IFNULL(sent, 0) > 0
                             OR IFNULL(delivered, 0) > 0
                             OR IFNULL(\`read\`, 0) > 0
                             OR IFNULL(failed, 0) > 0
                             OR (message_id IS NOT NULL AND TRIM(message_id) <> '')
                         )
                        THEN TRIM(contact)
                        ELSE NULL
                    END) AS dispatched_mobiles,
                    IFNULL(SUM(IFNULL(accepted, 0)), 0) AS accepted,
                    IFNULL(SUM(IFNULL(sent, 0)), 0) AS sent,
                    IFNULL(SUM(IFNULL(delivered, 0)), 0) AS delivered,
                    IFNULL(SUM(IFNULL(\`read\`, 0)), 0) AS \`read\`,
                    IFNULL(SUM(IFNULL(failed, 0)), 0) AS failed,
                    IFNULL(SUM(IFNULL(responded, 0)), 0) AS responded
               FROM aks_whatsapp_logs
              WHERE campaign_id REGEXP '^[0-9]+$'
                AND (template_name IS NULL OR template_name <> '${CONSENT_LOG_TEMPLATE}')
              GROUP BY campaign_id
         ) wl ON wl.campaign_id = c.pk_campaign_id`;

// Same live source, joined per recipient for audience/contact filtered
// queries that scan whatsapp_campaign_contacts instead of campaigns.
// Consent-template rows are excluded here too (identical filter as above).
const WHATSAPP_LOG_RECIPIENT_JOIN = `
             LEFT JOIN aks_whatsapp_logs wl
                    ON wl.campaign_id = wcc.campaign_id
                   AND wl.campaign_id REGEXP '^[0-9]+$'
                   AND wl.contact = wcc.mobile
                   AND (wl.template_name IS NULL OR wl.template_name <> '${CONSENT_LOG_TEMPLATE}')`;

// ── Campaign-level metric expressions (used in non-filtered path) ──────────
// UPLOADED/DUPLICATE: always from rollup (no per-log equivalent).
const WA_UPLOADED_EXPR = 'IFNULL(a.uploaded, 0)';

// Live-first delivery metrics: use live flags when log rows exist (wl IS NOT
// NULL), fall back to rollup only for legacy campaigns with zero log rows.
// "read implies delivered" is enforced: IF read>0 AND delivered=0 we still
// count it as delivered (identical rule as getCampaignFunnelAnalytics).
const WA_DELIVERED_EXPR = `CASE
    WHEN wl.log_count > 0 THEN IFNULL(wl.delivered, 0) + CASE WHEN IFNULL(wl.\`read\`, 0) > IFNULL(wl.delivered, 0) THEN IFNULL(wl.\`read\`, 0) - IFNULL(wl.delivered, 0) ELSE 0 END
    ELSE GREATEST(IFNULL(a.delivered, 0), IFNULL(a.\`read\`, 0))
END`;
const WA_READ_EXPR = `CASE
    WHEN wl.log_count > 0 THEN IFNULL(wl.\`read\`, 0)
    ELSE IFNULL(a.\`read\`, 0)
END`;
const WA_FAILED_EXPR = `CASE
    WHEN wl.log_count > 0 THEN IFNULL(wl.failed, 0)
    ELSE IFNULL(a.failed, 0)
END`;
// Submitted (dispatched) is always from live logs; rollup has no equivalent.
// Legacy campaigns with no log rows report 0 submitted (accurate: nothing dispatched).
const WA_SUBMITTED_EXPR = 'IFNULL(wl.dispatched_mobiles, 0)';

// ── Recipient-level metric expressions (used in filtered/audience/contact path) ──
// Each audience member (wcc row) counts once. Live log flag wins unconditionally
// when a log row exists (wl IS NOT NULL). wcc.status is used ONLY as a fallback
// for recipients with no matching log row, preventing stale status values from
// inflating metrics when real webhook data is available.
const WA_RCPT_UPLOADED_EXPR = 'COUNT(DISTINCT wcc.id)';
const WA_RCPT_DELIVERED_EXPR = `COUNT(DISTINCT CASE
    WHEN wl.contact IS NOT NULL
        THEN CASE WHEN IFNULL(wl.delivered, 0) > 0 OR IFNULL(wl.\`read\`, 0) > 0 THEN wcc.id ELSE NULL END
    ELSE CASE WHEN wcc.status IN ('DELIVERED', 'READ') THEN wcc.id ELSE NULL END
END)`;
const WA_RCPT_READ_EXPR = `COUNT(DISTINCT CASE
    WHEN wl.contact IS NOT NULL
        THEN CASE WHEN IFNULL(wl.\`read\`, 0) > 0 THEN wcc.id ELSE NULL END
    ELSE CASE WHEN wcc.status = 'READ' THEN wcc.id ELSE NULL END
END)`;
const WA_RCPT_FAILED_EXPR = `COUNT(DISTINCT CASE
    WHEN wl.contact IS NOT NULL
        THEN CASE WHEN IFNULL(wl.failed, 0) > 0 THEN wcc.id ELSE NULL END
    ELSE CASE WHEN wcc.status = 'FAILED' THEN wcc.id ELSE NULL END
END)`;

const CHANNEL_AVAILABILITY = {
    whatsapp: {
        uploaded: true,
        delivered: true,
        read: true,
        responded: false,
        clicked: false,
        failed: true,
        responseReason: 'NOT_TRACKED',
        clickReason: 'NOT_SUPPORTED'
    },
    sms: {
        uploaded: true,
        delivered: false,
        read: false,
        responded: false,
        clicked: false,
        failed: true,
        deliveryReason: 'NOT_REPORTED',
        readReason: 'NOT_REPORTED',
        responseReason: 'NOT_TRACKED',
        clickReason: 'NOT_SUPPORTED'
    },
    email: {
        uploaded: true,
        delivered: false,
        read: true,
        responded: false,
        clicked: true,
        failed: true,
        deliveryReason: 'NOT_REPORTED',
        readRateReason: 'DELIVERED_NOT_REPORTED',
        clickRateReason: 'DELIVERED_NOT_REPORTED',
        responseReason: 'NOT_TRACKED'
    }
};

function roundRate(value) {
    if (value == null || Number.isNaN(value)) return null;
    return Number(Number(value).toFixed(2));
}

function buildRate(value, numerator, denominator, basis, reason = null) {
    const rate = { value, numerator, denominator, basis };
    if (reason) rate.reason = reason;
    return rate;
}

function computeRate(numerator, denominator, basis) {
    const num = numerator != null ? Number(numerator) : null;
    const den = denominator != null ? Number(denominator) : null;
    if (den == null || den === 0) {
        return buildRate(null, num, den, basis);
    }
    return buildRate(roundRate((num / den) * 100), num, den, basis);
}

function metricValue(channelKey, metric, rawValue) {
    const availability = CHANNEL_AVAILABILITY[channelKey];
    if (!availability[metric] && metric !== 'uploaded' && metric !== 'failed') {
        return null;
    }
    if (rawValue == null) return null;
    return Number(rawValue) || 0;
}

function emptyCounts(channelKey) {
    const availability = CHANNEL_AVAILABILITY[channelKey];
    return {
        uploaded: 0,
        delivered: availability.delivered ? 0 : null,
        read: availability.read ? 0 : null,
        responded: availability.responded ? 0 : null,
        clicked: availability.clicked ? 0 : null,
        failed: availability.failed ? 0 : null
    };
}

function buildCountsFromRow(channelKey, row = {}) {
    return {
        uploaded: metricValue(channelKey, 'uploaded', row.uploaded),
        delivered: metricValue(channelKey, 'delivered', row.delivered),
        read: metricValue(channelKey, 'read', row.read),
        responded: metricValue(channelKey, 'responded', row.responded),
        clicked: metricValue(channelKey, 'clicked', row.clicked),
        failed: metricValue(channelKey, 'failed', row.failed)
    };
}

function buildRatesForChannel(channelKey, counts) {
    const cfg = CHANNEL_AVAILABILITY[channelKey];
    const rates = {};
    const uploaded = counts.uploaded;
    const delivered = counts.delivered;
    const read = counts.read;
    const clicked = counts.clicked;
    const failed = counts.failed;

    if (cfg.delivered) {
        rates.deliveryRate = computeRate(delivered, uploaded, 'of_uploaded');
    } else {
        rates.deliveryRate = buildRate(null, null, null, 'of_uploaded', cfg.deliveryReason || 'NOT_REPORTED');
    }

    if (cfg.read) {
        if (cfg.readRateReason && !cfg.delivered) {
            rates.readRate = buildRate(null, read, null, 'of_delivered', cfg.readRateReason);
        } else {
            rates.readRate = computeRate(read, delivered, 'of_delivered');
        }
    } else if (cfg.read === false) {
        rates.readRate = buildRate(null, read ?? null, null, 'of_delivered', cfg.readReason || 'NOT_REPORTED');
    }

    rates.responseRate = buildRate(null, null, null, 'of_delivered', cfg.responseReason || 'NOT_TRACKED');

    if (cfg.clicked) {
        if (cfg.clickRateReason && !cfg.delivered) {
            rates.clickRate = buildRate(null, clicked, null, 'of_delivered', cfg.clickRateReason);
        } else {
            rates.clickRate = computeRate(clicked, delivered, 'of_delivered');
        }
    } else {
        rates.clickRate = buildRate(null, null, null, 'of_delivered', cfg.clickReason || 'NOT_SUPPORTED');
    }

    if (cfg.failed) {
        if (channelKey === 'whatsapp' && failed != null && uploaded != null && failed > uploaded) {
            rates.failureRate = buildRate(null, failed, null, 'of_uploaded', 'DENOMINATOR_UNVERIFIED');
        } else {
            rates.failureRate = computeRate(failed, uploaded, 'of_uploaded');
        }
    }

    return rates;
}

function buildChannelBlock(channelKey, totalCampaigns, counts) {
    const block = {
        totalCampaigns: Number(totalCampaigns || 0),
        counts,
        rates: buildRatesForChannel(channelKey, counts)
    };
    if (block.totalCampaigns === 0 && Object.values(counts).every(v => v === 0 || v === null)) {
        block.rates = {};
    }
    return block;
}

function sumCounts(blocks) {
    const keys = ['uploaded', 'delivered', 'read', 'responded', 'clicked', 'failed'];
    const result = {};
    for (const key of keys) {
        const values = blocks.map(b => b.counts[key]).filter(v => v != null);
        result[key] = values.length ? values.reduce((a, b) => a + b, 0) : null;
    }
    return result;
}

function buildOverallRates(counts) {
    const rates = {};
    rates.deliveryRate = computeRate(counts.delivered, counts.uploaded, 'of_uploaded');
    rates.readRate = computeRate(counts.read, counts.delivered, 'of_delivered');
    rates.responseRate = buildRate(null, null, null, 'of_delivered', 'NOT_TRACKED');

    if (counts.clicked != null && counts.delivered != null && counts.delivered > 0) {
        rates.clickRate = computeRate(counts.clicked, counts.delivered, 'of_delivered');
    } else if (counts.clicked != null && (counts.delivered == null || counts.delivered === 0)) {
        rates.clickRate = buildRate(null, counts.clicked, null, 'of_delivered', 'DELIVERED_NOT_REPORTED');
    } else {
        rates.clickRate = buildRate(null, null, null, 'of_delivered', 'NOT_SUPPORTED');
    }

    rates.failureRate = computeRate(counts.failed, counts.uploaded, 'of_uploaded');
    return rates;
}

function normalizeChannelInput(channel) {
    if (!channel) return null;
    const normalized = String(channel).trim().toUpperCase();
    if (normalized === 'WHATSAPP') return 'whatsapp';
    if (normalized === 'SMS') return 'sms';
    if (normalized === 'EMAIL') return 'email';
    return null;
}

function resolveChannels(channelFilter) {
    if (channelFilter) return [channelFilter];
    return [...CHANNELS];
}

function formatDateKey(date) {
    // MySQL DATE strings carry a calendar day, not a UTC instant.
    if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(date)) return date.slice(0, 10);
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return String(date).slice(0, 10);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function enumerateDates(fromDate, toDate) {
    const dates = [];
    const start = new Date(`${String(fromDate).slice(0, 10)}T00:00:00Z`);
    const end = new Date(`${String(toDate).slice(0, 10)}T00:00:00Z`);
    for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
        dates.push(d.toISOString().slice(0, 10));
    }
    return dates;
}

function buildTrendRows(fromDate, toDate, channelFilter, trendByChannel) {
    const dates = enumerateDates(fromDate, toDate);
    const channels = resolveChannels(channelFilter);

    return dates.map(date => {
        const row = { date };
        for (const ch of channels) {
            const dayData = trendByChannel[ch]?.[date];
            const totalCampaigns = trendByChannel[ch]?._totalCampaigns ?? 0;
            if (!dayData && totalCampaigns === 0) {
                row[ch] = null;
            } else if (!dayData) {
                row[ch] = emptyCounts(ch);
            } else {
                row[ch] = buildCountsFromRow(ch, dayData);
            }
        }
        return row;
    });
}

function indexTrendRows(rows) {
    const map = {};
    for (const row of rows) {
        const key = formatDateKey(row.dt);
        map[key] = row;
    }
    return map;
}

function buildCampaignRates(channelKey, counts) {
    const rates = {};
    const allRates = buildRatesForChannel(channelKey, counts);
    if (allRates.deliveryRate?.value != null) rates.deliveryRate = allRates.deliveryRate;
    if (allRates.readRate?.value != null) rates.readRate = allRates.readRate;
    if (allRates.clickRate?.value != null) rates.clickRate = allRates.clickRate;
    if (allRates.failureRate?.value != null) rates.failureRate = allRates.failureRate;
    if (Object.keys(rates).length === 0) {
        for (const [k, v] of Object.entries(allRates)) {
            if (v.numerator != null || v.reason) rates[k] = v;
        }
    }
    return rates;
}

function buildTopCampaignRow(channelKey, row) {
    const counts = buildCountsFromRow(channelKey, row);
    const channelLabel = channelKey.toUpperCase();
    return {
        campaignId: Number(row.campaign_id),
        campaignName: row.campaign_name,
        channel: channelLabel,
        templateId: row.template_id != null ? String(row.template_id) : null,
        campaignStart: row.campaign_start,
        estimatedCost: row.estimated_cost != null ? Number(row.estimated_cost) : null,
        counts,
        rates: buildCampaignRates(channelKey, counts)
    };
}

function buildTopTemplateRow(channelKey, row) {
    const counts = buildCountsFromRow(channelKey, row);
    const delivered = counts.delivered;
    const totalCost = row.total_cost != null ? Number(row.total_cost) : null;
    let costPerDelivered = null;
    if (totalCost != null && delivered != null && delivered > 0) {
        costPerDelivered = roundRate(totalCost / delivered);
    } else if (row.cost_per_delivered != null) {
        costPerDelivered = roundRate(row.cost_per_delivered);
    }

    return {
        templateId: row.template_id != null ? String(row.template_id) : null,
        channel: channelKey.toUpperCase(),
        campaignsRun: Number(row.campaigns_run || 0),
        counts,
        rates: buildCampaignRates(channelKey, counts),
        costPerDelivered
    };
}

async function resolveUser(userid) {
    if (userid === null || userid === undefined) return null;
    const raw = String(userid).trim();
    if (!raw) return null;

    const isNumeric = /^\d+$/.test(raw) && Number.isSafeInteger(Number(raw)) && Number(raw) > 0;
    if (isNumeric) {
        const [[user]] = await db.query(
            `SELECT pk_user_id, us_code
               FROM aks_user_login
              WHERE pk_user_id = ?
              LIMIT 1`,
            [Number(raw)]
        );
        return user || null;
    } else {
        const [[user]] = await db.query(
            `SELECT pk_user_id, us_code
               FROM aks_user_login
              WHERE us_code = ?
              LIMIT 1`,
            [raw]
        );
        return user || null;
    }
}

async function getAudienceContacts(userId, audienceSegmentId) {
    const [rows] = await db.query(
        `SELECT DISTINCT
            c.pk_contact_id AS contact_id,
            c.contact_email,
            c.contact_number,
            c.country_code,
            CONCAT(IFNULL(c.country_code, ''), IFNULL(c.contact_number, '')) AS full_mobile
           FROM aks_audience_group_mapping m
           INNER JOIN aks_user_contacts c
              ON c.pk_contact_id = m.contact_id
             AND c.fk_user_id = ?
          WHERE m.group_id = ?
            AND m.fk_user_id = ?
            AND m.status = 'ACTIVE'`,
        [userId, audienceSegmentId, userId]
    );
    return rows;
}

async function getAudienceGroupMeta(userId, audienceSegmentId) {
    const [[group]] = await db.query(
        `SELECT pk_group_id, audience_group_name, total_contacts
           FROM aks_audience_group
          WHERE pk_group_id = ?
            AND fk_user_id = ?
          LIMIT 1`,
        [audienceSegmentId, userId]
    );
    return group || null;
}

function buildAudienceRecipientFilter(audienceContacts, channelKey) {
    if (!audienceContacts?.length) {
        return { clause: ' AND 1=0 ', params: [] };
    }

    if (channelKey === 'whatsapp') {
        const mobiles = [...new Set(
            audienceContacts
                .map(c => (c.full_mobile || '').replace(/\D/g, ''))
                .filter(Boolean)
        )];
        if (!mobiles.length) return { clause: ' AND 1=0 ', params: [] };
        return {
            clause: ` AND wcc.mobile IN (${mobiles.map(() => '?').join(',')}) `,
            params: mobiles
        };
    }

    if (channelKey === 'email') {
        const emails = [...new Set(
            audienceContacts.map(c => (c.contact_email || '').trim().toLowerCase()).filter(Boolean)
        )];
        if (!emails.length) return { clause: ' AND 1=0 ', params: [] };
        return {
            clause: ` AND LOWER(r.email) IN (${emails.map(() => '?').join(',')}) `,
            params: emails
        };
    }

    if (channelKey === 'sms') {
        const numbers = [...new Set(
            audienceContacts
                .map(c => (c.contact_number || '').replace(/\D/g, ''))
                .filter(Boolean)
        )];
        if (!numbers.length) return { clause: ' AND 1=0 ', params: [] };
        return {
            clause: ` AND REPLACE(r.contact_number, '+', '') IN (${numbers.map(() => '?').join(',')}) `,
            params: numbers
        };
    }

    return { clause: '', params: [] };
}

function buildContactRecipientFilter(contactId, channelKey) {
    if (!contactId) return { clause: '', params: [] };
    const ids = Array.isArray(contactId) ? contactId : [contactId];
    if (!ids.length) return { clause: ' AND 1=0 ', params: [] };
    const placeholders = ids.map(() => '?').join(',');

    if (channelKey === 'whatsapp') {
        return {
            clause: ` AND EXISTS (
                SELECT 1 FROM aks_user_contacts uc
                 WHERE uc.pk_contact_id IN (${placeholders})
                   AND wcc.mobile = CONCAT(IFNULL(uc.country_code, ''), IFNULL(uc.contact_number, ''))
            ) `,
            params: ids
        };
    }
    if (channelKey === 'email') {
        return {
            clause: ` AND EXISTS (
                SELECT 1 FROM aks_user_contacts uc
                 WHERE uc.pk_contact_id IN (${placeholders})
                   AND LOWER(r.email) = LOWER(uc.contact_email)
            ) `,
            params: ids
        };
    }
    if (channelKey === 'sms') {
        return {
            clause: ` AND EXISTS (
                SELECT 1 FROM aks_user_contacts uc
                 WHERE uc.pk_contact_id IN (${placeholders})
                   AND REPLACE(r.contact_number, '+', '') = REPLACE(uc.contact_number, '+', '')
            ) `,
            params: ids
        };
    }
    return { clause: '', params: [] };
}

function resolveTenantTimezone(tzInput) {
    if (!tzInput || typeof tzInput !== 'string') {
        return { timezone: 'Asia/Kolkata', offset: '+05:30' };
    }
    const trimmed = tzInput.trim();
    if (!trimmed) {
        return { timezone: 'Asia/Kolkata', offset: '+05:30' };
    }
    if (trimmed.toUpperCase() === 'UTC' || trimmed.toUpperCase() === 'Z') {
        return { timezone: 'UTC', offset: '+00:00' };
    }
    const offsetMatch = trimmed.match(/^([+-])(\d{1,2}):?(\d{2})?$/);
    if (offsetMatch) {
        const sign = offsetMatch[1];
        const hours = String(offsetMatch[2]).padStart(2, '0');
        const mins = offsetMatch[3] ? String(offsetMatch[3]).padStart(2, '0') : '00';
        return { timezone: trimmed, offset: `${sign}${hours}:${mins}` };
    }
    try {
        const dtf = new Intl.DateTimeFormat('en-US', { timeZone: trimmed, timeZoneName: 'longOffset' });
        const parts = dtf.formatToParts(new Date());
        const tzPart = parts.find(p => p.type === 'timeZoneName');
        if (tzPart && tzPart.value) {
            const match = tzPart.value.match(/GMT([+-]\d{2}:\d{2})/);
            if (match) return { timezone: trimmed, offset: match[1] };
            if (tzPart.value === 'GMT' || tzPart.value === 'UTC') return { timezone: trimmed, offset: '+00:00' };
        }
        return { timezone: trimmed, offset: '+05:30' };
    } catch (_) {
        return { timezone: 'Asia/Kolkata', offset: '+05:30' };
    }
}

async function fetchWhatsappSummary(userId, filters) {
    const tzOffset = filters.tzOffset || '+05:30';
    const wccEventExpr = 'COALESCE(wcc.delivered_at, wcc.read_at, wcc.sent_at, wcc.failed_at, wcc.updated_at, wcc.created_at, c.campaign_start, c.indate)';
    const rollupEventExpr = 'COALESCE(wl.max_event_at, a.created_on, c.campaign_start, c.indate)';

    const audienceFilter = filters.audienceContacts?.length
        ? buildAudienceRecipientFilter(filters.audienceContacts, 'whatsapp')
        : { clause: '', params: [] };
    const contactFilter = buildContactRecipientFilter(filters.contactId, 'whatsapp');

    if (audienceFilter.clause || contactFilter.clause) {
        const recipientParams = [userId, tzOffset, filters.fromDate, filters.toDate, ...contactFilter.params, ...audienceFilter.params];
        let recipientExtra = '';
        if (filters.campaignId) {
            recipientExtra += ' AND c.pk_campaign_id = ? ';
            recipientParams.push(filters.campaignId);
        }
        if (filters.templateId) {
            recipientExtra += ' AND c.template_id = ? ';
            recipientParams.push(filters.templateId);
        }

        const [[row]] = await db.query(
            `SELECT
                COUNT(DISTINCT c.pk_campaign_id) AS total_campaigns,
                ${WA_RCPT_UPLOADED_EXPR} AS uploaded,
                ${WA_RCPT_DELIVERED_EXPR} AS delivered,
                ${WA_RCPT_READ_EXPR} AS \`read\`,
                ${WA_RCPT_FAILED_EXPR} AS failed
             FROM whatsapp_campaign_contacts wcc
             INNER JOIN aks_user_campaign c ON c.pk_campaign_id = wcc.campaign_id
             ${WHATSAPP_LOG_RECIPIENT_JOIN}
             WHERE c.fk_user_id = ?
               AND DATE(COALESCE(CONVERT_TZ(${wccEventExpr}, @@session.time_zone, ?), ${wccEventExpr})) BETWEEN DATE(?) AND DATE(?)
               ${recipientExtra}
               ${contactFilter.clause}
               ${audienceFilter.clause}`,
            recipientParams
        );
        return row;
    }

    const params = [userId, tzOffset, filters.fromDate, filters.toDate];
    let extra = '';
    if (filters.campaignId) {
        extra += ' AND c.pk_campaign_id = ? ';
        params.push(filters.campaignId);
    }
    if (filters.templateId) {
        extra += ' AND c.template_id = ? ';
        params.push(filters.templateId);
    }

    const [[row]] = await db.query(
        `SELECT
            COUNT(DISTINCT c.pk_campaign_id) AS total_campaigns,
            IFNULL(SUM(${WA_UPLOADED_EXPR}), 0) AS uploaded,
            IFNULL(SUM(${WA_SUBMITTED_EXPR}), 0) AS submitted,
            IFNULL(SUM(${WA_DELIVERED_EXPR}), 0) AS delivered,
            IFNULL(SUM(${WA_READ_EXPR}), 0) AS \`read\`,
            IFNULL(SUM(${WA_FAILED_EXPR}), 0) AS failed
         FROM aks_user_campaign c
         LEFT JOIN (
             SELECT analytics.*
               FROM aks_campaign_analytics analytics
              INNER JOIN (
                  SELECT fk_campaign_id, MAX(pk_analytics_id) AS latest_id
                    FROM aks_campaign_analytics
                   GROUP BY fk_campaign_id
              ) latest ON latest.latest_id = analytics.pk_analytics_id
         ) a ON a.fk_campaign_id = c.pk_campaign_id
         ${WHATSAPP_LOG_TOTALS_JOIN}
         WHERE c.fk_user_id = ?
           AND DATE(COALESCE(CONVERT_TZ(${rollupEventExpr}, @@session.time_zone, ?), ${rollupEventExpr})) BETWEEN DATE(?) AND DATE(?)
           ${extra}`,
        params
    );
    return row;
}

async function fetchWhatsappTrend(userId, filters) {
    const tzOffset = filters.tzOffset || '+05:30';
    const wccEventExpr = 'COALESCE(wcc.delivered_at, wcc.read_at, wcc.sent_at, wcc.failed_at, wcc.updated_at, wcc.created_at, c.campaign_start, c.indate)';
    const rollupEventExpr = 'COALESCE(wl.max_event_at, a.created_on, c.campaign_start, c.indate)';

    const audienceFilter = filters.audienceContacts?.length
        ? buildAudienceRecipientFilter(filters.audienceContacts, 'whatsapp')
        : { clause: '', params: [] };
    const contactFilter = buildContactRecipientFilter(filters.contactId, 'whatsapp');

    if (audienceFilter.clause || contactFilter.clause) {
        const recipientParams = [
            tzOffset,
            userId,
            tzOffset,
            filters.fromDate,
            filters.toDate,
            ...contactFilter.params,
            ...audienceFilter.params
        ];
        let recipientExtra = '';
        if (filters.campaignId) { recipientExtra += ' AND c.pk_campaign_id = ? '; recipientParams.push(filters.campaignId); }
        if (filters.templateId) { recipientExtra += ' AND c.template_id = ? '; recipientParams.push(filters.templateId); }

        const [rows] = await db.query(
            `SELECT
                DATE_FORMAT(COALESCE(CONVERT_TZ(${wccEventExpr}, @@session.time_zone, ?), ${wccEventExpr}), '%Y-%m-%d') AS dt,
                ${WA_RCPT_UPLOADED_EXPR} AS uploaded,
                ${WA_RCPT_DELIVERED_EXPR} AS delivered,
                ${WA_RCPT_READ_EXPR} AS \`read\`,
                ${WA_RCPT_FAILED_EXPR} AS failed
             FROM whatsapp_campaign_contacts wcc
             INNER JOIN aks_user_campaign c ON c.pk_campaign_id = wcc.campaign_id
             ${WHATSAPP_LOG_RECIPIENT_JOIN}
             WHERE c.fk_user_id = ?
               AND DATE(COALESCE(CONVERT_TZ(${wccEventExpr}, @@session.time_zone, ?), ${wccEventExpr})) BETWEEN DATE(?) AND DATE(?)
               ${recipientExtra}
               ${contactFilter.clause}
               ${audienceFilter.clause}
             GROUP BY dt
             ORDER BY dt`,
            recipientParams
        );
        const map = indexTrendRows(rows);
        const countParams = [
            userId,
            tzOffset,
            filters.fromDate,
            filters.toDate,
            ...contactFilter.params,
            ...audienceFilter.params
        ];
        if (filters.campaignId) countParams.push(filters.campaignId);
        if (filters.templateId) countParams.push(filters.templateId);

        const [[countRow]] = await db.query(
            `SELECT COUNT(DISTINCT c.pk_campaign_id) AS cnt
               FROM whatsapp_campaign_contacts wcc
              INNER JOIN aks_user_campaign c ON c.pk_campaign_id = wcc.campaign_id
              WHERE c.fk_user_id = ?
                AND DATE(COALESCE(CONVERT_TZ(${wccEventExpr}, @@session.time_zone, ?), ${wccEventExpr})) BETWEEN DATE(?) AND DATE(?)
                ${recipientExtra}
                ${contactFilter.clause}
                ${audienceFilter.clause}`,
            countParams
        );
        map._totalCampaigns = Number(countRow?.cnt || 0);
        return map;
    }

    const params = [tzOffset, userId, tzOffset, filters.fromDate, filters.toDate];
    let extra = '';
    if (filters.campaignId) { extra += ' AND c.pk_campaign_id = ? '; params.push(filters.campaignId); }
    if (filters.templateId) { extra += ' AND c.template_id = ? '; params.push(filters.templateId); }

    const [rows] = await db.query(
        `SELECT
            DATE_FORMAT(COALESCE(CONVERT_TZ(${rollupEventExpr}, @@session.time_zone, ?), ${rollupEventExpr}), '%Y-%m-%d') AS dt,
            IFNULL(SUM(${WA_UPLOADED_EXPR}), 0) AS uploaded,
            IFNULL(SUM(${WA_DELIVERED_EXPR}), 0) AS delivered,
            IFNULL(SUM(${WA_READ_EXPR}), 0) AS \`read\`,
            IFNULL(SUM(${WA_FAILED_EXPR}), 0) AS failed
         FROM aks_user_campaign c
         LEFT JOIN (
             SELECT analytics.*
               FROM aks_campaign_analytics analytics
              INNER JOIN (
                  SELECT fk_campaign_id, MAX(pk_analytics_id) AS latest_id
                    FROM aks_campaign_analytics
                   GROUP BY fk_campaign_id
              ) latest ON latest.latest_id = analytics.pk_analytics_id
         ) a ON a.fk_campaign_id = c.pk_campaign_id
         ${WHATSAPP_LOG_TOTALS_JOIN}
         WHERE c.fk_user_id = ?
           AND DATE(COALESCE(CONVERT_TZ(${rollupEventExpr}, @@session.time_zone, ?), ${rollupEventExpr})) BETWEEN DATE(?) AND DATE(?)
           ${extra}
         GROUP BY dt
         ORDER BY dt`,
        params
    );
    const map = indexTrendRows(rows);
    const countParams = [userId, tzOffset, filters.fromDate, filters.toDate];
    if (filters.campaignId) countParams.push(filters.campaignId);
    if (filters.templateId) countParams.push(filters.templateId);

    const [[countRow]] = await db.query(
        `SELECT COUNT(DISTINCT c.pk_campaign_id) AS cnt FROM aks_user_campaign c
         LEFT JOIN (
             SELECT analytics.*
               FROM aks_campaign_analytics analytics
              INNER JOIN (
                  SELECT fk_campaign_id, MAX(pk_analytics_id) AS latest_id
                    FROM aks_campaign_analytics
                   GROUP BY fk_campaign_id
              ) latest ON latest.latest_id = analytics.pk_analytics_id
         ) a ON a.fk_campaign_id = c.pk_campaign_id
         ${WHATSAPP_LOG_TOTALS_JOIN}
          WHERE c.fk_user_id = ?
            AND DATE(COALESCE(CONVERT_TZ(${rollupEventExpr}, @@session.time_zone, ?), ${rollupEventExpr})) BETWEEN DATE(?) AND DATE(?)
            ${extra}`,
        countParams
    );
    map._totalCampaigns = Number(countRow?.cnt || 0);
    return map;
}

async function fetchWhatsappTopCampaigns(userId, filters) {
    const tzOffset = filters.tzOffset || '+05:30';
    const rollupEventExpr = 'COALESCE(wl.max_event_at, a.created_on, c.campaign_start, c.indate)';
    const params = [userId, tzOffset, filters.fromDate, filters.toDate];
    let extra = '';
    if (filters.templateId) { extra += ' AND c.template_id = ? '; params.push(filters.templateId); }
    if (filters.campaignId) return [];

    const [rows] = await db.query(
        `SELECT
            c.pk_campaign_id AS campaign_id,
            c.campaign_name,
            c.template_id,
            c.campaign_start,
            c.estimated_cost,
            ${WA_UPLOADED_EXPR} AS uploaded,
            ${WA_DELIVERED_EXPR} AS delivered,
            ${WA_READ_EXPR} AS \`read\`,
            ${WA_FAILED_EXPR} AS failed
         FROM aks_user_campaign c
         LEFT JOIN (
             SELECT analytics.*
               FROM aks_campaign_analytics analytics
              INNER JOIN (
                  SELECT fk_campaign_id, MAX(pk_analytics_id) AS latest_id
                    FROM aks_campaign_analytics
                   GROUP BY fk_campaign_id
              ) latest ON latest.latest_id = analytics.pk_analytics_id
         ) a ON a.fk_campaign_id = c.pk_campaign_id
         ${WHATSAPP_LOG_TOTALS_JOIN}
         WHERE c.fk_user_id = ?
           AND DATE(COALESCE(CONVERT_TZ(${rollupEventExpr}, @@session.time_zone, ?), ${rollupEventExpr})) BETWEEN DATE(?) AND DATE(?)
           ${extra}
         ORDER BY ${WA_UPLOADED_EXPR} DESC
         LIMIT ${TOP_LIMIT}`,
        params
    );
    return rows.map(r => buildTopCampaignRow('whatsapp', r));
}

async function fetchWhatsappTopTemplates(userId, filters) {
    const tzOffset = filters.tzOffset || '+05:30';
    const rollupEventExpr = 'COALESCE(wl.max_event_at, a.created_on, c.campaign_start, c.indate)';
    const params = [userId, tzOffset, filters.fromDate, filters.toDate];
    let extra = '';
    if (filters.templateId) { extra += ' AND c.template_id = ? '; params.push(filters.templateId); }

    const [rows] = await db.query(
        `SELECT
            c.template_id,
            COUNT(DISTINCT c.pk_campaign_id) AS campaigns_run,
            IFNULL(SUM(${WA_UPLOADED_EXPR}), 0) AS uploaded,
            IFNULL(SUM(${WA_DELIVERED_EXPR}), 0) AS delivered,
            IFNULL(SUM(${WA_READ_EXPR}), 0) AS \`read\`,
            IFNULL(SUM(${WA_FAILED_EXPR}), 0) AS failed,
            IFNULL(SUM(c.estimated_cost), 0) AS total_cost
         FROM aks_user_campaign c
         LEFT JOIN (
             SELECT analytics.*
               FROM aks_campaign_analytics analytics
              INNER JOIN (
                  SELECT fk_campaign_id, MAX(pk_analytics_id) AS latest_id
                    FROM aks_campaign_analytics
                   GROUP BY fk_campaign_id
              ) latest ON latest.latest_id = analytics.pk_analytics_id
         ) a ON a.fk_campaign_id = c.pk_campaign_id
         ${WHATSAPP_LOG_TOTALS_JOIN}
         WHERE c.fk_user_id = ?
           AND c.template_id IS NOT NULL
           AND DATE(COALESCE(CONVERT_TZ(${rollupEventExpr}, @@session.time_zone, ?), ${rollupEventExpr})) BETWEEN DATE(?) AND DATE(?)
           ${extra}
         GROUP BY c.template_id
         ORDER BY uploaded DESC
         LIMIT ${TOP_LIMIT}`,
        params
    );
    return rows.map(r => buildTopTemplateRow('whatsapp', r));
}

async function fetchWhatsappCampaignDetail(campaignId, userId) {
    const [[row]] = await db.query(
        `SELECT
            c.pk_campaign_id AS campaign_id,
            c.campaign_name,
            c.template_id,
            c.template_category,
            c.campaign_start,
            c.estimated_cost,
            ${WA_UPLOADED_EXPR} AS audience_size
         FROM aks_user_campaign c
         LEFT JOIN (
             SELECT analytics.*
               FROM aks_campaign_analytics analytics
              INNER JOIN (
                  SELECT fk_campaign_id, MAX(pk_analytics_id) AS latest_id
                    FROM aks_campaign_analytics
                   GROUP BY fk_campaign_id
              ) latest ON latest.latest_id = analytics.pk_analytics_id
         ) a ON a.fk_campaign_id = c.pk_campaign_id
         ${WHATSAPP_LOG_TOTALS_JOIN}
         WHERE c.pk_campaign_id = ?
           AND c.fk_user_id = ?
         LIMIT 1`,
        [campaignId, userId]
    );
    if (!row) return null;
    return {
        campaignId: Number(row.campaign_id),
        campaignName: row.campaign_name,
        channel: 'WHATSAPP',
        templateId: row.template_id,
        templateCategory: (row.template_category || 'MARKETING').toUpperCase(),
        campaignStart: row.campaign_start,
        estimatedCost: row.estimated_cost != null ? Number(row.estimated_cost) : null,
        audienceSize: Number(row.audience_size || 0)
    };
}

async function fetchWhatsappTemplateDetail(templateId, userId, fromDate, toDate) {
    const [[row]] = await db.query(
        `SELECT
            c.template_id,
            c.template_category,
            COUNT(DISTINCT c.pk_campaign_id) AS campaigns_run,
            IFNULL(SUM(c.estimated_cost), 0) AS total_cost,
            IFNULL(SUM(${WA_DELIVERED_EXPR}), 0) AS delivered,
            IFNULL(SUM(c.estimated_cost), 0) AS cost_sum
         FROM aks_user_campaign c
         LEFT JOIN (
             SELECT analytics.*
               FROM aks_campaign_analytics analytics
              INNER JOIN (
                  SELECT fk_campaign_id, MAX(pk_analytics_id) AS latest_id
                    FROM aks_campaign_analytics
                   GROUP BY fk_campaign_id
              ) latest ON latest.latest_id = analytics.pk_analytics_id
         ) a ON a.fk_campaign_id = c.pk_campaign_id
         ${WHATSAPP_LOG_TOTALS_JOIN}
         WHERE c.fk_user_id = ?
           AND c.template_id = ?
           AND DATE(COALESCE(c.campaign_start, c.indate)) BETWEEN DATE(?) AND DATE(?)
         GROUP BY c.template_id, c.template_category
         LIMIT 1`,
        [userId, templateId, fromDate, toDate]
    );
    if (!row) return null;
    const delivered = Number(row.delivered || 0);
    const totalCost = Number(row.total_cost || 0);
    return {
        templateId: row.template_id,
        templateCategory: (row.template_category || 'MARKETING').toUpperCase(),
        channel: 'WHATSAPP',
        campaignsRun: Number(row.campaigns_run || 0),
        costPerDelivered: delivered > 0 ? roundRate(totalCost / delivered) : null,
        totalCost: totalCost || null
    };
}

async function fetchSmsSummary(userId, filters) {
    const params = [userId, filters.fromDate, filters.toDate];
    let extra = '';
    if (filters.campaignId) { extra += ' AND sc.id = ? '; params.push(filters.campaignId); }
    if (filters.templateId) {
        extra += ` AND EXISTS (
            SELECT 1 FROM sms_template st
             WHERE st.id = sc.template_id
               AND (st.template_name = ? OR st.dlt_template_id = ?)
        ) `;
        params.push(filters.templateId, filters.templateId);
    }

    const audienceFilter = filters.audienceContacts?.length
        ? buildAudienceRecipientFilter(filters.audienceContacts, 'sms')
        : { clause: '', params: [] };
    const contactFilter = buildContactRecipientFilter(filters.contactId, 'sms');

    if (audienceFilter.clause || contactFilter.clause) {
        const recipientParams = [userId, filters.fromDate, filters.toDate, ...contactFilter.params, ...audienceFilter.params];
        let recipientExtra = '';
        if (filters.campaignId) { recipientExtra += ' AND sc.id = ? '; recipientParams.push(filters.campaignId); }
        if (filters.templateId) {
            recipientExtra += ` AND EXISTS (
                SELECT 1 FROM sms_template st
                 WHERE st.id = sc.template_id
                   AND (st.template_name = ? OR st.dlt_template_id = ?)
            ) `;
            recipientParams.push(filters.templateId, filters.templateId);
        }

        const [[row]] = await db.query(
            `SELECT
                COUNT(DISTINCT sc.id) AS total_campaigns,
                COUNT(*) AS uploaded,
                SUM(CASE WHEN r.status = 'failed' THEN 1 ELSE 0 END) AS failed
             FROM sms_campaign_recipient r
             INNER JOIN sms_campaign sc ON sc.id = r.campaign_id
             WHERE sc.userid = ?
               AND DATE(sc.created_at) BETWEEN DATE(?) AND DATE(?)
               ${recipientExtra}
               ${contactFilter.clause}
               ${audienceFilter.clause}`,
            recipientParams
        );
        return row;
    }

    const [[row]] = await db.query(
        `SELECT
            COUNT(*) AS total_campaigns,
            IFNULL(SUM(total_recipients), 0) AS uploaded,
            IFNULL(SUM(failed_count), 0) AS failed
         FROM sms_campaign sc
         WHERE sc.userid = ?
           AND DATE(sc.created_at) BETWEEN DATE(?) AND DATE(?)
           ${extra}`,
        params
    );
    return row;
}

async function fetchSmsTrend(userId, filters) {
    const params = [userId, filters.fromDate, filters.toDate];
    let extra = '';
    if (filters.campaignId) { extra += ' AND sc.id = ? '; params.push(filters.campaignId); }
    if (filters.templateId) {
        extra += ` AND EXISTS (
            SELECT 1 FROM sms_template st WHERE st.id = sc.template_id
             AND (st.template_name = ? OR st.dlt_template_id = ?)
        ) `;
        params.push(filters.templateId, filters.templateId);
    }

    const [rows] = await db.query(
        `SELECT
            DATE(sc.created_at) AS dt,
            IFNULL(SUM(sc.total_recipients), 0) AS uploaded,
            IFNULL(SUM(sc.failed_count), 0) AS failed
         FROM sms_campaign sc
         WHERE sc.userid = ?
           AND DATE(sc.created_at) BETWEEN DATE(?) AND DATE(?)
           ${extra}
         GROUP BY DATE(sc.created_at)
         ORDER BY dt`,
        params
    );
    const map = indexTrendRows(rows);
    const [[countRow]] = await db.query(
        `SELECT COUNT(*) AS cnt FROM sms_campaign sc
          WHERE sc.userid = ?
            AND DATE(sc.created_at) BETWEEN DATE(?) AND DATE(?)
            ${extra}`,
        params
    );
    map._totalCampaigns = Number(countRow?.cnt || 0);
    return map;
}

async function fetchSmsTopCampaigns(userId, filters) {
    if (filters.campaignId) return [];
    const params = [userId, filters.fromDate, filters.toDate];
    let extra = '';
    if (filters.templateId) {
        extra += ` AND EXISTS (
            SELECT 1 FROM sms_template st WHERE st.id = sc.template_id
             AND (st.template_name = ? OR st.dlt_template_id = ?)
        ) `;
        params.push(filters.templateId, filters.templateId);
    }

    const [rows] = await db.query(
        `SELECT
            sc.id AS campaign_id,
            sc.campaign_name,
            st.template_name AS template_id,
            sc.created_at AS campaign_start,
            NULL AS estimated_cost,
            sc.total_recipients AS uploaded,
            sc.failed_count AS failed
         FROM sms_campaign sc
         LEFT JOIN sms_template st ON st.id = sc.template_id
         WHERE sc.userid = ?
           AND DATE(sc.created_at) BETWEEN DATE(?) AND DATE(?)
           ${extra}
         ORDER BY sc.total_recipients DESC
         LIMIT ${TOP_LIMIT}`,
        params
    );
    return rows.map(r => buildTopCampaignRow('sms', r));
}

async function fetchSmsTopTemplates(userId, filters) {
    const params = [userId, filters.fromDate, filters.toDate];
    let extra = '';
    if (filters.templateId) {
        extra += ' AND (st.template_name = ? OR st.dlt_template_id = ?) ';
        params.push(filters.templateId, filters.templateId);
    }

    const [rows] = await db.query(
        `SELECT
            COALESCE(st.template_name, st.dlt_template_id) AS template_id,
            COUNT(DISTINCT sc.id) AS campaigns_run,
            IFNULL(SUM(sc.total_recipients), 0) AS uploaded,
            IFNULL(SUM(sc.failed_count), 0) AS failed
         FROM sms_campaign sc
         INNER JOIN sms_template st ON st.id = sc.template_id
         WHERE sc.userid = ?
           AND DATE(sc.created_at) BETWEEN DATE(?) AND DATE(?)
           ${extra}
         GROUP BY COALESCE(st.template_name, st.dlt_template_id)
         ORDER BY uploaded DESC
         LIMIT ${TOP_LIMIT}`,
        params
    );
    return rows.map(r => buildTopTemplateRow('sms', r));
}

async function emailHasTrackingColumns() {
    try {
        const [rows] = await db.query(
            `SELECT COUNT(*) AS cnt
               FROM information_schema.COLUMNS
              WHERE TABLE_SCHEMA = DATABASE()
                AND TABLE_NAME = 'email_campaigns'
                AND COLUMN_NAME = 'opened_count'`
        );
        return Number(rows[0]?.cnt || 0) > 0;
    } catch (_) {
        return false;
    }
}

async function fetchEmailSummary(userId, filters, hasTracking) {
    const readExpr = hasTracking ? 'IFNULL(SUM(ec.opened_count), 0)' : '0';
    const clickExpr = hasTracking ? 'IFNULL(SUM(ec.clicked_count), 0)' : '0';

    const params = [userId, filters.fromDate, filters.toDate];
    let extra = '';
    if (filters.campaignId) { extra += ' AND ec.id = ? '; params.push(filters.campaignId); }
    if (filters.templateId) {
        extra += ` AND EXISTS (
            SELECT 1 FROM email_templates et
             WHERE et.id = ec.template_id
               AND et.template_name = ?
        ) `;
        params.push(filters.templateId);
    }

    const audienceFilter = filters.audienceContacts?.length
        ? buildAudienceRecipientFilter(filters.audienceContacts, 'email')
        : { clause: '', params: [] };
    const contactFilter = buildContactRecipientFilter(filters.contactId, 'email');

    if (audienceFilter.clause || contactFilter.clause) {
        const recipientParams = [userId, filters.fromDate, filters.toDate, ...contactFilter.params, ...audienceFilter.params];
        let recipientExtra = '';
        if (filters.campaignId) { recipientExtra += ' AND ec.id = ? '; recipientParams.push(filters.campaignId); }
        if (filters.templateId) {
            recipientExtra += ` AND EXISTS (
                SELECT 1 FROM email_templates et
                 WHERE et.id = ec.template_id AND et.template_name = ?
            ) `;
            recipientParams.push(filters.templateId);
        }

        const openExpr = hasTracking
            ? 'SUM(CASE WHEN r.opened_at IS NOT NULL THEN 1 ELSE 0 END)'
            : '0';
        const clickRecipientExpr = hasTracking
            ? 'SUM(CASE WHEN r.clicked_at IS NOT NULL THEN 1 ELSE 0 END)'
            : '0';

        const [[row]] = await db.query(
            `SELECT
                COUNT(DISTINCT ec.id) AS total_campaigns,
                COUNT(*) AS uploaded,
                ${openExpr} AS \`read\`,
                ${clickRecipientExpr} AS clicked,
                SUM(CASE WHEN r.status = 'failed' THEN 1 ELSE 0 END) AS failed
             FROM email_campaign_recipients r
             INNER JOIN email_campaigns ec ON ec.id = r.campaign_id
             WHERE ec.userid = ?
               AND DATE(ec.created_at) BETWEEN DATE(?) AND DATE(?)
               ${recipientExtra}
               ${contactFilter.clause}
               ${audienceFilter.clause}`,
            recipientParams
        );
        return row;
    }

    const [[row]] = await db.query(
        `SELECT
            COUNT(*) AS total_campaigns,
            IFNULL(SUM(ec.total_recipients), 0) AS uploaded,
            ${readExpr} AS \`read\`,
            ${clickExpr} AS clicked,
            IFNULL(SUM(ec.failed_count), 0) AS failed
         FROM email_campaigns ec
         WHERE ec.userid = ?
           AND DATE(ec.created_at) BETWEEN DATE(?) AND DATE(?)
           ${extra}`,
        params
    );
    return row;
}

async function fetchEmailTrend(userId, filters, hasTracking) {
    const readExpr = hasTracking ? 'IFNULL(SUM(ec.opened_count), 0)' : '0';
    const clickExpr = hasTracking ? 'IFNULL(SUM(ec.clicked_count), 0)' : '0';

    const params = [userId, filters.fromDate, filters.toDate];
    let extra = '';
    if (filters.campaignId) { extra += ' AND ec.id = ? '; params.push(filters.campaignId); }
    if (filters.templateId) {
        extra += ` AND EXISTS (
            SELECT 1 FROM email_templates et
             WHERE et.id = ec.template_id AND et.template_name = ?
        ) `;
        params.push(filters.templateId);
    }

    const [rows] = await db.query(
        `SELECT
            DATE(ec.created_at) AS dt,
            IFNULL(SUM(ec.total_recipients), 0) AS uploaded,
            ${readExpr} AS \`read\`,
            ${clickExpr} AS clicked,
            IFNULL(SUM(ec.failed_count), 0) AS failed
         FROM email_campaigns ec
         WHERE ec.userid = ?
           AND DATE(ec.created_at) BETWEEN DATE(?) AND DATE(?)
           ${extra}
         GROUP BY DATE(ec.created_at)
         ORDER BY dt`,
        params
    );
    const map = indexTrendRows(rows);
    const [[countRow]] = await db.query(
        `SELECT COUNT(*) AS cnt FROM email_campaigns ec
          WHERE ec.userid = ?
            AND DATE(ec.created_at) BETWEEN DATE(?) AND DATE(?)
            ${extra}`,
        params
    );
    map._totalCampaigns = Number(countRow?.cnt || 0);
    return map;
}

async function fetchEmailTopCampaigns(userId, filters, hasTracking) {
    if (filters.campaignId) return [];
    const readExpr = hasTracking ? 'ec.opened_count' : '0';
    const clickExpr = hasTracking ? 'ec.clicked_count' : '0';

    const params = [userId, filters.fromDate, filters.toDate];
    let extra = '';
    if (filters.templateId) {
        extra += ` AND EXISTS (
            SELECT 1 FROM email_templates et
             WHERE et.id = ec.template_id AND et.template_name = ?
        ) `;
        params.push(filters.templateId);
    }

    const [rows] = await db.query(
        `SELECT
            ec.id AS campaign_id,
            ec.campaign_name,
            et.template_name AS template_id,
            ec.created_at AS campaign_start,
            NULL AS estimated_cost,
            ec.total_recipients AS uploaded,
            ${readExpr} AS \`read\`,
            ${clickExpr} AS clicked,
            ec.failed_count AS failed
         FROM email_campaigns ec
         LEFT JOIN email_templates et ON et.id = ec.template_id
         WHERE ec.userid = ?
           AND DATE(ec.created_at) BETWEEN DATE(?) AND DATE(?)
           ${extra}
         ORDER BY ec.total_recipients DESC
         LIMIT ${TOP_LIMIT}`,
        params
    );
    return rows.map(r => buildTopCampaignRow('email', r));
}

async function fetchEmailTopTemplates(userId, filters, hasTracking) {
    const readExpr = hasTracking ? 'IFNULL(SUM(ec.opened_count), 0)' : '0';
    const clickExpr = hasTracking ? 'IFNULL(SUM(ec.clicked_count), 0)' : '0';

    const params = [userId, filters.fromDate, filters.toDate];
    let extra = '';
    if (filters.templateId) {
        extra += ' AND et.template_name = ? ';
        params.push(filters.templateId);
    }

    const [rows] = await db.query(
        `SELECT
            et.template_name AS template_id,
            COUNT(DISTINCT ec.id) AS campaigns_run,
            IFNULL(SUM(ec.total_recipients), 0) AS uploaded,
            ${readExpr} AS \`read\`,
            ${clickExpr} AS clicked,
            IFNULL(SUM(ec.failed_count), 0) AS failed
         FROM email_campaigns ec
         INNER JOIN email_templates et ON et.id = ec.template_id
         WHERE ec.userid = ?
           AND DATE(ec.created_at) BETWEEN DATE(?) AND DATE(?)
           ${extra}
         GROUP BY et.template_name
         ORDER BY uploaded DESC
         LIMIT ${TOP_LIMIT}`,
        params
    );
    return rows.map(r => buildTopTemplateRow('email', r));
}

async function fetchEmailCampaignDetail(campaignId, userId) {
    const [[row]] = await db.query(
        `SELECT
            ec.id AS campaign_id,
            ec.campaign_name,
            et.template_name AS template_id,
            ec.created_at AS campaign_start,
            ec.total_recipients AS audience_size
         FROM email_campaigns ec
         LEFT JOIN email_templates et ON et.id = ec.template_id
         WHERE ec.id = ?
           AND ec.userid = ?
         LIMIT 1`,
        [campaignId, userId]
    );
    if (!row) return null;
    return {
        campaignId: Number(row.campaign_id),
        campaignName: row.campaign_name,
        channel: 'EMAIL',
        templateId: row.template_id,
        templateCategory: 'MARKETING',
        campaignStart: row.campaign_start,
        estimatedCost: null,
        audienceSize: Number(row.audience_size || 0)
    };
}

async function fetchEmailTemplateDetail(templateId, userId, fromDate, toDate) {
    const [[row]] = await db.query(
        `SELECT
            et.template_name AS template_id,
            COUNT(DISTINCT ec.id) AS campaigns_run
         FROM email_campaigns ec
         INNER JOIN email_templates et ON et.id = ec.template_id
         WHERE ec.userid = ?
           AND et.template_name = ?
           AND DATE(ec.created_at) BETWEEN DATE(?) AND DATE(?)
         GROUP BY et.template_name
         LIMIT 1`,
        [userId, templateId, fromDate, toDate]
    );
    if (!row) return null;
    return {
        templateId: row.template_id,
        templateCategory: 'MARKETING',
        channel: 'EMAIL',
        campaignsRun: Number(row.campaigns_run || 0),
        costPerDelivered: null,
        totalCost: null
    };
}

/** Aggregate the selected contact once per campaign; derive every report section from those rows. */
async function fetchContactChannel(channel, userId, filters, hasEmailTracking) {
    const sources = {
        whatsapp: {
            from: `whatsapp_campaign_contacts wcc INNER JOIN aks_user_campaign c ON c.pk_campaign_id = wcc.campaign_id ${WHATSAPP_LOG_RECIPIENT_JOIN}`,
            id: 'c.pk_campaign_id', owner: 'c.fk_user_id', name: 'c.campaign_name', template: 'c.template_id',
            date: 'COALESCE(c.campaign_start, c.indate)', uploaded: WA_RCPT_UPLOADED_EXPR,
            delivered: WA_RCPT_DELIVERED_EXPR, read: WA_RCPT_READ_EXPR,
            clicked: 'NULL', failed: WA_RCPT_FAILED_EXPR
        },
        sms: {
            from: 'sms_campaign_recipient r INNER JOIN sms_campaign c ON c.id = r.campaign_id LEFT JOIN sms_template st ON st.id = c.template_id',
            id: 'c.id', owner: 'c.userid', name: 'c.campaign_name', template: 'COALESCE(st.template_name, st.dlt_template_id)',
            date: 'c.created_at', uploaded: 'COUNT(*)', delivered: 'NULL', read: 'NULL', clicked: 'NULL', failed: "SUM(r.status = 'failed')"
        },
        email: {
            from: 'email_campaign_recipients r INNER JOIN email_campaigns c ON c.id = r.campaign_id LEFT JOIN email_templates et ON et.id = c.template_id',
            id: 'c.id', owner: 'c.userid', name: 'c.campaign_name', template: 'et.template_name', date: 'c.created_at', uploaded: 'COUNT(*)',
            delivered: 'NULL', read: hasEmailTracking ? 'SUM(r.opened_at IS NOT NULL)' : 'NULL',
            clicked: hasEmailTracking ? 'SUM(r.clicked_at IS NOT NULL)' : 'NULL', failed: "SUM(r.status = 'failed')"
        }
    };
    const source = sources[channel];
    const contactIds = filters.contactIds || [filters.contactId];
    const contact = buildContactRecipientFilter(contactIds, channel);
    const audience = filters.audienceContacts !== null
        ? buildAudienceRecipientFilter(filters.audienceContacts, channel) : { clause: '', params: [] };
    const params = [userId, filters.fromDate, filters.toDate, ...contact.params, ...audience.params];
    let extra = '';
    if (filters.campaignId) { extra += ` AND ${source.id} = ?`; params.push(filters.campaignId); }
    if (filters.templateId) { extra += ` AND ${source.template} = ?`; params.push(filters.templateId); }
    // Also bind the contact's owner: a contact from another account never selects recipient data.
    const [rows] = await db.query(
        `SELECT ${source.id} AS campaign_id, ${source.name} AS campaign_name, ${source.template} AS template_id,
                ${source.date} AS campaign_start, DATE(${source.date}) AS dt, NULL AS estimated_cost,
                ${source.uploaded} AS uploaded, ${source.delivered} AS delivered, ${source.read} AS \`read\`,
                ${source.clicked} AS clicked, ${source.failed} AS failed
           FROM ${source.from}
          WHERE ${source.owner} = ? AND DATE(${source.date}) BETWEEN DATE(?) AND DATE(?)
            ${contact.clause} ${audience.clause} ${extra}
            AND EXISTS (SELECT 1 FROM aks_user_contacts owned WHERE owned.pk_contact_id IN (${contactIds.length ? contactIds.map(() => '?').join(',') : 'NULL'}) AND owned.fk_user_id = ?)
          GROUP BY ${source.id}, ${source.name}, ${source.template}, ${source.date}
          ORDER BY uploaded DESC, campaign_id`, [...params, ...contactIds, userId]
    );
    const campaigns = rows.map(row => buildTopCampaignRow(channel, row));
    const counts = rows.length ? sumCounts(campaigns) : emptyCounts(channel);
    const days = new Map();
    const templates = new Map();
    for (const row of rows) {
        const day = formatDateKey(row.dt);
        if (!days.has(day)) days.set(day, []);
        days.get(day).push({ counts: buildCountsFromRow(channel, row) });
        if (row.template_id) {
            if (!templates.has(row.template_id)) templates.set(row.template_id, []);
            templates.get(row.template_id).push({ counts: buildCountsFromRow(channel, row) });
        }
    }
    const trend = { _totalCampaigns: rows.length };
    for (const [day, values] of days) trend[day] = { dt: day, ...sumCounts(values) };
    return {
        totalCampaigns: rows.length, counts, trend, campaigns,
        templates: Array.from(templates, ([templateId, values]) => {
            const totals = sumCounts(values);
            return { templateId, channel: channel.toUpperCase(), campaignsRun: values.length,
                counts: totals, rates: buildCampaignRates(channel, totals), costPerDelivered: null };
        })
    };
}

async function detectCampaignChannel(campaignId, userId, selectedChannel = null) {
    // Campaign IDs overlap between channel tables. An explicit channel must win.
    const tables = {
        whatsapp: ['aks_user_campaign', 'pk_campaign_id', 'fk_user_id'],
        email: ['email_campaigns', 'id', 'userid'],
        sms: ['sms_campaign', 'id', 'userid']
    };
    if (selectedChannel) {
        const [table, id, owner] = tables[selectedChannel];
        const [[row]] = await db.query(`SELECT ${id} FROM ${table} WHERE ${id} = ? AND ${owner} = ? LIMIT 1`, [campaignId, userId]);
        return row ? selectedChannel : null;
    }
    const [[wa]] = await db.query(
        'SELECT pk_campaign_id FROM aks_user_campaign WHERE pk_campaign_id = ? AND fk_user_id = ? LIMIT 1',
        [campaignId, userId]
    );
    if (wa) return 'whatsapp';

    const [[email]] = await db.query(
        'SELECT id FROM email_campaigns WHERE id = ? AND userid = ? LIMIT 1',
        [campaignId, userId]
    );
    if (email) return 'email';

    const [[sms]] = await db.query(
        'SELECT id FROM sms_campaign WHERE id = ? AND userid = ? LIMIT 1',
        [campaignId, userId]
    );
    if (sms) return 'sms';

    return null;
}

async function detectTemplateChannel(templateId, userId) {
    const [[wa]] = await db.query(
        `SELECT template_id FROM aks_user_campaign
          WHERE fk_user_id = ? AND template_id = ? LIMIT 1`,
        [userId, templateId]
    );
    if (wa) return 'whatsapp';

    const [[email]] = await db.query(
        `SELECT id FROM email_templates WHERE userid = ? AND template_name = ? LIMIT 1`,
        [userId, templateId]
    );
    if (email) return 'email';

    const [[sms]] = await db.query(
        `SELECT id FROM sms_template
          WHERE userid = ? AND (template_name = ? OR dlt_template_id = ?) LIMIT 1`,
        [userId, templateId, templateId]
    );
    if (sms) return 'sms';

    return null;
}

const CommonAnalyticsService = {
    resolveUser,
    resolveTenantTimezone,
    async getCommonAnalytics(body) {
        const {
            userid,
            fromDate,
            toDate,
            channel,
            campaignId,
            templateId,
            audienceSegmentId,
            contactId,
            contactIds,
            groupId,
            granularity = 'DAY'
        } = body;

        const user = await resolveUser(userid);
        if (!user) return null;

        const userId = Number(user.pk_user_id);
        const channelFilter = normalizeChannelInput(channel);
        const audienceId = audienceSegmentId || groupId || null;

        const tzResolved = resolveTenantTimezone(body.timezone || body.timeZone || body.timezoneOffset);

        let resolvedCampaignChannel = null;
        if (campaignId) {
            resolvedCampaignChannel = await detectCampaignChannel(Number(campaignId), userId, channelFilter);
            if (!resolvedCampaignChannel) {
                return { notFound: true, reason: 'Campaign not found' };
            }
        }

        let resolvedTemplateChannel = null;
        if (templateId && !channelFilter) {
            resolvedTemplateChannel = await detectTemplateChannel(templateId, userId);
        }

        const effectiveChannel = channelFilter || resolvedCampaignChannel || resolvedTemplateChannel;

        let audienceContacts = null;
        let audienceMeta = null;
        if (audienceId) {
            audienceContacts = await getAudienceContacts(userId, audienceId);
            audienceMeta = await getAudienceGroupMeta(userId, audienceId);
        }

        const filters = {
            fromDate,
            toDate,
            campaignId: campaignId ? Number(campaignId) : null,
            templateId: templateId || null,
            contactId: contactId ? Number(contactId) : null,
            contactIds: Array.isArray(contactIds) ? contactIds : null,
            audienceContacts,
            timezone: tzResolved.timezone,
            tzOffset: tzResolved.offset
        };

        const hasEmailTracking = await emailHasTrackingColumns();
        const channelsToFetch = resolveChannels(effectiveChannel);

        const channelBlocks = {};
        const trendByChannel = {};
        let topCampaigns = [];
        let topTemplates = [];

        if (contactId || Array.isArray(contactIds)) {
            // Every section uses the same recipient subset, including trends and top tables.
            // Campaign-level counters must not leak into a one-contact report.
            for (const ch of channelsToFetch) {
                const scoped = await fetchContactChannel(ch, userId, filters, hasEmailTracking);
                channelBlocks[ch] = buildChannelBlock(ch, scoped.totalCampaigns, scoped.counts);
                trendByChannel[ch] = scoped.trend;
                if (!filters.campaignId) {
                    topCampaigns = topCampaigns.concat(scoped.campaigns);
                    topTemplates = topTemplates.concat(scoped.templates);
                }
            }
        } else {
        if (channelsToFetch.includes('whatsapp')) {
            const summary = await fetchWhatsappSummary(userId, filters);
            const counts = buildCountsFromRow('whatsapp', summary);
            channelBlocks.whatsapp = buildChannelBlock('whatsapp', summary?.total_campaigns, counts);
            trendByChannel.whatsapp = await fetchWhatsappTrend(userId, filters);
            if (!filters.campaignId) {
                topCampaigns = topCampaigns.concat(await fetchWhatsappTopCampaigns(userId, filters));
                topTemplates = topTemplates.concat(await fetchWhatsappTopTemplates(userId, filters));
            }
        }

        if (channelsToFetch.includes('sms')) {
            const summary = await fetchSmsSummary(userId, filters);
            const counts = buildCountsFromRow('sms', summary);
            channelBlocks.sms = buildChannelBlock('sms', summary?.total_campaigns, counts);
            trendByChannel.sms = await fetchSmsTrend(userId, filters);
            if (!filters.campaignId) {
                topCampaigns = topCampaigns.concat(await fetchSmsTopCampaigns(userId, filters));
                topTemplates = topTemplates.concat(await fetchSmsTopTemplates(userId, filters));
            }
        }

        if (channelsToFetch.includes('email')) {
            const summary = await fetchEmailSummary(userId, filters, hasEmailTracking);
            const counts = buildCountsFromRow('email', summary);
            channelBlocks.email = buildChannelBlock('email', summary?.total_campaigns, counts);
            trendByChannel.email = await fetchEmailTrend(userId, filters, hasEmailTracking);
            if (!filters.campaignId) {
                topCampaigns = topCampaigns.concat(await fetchEmailTopCampaigns(userId, filters, hasEmailTracking));
                topTemplates = topTemplates.concat(await fetchEmailTopTemplates(userId, filters, hasEmailTracking));
            }
        }
        }

        const channelBlockList = Object.values(channelBlocks);
        const overallCounts = sumCounts(channelBlockList);
        const overallTotalCampaigns = channelBlockList.reduce((sum, b) => sum + b.totalCampaigns, 0);

        const data = {
            asOf: new Date().toISOString(),
            timezone: tzResolved.timezone,
            period: { fromDate, toDate, granularity },
            overall: {
                totalCampaigns: overallTotalCampaigns,
                counts: overallCounts,
                rates: buildOverallRates(overallCounts)
            },
            channels: channelBlocks,
            trend: buildTrendRows(fromDate, toDate, effectiveChannel, trendByChannel)
        };

        if (filters.campaignId) {
            data.topCampaigns = null;
            data.topTemplates = null;
            const ch = resolvedCampaignChannel || effectiveChannel;
            if (ch === 'whatsapp') {
                data.campaignDetail = await fetchWhatsappCampaignDetail(filters.campaignId, userId);
            } else if (ch === 'email') {
                data.campaignDetail = await fetchEmailCampaignDetail(filters.campaignId, userId);
            } else if (ch === 'sms') {
                const [[row]] = await db.query(
                    `SELECT sc.id AS campaign_id, sc.campaign_name, st.template_name AS template_id,
                            sc.created_at AS campaign_start, sc.total_recipients AS audience_size
                       FROM sms_campaign sc
                       LEFT JOIN sms_template st ON st.id = sc.template_id
                      WHERE sc.id = ? AND sc.userid = ? LIMIT 1`,
                    [filters.campaignId, userId]
                );
                if (row) {
                    data.campaignDetail = {
                        campaignId: Number(row.campaign_id),
                        campaignName: row.campaign_name,
                        channel: 'SMS',
                        templateId: row.template_id,
                        templateCategory: 'MARKETING',
                        campaignStart: row.campaign_start,
                        estimatedCost: null,
                        audienceSize: Number(row.audience_size || 0)
                    };
                }
            }
        } else {
            topCampaigns.sort((a, b) => (b.counts.uploaded || 0) - (a.counts.uploaded || 0));
            topTemplates.sort((a, b) => (b.counts.uploaded || 0) - (a.counts.uploaded || 0));
            data.topCampaigns = topCampaigns.slice(0, TOP_LIMIT);
            data.topTemplates = topTemplates.slice(0, TOP_LIMIT);

            if (filters.templateId) {
                data.topTemplates = null;
                const ch = resolvedTemplateChannel || effectiveChannel;
                if (ch === 'whatsapp') {
                    data.templateDetail = await fetchWhatsappTemplateDetail(
                        filters.templateId, userId, fromDate, toDate
                    );
                } else if (ch === 'email') {
                    data.templateDetail = await fetchEmailTemplateDetail(
                        filters.templateId, userId, fromDate, toDate
                    );
                } else if (ch === 'sms') {
                    data.templateDetail = {
                        templateId: filters.templateId, templateCategory: 'MARKETING', channel: 'SMS',
                        campaignsRun: channelBlocks.sms?.totalCampaigns || 0, costPerDelivered: null
                    };
                }
            }
        }

        if (audienceId && audienceMeta) {
            data.audienceDetail = {
                audienceSegmentId: String(audienceMeta.pk_group_id),
                audienceName: audienceMeta.audience_group_name,
                audienceSize: Number(audienceMeta.total_contacts || 0)
            };
        }

        if (filters.contactId && data.campaignDetail) {
            data.campaignDetail.audienceSize = overallCounts.uploaded;
            data.campaignDetail.estimatedCost = null;
        }
        if (filters.contactId && data.templateDetail) {
            data.templateDetail.costPerDelivered = null;
            data.templateDetail.campaignsRun = overallTotalCampaigns;
        }

        return data;
    }
};

module.exports = CommonAnalyticsService;
