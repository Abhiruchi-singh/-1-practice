const fs = require('fs');
const path = require('path');

const LOG_DIR = path.join(process.cwd(), 'logs');

if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

const sanitize = (obj) => {
  if (!obj || typeof obj !== 'object') return obj;

  const clone = Array.isArray(obj) ? [...obj] : { ...obj };

  const hiddenKeys = [
    'password',
    'passwordHash',
    'token',
    'accessToken',
    'refreshToken',
    'authorization',
    'otp'
  ];

  for (const key of Object.keys(clone)) {
    if (hiddenKeys.includes(key)) {
      clone[key] = '******';
    } else if (clone[key] && typeof clone[key] === 'object') {
      clone[key] = sanitize(clone[key]);
    }
  }

  return clone;
};

const getControllerName = (req) => {
  const fullPath = (req.originalUrl || req.baseUrl || '').split('?')[0];
  const parts = fullPath.split('/').filter(Boolean);

  // Example:
  // /api/notifications/me/unread-count
  // parts = ['api', 'notifications', 'me', 'unread-count']

  if (!parts.length) return 'root';

  if (parts[0].toLowerCase() === 'api' && parts[1]) {
    return parts[1].replace(/[^a-zA-Z0-9-_]/g, '_').toLowerCase();
  }

  return parts[0].replace(/[^a-zA-Z0-9-_]/g, '_').toLowerCase();
};

const appendLog = async (fileName, content) => {
  const filePath = path.join(LOG_DIR, `${fileName}.txt`);
  await fs.promises.appendFile(filePath, content + '\n\n', 'utf8');
};

const controllerLogger = () => {
  return (req, res, next) => {
    const startTime = Date.now();
    const controllerName = getControllerName(req);

    const requestBody = sanitize(req.body || {});
    const requestQuery = sanitize(req.query || {});
    const requestParams = sanitize(req.params || {});
    const requestHeaders = sanitize({
      'content-type': req.headers['content-type'],
      'user-agent': req.headers['user-agent'],
      authorization: req.headers['authorization']
    });

    let responseBody = null;

    const originalJson = res.json.bind(res);
    const originalSend = res.send.bind(res);

    res.json = function (body) {
      responseBody = body;
      return originalJson(body);
    };

    res.send = function (body) {
      responseBody = body;
      return originalSend(body);
    };

    res.on('finish', async () => {
      try {
        const durationMs = Date.now() - startTime;

        const logEntry = [
          '==================================================',
          `Time        : ${new Date().toISOString()}`,
          `Controller   : ${controllerName}`,
          `Method       : ${req.method}`,
          `URL          : ${req.originalUrl}`,
          `IP           : ${req.ip || req.connection?.remoteAddress || ''}`,
          `Status       : ${res.statusCode}`,
          `Duration(ms) : ${durationMs}`,
          `Params       : ${JSON.stringify(requestParams, null, 2)}`,
          `Query        : ${JSON.stringify(requestQuery, null, 2)}`,
          `Headers      : ${JSON.stringify(requestHeaders, null, 2)}`,
          `Request Body : ${JSON.stringify(requestBody, null, 2)}`,
          `Response     : ${
            typeof responseBody === 'string'
              ? responseBody
              : JSON.stringify(sanitize(responseBody), null, 2)
          }`
        ].join('\n');

        await appendLog(controllerName, logEntry);
      } catch (err) {
        console.error('Controller logger failed:', err.message);
      }
    });

    next();
  };
};

module.exports = controllerLogger;