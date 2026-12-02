const env = require('../../config/env');

const isDev = env.nodeEnv === 'development' || !env.nodeEnv;

const formatMeta = (meta) => {
  if (!meta || Object.keys(meta).length === 0) return '';
  return ` | Meta: ${JSON.stringify(meta)}`;
};

const logger = {
  info: (message, meta = {}) => {
    if (isDev) {
      console.log(`[INFO] ${new Date().toISOString()} - ${message}${formatMeta(meta)}`);
    } else {
      console.log(JSON.stringify({ timestamp: new Date().toISOString(), level: 'INFO', message, ...meta }));
    }
  },
  warn: (message, error, meta = {}) => {
    const errorMsg = error ? error.message || String(error) : undefined;
    if (isDev) {
      console.warn(`[WARN] ${new Date().toISOString()} - ${message}${errorMsg ? ` | Error: ${errorMsg}` : ''}${formatMeta(meta)}`);
    } else {
      console.warn(JSON.stringify({ 
        timestamp: new Date().toISOString(), 
        level: 'WARN', 
        message, 
        error: errorMsg,
        ...meta 
      }));
    }
  },
  error: (message, error, meta = {}) => {
    const errorDetails = error ? { message: error.message, stack: error.stack } : undefined;
    if (isDev) {
      console.error(`[ERROR] ${new Date().toISOString()} - ${message}${errorDetails ? ` | Error: ${errorDetails.message}\n${errorDetails.stack}` : ''}${formatMeta(meta)}`);
    } else {
      console.error(JSON.stringify({ 
        timestamp: new Date().toISOString(), 
        level: 'ERROR', 
        message, 
        error: errorDetails,
        ...meta 
      }));
    }
  }
};

module.exports = logger;
