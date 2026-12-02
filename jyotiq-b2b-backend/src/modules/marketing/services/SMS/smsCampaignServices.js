/**
 * smsCampaignServices.js
 * Handles SMS campaign creation, recipient management, and execution (instant + scheduled).
 */
const db = require('../../config/db');
const SmsServices = require('./smsServices');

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

const SmsCampaignServices = {

    async createCampaign(userid, campaignName, templateId, scheduleType, scheduledAt) {
        const [rows] = await db.query(
            'CALL sp_sms_campaign_create(?, ?, ?, ?, ?)',
            [userid, campaignName, templateId, scheduleType, scheduledAt || null]
        );
        return normalizeRow((rows[0] || [])[0]);
    },

    /**
     * Bulk add recipients from contact list.
     * @param {Array} contacts - [{ contactName, contactNumber }]
     */
    async addRecipientsBulk(campaignId, userid, contacts = []) {
        const [rows] = await db.query(
            'CALL sp_sms_campaign_add_recipients_bulk(?, ?, ?)',
            [campaignId, userid, JSON.stringify(contacts.map(c => ({
                contactName: c.contact_name || c.contactName || null,
                contactNumber: c.contact_number || c.contactNumber,
            })))]
        );
        return normalizeRow((rows[0] || [])[0]);
    },

    async getCampaign(campaignId, userid) {
        const [rows] = await db.query('CALL sp_sms_campaign_get(?, ?)', [campaignId, userid]);
        return normalizeRow((rows[0] || [])[0]);
    },

    async listCampaigns(userid, limit = 20, offset = 0) {
        const [rows] = await db.query('CALL sp_sms_campaign_list(?, ?, ?)', [userid, limit, offset]);
        return normalizeRows(rows[0]);
    },

    async getCampaignRecipients(campaignId, userid, limit = 100, offset = 0) {
        const [rows] = await db.query(
            'CALL sp_sms_campaign_recipients_get(?, ?, ?, ?)',
            [campaignId, userid, limit, offset]
        );
        return normalizeRows(rows[0]);
    },

    /**
     * Campaign funnel analytics from SMS recipient statuses.
     *
     * The Airtel integration only records API send success/failure. A successful
     * API response is treated as both accepted and sent. Delivery, read, reply
     * and click events are not available and therefore remain zero.
     */
    async getCampaignAnalytics(campaignId, userid) {
        const campaign = await SmsCampaignServices.getCampaign(campaignId, userid);
        if (!campaign) return null;

        const [[row]] = await db.query(
            `SELECT
                COUNT(*) AS submitted,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
                SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) AS sent,
                SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failed
             FROM sms_campaign_recipient
             WHERE campaign_id = ?
               AND userid = ?`,
            [campaign.id, campaign.userid]
        );

        const submitted = Number(row?.submitted || 0);
        const pending = Number(row?.pending || 0);
        const sent = Number(row?.sent || 0);
        const failed = Number(row?.failed || 0);
        const accepted = sent;

        return {
            campaign: {
                campaignId: Number(campaign.id),
                userId: Number(campaign.userid),
                campaignName: campaign.campaign_name,
                channel: 'SMS',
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
                read: 0,
                failed,
                responded: 0,
                clicked: 0
            },
            calculated: {
                notAccepted: Math.max(submitted - accepted, 0),
                notSent: Math.max(accepted - sent, 0),
                notDelivered: 0,
                notRead: 0,
                notResponded: 0
            },
            percentages: {
                acceptedOfSubmitted: percentage(accepted, submitted),
                sentOfSubmitted: percentage(sent, submitted),
                deliveredOfSubmitted: 0,
                readOfSubmitted: 0,
                failedOfSubmitted: percentage(failed, submitted),
                respondedOfSubmitted: 0,
                deliveredOfSent: 0,
                readOfDelivered: 0,
                respondedOfRead: 0,
                clickedOfSubmitted: 0
            },
            availability: {
                accepted: true,
                sent: true,
                delivered: false,
                read: false,
                failed: true,
                responded: false,
                clicked: false
            }
        };
    },

    async getPendingRecipients(campaignId, limit = 100, offset = 0) {
        const [rows] = await db.query(
            'CALL sp_sms_campaign_recipients_pending(?, ?, ?)',
            [campaignId, limit, offset]
        );
        return normalizeRows(rows[0]);
    },

    async cancelCampaign(campaignId, userid) {
        const [rows] = await db.query('CALL sp_sms_campaign_cancel(?, ?)', [campaignId, userid]);
        return normalizeRow((rows[0] || [])[0]);
    },

    async deleteCampaign(campaignId, userid) {
        const [rows] = await db.query('CALL sp_sms_campaign_delete(?, ?)', [campaignId, userid]);
        return normalizeRow((rows[0] || [])[0]);
    },

    async updateStatus(campaignId, userid, status) {
        await db.query('CALL sp_sms_campaign_update_status(?, ?, ?)', [campaignId, userid, status]);
    },

    async updateRecipientStatus(recipientId, campaignId, status, errorMessage) {
        await db.query(
            'CALL sp_sms_campaign_recipient_update(?, ?, ?, ?)',
            [recipientId, campaignId, status, errorMessage || null]
        );
    },

    // ── Execution ────────────────────────────────────────────────────────────

    /**
     * Execute a campaign — sends SMS to all pending recipients via Airtel DLT API.
     * Called immediately for 'instant' or by cron for 'scheduled'.
     */
    async executeCampaign(campaignId, userid) {
        await SmsCampaignServices.updateStatus(campaignId, userid, 'running');

        const campaign = await SmsCampaignServices.getCampaign(campaignId, userid);
        if (!campaign) return { success: false, error: 'Campaign not found' };

        const batchSize = 50;
        let offset = 0;

        while (true) {
            const recipients = await SmsCampaignServices.getPendingRecipients(campaignId, batchSize, offset);
            if (!recipients || recipients.length === 0) break;

            for (const recipient of recipients) {
                const result = await SmsServices.sendAirtelSms(
                    campaign.dlt_template_id,
                    recipient.contact_number,
                    campaign.message,
                    campaign.message_type
                );

                if (result.success) {
                    await SmsCampaignServices.updateRecipientStatus(recipient.id, campaignId, 'sent', null);
                } else {
                    await SmsCampaignServices.updateRecipientStatus(recipient.id, campaignId, 'failed', result.error);
                }

                await SmsServices.insertLog(
                    userid, campaignId, campaign.template_id, recipient.contact_number, recipient.contact_name,
                    campaign.dlt_template_id, campaign.message, campaign.message_type,
                    result.success ? 'sent' : 'failed', result.success ? null : result.error
                );
            }

            if (recipients.length < batchSize) break;
            offset += batchSize;
        }

        await SmsCampaignServices.updateStatus(campaignId, userid, 'completed');
        return { success: true };
    },

    /**
     * Pick up all due scheduled campaigns — call from cron every minute:
     *   cron.schedule('* * * * *', () => SmsCampaignServices.processDueCampaigns());
     */
    async processDueCampaigns() {
        const [rows] = await db.query('CALL sp_sms_campaign_get_due()');
        const dueCampaigns = normalizeRows(rows[0]);

        for (const campaign of dueCampaigns) {
            await SmsCampaignServices.updateStatus(campaign.id, campaign.userid, 'running');
            await SmsCampaignServices.executeCampaign(campaign.id, campaign.userid);
        }
    },
};

module.exports = SmsCampaignServices;