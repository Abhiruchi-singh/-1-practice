const qrService = require('./qr-codes.service');
const { sendSuccess , sendError } = require('../../common/utils/api-response');

const createQrCode = async (req, res, next) => {
  try {
    const result = await qrService.createQrCode(req.body, req.user, {
      ipAddress: req.ip
    });

    return sendSuccess(res, result, 'QR code created successfully.', 201);
  } catch (error) {
    return sendError(
      res,
      error.responseCode || '01',
      error.message || 'Failed to create QR code.',
      error.statusCode || 400,
      error.data || null
    );
  }
};

const getTenantQrCodes = async (req, res, next) => {
  try {
    const result = await qrService.getTenantQrCodes(
      req.params.tenantId,
      req.query.qrType || null
    );

    return sendSuccess(res, result, 'QR codes fetched successfully.', 200);
  } catch (error) {
    return sendError(
      res,
      error.responseCode || '01',
      error.message || 'Failed to fetch QR codes.',
      error.statusCode || 400,
      error.data || null
    );
  }
};

const extendQrValidity = async (req, res, next) => {
  try {
    const result = await qrService.extendQrValidity(
      req.params.qrId,
      req.body,
      req.user
    );

    return sendSuccess(res, result, 'QR validity extended successfully.', 200);
  } catch (error) {
    return sendError(
      res,
      error.responseCode || '01',
      error.message || 'Failed to extend QR validity.',
      error.statusCode || 400,
      error.data || null
    );
  }
};

const validateQrScan = async (req, res, next) => {
  try {
    const result = await qrService.validateQrScan(req.params.qrToken, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'] || null
    });

    if (result.validationStatus === 'VALID') {
      return sendSuccess(res, result, 'QR is valid.', 200);
    }

    return sendError(
      res,
      result.responseCode,
      result.responseMessage,
      410,
      result
    );
  } catch (error) {
    return sendError(
      res,
      error.responseCode || '01',
      error.message || 'QR validation failed.',
      error.statusCode || 400,
      error.data || null
    );
  }
};

const sendQR = async (req, res, next) => {
  try {
    const result = await qrService.sendQR({
      tenantId : req.params.tenantId,
      mobileNumber : req.body.mobileNumber,
      qrUrl : req.body.qrUrl
    });

    return sendSuccess(res, result, 'QR sent successfully.', 200);
  } catch (error) {
    return sendError(
      res,
      error.responseCode || '01',
      error.message || 'Failed to send QR.',
      error.statusCode || 400,
      error.data || null
    );
  }
};

module.exports = {
  createQrCode,
  getTenantQrCodes,
  extendQrValidity,
  validateQrScan,
  sendQR
};