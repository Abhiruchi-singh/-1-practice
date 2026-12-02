/**
 * MarketingAdsService — CTWA / Meta Ads domain logic
 * Heavy multi-step DB work → stored procedures
 * Simple CRUD / lookups → inline SQL
 */

const db = require('../../config/db');
const meta = require('../../utils/metaMarketingClient');

function toJson(value) {
    if (value === undefined || value === null) return null;
    if (typeof value === 'string') return value;
    return JSON.stringify(value);
}

function normalizeWelcomeMessage(pageWelcomeMessage) {
    if (!pageWelcomeMessage) {
        return {
            type: 'VISUAL_EDITOR',
            version: 2,
            landing_screen_type: 'welcome_message',
            media_type: 'text',
            text: 'Hi! I want to know more.'
        };
    }
    if (typeof pageWelcomeMessage === 'string') {
        try {
            const parsed = JSON.parse(pageWelcomeMessage);
            if (parsed && typeof parsed === 'object') return parsed;
        } catch (_) {
            /* plain text */
        }
        return {
            type: 'VISUAL_EDITOR',
            version: 2,
            landing_screen_type: 'welcome_message',
            media_type: 'text',
            text: pageWelcomeMessage
        };
    }
    return pageWelcomeMessage;
}

const MarketingAdsService = {
    async resolveUser(userid) {
        const [rows] = await db.query(
            `SELECT pk_user_id, us_code
               FROM aks_user_login
              WHERE pk_user_id = ? OR us_code = ?
              LIMIT 1`,
            [userid, userid]
        );
        return rows[0] || null;
    },

    /** Easy: list assets */
    async listAssets(userid) {
        const user = await this.resolveUser(userid);
        if (!user) return [];
        const [rows] = await db.query(
            `SELECT *
               FROM aks_meta_business_assets
              WHERE fk_user_id = ? AND status = 'Y'
              ORDER BY is_default DESC, pk_asset_id DESC`,
            [user.pk_user_id]
        );
        return rows;
    },

    /** Easy: default asset row (no token resolution) */
    async getDefaultAssetRow(userid) {
        const user = await this.resolveUser(userid);
        if (!user) return null;
        const [rows] = await db.query(
            `SELECT *
               FROM aks_meta_business_assets
              WHERE fk_user_id = ? AND status = 'Y'
              ORDER BY is_default DESC, pk_asset_id DESC
              LIMIT 1`,
            [user.pk_user_id]
        );
        return rows[0] || null;
    },

    /**
     * Resolve runtime CTWA context for Graph calls.
     * Token: ads_token on asset → else aks_whatsapp_credentials.token
     * WA phone fields: asset → else WA credentials
     */
    async resolveAssets(userid) {
        const user = await this.resolveUser(userid);
        if (!user) {
            return { ok: false, error: 'User not found', user: null, asset: null };
        }

        const asset = await this.getDefaultAssetRow(user.pk_user_id);
        if (!asset) {
            return { ok: false, error: 'No Meta ad assets attached for user', user, asset: null };
        }

        let token = asset.ads_token || null;
        let wabaId = asset.waba_id || null;
        let phoneNumberId = asset.whatsapp_phone_number_id || null;
        let displayNumber = asset.whatsapp_display_number || null;

        if (!token || !phoneNumberId || !wabaId) {
            const [creds] = await db.query(
                `SELECT token, business_acc_id, phone_no_id, phone_no
                   FROM aks_whatsapp_credentials
                  WHERE fk_user_id = ?
                  ORDER BY pk_credentials_id DESC
                  LIMIT 1`,
                [user.pk_user_id]
            );
            const wa = creds[0];
            if (wa) {
                token = token || wa.token || null;
                wabaId = wabaId || wa.business_acc_id || null;
                phoneNumberId = phoneNumberId || wa.phone_no_id || null;
                displayNumber = displayNumber || wa.phone_no || null;
            }
        }

        if (!token) {
            return {
                ok: false,
                error: 'No ads token or WhatsApp token available for user',
                user,
                asset
            };
        }

        return {
            ok: true,
            error: null,
            user,
            asset: {
                ...asset,
                resolved_token: token,
                resolved_waba_id: wabaId,
                resolved_phone_number_id: phoneNumberId,
                resolved_display_number: displayNumber,
                act: meta.actPath(asset.ad_account_id)
            }
        };
    },

    /** Heavy: SP attach / upsert */
    async attachAssets(payload) {
        const [rows] = await db.query(
            'CALL sp_meta_assets_attach(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [
                payload.userid,
                payload.businessId || null,
                String(payload.adAccountId || '').replace(/^act_/, ''),
                payload.pageId,
                payload.wabaId || null,
                payload.whatsappPhoneNumberId || null,
                payload.whatsappDisplayNumber || null,
                payload.adsToken || null,
                payload.setDefault === false ? 'N' : 'Y',
                payload.notes || null
            ]
        );
        return rows[0]?.[0] || rows[0] || null;
    },

    /** Heavy: SP set default */
    async setDefaultAsset(userid, assetId) {
        const [rows] = await db.query('CALL sp_meta_assets_set_default(?, ?)', [userid, assetId]);
        return rows[0]?.[0] || rows[0] || null;
    },

    async validateAssets(userid) {
        const ctx = await this.resolveAssets(userid);
        if (!ctx.ok) return { ok: false, error: ctx.error, checks: null };

        const { asset } = ctx;
        const account = await meta.get(
            `${asset.act}?fields=id,account_id,name,account_status,currency,timezone_name,business`,
            asset.resolved_token
        );
        const page = await meta.get(
            `${asset.page_id}?fields=id,name,link`,
            asset.resolved_token
        );

        return {
            ok: account.ok && page.ok,
            error: !account.ok ? account.error?.message : (!page.ok ? page.error?.message : null),
            checks: {
                adAccount: account,
                page
            },
            asset: {
                pk_asset_id: asset.pk_asset_id,
                ad_account_id: asset.ad_account_id,
                page_id: asset.page_id,
                act: asset.act
            }
        };
    },

    async getAdAccountDetails(userid) {
        const ctx = await this.resolveAssets(userid);
        if (!ctx.ok) return { ok: false, error: ctx.error };
        const res = await meta.get(
            `${ctx.asset.act}?fields=id,account_id,name,account_status,currency,timezone_name,business`,
            ctx.asset.resolved_token
        );
        return { ok: res.ok, data: res.data, error: res.error?.message, meta: res.error };
    },

    async listCampaigns(userid, limit = 50) {
        const ctx = await this.resolveAssets(userid);
        if (!ctx.ok) return { ok: false, error: ctx.error };
        const res = await meta.get(
            `${ctx.asset.act}/campaigns`,
            ctx.asset.resolved_token,
            {
                fields: 'id,name,status,objective,effective_status,buying_type,configured_status,start_time,stop_time',
                limit
            }
        );
        return { ok: res.ok, data: res.data, error: res.error?.message, meta: res.error };
    },

    async getCampaignDetails(userid, metaCampaignId) {
        const ctx = await this.resolveAssets(userid);
        if (!ctx.ok) return { ok: false, error: ctx.error };
        const res = await meta.get(
            `${metaCampaignId}?fields=id,name,status,objective,effective_status,buying_type,configured_status`,
            ctx.asset.resolved_token
        );
        return { ok: res.ok, data: res.data, error: res.error?.message, meta: res.error };
    },

    async createCampaign(userid, dto) {
        const ctx = await this.resolveAssets(userid);
        if (!ctx.ok) return { ok: false, error: ctx.error };

        const payload = {
            name: dto.name || dto.adCampaignName,
            objective: dto.objective || 'OUTCOME_ENGAGEMENT',
            status: dto.status || 'PAUSED',
            special_ad_categories: dto.specialAdCategories || dto.adCategories || [],
            is_adset_budget_sharing_enabled: !!dto.adsetBudgetSharing
        };

        const res = await meta.post(`${ctx.asset.act}/campaigns`, ctx.asset.resolved_token, payload);
        if (!res.ok) return { ok: false, error: res.error?.message, meta: res.error };

        const [insert] = await db.query(
            `INSERT INTO aks_meta_ad_campaigns (
                fk_user_id, us_code, fk_asset_id, meta_campaign_id, name, objective,
                status, special_ad_categories, is_adset_budget_sharing_enabled,
                raw_payload, raw_response
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                ctx.user.pk_user_id,
                ctx.user.us_code,
                ctx.asset.pk_asset_id,
                res.data.id,
                payload.name,
                payload.objective,
                payload.status,
                toJson(payload.special_ad_categories),
                payload.is_adset_budget_sharing_enabled ? 1 : 0,
                toJson(payload),
                toJson(res.data)
            ]
        );

        return {
            ok: true,
            data: {
                localId: insert.insertId,
                metaCampaignId: res.data.id,
                ...res.data
            }
        };
    },

    async listAdSets(userid, metaCampaignId, limit = 50) {
        const ctx = await this.resolveAssets(userid);
        if (!ctx.ok) return { ok: false, error: ctx.error };
        const res = await meta.get(
            `${metaCampaignId}/adsets`,
            ctx.asset.resolved_token,
            {
                fields: 'id,name,status,effective_status,billing_event,optimization_goal,daily_budget,lifetime_budget,start_time,end_time,targeting,destination_type,promoted_object',
                limit
            }
        );
        return { ok: res.ok, data: res.data, error: res.error?.message, meta: res.error };
    },

    async getAdSetDetails(userid, metaAdSetId) {
        const ctx = await this.resolveAssets(userid);
        if (!ctx.ok) return { ok: false, error: ctx.error };
        const res = await meta.get(
            `${metaAdSetId}?fields=id,name,destination_type,promoted_object,status,effective_status,billing_event,optimization_goal,daily_budget,lifetime_budget,start_time,end_time,targeting`,
            ctx.asset.resolved_token
        );
        return { ok: res.ok, data: res.data, error: res.error?.message, meta: res.error };
    },

    async createAdSet(userid, dto) {
        const ctx = await this.resolveAssets(userid);
        if (!ctx.ok) return { ok: false, error: ctx.error };

        const countries = dto.countries || ['IN'];
        const pageId = dto.pageId || ctx.asset.page_id;
        const whatsappDisplay = dto.whatsappDisplayNumber
            || (dto.includeWhatsappNumber ? ctx.asset.resolved_display_number : null);

        const promotedObject = {
            page_id: pageId
        };
        // Optional: pass includeWhatsappNumber:true or whatsappDisplayNumber for newer CTWA payloads
        if (whatsappDisplay) {
            promotedObject.whatsapp_phone_number = String(whatsappDisplay).replace(/\s+/g, '');
        }

        const payload = {
            name: dto.name || dto.adSetName,
            campaign_id: dto.campaignId || dto.metaCampaignId,
            billing_event: dto.billingEvent || 'IMPRESSIONS',
            optimization_goal: dto.optimizationGoal || 'LINK_CLICKS',
            destination_type: 'WHATSAPP',
            daily_budget: String(dto.dailyBudget),
            bid_strategy: dto.bidStrategy || 'LOWEST_COST_WITHOUT_CAP',
            status: dto.status || 'PAUSED',
            promoted_object: promotedObject,
            targeting: dto.targeting || {
                geo_locations: { countries },
                publisher_platforms: ['facebook', 'instagram'],
                facebook_positions: ['feed', 'marketplace', 'right_hand_column'],
                instagram_positions: ['stream', 'story', 'reels']
            }
        };

        if (dto.startTime) payload.start_time = dto.startTime;
        if (dto.endTime) payload.end_time = dto.endTime;
        if (dto.lifetimeBudget) {
            payload.lifetime_budget = String(dto.lifetimeBudget);
            delete payload.daily_budget;
        }

        const res = await meta.post(`${ctx.asset.act}/adsets`, ctx.asset.resolved_token, payload);
        if (!res.ok) return { ok: false, error: res.error?.message, meta: res.error };

        const [localCampaign] = await db.query(
            `SELECT pk_campaign_id FROM aks_meta_ad_campaigns
              WHERE fk_user_id = ? AND meta_campaign_id = ? LIMIT 1`,
            [ctx.user.pk_user_id, payload.campaign_id]
        );

        const [insert] = await db.query(
            `INSERT INTO aks_meta_ad_sets (
                fk_user_id, us_code, fk_asset_id, fk_campaign_id, meta_campaign_id, meta_adset_id,
                name, status, daily_budget, lifetime_budget, billing_event, optimization_goal,
                destination_type, bid_strategy, start_time, end_time, targeting, promoted_object,
                raw_payload, raw_response
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                ctx.user.pk_user_id,
                ctx.user.us_code,
                ctx.asset.pk_asset_id,
                localCampaign[0]?.pk_campaign_id || null,
                payload.campaign_id,
                res.data.id,
                payload.name,
                payload.status,
                payload.daily_budget || null,
                payload.lifetime_budget || null,
                payload.billing_event,
                payload.optimization_goal,
                payload.destination_type,
                payload.bid_strategy,
                dto.startTime || null,
                dto.endTime || null,
                toJson(payload.targeting),
                toJson(payload.promoted_object),
                toJson(payload),
                toJson(res.data)
            ]
        );

        return {
            ok: true,
            data: {
                localId: insert.insertId,
                metaAdSetId: res.data.id,
                ...res.data
            }
        };
    },

    async listCreatives(userid, limit = 50) {
        const ctx = await this.resolveAssets(userid);
        if (!ctx.ok) return { ok: false, error: ctx.error };
        const res = await meta.get(
            `${ctx.asset.act}/adcreatives`,
            ctx.asset.resolved_token,
            {
                fields: 'id,name,title,body,image_url,thumbnail_url,object_story_spec,object_type,status,url_tags',
                limit
            }
        );
        return { ok: res.ok, data: res.data, error: res.error?.message, meta: res.error };
    },

    async createAdCreative(userid, dto) {
        const ctx = await this.resolveAssets(userid);
        if (!ctx.ok) return { ok: false, error: ctx.error };

        const pageId = dto.pageId || ctx.asset.page_id;
        const welcome = normalizeWelcomeMessage(dto.pageWelcomeMessage || dto.message || 'Hi, I want to know more');

        const objectStorySpec = {
            page_id: pageId,
            link_data: {
                message: dto.message || 'Connect on WhatsApp',
                image_hash: dto.imageHash,
                call_to_action: {
                    type: 'WHATSAPP_MESSAGE',
                    value: { app_destination: 'WHATSAPP' }
                },
                page_welcome_message: welcome
            }
        };

        const payload = {
            name: dto.name || dto.creativeName,
            object_story_spec: objectStorySpec
        };

        const res = await meta.post(`${ctx.asset.act}/adcreatives`, ctx.asset.resolved_token, payload);
        if (!res.ok) return { ok: false, error: res.error?.message, meta: res.error };

        const [insert] = await db.query(
            `INSERT INTO aks_meta_ad_creatives (
                fk_user_id, us_code, fk_asset_id, meta_creative_id, name, page_id,
                image_hash, message, page_welcome_message, object_story_spec,
                raw_payload, raw_response
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                ctx.user.pk_user_id,
                ctx.user.us_code,
                ctx.asset.pk_asset_id,
                res.data.id,
                payload.name,
                pageId,
                dto.imageHash || null,
                objectStorySpec.link_data.message,
                toJson(welcome),
                toJson(objectStorySpec),
                toJson(payload),
                toJson(res.data)
            ]
        );

        return {
            ok: true,
            data: {
                localId: insert.insertId,
                metaCreativeId: res.data.id,
                ...res.data
            }
        };
    },

    async listAds(userid, metaCampaignId, limit = 50) {
        const ctx = await this.resolveAssets(userid);
        if (!ctx.ok) return { ok: false, error: ctx.error };
        const res = await meta.get(
            `${metaCampaignId}/ads`,
            ctx.asset.resolved_token,
            {
                fields: 'id,name,status,effective_status,adset_id,campaign_id,creative{id,name,title,body,image_url,thumbnail_url,object_story_spec,object_type},tracking_specs',
                limit
            }
        );
        return { ok: res.ok, data: res.data, error: res.error?.message, meta: res.error };
    },

    async createAd(userid, dto) {
        const ctx = await this.resolveAssets(userid);
        if (!ctx.ok) return { ok: false, error: ctx.error };

        const payload = {
            name: dto.name || dto.adName,
            adset_id: dto.adSetId || dto.metaAdSetId,
            creative: { creative_id: dto.creativeId || dto.metaCreativeId },
            status: dto.status || 'PAUSED'
        };

        const res = await meta.post(`${ctx.asset.act}/ads`, ctx.asset.resolved_token, payload);
        if (!res.ok) return { ok: false, error: res.error?.message, meta: res.error };

        const [adsetRow] = await db.query(
            `SELECT pk_adset_id FROM aks_meta_ad_sets
              WHERE fk_user_id = ? AND meta_adset_id = ? LIMIT 1`,
            [ctx.user.pk_user_id, payload.adset_id]
        );
        const [creativeRow] = await db.query(
            `SELECT pk_creative_id FROM aks_meta_ad_creatives
              WHERE fk_user_id = ? AND meta_creative_id = ? LIMIT 1`,
            [ctx.user.pk_user_id, payload.creative.creative_id]
        );

        const [insert] = await db.query(
            `INSERT INTO aks_meta_ads (
                fk_user_id, us_code, fk_asset_id, fk_adset_id, fk_creative_id,
                meta_ad_id, meta_adset_id, meta_creative_id, name, status,
                raw_payload, raw_response
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                ctx.user.pk_user_id,
                ctx.user.us_code,
                ctx.asset.pk_asset_id,
                adsetRow[0]?.pk_adset_id || null,
                creativeRow[0]?.pk_creative_id || null,
                res.data.id,
                payload.adset_id,
                payload.creative.creative_id,
                payload.name,
                payload.status,
                toJson(payload),
                toJson(res.data)
            ]
        );

        return {
            ok: true,
            data: {
                localId: insert.insertId,
                metaAdId: res.data.id,
                ...res.data
            }
        };
    },

    async uploadAdImage(userid, imageUrl) {
        const axios = require('axios');
        const FormData = require('form-data');
        const ctx = await this.resolveAssets(userid);
        if (!ctx.ok) return { ok: false, error: ctx.error };

        const imageResponse = await axios.get(imageUrl, {
            responseType: 'arraybuffer',
            maxRedirects: 5,
            validateStatus: (s) => s >= 200 && s < 400
        });

        const contentType = imageResponse.headers['content-type'] || '';
        if (!contentType.startsWith('image/')) {
            return { ok: false, error: 'Provided URL does not return an image', contentType };
        }

        const extension =
            contentType.includes('png') ? 'png' :
            contentType.includes('webp') ? 'webp' : 'jpg';

        const buffer = Buffer.from(imageResponse.data);
        if (!buffer.length) return { ok: false, error: 'Downloaded image is empty' };

        const form = new FormData();
        form.append('filename', buffer, {
            filename: `creative.${extension}`,
            contentType,
            knownLength: buffer.length
        });

        const res = await meta.postForm(`${ctx.asset.act}/adimages`, ctx.asset.resolved_token, form);
        if (!res.ok) return { ok: false, error: res.error?.message, meta: res.error };

        // Meta returns { images: { <name>: { hash, url, ... } } }
        const images = res.data?.images || {};
        const first = Object.values(images)[0] || null;

        return {
            ok: true,
            data: {
                ...res.data,
                imageHash: first?.hash || null,
                imageMeta: first
            }
        };
    },

    /**
     * Update status on Meta + local DB (SP for audit).
     * entityType: campaign | adset | ad
     */
    async updateStatus(userid, entityType, metaId, status) {
        const ctx = await this.resolveAssets(userid);
        if (!ctx.ok) return { ok: false, error: ctx.error };

        const res = await meta.post(metaId, ctx.asset.resolved_token, { status });
        if (!res.ok) return { ok: false, error: res.error?.message, meta: res.error };

        const [rows] = await db.query(
            'CALL sp_meta_ad_update_status(?, ?, ?, ?, ?, ?)',
            [userid, entityType, metaId, status, 'api', null]
        );
        const sp = rows[0]?.[0] || rows[0] || null;

        return {
            ok: true,
            data: {
                meta: res.data,
                db: sp
            }
        };
    },

    /** Easy: local list */
    async listLocalCampaigns(userid) {
        const user = await this.resolveUser(userid);
        if (!user) return [];
        const [rows] = await db.query(
            `SELECT * FROM aks_meta_ad_campaigns
              WHERE fk_user_id = ?
              ORDER BY pk_campaign_id DESC`,
            [user.pk_user_id]
        );
        return rows;
    }
};

module.exports = MarketingAdsService;
