// src/modules/influencer/influencer.routes.js
const express = require('express');
const router = express.Router();
const ctrl = require('./influencer.controller');
const authMiddleware = require('../../middlewares/auth.middleware');

// ── Public (no auth) ──────────────────────────────────────────────────────
// Resolve token from referral link URL
router.get('/referral/resolve', ctrl.resolveReferralLink);

// Validate a code before order creation (called from catalog frontend)
router.get('/referral/validate', ctrl.validateReferralCode);

// ── Authenticated ─────────────────────────────────────────────────────────

// Influencer management (tenant admin / super admin only)
router.post('/',authMiddleware, ctrl.createInfluencer);
router.get('/',authMiddleware, ctrl.listInfluencers);
router.post('/:influencerId/tenants', ctrl.assignTenant);
router.get('/tenants',authMiddleware, ctrl.getAssignedTenants);

// Referral codes (tenant admin OR influencer themselves)
router.post('/referral/codes', authMiddleware, ctrl.createReferralCode);
router.get('/referral/codes', authMiddleware, ctrl.listReferralCodes);

// Commission summary
router.get('/:influencerId/commission', authMiddleware, ctrl.getCommissionSummary);



module.exports = router;