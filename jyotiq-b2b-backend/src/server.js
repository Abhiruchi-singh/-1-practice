require('dotenv').config();

const http = require('http');
const createApp = require('./app');
const env = require('./config/env');
const { initializeEventRegistry } = require('./infrastructure/events/event-registry');
const { startOutboxDispatcher } = require('./infrastructure/events/event-dispatcher');
const { createEmailService } = require('./infrastructure/email/email.service');
// const { connectRedis } = require('./infrastructure/cache/redis-client');
// const { initSocketServer } = require('./infrastructure/events/socket-server');

const bootstrap = async () => {
  try {
    const emailService = createEmailService({
      smtpHost: env.smtpHost,
      smtpPort: Number(env.smtpPort),
      smtpSecure: env.smtpSecure === true || env.smtpSecure === 'true',
      smtpUser: env.smtpUser,
      smtpPassword: env.smtpPassword,
      fromEmail: env.fromEmail
    });

    const app = createApp({
      emailService
    });

    const httpServer = http.createServer(app);

    // Initialize Redis client connection
    // await connectRedis();

    // Initialize Socket.io server with Redis adapter
    // await initSocketServer(httpServer);

    // Marketing WebSocket (from grovit-marketing-api) — same HTTP server
    try {
      const marketingWs = require('./modules/marketing/websocket/wsManager');
      marketingWs.init(httpServer);
      console.log('Marketing WebSocket initialized');
    } catch (wsErr) {
      console.warn('Marketing WebSocket init skipped:', wsErr.message);
    }

    if (process.env.META_APP_SECRET && process.env.WA_VERIFY_TOKEN) {
      require('./modules/marketing/services/Whatsapp/whatsappCallbacks').startCallbackDispatcher();
    }

    initializeEventRegistry();
    startOutboxDispatcher();

    // Email campaign scheduler — picks up 'queued' campaigns at their scheduled_at time
    try {
      require('./modules/marketing/services/Email/emailCampaignServices').startScheduler();
    } catch (schedErr) {
      console.warn('Email campaign scheduler init skipped:', schedErr.message);
    }

    // WhatsApp campaign scheduler — OFF unless WHATSAPP_CAMPAIGN_SCHEDULER_ENABLED=true
    // (and stays read-only unless CAMPAIGN_RUN_DRY_RUN=false)
    try {
      require('./modules/marketing/services/Campaign/campaignRunner').startScheduler();
    } catch (schedErr) {
      console.warn('WhatsApp campaign scheduler init skipped:', schedErr.message);
    }

    // Booking bot reminder scheduler — OFF unless BOOKING_BOT_SCHEDULER_ENABLED=true
    try {
      require('./modules/booking-bot/bookingBot.scheduler').startScheduler();
    } catch (botErr) {
      console.warn('Booking bot scheduler init skipped:', botErr.message);
    }

    // Core usage reporter — OFF unless CORE_USAGE_INGEST_URL is set
    try {
      require('./modules/core-sso/core-usage-reporter').startScheduler();
    } catch (reportErr) {
      console.warn('Core usage reporter init skipped:', reportErr.message);
    }

    httpServer.listen(env.port, () => {
      console.log(`${env.appName} running on port ${env.port}`);
    });
  } catch (error) {
    console.error('Failed to bootstrap application:', error);
    process.exit(1);
  }
};

bootstrap();