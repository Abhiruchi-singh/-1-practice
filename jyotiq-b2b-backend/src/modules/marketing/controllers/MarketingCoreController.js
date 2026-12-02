/**
 * MarketingController — CTWA / Meta Ads API
 * Mounted at /api/Marketing
 *
 * Multi-tenant assets resolve from aks_meta_business_assets.
 * Seed for pk_user_id=1 / us_code=A1001 uses act_1076088591383157 + page 773661449166077.
 * Token: asset.ads_token → fallback aks_whatsapp_credentials.token
 */

const express = require('express');
const router = express.Router();
const { getClientIp } = require('../config/authMiddleware');
const requestLogger = require('../config/requestLogger');
const commonFunction = require('../utils/commonFunction');
const { handleWebhook } = require('../services/chatbot/whatsappWebhook');
const MarketingAdsService = require('../services/Marketing/marketingAdsService');

const CONTROLLER_NAME = 'MarketingCoreController';
const LOG_LOCATION = './logs/';
const VERIFY_TOKEN = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN
    || 'R6a8HbTlP0uNk5wS9zG2fQ7jX3cVdY1mO4iEhFyDqWsZrCaBgVnMlOpJtHuIxKeL';

function ok(res, message, data) {
    return res.status(200).json({
        responseCode: '00',
        responseMessage: message,
        response: data
    });
}

function fail(res, message, data = null, httpStatus = 200) {
    return res.status(httpStatus).json({
        responseCode: '01',
        responseMessage: message,
        response: data
    });
}

function requireUserid(body) {
    return body?.userid || body?.us_code || null;
}

// =============================================================================
// WhatsApp Webhook V2 (kept for existing Meta callback URL)
// =============================================================================

router.get('/v2/whatsappWebhook', async (req, res) => {
    const ipAddress = getClientIp(req);
    try {
        requestLogger.logRequest(CONTROLLER_NAME, 'whatsappWebhookV2Get', 0, ipAddress, req.query);
        const hubMode = req.query['hub.mode'];
        const hubVerifyToken = req.query['hub.verify_token'];
        const hubChallenge = req.query['hub.challenge'];

        if (hubMode === 'subscribe' && hubVerifyToken === VERIFY_TOKEN) {
            return res.status(200).set('Content-Type', 'text/plain').send(hubChallenge);
        }
        return res.status(403).json({ message: 'Forbidden' });
    } catch (error) {
        requestLogger.logError(CONTROLLER_NAME, 'whatsappWebhookV2Get', 0, ipAddress, error);
        return res.status(200).set('Content-Type', 'text/plain').send(req.query['hub.challenge'] || '');
    }
});

router.post('/v2/whatsappWebhook', handleWebhook);

// =============================================================================
// Assets (tech-provider attach / validate)
// =============================================================================

router.post('/assets/attach', async (req, res) => {
    try {
        const userid = requireUserid(req.body);
        const { adAccountId, pageId } = req.body;
        if (!userid || !adAccountId || !pageId) {
            return fail(res, 'Missing required fields: userid, adAccountId, pageId');
        }

        const sp = await MarketingAdsService.attachAssets({
            userid,
            businessId: req.body.businessId,
            adAccountId,
            pageId,
            wabaId: req.body.wabaId,
            whatsappPhoneNumberId: req.body.whatsappPhoneNumberId,
            whatsappDisplayNumber: req.body.whatsappDisplayNumber,
            adsToken: req.body.adsToken,
            setDefault: req.body.setDefault !== false,
            notes: req.body.notes
        });

        if (!sp || sp.Id !== 'Y') {
            return fail(res, sp?.Message || 'Asset attach failed', sp);
        }
        return ok(res, sp.Message, sp);
    } catch (error) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `assets/attach error: ${error.message}`);
        return fail(res, error.message, null, 500);
    }
});

router.get('/assets', async (req, res) => {
    try {
        const userid = requireUserid(req.query) || requireUserid(req.body);
        if (!userid) return fail(res, 'Missing required field: userid');
        const rows = await MarketingAdsService.listAssets(userid);
        return ok(res, 'Assets fetched', rows);
    } catch (error) {
        return fail(res, error.message, null, 500);
    }
});

router.post('/assets/list', async (req, res) => {
    try {
        const userid = requireUserid(req.body);
        if (!userid) return fail(res, 'Missing required field: userid');
        const rows = await MarketingAdsService.listAssets(userid);
        return ok(res, 'Assets fetched', rows);
    } catch (error) {
        return fail(res, error.message, null, 500);
    }
});

router.post('/assets/setDefault', async (req, res) => {
    try {
        const userid = requireUserid(req.body);
        const assetId = req.body.assetId || req.body.pk_asset_id;
        if (!userid || !assetId) return fail(res, 'Missing required fields: userid, assetId');
        const sp = await MarketingAdsService.setDefaultAsset(userid, assetId);
        if (!sp || sp.Id !== 'Y') return fail(res, sp?.Message || 'Set default failed', sp);
        return ok(res, sp.Message, sp);
    } catch (error) {
        return fail(res, error.message, null, 500);
    }
});

router.post('/assets/validate', async (req, res) => {
    try {
        const userid = requireUserid(req.body);
        if (!userid) return fail(res, 'Missing required field: userid');
        const result = await MarketingAdsService.validateAssets(userid);
        if (!result.ok) return fail(res, result.error, result.checks);
        return ok(res, 'Assets validated', result);
    } catch (error) {
        return fail(res, error.message, null, 500);
    }
});

// =============================================================================
// Ads — multi-tenant CTWA create / list (legacy /Ads/* paths preserved)
// =============================================================================

router.post('/Ads/getAdAccountDetails', async (req, res) => {
    try {
        const userid = requireUserid(req.body);
        if (!userid) return fail(res, 'Missing required field: userid');
        const result = await MarketingAdsService.getAdAccountDetails(userid);
        if (!result.ok) return fail(res, result.error, result.meta);
        return ok(res, 'Account Details Fetched Successfully', result.data);
    } catch (error) {
        return fail(res, error.message, null, 500);
    }
});

router.post('/Ads/getAdCampaignsList', async (req, res) => {
    try {
        const userid = requireUserid(req.body);
        if (!userid) return fail(res, 'Missing required field: userid');
        const result = await MarketingAdsService.listCampaigns(userid, req.body.limit || 50);
        if (!result.ok) return fail(res, result.error, result.meta);
        return ok(res, 'Campaigns Fetched Successfully', result.data);
    } catch (error) {
        return fail(res, error.message, null, 500);
    }
});

router.post('/Ads/createAdCampaign', async (req, res) => {
    try {
        const userid = requireUserid(req.body);
        const name = req.body.adCampaignName || req.body.name;
        if (!userid || !name) {
            return fail(res, 'Missing required fields: userid, adCampaignName');
        }

        const result = await MarketingAdsService.createCampaign(userid, {
            name,
            objective: req.body.objective,
            status: req.body.status || 'PAUSED',
            specialAdCategories: req.body.adCategories || req.body.specialAdCategories || [],
            adsetBudgetSharing: req.body.adsetBudgetSharing
        });

        if (!result.ok) return fail(res, result.error, result.meta);
        return ok(res, 'Ad Campaign Created Successfully', result.data);
    } catch (error) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `createAdCampaign error: ${error.message}`);
        return fail(res, error.message, null, 500);
    }
});

router.post('/Ads/AdCampaignDetails', async (req, res) => {
    try {
        const userid = requireUserid(req.body);
        const adCampaignId = req.body.adCampaignId || req.body.metaCampaignId;
        if (!userid || !adCampaignId) {
            return fail(res, 'Missing required fields: userid, adCampaignId');
        }
        const result = await MarketingAdsService.getCampaignDetails(userid, adCampaignId);
        if (!result.ok) return fail(res, result.error, result.meta);
        return ok(res, 'Campaign Details Fetched Successfully', result.data);
    } catch (error) {
        return fail(res, error.message, null, 500);
    }
});

router.post('/Ads/getCampaignAdsets', async (req, res) => {
    try {
        const userid = requireUserid(req.body);
        const adCampaignId = req.body.adCampaignId || req.body.metaCampaignId || req.body.campaignId;
        if (!userid || !adCampaignId) {
            return fail(res, 'Missing required fields: userid, adCampaignId');
        }
        const result = await MarketingAdsService.listAdSets(userid, adCampaignId, req.body.limit || 50);
        if (!result.ok) return fail(res, result.error, result.meta);
        return ok(res, 'Campaign Adsets Fetched Successfully', result.data);
    } catch (error) {
        return fail(res, error.message, null, 500);
    }
});

router.post('/Ads/createAdSet', async (req, res) => {
    try {
        const userid = requireUserid(req.body);
        const adSetName = req.body.adSetName || req.body.name;
        const campaignId = req.body.campaignId || req.body.metaCampaignId;
        const dailyBudget = req.body.dailyBudget;

        if (!userid || !adSetName || !campaignId || !dailyBudget) {
            return fail(res, 'Missing required fields: userid, adSetName, campaignId, dailyBudget');
        }

        const result = await MarketingAdsService.createAdSet(userid, {
            name: adSetName,
            campaignId,
            dailyBudget,
            lifetimeBudget: req.body.lifetimeBudget,
            startTime: req.body.startTime,
            endTime: req.body.endTime,
            countries: req.body.countries,
            targeting: req.body.targeting,
            pageId: req.body.pageId,
            whatsappDisplayNumber: req.body.whatsappDisplayNumber,
            optimizationGoal: req.body.optimizationGoal,
            billingEvent: req.body.billingEvent,
            bidStrategy: req.body.bidStrategy,
            status: req.body.status || 'PAUSED'
        });

        if (!result.ok) return fail(res, result.error, result.meta);
        return ok(res, 'Ad Set Created Successfully', result.data);
    } catch (error) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `createAdSet error: ${error.message}`);
        return fail(res, error.message, null, 500);
    }
});

router.post('/Ads/getAdSetDetails', async (req, res) => {
    try {
        const userid = requireUserid(req.body);
        const adSetId = req.body.adSetId || req.body.metaAdSetId;
        if (!userid || !adSetId) return fail(res, 'Missing required fields: userid, adSetId');
        const result = await MarketingAdsService.getAdSetDetails(userid, adSetId);
        if (!result.ok) return fail(res, result.error, result.meta);
        return ok(res, 'Adset Details Fetched Successfully', result.data);
    } catch (error) {
        return fail(res, error.message, null, 500);
    }
});

router.post('/Ads/getAdCreatives', async (req, res) => {
    try {
        const userid = requireUserid(req.body);
        if (!userid) return fail(res, 'Missing required field: userid');
        const result = await MarketingAdsService.listCreatives(userid, req.body.limit || 50);
        if (!result.ok) return fail(res, result.error, result.meta);
        return ok(res, 'Ad Creatives Fetched Successfully', result.data);
    } catch (error) {
        return fail(res, error.message, null, 500);
    }
});

router.post('/Ads/createAdCreative', async (req, res) => {
    try {
        const userid = requireUserid(req.body);
        const creativeName = req.body.creativeName || req.body.name;
        const imageHash = req.body.imageHash;

        if (!userid || !creativeName || !imageHash) {
            return fail(res, 'Missing required fields: userid, creativeName, imageHash');
        }

        const result = await MarketingAdsService.createAdCreative(userid, {
            name: creativeName,
            imageHash,
            message: req.body.message,
            pageWelcomeMessage: req.body.pageWelcomeMessage,
            pageId: req.body.pageId
        });

        if (!result.ok) return fail(res, result.error, result.meta);
        return ok(res, 'Ad Creative Created Successfully', result.data);
    } catch (error) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `createAdCreative error: ${error.message}`);
        return fail(res, error.message, null, 500);
    }
});

router.post('/Ads/getCampaignAds', async (req, res) => {
    try {
        const userid = requireUserid(req.body);
        const campaignId = req.body.campaignId || req.body.adCampaignId || req.body.metaCampaignId;
        if (!userid || !campaignId) {
            return fail(res, 'Missing required fields: userid, campaignId');
        }
        const result = await MarketingAdsService.listAds(userid, campaignId, req.body.limit || 50);
        if (!result.ok) return fail(res, result.error, result.meta);
        return ok(res, 'Ads Fetched Successfully', result.data);
    } catch (error) {
        return fail(res, error.message, null, 500);
    }
});

router.post('/Ads/createAd', async (req, res) => {
    try {
        const userid = requireUserid(req.body);
        const adName = req.body.adName || req.body.name;
        const adSetId = req.body.adSetId || req.body.metaAdSetId;
        const creativeId = req.body.creativeId || req.body.metaCreativeId;

        if (!userid || !adName || !adSetId || !creativeId) {
            return fail(res, 'Missing required fields: userid, adName, adSetId, creativeId');
        }

        const result = await MarketingAdsService.createAd(userid, {
            name: adName,
            adSetId,
            creativeId,
            status: req.body.status || 'PAUSED'
        });

        if (!result.ok) return fail(res, result.error, result.meta);
        return ok(res, 'Ad Created Successfully', result.data);
    } catch (error) {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `createAd error: ${error.message}`);
        return fail(res, error.message, null, 500);
    }
});

router.post('/Ads/uploadAdImage', async (req, res) => {
    try {
        const userid = requireUserid(req.body);
        const { imageUrl } = req.body;
        if (!userid || !imageUrl) {
            return fail(res, 'userid and imageUrl are required');
        }

        const result = await MarketingAdsService.uploadAdImage(userid, imageUrl);
        if (!result.ok) {
            return res.status(400).json({
                success: false,
                responseCode: '01',
                responseMessage: result.error,
                response: result.meta || null,
                contentType: result.contentType
            });
        }

        return res.status(200).json({
            success: true,
            responseCode: '00',
            responseMessage: 'Image uploaded',
            response: result.data,
            data: result.data
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            responseCode: '01',
            responseMessage: error.message
        });
    }
});

router.post('/Ads/updateStatus', async (req, res) => {
    try {
        const userid = requireUserid(req.body);
        const entityType = req.body.entityType;
        const metaId = req.body.metaId || req.body.id;
        const status = req.body.status;

        if (!userid || !entityType || !metaId || !status) {
            return fail(res, 'Missing required fields: userid, entityType, metaId, status');
        }
        if (!['campaign', 'adset', 'ad'].includes(entityType)) {
            return fail(res, 'entityType must be campaign|adset|ad');
        }

        const result = await MarketingAdsService.updateStatus(userid, entityType, metaId, status);
        if (!result.ok) return fail(res, result.error, result.meta);
        return ok(res, 'Status updated', result.data);
    } catch (error) {
        return fail(res, error.message, null, 500);
    }
});

router.post('/Ads/listLocalCampaigns', async (req, res) => {
    try {
        const userid = requireUserid(req.body);
        if (!userid) return fail(res, 'Missing required field: userid');
        const rows = await MarketingAdsService.listLocalCampaigns(userid);
        return ok(res, 'Local campaigns fetched', rows);
    } catch (error) {
        return fail(res, error.message, null, 500);
    }
});

module.exports = router;
