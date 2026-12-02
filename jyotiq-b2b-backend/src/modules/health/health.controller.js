const { sendSuccess } = require('../../common/utils/api-response');

const getHealth = (req, res) => {
  return sendSuccess(
    res,
    {
      service: 'jyotiq-b2b-backend',
      status: 'UP'
    },
    'Request successful.',
    200
  );
};

module.exports = {
  getHealth
};