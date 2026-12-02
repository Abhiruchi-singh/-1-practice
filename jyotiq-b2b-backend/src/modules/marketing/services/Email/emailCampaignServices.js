/**
 * EmailCampaignServices
 * Handles campaign creation, recipient management, execution (instant + scheduled),
 * and open/click tracking for SMTP-sent campaign emails.
 */

const crypto = require('crypto');
const db = require('../../config/db');
const EmailServices = require('./emailServices');
const env = require('../../../../config/env');

// Open/click tracking links point back at this API, so this must be its public URL (API_URL).
const TRACKING_BASE_URL = (
    process.env.APPLICATION_BASE_URL ||
    process.env.BASE_URL ||
    env.apiUrl
).replace(/\/$/, '');

function normalizeRow(row) {
    if (!row) return null;
    return Object.fromEntries(Object.entries(row).map(([k, v]) => [k.toLowerCase(), v]));
}

function normalizeRows(rows) {
    return Array.isArray(rows) ? rows.map(normalizeRow) : [];
}

function percentage(value, total) {
    return total > 0 ? Number(((value / total) * 100).toFixed(2)) : 0;
}

function createTrackingToken() {
    return crypto.randomBytes(24).toString('hex');
}

/**
 * Wrap a bare HTML fragment in a complete document so mail clients render it
 * consistently instead of applying their own fallback styling.
 */
function ensureHtmlDocument(html) {
    const body = html || '';
    if (/<html[\s>]/i.test(body)) return body;

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
</head>
<body style="margin:0;padding:0;">
${body}
</body>
</html>`;
}

/**
 * Rewrite http(s) links through click tracker and add the open pixel.
 *
 * The pixel goes directly after <body> rather than at the end: Gmail collapses
 * trailing hidden markup into a "show trimmed content" stub, which hid part of
 * the campaign body.
 */
function injectTracking(html, trackingToken) {
    const openUrl = `${TRACKING_BASE_URL}/api/marketing/email/track/open/${trackingToken}.gif`;
    const clickBase = `${TRACKING_BASE_URL}/api/marketing/email/track/click/${trackingToken}`;

    const document = ensureHtmlDocument(html);

    const withTrackedLinks = document.replace(
        /(<a\b[^>]*\bhref\s*=\s*)(["'])(https?:\/\/[^"']+)\2/gi,
        (match, prefix, quote, url) => {
            // Don't double-wrap already-tracked links
            if (url.includes('/api/marketing/email/track/')) return match;
            const tracked = `${clickBase}?u=${encodeURIComponent(url)}`;
            return `${prefix}${quote}${tracked}${quote}`;
        }
    );

    const pixel = `<img src="${openUrl}" width="1" height="1" alt="" border="0" style="width:1px;height:1px;border:0;margin:0;padding:0;line-height:1px;" />`;

    if (/<body[^>]*>/i.test(withTrackedLinks)) {
        return withTrackedLinks.replace(/(<body[^>]*>)/i, `$1${pixel}`);
    }
    return `${pixel}${withTrackedLinks}`;
}

/**
 * Plain-text alternative for the multipart body. Mail clients that prefer text
 * (and spam filters) treat HTML-only mail as lower quality.
 */
function htmlToPlainText(html) {
    return (html || '')
        .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(p|div|tr|h[1-6]|li)>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

function isSafeRedirectUrl(url) {
    try {
        const parsed = new URL(url);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch (_) {
        return false;
    }
}

// 1x1 transparent GIF
const TRANSPARENT_GIF = Buffer.from(
    'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
    'base64'
);

// Scheduler state — guards processDueCampaigns against overlapping ticks
let dueCampaignSweepRunning = false;
let dueCampaignTimer = null;

const EmailCampaignServices = {

    // ── Campaign CRUD ──────────────────────────────────────────────────────────

    async createCampaign(userid, campaignName, templateId, scheduleType, scheduledAt, variables) {
        const [rows] = await db.query(
            'CALL sp_email_campaign_create(?, ?, ?, ?, ?, ?)',
            [userid, campaignName, templateId, scheduleType, scheduledAt || null, JSON.stringify(variables || {})]
        );
        return normalizeRow((rows[0] || [])[0]);
    },

    async addRecipient(campaignId, userid, email, name, variables) {
        const [rows] = await db.query(
            'CALL sp_email_campaign_add_recipients(?, ?, ?, ?, ?)',
            [campaignId, userid, email, name || null, JSON.stringify(variables || {})]
        );
        return normalizeRow((rows[0] || [])[0]);
    },

    async addRecipientsBulk(campaignId, userid, recipients = []) {
        // No unique constraint exists on (campaign_id, email) in
        // email_campaign_recipients — dedupe here or the same address gets
        // mailed multiple times per campaign.
        const seen = new Set();
        const results = [];
        for (const r of recipients) {
            const key = (r.email || '').trim().toLowerCase();
            if (!key || seen.has(key)) continue;
            seen.add(key);
            const result = await EmailCampaignServices.addRecipient(
                campaignId, userid, r.email, r.name || null, r.variables || {}
            );
            results.push(result);
        }
        return results;
    },

    async getCampaign(campaignId, userid) {
        const [rows] = await db.query('CALL sp_email_campaign_get(?, ?)', [campaignId, userid]);
        return normalizeRow((rows[0] || [])[0]);
    },

    async listCampaigns(userid, limit = 20, offset = 0) {
        const [rows] = await db.query('CALL sp_email_campaign_list(?, ?, ?)', [userid, limit, offset]);
        return normalizeRows(rows[0]);
    },

    async getCampaignRecipients(campaignId, userid, limit = 100, offset = 0) {
        const [rows] = await db.query(
            'CALL sp_email_campaign_recipients_get(?, ?, ?, ?)',
            [campaignId, userid, limit, offset]
        );
        return normalizeRows(rows[0]);
    },

    /**
     * Campaign funnel analytics from email recipient statuses.
     *
     * SMTP success means the receiving SMTP server accepted the message, so
     * accepted and sent use the same count. Inbox delivery and replies are not
     * available. Open/click values use historical tracking columns; with
     * tracking disabled, new sends naturally remain zero.
     */
    async getCampaignAnalytics(campaignId, userid) {
        const campaign = await EmailCampaignServices.getCampaign(campaignId, userid);
        if (!campaign) return null;

        let row;
        try {
            const [result] = await db.query(
                `SELECT
                    COUNT(*) AS submitted,
                    SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
                    SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) AS sent,
                    SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failed,
                    SUM(CASE WHEN opened_at IS NOT NULL THEN 1 ELSE 0 END) AS opened,
                    SUM(CASE WHEN clicked_at IS NOT NULL THEN 1 ELSE 0 END) AS clicked
                 FROM email_campaign_recipients
                 WHERE campaign_id = ?
                   AND userid = ?`,
                [campaign.id, campaign.userid]
            );
            row = result[0];
        } catch (error) {
            // opened_at / clicked_at exist only after migration 012
            const [result] = await db.query(
                `SELECT
                    COUNT(*) AS submitted,
                    SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
                    SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) AS sent,
                    SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failed,
                    0 AS opened,
                    0 AS clicked
                 FROM email_campaign_recipients
                 WHERE campaign_id = ?
                   AND userid = ?`,
                [campaign.id, campaign.userid]
            );
            row = result[0];
        }

        const submitted = Number(row?.submitted || 0);
        const pending = Number(row?.pending || 0);
        const sent = Number(row?.sent || 0);
        const failed = Number(row?.failed || 0);
        const read = Number(row?.opened || 0);
        const clicked = Number(row?.clicked || 0);
        const accepted = sent;

        return {
            campaign: {
                campaignId: Number(campaign.id),
                userId: Number(campaign.userid),
                campaignName: campaign.campaign_name,
                channel: 'Email',
                status: campaign.status
            },
            counts: {
                uploaded: submitted,
                duplicate: 0,
                submitted,
                pending,
                accepted,
                sent,
                delivered: 0,
                read,
                failed,
                responded: 0,
                clicked
            },
            calculated: {
                notAccepted: Math.max(submitted - accepted, 0),
                notSent: Math.max(accepted - sent, 0),
                notDelivered: 0,
                notRead: Math.max(sent - read, 0),
                notResponded: 0,
                notClicked: Math.max(sent - clicked, 0)
            },
            percentages: {
                acceptedOfSubmitted: percentage(accepted, submitted),
                sentOfSubmitted: percentage(sent, submitted),
                deliveredOfSubmitted: 0,
                readOfSubmitted: percentage(read, submitted),
                failedOfSubmitted: percentage(failed, submitted),
                respondedOfSubmitted: 0,
                deliveredOfSent: 0,
                readOfDelivered: 0,
                respondedOfRead: 0,
                readOfSent: percentage(read, sent),
                clickedOfSubmitted: percentage(clicked, submitted),
                clickedOfSent: percentage(clicked, sent)
            },
            availability: {
                accepted: true,
                sent: true,
                delivered: false,
                read: true,
                failed: true,
                responded: false,
                clicked: true
            }
        };
    },

    async cancelCampaign(campaignId, userid) {
        const [rows] = await db.query('CALL sp_email_campaign_cancel(?, ?)', [campaignId, userid]);
        return normalizeRow((rows[0] || [])[0]);
    },

    async deleteCampaign(campaignId, userid) {
        const [rows] = await db.query('CALL sp_email_campaign_delete(?, ?)', [campaignId, userid]);
        return normalizeRow((rows[0] || [])[0]);
    },

    async updateStatus(campaignId, userid, status) {
        const [rows] = await db.query(
            'CALL sp_email_campaign_update_status(?, ?, ?)',
            [campaignId, userid, status]
        );
        return normalizeRow((rows[0] || [])[0]);
    },

    async updateRecipientStatus(recipientId, campaignId, status, errorMessage) {
        await db.query(
            'CALL sp_email_campaign_recipient_update(?, ?, ?, ?)',
            [recipientId, campaignId, status, errorMessage || null]
        );
    },

    async markRecipientSent(recipientId, campaignId, trackingToken, messageId) {
        await db.query(
            'CALL sp_email_campaign_recipient_mark_sent(?, ?, ?, ?, ?, ?)',
            [recipientId, campaignId, trackingToken, messageId || null, null, 'sent']
        );
    },

    async markRecipientFailed(recipientId, campaignId, errorMessage) {
        await db.query(
            'CALL sp_email_campaign_recipient_mark_sent(?, ?, ?, ?, ?, ?)',
            [recipientId, campaignId, null, null, errorMessage || null, 'failed']
        );
    },

    // ── Tracking ───────────────────────────────────────────────────────────────

    async recordOpen(trackingToken) {
        if (!trackingToken) return null;
        const [rows] = await db.query('CALL sp_email_track_open(?)', [trackingToken]);
        return normalizeRow((rows[0] || [])[0]);
    },

    async recordClick(trackingToken) {
        if (!trackingToken) return null;
        const [rows] = await db.query('CALL sp_email_track_click(?)', [trackingToken]);
        return normalizeRow((rows[0] || [])[0]);
    },

    getTransparentGif() {
        return TRANSPARENT_GIF;
    },

    isSafeRedirectUrl,

    // ── Campaign Execution ─────────────────────────────────────────────────────

    /**
     * Execute a campaign — sends emails to all pending recipients.
     * Each recipient gets a unique tracking token: an open-tracking pixel and
     * click-tracking link rewrites are injected, and the token is stored on the
     * recipient row so track hits map back to that recipient.
     */
    async executeCampaign(campaignId, userid) {
        const campaign = await EmailCampaignServices.getCampaign(campaignId, userid);
        if (!campaign) {
            return { success: false, error: 'Campaign not found' };
        }
        // Hard invariant: a finished/cancelled campaign must never send again —
        // protects against stale 'queued' rows, broken SPs, or accidental callers.
        if (['completed', 'cancelled', 'failed'].includes(campaign.status)) {
            return { success: false, error: `Campaign is already ${campaign.status}` };
        }

        await EmailCampaignServices.updateStatus(campaignId, userid, 'running');

        const smtpConfig = await EmailServices.getSmtpConfig(userid);
        if (!smtpConfig) {
            await EmailCampaignServices.updateStatus(campaignId, userid, 'failed');
            return { success: false, error: 'SMTP configuration not found' };
        }

        const template = await EmailServices.getTemplate(campaign.template_id, userid);
        if (!template) {
            await EmailCampaignServices.updateStatus(campaignId, userid, 'failed');
            return { success: false, error: 'Template not found' };
        }

        const batchSize = 50;
        let offset = 0;
        let totalSent = 0;
        let totalFailed = 0;

        const nodemailer = require('nodemailer');
        const transporter = nodemailer.createTransport({
            host: smtpConfig.smtp_host,
            port: smtpConfig.smtp_port,
            secure: Boolean(smtpConfig.use_ssl),
            auth: { user: smtpConfig.smtp_user, pass: smtpConfig.smtp_password },
            tls: { rejectUnauthorized: false },
        });

        const fromLabel = smtpConfig.smtp_from_name
            ? `"${smtpConfig.smtp_from_name}" <${smtpConfig.smtp_from_email}>`
            : smtpConfig.smtp_from_email;

        const campaignVars = parseVariables(campaign.variables);
        let aborted = false;

        while (true) {
            // Re-check status between batches — a user cancel (or any external
            // status change) must actually stop the remaining sends.
            const fresh = await EmailCampaignServices.getCampaign(campaignId, userid);
            if (!fresh || fresh.status !== 'running') {
                aborted = true;
                break;
            }

            const recipients = await EmailCampaignServices.getCampaignRecipients(
                campaignId, userid, batchSize, offset
            );
            if (!recipients || recipients.length === 0) break;

            for (const recipient of recipients) {
                if (recipient.status !== 'pending') continue;

                const recipientVars = parseVariables(recipient.variables);
                const mergedVars = { ...campaignVars, ...recipientVars };

                const renderedSubject = interpolate(template.subject, mergedVars);
                const renderedBody = interpolate(template.body_html, mergedVars);
                const trackingToken = createTrackingToken();
                const htmlBody = injectTracking(renderedBody, trackingToken);

                const toLabel = recipient.name
                    ? `"${recipient.name}" <${recipient.email}>`
                    : recipient.email;

                try {
                    const info = await transporter.sendMail({
                        from: fromLabel,
                        to: toLabel,
                        subject: renderedSubject,
                        html: htmlBody,
                        text: htmlToPlainText(renderedBody),
                    });

                    await EmailCampaignServices.markRecipientSent(
                        recipient.id,
                        campaignId,
                        trackingToken,
                        info?.messageId || null
                    );
                    totalSent++;
                } catch (err) {
                    await EmailCampaignServices.markRecipientFailed(
                        recipient.id,
                        campaignId,
                        err.message
                    );
                    totalFailed++;
                }
            }

            offset += batchSize;
            if (recipients.length < batchSize) break;
        }

        // Only mark completed if we weren't interrupted — never overwrite a
        // cancelled/failed status that arrived mid-run.
        if (!aborted) {
            await EmailCampaignServices.updateStatus(campaignId, userid, 'completed');
        }

        return { success: true, aborted, totalSent, totalFailed };
    },

    /**
     * Pick up all due scheduled campaigns. Driven by startScheduler(); also safe
     * to invoke manually — a re-entrancy guard plus the atomic queued→running
     * claim below prevent overlapping ticks and double execution.
     */
    async processDueCampaigns() {
        if (dueCampaignSweepRunning) {
            console.log('[Campaign] Due-campaign sweep already running — skipping tick');
            return;
        }
        dueCampaignSweepRunning = true;

        try {
            const [rows] = await db.query('CALL sp_email_campaign_get_due()');
            const dueCampaigns = normalizeRows(rows[0]);

            // Surface campaigns stuck in 'running' (crash/restart mid-send) —
            // get_due never returns them, so they'd otherwise be lost silently.
            // Warn only: never auto-flip, a legit huge campaign must not be
            // interrupted by a false positive.
            const [stuck] = await db.query(
                `SELECT id, userid, started_at FROM email_campaigns
                 WHERE status = 'running' AND started_at < NOW() - INTERVAL 60 MINUTE`
            );
            if (stuck && stuck.length) {
                console.warn(
                    '[Campaign] Campaigns stuck in "running" >60min — manual re-queue needed: ' +
                    stuck.map(c => c.id).join(', ')
                );
            }

            for (const campaign of dueCampaigns) {
                try {
                    // Atomic claim: whoever flips queued→running owns the run.
                    const [claim] = await db.query(
                        `UPDATE email_campaigns
                         SET status = 'running',
                             started_at = COALESCE(started_at, NOW()),
                             updated_at = NOW()
                         WHERE id = ? AND userid = ? AND status = 'queued'`,
                        [campaign.id, campaign.userid]
                    );
                    if (claim.affectedRows === 0) continue;

                    // email_campaigns.userid is the pk id; downstream SPs resolve
                    // p_userid against aks_user_login.us_code, so map pk → us_code.
                    const [urows] = await db.query(
                        'SELECT us_code FROM aks_user_login WHERE pk_user_id = ? LIMIT 1',
                        [campaign.userid]
                    );
                    const usCode = urows[0] && urows[0].us_code;
                    if (!usCode) throw new Error(`us_code not found for pk_user_id=${campaign.userid}`);

                    console.log(`[Campaign] Processing scheduled campaign id=${campaign.id} userid=${usCode}`);
                    const result = await EmailCampaignServices.executeCampaign(campaign.id, usCode);
                    if (!result || !result.success) {
                        throw new Error(`execution failed: ${(result && result.error) || 'unknown error'}`);
                    }
                } catch (err) {
                    console.error(`[Campaign] Scheduled campaign id=${campaign.id} failed:`, err.message);
                    try {
                        await db.query(
                            `UPDATE email_campaigns
                             SET status = 'failed', completed_at = NOW(), updated_at = NOW()
                             WHERE id = ? AND userid = ? AND status = 'running'`,
                            [campaign.id, campaign.userid]
                        );
                    } catch (failErr) {
                        console.error(`[Campaign] Could not mark campaign id=${campaign.id} failed:`, failErr.message);
                    }
                }
            }
        } finally {
            dueCampaignSweepRunning = false;
        }
    },

    /**
     * Start the in-process scheduler: one immediate catch-up sweep (covers
     * downtime), then a poll every `intervalMs` (default 60s, override via
     * EMAIL_CAMPAIGN_POLL_MS). Idempotent — repeated calls return the same timer.
     */
    startScheduler(intervalMs) {
        if (dueCampaignTimer) return dueCampaignTimer;

        // Clamp to >=5s so a bad EMAIL_CAMPAIGN_POLL_MS can't hammer the DB.
        const interval = Math.max(
            5000,
            Number(intervalMs) ||
            Number(process.env.EMAIL_CAMPAIGN_POLL_MS) ||
            60000
        );

        EmailCampaignServices.processDueCampaigns()
            .catch(err => console.error('[Campaign] Initial due-campaign sweep failed:', err.message));

        dueCampaignTimer = setInterval(() => {
            EmailCampaignServices.processDueCampaigns()
                .catch(err => console.error('[Campaign] Due-campaign sweep failed:', err.message));
        }, interval);
        if (typeof dueCampaignTimer.unref === 'function') dueCampaignTimer.unref();

        console.log(`[Campaign] Email campaign scheduler started (poll every ${interval}ms)`);
        return dueCampaignTimer;
    },

    stopScheduler() {
        if (dueCampaignTimer) {
            clearInterval(dueCampaignTimer);
            dueCampaignTimer = null;
        }
    },
};

function parseVariables(raw) {
    if (!raw) return {};
    if (typeof raw !== 'string') return raw;
    try { return JSON.parse(raw); } catch (_) { return {}; }
}

function interpolate(template, variables = {}) {
    if (!template) return '';
    return template.replace(/\{\{(\s*[\w.]+\s*)\}\}/g, (match, key) => {
        const trimmed = key.trim();
        return Object.prototype.hasOwnProperty.call(variables, trimmed) ? variables[trimmed] : match;
    });
}

module.exports = EmailCampaignServices;
