/**
 * Account Controller - Node.js conversion of AccountController.cs
 * Handles Facebook/WhatsApp onboarding, account info, phone registration,
 * subscription, and deregistration.
 *
 * Route prefix: /api/Account
 */

const express = require('express');
const router = express.Router();

const AccountServices = require('../services/Account/accountServices');
const utilFunction = require('../utils/utilFunction');
const whatsappUtils = require('../utils/whatsappUtils');
const commonFunction = require('../utils/commonFunction');
const wabaHealthGate = require('../utils/wabaHealthGate');
const db = require('../config/db');

const LOG_LOCATION = process.env.LOG_LOCATION || './logs';
const CONTROLLER_NAME = 'MarketingAccountController';

function safeJsonParse(str) {
    try { return JSON.parse(str); } catch (e) { return {}; }
}

// =============================================================================
// 1. POST /v1/facebookSignupOnboardingWebhook
// Facebook Embedded Signup webhook — handles initial WhatsApp onboarding.
// Converted from C# facebookOnboardingWebhookV1 (lines 41–128).
// =============================================================================
router.post('/v1/facebookSignupOnboardingWebhook', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'No Data Found' };
    try {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `facebookSignupOnboardingWebhook request: ${JSON.stringify(req.body)}`);

        if (req.body.userid != null) {
            const ClientId = req.headers['client-id'] || '';
            let appId = '801281555533147';

            if (ClientId === 'isancharr') {
                appId = '1539723816913662';
            }

            if (req.body.data != null) {
                // Step 1: Save WABA ID and phone number ID
                await AccountServices.updateWhatsappCredentials(
                    req.body.userid, appId, req.body.data?.waba_id || '', '',
                    req.body.data?.phone_number_id || '', '', '1'
                );
            } else if (req.body.authResponse != null) {
                // Exchange code for access token
                let requestUrl = `https://graph.facebook.com/v21.0/oauth/access_token?client_id=801281555533147&client_secret=fac25814d45933a2bca9b4e939b85c7a&code=${req.body.authResponse.code}`;

                if (ClientId === 'isancharr') {
                    requestUrl = `https://graph.facebook.com/v21.0/oauth/access_token?client_id=1539723816913662&client_secret=74e3f1640a922097f7ba3e6c756ab526&code=${req.body.authResponse.code}`;
                }

                const apiRes = await whatsappUtils.whatsappTemplates(requestUrl, '');

                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `GENERATE ACCESS TOKEN API RESPONSE: ${apiRes}`);

                const BusinessInfo = safeJsonParse(apiRes);

                if (BusinessInfo && BusinessInfo.access_token && BusinessInfo.access_token.length > 0) {
                    // Task #1: health gate — verify Meta phone-number health
                    // before the token is persisted. If blocked, no token is
                    // saved so the number can never send. WA_HEALTH_GATE env.
                    const existingCreds = await AccountServices.getWhatsappCredentials(req.body.userid, '');
                    const healthGate = await wabaHealthGate.checkOnboardingHealth({
                        phoneNoId: existingCreds && existingCreds[0] ? existingCreds[0].phone_no_id : null,
                        token: BusinessInfo.access_token,
                        userid: req.body.userid,
                        context: req.originalUrl || 'facebookSignupOnboardingWebhook'
                    });

                    if (!healthGate.allow) {
                        response.responseCode = '01';
                        response.responseMessage = healthGate.message;
                        response.data = { healthGate };
                        return res.status(200).json(response);
                    }

                    // Task #36: subscribe our app to the WABA's webhooks and
                    // verify — without this, ban/restriction events never
                    // reach us. Fail-open: errors are logged, never block.
                    try {
                        const wabaIdForSub = existingCreds && existingCreds[0] ? existingCreds[0].business_acc_id : null;
                        if (wabaIdForSub) {
                            await utilFunction.postMethod4(
                                `https://graph.facebook.com/v21.0/${wabaIdForSub}/subscribed_apps`, BusinessInfo.access_token, '{}');
                            const subRaw = await whatsappUtils.whatsappApiGet(
                                `https://graph.facebook.com/v21.0/${wabaIdForSub}/subscribed_apps`, BusinessInfo.access_token);
                            let subCheckRes = subRaw;
                            if (typeof subRaw === 'string') { try { subCheckRes = JSON.parse(subRaw); } catch (_) { subCheckRes = null; } }
                            const apps = (subCheckRes && subCheckRes.data) || [];
                            const subscribed = apps.some(a => a && String(a.id) === String(appId));
                            commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME,
                                `WABA_SUBSCRIBE: waba=${wabaIdForSub} verified=${subscribed}`);
                            try {
                                await db.query(
                                    `INSERT INTO wa_asset_status (phone_no_id, waba_id, event, webhook_subscribed, last_event_at)
                                     VALUES (?, ?, 'webhook_subscription', ?, NOW())
                                     ON DUPLICATE KEY UPDATE waba_id=VALUES(waba_id), webhook_subscribed=VALUES(webhook_subscribed), last_event_at=NOW()`,
                                    [existingCreds[0].phone_no_id, wabaIdForSub, subscribed ? 1 : 0]
                                );
                            } catch (_) { /* table may not exist yet — non-fatal */ }
                        }
                    } catch (subErr) {
                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `WABA_SUBSCRIBE_ERROR: ${subErr.message}`);
                    }

                    // Step 2: Save access token
                    await AccountServices.updateWhatsappCredentials(
                        req.body.userid, '', '', BusinessInfo.access_token, '', '', '2'
                    );

                    response.data = BusinessInfo;
                    response.responseCode = '00';
                    response.responseMessage = 'SUCCESS';
                }

                // Auto-register mobile number
                // NOTE: C# bug — posts to requestUrl (the OAuth URL), not /v1/facebookRegisterMobileNumber
                const registerPayload = JSON.stringify({ userid: req.body.userid });
                const registerApiResponse = await utilFunction.postMethod4(
                    requestUrl, 'YW5sb29rQGdtYWlsLmNvbTpBbmxvb2tAMTIzNDU=', registerPayload
                );

                const spResObj = await AccountServices.getWhatsappCredentials(req.body.userid, '');

                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CREDENTIALS LOG: ${JSON.stringify(spResObj)}`);
            }
        }

        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `FETCH SUBSCRIPTION DETAILS: ${JSON.stringify(req.body)}`);

        return res.status(200).json(response);
    } catch (ex) {
        response.responseCode = '02';
        response.responseMessage = ex.message;
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `facebookSignupOnboardingWebhookV1 error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

// =============================================================================
// 2. POST /v2.0/facebookSignupOnboardingWebhook
// V2 of onboarding webhook — nearly identical to V1.
// Converted from C# facebookOnboardingWebhookV2 (lines 130–213).
// =============================================================================
router.post('/v2.0/facebookSignupOnboardingWebhook', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'No Data Found' };
    try {
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `facebookSignupOnboardingWebhookV2 request: ${JSON.stringify(req.body)}`);

        if (req.body.userid != null) {
            const ClientId = req.headers['client-id'] || '';
            let appId = '801281555533147';

            if (ClientId === 'isancharr') {
                appId = '1539723816913662';
            }

            if (req.body.data != null) {
                // Step 1: Save WABA ID and phone number ID
                await AccountServices.updateWhatsappCredentials(
                    req.body.userid, appId, req.body.data?.waba_id || '', '',
                    req.body.data?.phone_number_id || '', '', '1'
                );
            } else if (req.body.authResponse != null) {
                // Exchange code for access token
                let requestUrl = `https://graph.facebook.com/v21.0/oauth/access_token?client_id=801281555533147&client_secret=fac25814d45933a2bca9b4e939b85c7a&code=${req.body.authResponse.code}`;

                if (ClientId === 'isancharr') {
                    requestUrl = `https://graph.facebook.com/v21.0/oauth/access_token?client_id=1539723816913662&client_secret=74e3f1640a922097f7ba3e6c756ab526&code=${req.body.authResponse.code}`;
                }

                const apiRes = await whatsappUtils.whatsappTemplates(requestUrl, '');

                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `GENERATE ACCESS TOKEN API RESPONSE: ${apiRes}`);

                const BusinessInfo = safeJsonParse(apiRes);

                if (BusinessInfo && BusinessInfo.access_token && BusinessInfo.access_token.length > 0) {
                    // Task #1: health gate — verify Meta phone-number health
                    // before the token is persisted. If blocked, no token is
                    // saved so the number can never send. WA_HEALTH_GATE env.
                    const existingCreds = await AccountServices.getWhatsappCredentials(req.body.userid, '');
                    const healthGate = await wabaHealthGate.checkOnboardingHealth({
                        phoneNoId: existingCreds && existingCreds[0] ? existingCreds[0].phone_no_id : null,
                        token: BusinessInfo.access_token,
                        userid: req.body.userid,
                        context: req.originalUrl || 'facebookSignupOnboardingWebhook'
                    });

                    if (!healthGate.allow) {
                        response.responseCode = '01';
                        response.responseMessage = healthGate.message;
                        response.data = { healthGate };
                        return res.status(200).json(response);
                    }

                    // Task #36: subscribe our app to the WABA's webhooks and
                    // verify — without this, ban/restriction events never
                    // reach us. Fail-open: errors are logged, never block.
                    try {
                        const wabaIdForSub = existingCreds && existingCreds[0] ? existingCreds[0].business_acc_id : null;
                        if (wabaIdForSub) {
                            await utilFunction.postMethod4(
                                `https://graph.facebook.com/v21.0/${wabaIdForSub}/subscribed_apps`, BusinessInfo.access_token, '{}');
                            const subRaw = await whatsappUtils.whatsappApiGet(
                                `https://graph.facebook.com/v21.0/${wabaIdForSub}/subscribed_apps`, BusinessInfo.access_token);
                            let subCheckRes = subRaw;
                            if (typeof subRaw === 'string') { try { subCheckRes = JSON.parse(subRaw); } catch (_) { subCheckRes = null; } }
                            const apps = (subCheckRes && subCheckRes.data) || [];
                            const subscribed = apps.some(a => a && String(a.id) === String(appId));
                            commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME,
                                `WABA_SUBSCRIBE: waba=${wabaIdForSub} verified=${subscribed}`);
                            try {
                                await db.query(
                                    `INSERT INTO wa_asset_status (phone_no_id, waba_id, event, webhook_subscribed, last_event_at)
                                     VALUES (?, ?, 'webhook_subscription', ?, NOW())
                                     ON DUPLICATE KEY UPDATE waba_id=VALUES(waba_id), webhook_subscribed=VALUES(webhook_subscribed), last_event_at=NOW()`,
                                    [existingCreds[0].phone_no_id, wabaIdForSub, subscribed ? 1 : 0]
                                );
                            } catch (_) { /* table may not exist yet — non-fatal */ }
                        }
                    } catch (subErr) {
                        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `WABA_SUBSCRIBE_ERROR: ${subErr.message}`);
                    }

                    // Step 2: Save access token
                    await AccountServices.updateWhatsappCredentials(
                        req.body.userid, '', '', BusinessInfo.access_token, '', '', '2'
                    );

                    response.data = BusinessInfo;
                    response.responseCode = '00';
                    response.responseMessage = 'SUCCESS';
                }

                // Auto-register mobile number
                // NOTE: C# bug — posts to requestUrl (the OAuth URL), not /v1/facebookRegisterMobileNumber
                const registerPayload = JSON.stringify({ userid: req.body.userid });
                const registerApiResponse = await utilFunction.postMethod4(
                    requestUrl, 'YW5sb29rQGdtYWlsLmNvbTpBbmxvb2tAMTIzNDU=', registerPayload
                );

                const spResObj = await AccountServices.getWhatsappCredentials(req.body.userid, '');

                commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `CREDENTIALS LOG: ${JSON.stringify(spResObj)}`);
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        response.responseCode = '02';
        response.responseMessage = ex.message;
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `facebookSignupOnboardingWebhookV2 error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

// =============================================================================
// 3. POST /v1/facebookAccountInformation
// Fetches Facebook business account info for a hardcoded WABA ID.
// Converted from C# facebookAccountInformationV1 (lines 215–275).
// =============================================================================
router.post('/v1/facebookAccountInformation', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Failed' };
    try {
        // Authorization check
        const authHeader = req.headers['authorization'];
        const authObj = await AccountServices.authorization(authHeader, req.ip);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'Unauthorized';
            return res.status(200).json(response);
        }

        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `facebookAccountInformation request: ${JSON.stringify(req.body)}`);

        // NOTE: C# hardcodes WABA ID 506648495869200
        const requestUrl = `https://graph.facebook.com/v21.0/506648495869200?fields=id,name,currency,owner_business_info&access_token=${req.body.token}`;

        const apiRes = await whatsappUtils.whatsappTemplates(requestUrl, '');

        const BusinessInfo = safeJsonParse(apiRes);

        if (BusinessInfo && BusinessInfo.id && BusinessInfo.id.length > 0) {
            response.data = BusinessInfo;
            response.responseCode = '00';
            response.responseMessage = 'SUCCESS';
        }

        // NOTE: C# bug — assigns response.data unconditionally (line 265), overwriting even on failure.
        // Replicated for parity.
        response.data = BusinessInfo;

        return res.status(200).json(response);
    } catch (ex) {
        response.responseCode = '02';
        response.responseMessage = ex.message;
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `facebookAccountInformation error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

// =============================================================================
// 4. POST /v1/facebookRegisterMobileNumber
// Registers a WhatsApp phone number via Meta's /register endpoint.
// Converted from C# facebookRegisterMobileNumberV1 (lines 277–357).
// NOTE: Uses hardcoded PIN "229815" (C# debug artifact).
// =============================================================================
router.post('/v1/facebookRegisterMobileNumber', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Failed' };
    try {
        // Authorization check
        const authHeader = req.headers['authorization'];
        const authObj = await AccountServices.authorization(authHeader, req.ip);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'Unauthorized';
            return res.status(200).json(response);
        }

        const spResObj = await AccountServices.getWhatsappCredentials(req.body.userid, '');

        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `facebookRegisterMobileNumber request: ${JSON.stringify(req.body)}`);

        if (spResObj && spResObj.length > 0) {
            const spResObj1 = spResObj[0];
            const TOKEN = spResObj1.token;

            const requestUrl = `https://graph.facebook.com/v21.0/${spResObj1.phone_no_id}/register`;

            // NOTE: C# generates random OTP but then overwrites it with "229815" (line 320).
            // Replicated for parity.
            const otp = '229815';
            const payload = JSON.stringify({
                pin: otp,
                messaging_product: 'whatsapp'
            });

            commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `REQUEST REGISTER MOBILE NUMBER: ${payload}`);

            const apiRes = await utilFunction.postMethod4(requestUrl, TOKEN, payload);

            commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `RESPONSE REGISTER MOBILE NUMBER: ${apiRes}`);

            const BusinessInfo = safeJsonParse(apiRes);

            if (BusinessInfo && BusinessInfo.success != null && BusinessInfo.success) {
                response.data = BusinessInfo;
                response.responseCode = '00';
                response.responseMessage = 'Mobile Number Register Successfully';
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        response.responseCode = '02';
        response.responseMessage = ex.message;
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `facebookRegisterMobileNumber error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

// =============================================================================
// 5. POST /v1/facebookSubscribe
// Subscribes a WABA to receive webhooks via Meta's /subscribed_apps.
// Converted from C# facebookSubscribeV1 (lines 359–427).
// =============================================================================
router.post('/v1/facebookSubscribe', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Failed to Subscribe' };
    try {
        // Authorization check
        const authHeader = req.headers['authorization'];
        const authObj = await AccountServices.authorization(authHeader, req.ip);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'Unauthorized';
            return res.status(200).json(response);
        }

        const spResObj = await AccountServices.getWhatsappCredentials(req.body.userid, '');

        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `facebookSubscribe request: ${JSON.stringify(req.body)}`);

        if (spResObj && spResObj.length > 0) {
            const spResObj1 = spResObj[0];
            const TOKEN = spResObj1.token;

            const requestUrl = `https://graph.facebook.com/v21.0/${spResObj1.business_acc_id}/subscribed_apps`;

            const apiRes = await utilFunction.postMethod4(requestUrl, TOKEN, '{}');

            commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `RESPONSE SUBSCRIBE: ${apiRes}`);

            const BusinessInfo = safeJsonParse(apiRes);

            if (BusinessInfo && BusinessInfo.success != null && BusinessInfo.success) {
                response.data = BusinessInfo;
                response.responseCode = '00';
                response.responseMessage = 'Subscribed Successfully';
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        response.responseCode = '02';
        response.responseMessage = ex.message;
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `facebookSubscribe error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

// =============================================================================
// 6. POST /v2.0/facebookRegisterMobileNumber
// V2 — uses caller-provided PIN instead of hardcoded one.
// Converted from C# facebookRegisterMobileNumberV2 (lines 429–507).
// =============================================================================
router.post('/v2.0/facebookRegisterMobileNumber', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Failed' };
    try {
        // Authorization check
        const authHeader = req.headers['authorization'];
        const authObj = await AccountServices.authorization(authHeader, req.ip);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'Unauthorized';
            return res.status(200).json(response);
        }

        const spResObj = await AccountServices.getWhatsappCredentials(req.body.userid, '');

        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `facebookRegisterMobileNumberV2 request: ${JSON.stringify(req.body)}`);

        if (spResObj && spResObj.length > 0) {
            const spResObj1 = spResObj[0];
            const TOKEN = spResObj1.token;

            const requestUrl = `https://graph.facebook.com/v21.0/${spResObj1.phone_no_id}/register`;

            const payload = JSON.stringify({
                pin: req.body.pin,
                messaging_product: 'whatsapp'
            });

            commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `REQUEST REGISTER MOBILE NUMBER V2: ${payload}`);

            const apiRes = await utilFunction.postMethod4(requestUrl, TOKEN, payload);

            commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `RESPONSE REGISTER MOBILE NUMBER V2: ${apiRes}`);

            const BusinessInfo = safeJsonParse(apiRes);

            if (BusinessInfo && BusinessInfo.success != null && BusinessInfo.success) {
                response.data = BusinessInfo;
                response.responseCode = '00';
                response.responseMessage = 'Mobile Number Register Successfully';
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        response.responseCode = '02';
        response.responseMessage = ex.message;
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `facebookRegisterMobileNumberV2 error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

// =============================================================================
// 7. POST /v1/facebookDeregisterMobileNumber
// Deregisters a WhatsApp phone number.
// Converted from C# facebookDeregisterMobileNumberV1 (lines 509–580).
// NOTE: C# success message says "Register" instead of "Deregister" — replicated.
// =============================================================================
router.post('/v1/facebookDeregisterMobileNumber', async (req, res) => {
    const response = { responseCode: '01', responseMessage: 'Failed' };
    try {
        // Authorization check
        const authHeader = req.headers['authorization'];
        const authObj = await AccountServices.authorization(authHeader, req.ip);
        if (!authObj || authObj.length === 0 || (authObj[0].Id && authObj[0].Id.includes('401'))) {
            response.responseCode = '401';
            response.responseMessage = authObj && authObj.length > 0 ? authObj[0].Id.split('|')[1] : 'Unauthorized';
            return res.status(200).json(response);
        }

        const spResObj = await AccountServices.getWhatsappCredentials(req.body.userid, '');

        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `facebookDeregisterMobileNumber request: ${JSON.stringify(req.body)}`);

        if (spResObj && spResObj.length > 0) {
            const spResObj1 = spResObj[0];
            const TOKEN = spResObj1.token;

            const requestUrl = `https://graph.facebook.com/v21.0/${spResObj1.phone_no_id}/deregister`;

            // C# uses phone_no_id substring(0,10) as pin
            const payload = JSON.stringify({
                pin: spResObj1.phone_no_id.substring(0, 10)
            });

            const apiRes = await utilFunction.postMethod4(requestUrl, TOKEN, payload);

            const BusinessInfo = safeJsonParse(apiRes);

            // NOTE: C# typo — says "Register" instead of "Deregister". Replicated for parity.
            if (BusinessInfo && BusinessInfo.success) {
                response.data = BusinessInfo;
                response.responseCode = '00';
                response.responseMessage = 'Mobile Number Register Successfully';
            }
        }

        return res.status(200).json(response);
    } catch (ex) {
        response.responseCode = '02';
        response.responseMessage = ex.message;
        commonFunction.writeLog(LOG_LOCATION, CONTROLLER_NAME, `facebookDeregisterMobileNumber error: ${ex.toString()}`);
        return res.status(200).json(response);
    }
});

module.exports = router;
