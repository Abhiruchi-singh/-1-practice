const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const routes = require('./routes');
const cdnRoutes = require('./routes/cdn');
const { notFoundMiddleware, errorMiddleware } = require('./middlewares/error.middleware');
const controllerLogger = require('./middlewares/controller-logger.middleware');

const createApp = ({ emailService } = {}) => {
  const app = express();

  app.locals.emailService = emailService;

  app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  }));
  app.use((req, res, next) => {
    if (req.headers['access-control-request-private-network']) {
      res.setHeader('Access-Control-Allow-Private-Network', 'true');
    }
    next();
  });
  // app.use(helmet({
  //   crossOriginResourcePolicy: { policy: 'cross-origin' }
  // }));

  // app.use(helmet({
  //   crossOriginResourcePolicy: false
  // }));
  app.use(cors({
    origin: true,
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Accept',
      'Origin',
      'X-Requested-With',
      'x-tenant-id',
      'X-Tenant-Id'
    ],
    exposedHeaders: ['Content-Disposition'],
    optionsSuccessStatus: 204
  }));
  app.use(morgan('dev'));
  // 15mb to support marketing bulk uploads / media payloads
  app.use(express.json({ limit: '15mb', verify: (req, res, buffer) => {
    const path = req.originalUrl.split('?')[0];
    // Exact bytes kept for signature checks: Meta's webhook, Razorpay's webhook, and Core's contact sync (body_sha256).
    if (path === '/api/whatsapp/webhook' || path === '/api/auth/core/contacts' || path === '/api/auth/core/analytics/scoped-report' || path === '/api/payments/webhooks/razorpay' || path.startsWith('/api/auth/core/gateway')) req.rawBody = Buffer.from(buffer);
  } }));
  app.use(express.urlencoded({ extended: true, limit: '15mb', parameterLimit: 100000 }));

  app.use(controllerLogger());

  app.use((req, res, next) => {
    req.emailService = app.locals.emailService;
    next();
  });

  app.use('/w', cdnRoutes);
  app.use('/api', routes);

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
};

module.exports = createApp;
