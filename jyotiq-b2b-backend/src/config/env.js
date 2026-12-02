/*
 * Dedicated Razorpay credentials.
 * RAZORPAY_MODE=test|live picks which pair is active. When the dedicated
 * vars are not set, it falls back to the legacy RAZORPAY_KEY_ID / _SECRET /
 * _WEBHOOK_SECRET vars so existing deployments keep working.
 */
const razorpayMode = (process.env.RAZORPAY_MODE || '').toLowerCase();
const razorpayTest = {
  keyId: process.env.RAZORPAY_TEST_KEY_ID,
  keySecret: process.env.RAZORPAY_TEST_KEY_SECRET,
  webhookSecret: process.env.RAZORPAY_TEST_WEBHOOK_SECRET
};
const razorpayLive = {
  keyId: process.env.RAZORPAY_LIVE_KEY_ID,
  keySecret: process.env.RAZORPAY_LIVE_KEY_SECRET,
  webhookSecret: process.env.RAZORPAY_LIVE_WEBHOOK_SECRET
};
const razorpayActive = razorpayMode === 'live'
  ? razorpayLive
  : razorpayMode === 'test'
    ? razorpayTest
    : null;

const razorpayKeyId = (razorpayActive && razorpayActive.keyId) || process.env.RAZORPAY_KEY_ID;
const razorpayKeySecret = (razorpayActive && razorpayActive.keySecret) || process.env.RAZORPAY_KEY_SECRET;
const razorpayWebhookSecret = (razorpayActive && razorpayActive.webhookSecret) || process.env.RAZORPAY_WEBHOOK_SECRET;

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4000),
  appName: process.env.APP_NAME || 'Jyotiq B2B Backend',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'grovit_uat_db',
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
    queueLimit: 0
  },
  jwtSecret: process.env.JWT_SECRET || 'change_me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  outboxBatchSize: Number(process.env.OUTBOX_BATCH_SIZE || 50),
  outboxPollIntervalMs: Number(process.env.OUTBOX_POLL_INTERVAL_MS || 5000),

  smtpHost: process.env.SMTP_HOST,
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpSecure: process.env.SMTP_SECURE,
  smtpUser: process.env.SMTP_USER,
  smtpPassword: process.env.SMTP_PASSWORD,
  fromEmail: process.env.FROM_EMAIL,

  // Resolved active Razorpay pair (mode-based, or legacy env fallback).
  razorpayKeyId,
  razorpayKeySecret,
  razorpayWebhookSecret,
  razorpay: {
    mode: razorpayMode || 'default',
    test: razorpayTest,
    live: razorpayLive,
    keyId: razorpayKeyId,
    keySecret: razorpayKeySecret,
    webhookSecret: razorpayWebhookSecret
  },

  // Design Studio API keys
  openaiApiKey: process.env.OPENAI_API_KEY,

  // Chatbot configuration
  cdnServerPort: Number(process.env.CDN_SERVER_PORT || 3001),
  chatUiUrl: process.env.CHAT_UI_URL || 'http://localhost:3000',
  apiUrl: process.env.API_URL || 'http://localhost:4000',
  scraperTimeoutMs: Number(process.env.SCRAPER_TIMEOUT_MS || 30000),
  maxScrapeJobsPerHour: Number(process.env.MAX_SCRAPE_JOBS_PER_HOUR || 5),
  wsPort: Number(process.env.WS_PORT || 4001),
  rateLimitMessagesPerMin: Number(process.env.RATE_LIMIT_MESSAGES_PER_MIN || 60),
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 60000),
  razorpayIntegratedCheckoutUrl: process.env.RAZORPAY_INTEGRATED_CHECKOUT_URL,
  mercadoPagoToken: process.env.MERCADO_PAGO_TOKEN,

  // "Sign in with Finance / Pandit Sathi" through Core's central login (OIDC).
  // Off unless CORE_SSO_ISSUER, CORE_SSO_CLIENT_SECRET and CORE_SSO_REDIRECT_URI are all set.
  coreSso: {
    issuer: (process.env.CORE_SSO_ISSUER || '').replace(/\/+$/, ''),
    clientId: process.env.CORE_SSO_CLIENT_ID || 'grovit',
    clientSecret: process.env.CORE_SSO_CLIENT_SECRET || '',
    // Backend URL Core sends the browser back to, e.g. https://api.example.com/api/auth/core/callback
    redirectUri: process.env.CORE_SSO_REDIRECT_URI || '',
    // Grovit frontend, e.g. https://grovit.example.com (no trailing slash)
    appUrl: (process.env.GROVIT_APP_URL || 'http://localhost:5173').replace(/\/+$/, '')
  },

  // Daily usage push to Core for CORE-sourced tenants (billing category A usage
  // lines). OFF unless CORE_USAGE_INGEST_URL is set; the token is agreed with Core.
  coreUsageReport: {
    ingestUrl: process.env.CORE_USAGE_INGEST_URL || '',
    token: process.env.CORE_USAGE_INGEST_TOKEN || '',
    intervalMs: Number(process.env.CORE_USAGE_REPORT_INTERVAL_MS || 6 * 60 * 60 * 1000)
  }
};
