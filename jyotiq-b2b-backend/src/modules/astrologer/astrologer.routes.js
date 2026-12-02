const express = require('express');
const authMiddleware = require('../../middlewares/auth.middleware');
const ctrl = require('./astrologer.controller');
const v = require('./astrologer.validator');

const router = express.Router();

router.post('/', authMiddleware, v.validateCreate, ctrl.createAstrologer);
router.get('/tenants/:tenantId', authMiddleware, ctrl.listAstrologers);
router.get('/:userId', authMiddleware, ctrl.getAstrologerById);
router.put('/:userId', authMiddleware, v.validateUpdate, ctrl.updateAstrologer);
router.patch('/:userId/status', authMiddleware, ctrl.updateAstrologerStatus);
router.delete('/:userId', authMiddleware, ctrl.deleteAstrologer);
router.get('/:userId/services', authMiddleware, ctrl.getAstrologerServices);

module.exports = router;