const asyncHandler = require('../../common/utils/async-handler');
const { sendSuccess } = require('../../common/utils/api-response');
const uploadService = require('./upload.service');


const uploadFile = asyncHandler(async (req, res) => {
  const result = await uploadService.uploadFile(
    req.body,
    req.user,
    { ipAddress: req.ip }
  );

  return sendSuccess(res, result, 'file uploaded successfully.', 200);
});

const getAllMedia = asyncHandler(async (req, res) => {
  const tenantId = req.params.tenantId;
  const result = await uploadService.getAllMedia(
    {tenantId:tenantId},
    req.user,
    { ipAddress: req.ip }
  );

  return sendSuccess(res, result.data, 'files fetched successfully.', 200);
});

module.exports = {
uploadFile,
getAllMedia
};