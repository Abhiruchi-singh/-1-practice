const { callProcedure } = require('../../infrastructure/database/stored-procedure');

const createQrCode = async (payload, connection = null) => {
  const result = await callProcedure(
    'sp_qr_create',
    [
      payload.tenantId,
      payload.qrCode,
      payload.qrToken,
      payload.qrType,
      payload.sourceValue,
      payload.targetValue,
      payload.qrLink,
      payload.startDateTime,
      payload.endDateTime,
      payload.createdBy
    ],
    connection
  );

  return result?.[0]?.[0] || null;
};

const getTenantQrCodes = async (
  tenantId,
  qrType = null,
  connection = null
) => {
  const result = await callProcedure(
    'sp_qr_get_list',
    [tenantId, qrType],
    connection
  );

  return result?.[0] || [];
};

const getQrCodeById = async (
  qrId,
  connection = null
) => {
  const result = await callProcedure(
    'sp_qr_get_by_id',
    [qrId],
    connection
  );

  return result?.[0]?.[0] || null;
};

const getQrCodeByToken = async (
  qrToken,
  connection = null
) => {
  const result = await callProcedure(
    'sp_qr_get_by_token',
    [qrToken],
    connection
  );

  return result?.[0]?.[0] || null;
};

const extendQrValidity = async (
  qrId,
  endDateTime,
  extendedBy,
  connection = null
) => {
  const result = await callProcedure(
    'sp_qr_extend_validity',
    [qrId, endDateTime, extendedBy],
    connection
  );

  return result?.[0]?.[0] || null;
};

const markQrScan = async (
  qrId,
  connection = null
) => {
  const result = await callProcedure(
    'sp_qr_mark_scan',
    [qrId],
    connection
  );

  return result?.[0]?.[0] || null;
};

module.exports = {
  createQrCode,
  getTenantQrCodes,
  getQrCodeById,
  getQrCodeByToken,
  extendQrValidity,
  markQrScan
};