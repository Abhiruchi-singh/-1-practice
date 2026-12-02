const express = require('express');
const asyncHandler = require('../../common/utils/async-handler');
const { sendSuccess } = require('../../common/utils/api-response');
const coreSsoService = require('./core-sso.service');
const coreSsoProvisioning = require('./core-sso.provisioning');
const coreSsoContacts = require('./core-sso.contacts');
const coreSsoAnalytics = require('./core-sso.analytics');
const scopedAnalytics = require('./core-sso.scoped-analytics');
const coreSsoUsage = require('./core-sso.usage');

const router = express.Router();

// Browser redirects (not JSON): Grovit login button / Finance panel's Grovit link -> Core -> back here.
router.get('/start', async (req, res) => {
  try {
    await coreSsoService.start(req, res);
  } catch (error) {
    console.error('core-sso start failed:', error.message);
    res.redirect(302, coreSsoService.loginErrorUrl('unavailable'));
  }
});
router.get('/callback', asyncHandler(coreSsoService.callback));

// Frontend trades the one-time ticket for the same response as POST /auth/login.
router.post('/exchange', asyncHandler(async (req, res) => {
  const result = await coreSsoService.exchange(req.body && req.body.ticket, {
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'] || null
  });
  return sendSuccess(res, result, 'Login successful.', 200);
}));

// The Grovit app trades the one-time token the Saarthi app got from Core for Grovit's normal login
// response. Errors carry a stable `data.reason`; on any of them the app shows its login screen.
router.post('/mobile/exchange', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const result = await coreSsoService.mobileExchange(req.body && req.body.token, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'] || null
    });
    return sendSuccess(res, result, 'Login successful.', 200);
  } catch (error) {
    const status = error.statusCode && error.statusCode < 600 ? error.statusCode : 500;
    if (status >= 500) console.error('core-sso mobile exchange failed:', error.message);
    const reason = error.ssoReason || (status === 401 ? 'invalid_token' : 'failed');
    return res.status(status).json({ responseCode: '01', responseMessage: error.message, data: { reason } });
  }
});

// OIDC Back-Channel Logout 1.0: Core POSTs logout_token (form-encoded) when the person signs out
// anywhere, or when staff switch Grovit off for their Business.
router.post('/backchannel-logout', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    await coreSsoService.backchannelLogout(req.body && req.body.logout_token);
    return res.status(200).end();
  } catch (error) {
    console.error('core-sso back-channel logout rejected:', error.message);
    return res.status(400).json({ error: 'invalid_request' });
  }
});

// Server-to-server from Core, authenticated by a short-lived JWT Core signs with its login key.
// Super admin switched Grovit on/off for a Business or changed its plan.
router.post('/provision', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const result = await coreSsoProvisioning.provision(req.body && req.body.token, { ipAddress: req.ip });
    return res.status(200).json(result);
  } catch (error) {
    const status = error.statusCode && error.statusCode < 500 ? error.statusCode : 500;
    console.error('core-sso provisioning failed:', error.provisionReason || '', error.message);
    return res.status(status).json({ error: error.provisionReason || 'failed', message: error.message });
  }
});

const bearer = (req) => {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : '';
};

const syncFailure = (res, error) => {
  const status = error.statusCode && error.statusCode < 500 ? error.statusCode : 500;
  if (status >= 500) console.error('core-sso contacts failed:', error.message);
  return res.status(status).json({ error: error.syncReason || (status === 401 ? 'invalid_token' : 'failed'), message: error.message });
};

// Server-to-server from Core: a batch of the Business's Clients, to create/update as contacts.
router.post('/contacts', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    return res.status(200).json(await coreSsoContacts.applyContacts(bearer(req), req.rawBody, req.body));
  } catch (error) {
    return syncFailure(res, error);
  }
});

// Server-to-server from Core: linked contacts that opted out in Grovit since `since` (epoch seconds).
router.get('/contacts/opt-outs', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    return res.status(200).json({ opt_outs: await coreSsoContacts.listOptOuts(bearer(req), req.query.since) });
  } catch (error) {
    return syncFailure(res, error);
  }
});

// Server-to-server from Core: read-only campaign analytics for the Business named in the token.
const analyticsRoute = (handler) => async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    return res.status(200).json({ data: await handler(req) });
  } catch (error) {
    return syncFailure(res, error);
  }
};
router.get('/analytics/overview', analyticsRoute((req) => coreSsoAnalytics.overview(bearer(req), req.query)));
router.get('/analytics/capabilities', analyticsRoute((req) => scopedAnalytics.capabilities(bearer(req))));
router.post('/analytics/scoped-report', analyticsRoute((req) => scopedAnalytics.scopedReport(bearer(req), req.rawBody, req.body)));
router.get('/analytics/daily', analyticsRoute((req) => coreSsoAnalytics.daily(bearer(req), req.query)));
router.get('/analytics/filter-options', analyticsRoute((req) => coreSsoAnalytics.filterOptions(bearer(req), req.query)));
router.get('/analytics/campaigns', analyticsRoute((req) => coreSsoAnalytics.campaigns(bearer(req))));
router.get('/analytics/campaigns/:id', analyticsRoute((req) => coreSsoAnalytics.campaign(bearer(req), req.params.id)));

// Server-to-server from Core: read-only usage counters + member roster, and the
// effective entitlements of the Business named in the token (billing category A).
router.get('/usage', analyticsRoute((req) => coreSsoUsage.usage(bearer(req))));
router.get('/entitlements', analyticsRoute((req) => coreSsoUsage.entitlements(bearer(req))));

// Active Grovit plans, for the plan picker on Core's super admin panel.
router.get('/plans', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const header = req.headers.authorization || '';
  try {
    const plans = await coreSsoProvisioning.listPlans(header.startsWith('Bearer ') ? header.slice(7) : '');
    return res.status(200).json({ plans });
  } catch (error) {
    return res.status(error.statusCode && error.statusCode < 500 ? error.statusCode : 500).json({ error: 'invalid_request' });
  }
});

module.exports = router;
