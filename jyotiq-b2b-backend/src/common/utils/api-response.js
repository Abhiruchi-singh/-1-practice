const sendSuccess = (res, data = {}, responseMessage = 'Request successful.', statusCode = 200) => {
  return res.status(statusCode).json({
    responseCode: '00',
    responseMessage,
    data
  });
};

const sendError = (res, responseCode = '01', responseMessage = 'Something went wrong.', statusCode = 400, data = null , debugResponse = "") => {
  return res.status(statusCode).json({
    responseCode,
    responseMessage,
    data,
    debugMessage : debugResponse
  });
};

module.exports = {
  sendSuccess,
  sendError
};