const crypto = require('crypto');
const dns = require('dns').promises;
const https = require('https');
const net = require('net');
const axios = require('axios');
const db = require('../../config/db');
const AppError = require('../../../../common/errors/app-error');

const blocked = new net.BlockList();
for (const [address, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15],
  ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]
]) blocked.addSubnet(address, prefix, 'ipv4');
for (const [address, prefix] of [['::', 128], ['::1', 128], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8], ['2001:db8::', 32]]) blocked.addSubnet(address, prefix, 'ipv6');

async function callbackTarget(value) {
  let url;
  try { url = new URL(value); } catch { throw new AppError('Invalid callback URL.', 400, '01'); }
  const allowed = (process.env.WA_CALLBACK_ALLOWED_HOSTS || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
  if (url.protocol !== 'https:' || (url.port && url.port !== '443') || url.username || url.password || !allowed.includes(url.hostname.toLowerCase()) || net.isIP(url.hostname)) {
    throw new AppError('Callback URL must be HTTPS on an approved public host.', 400, '01');
  }
  const addresses = await dns.lookup(url.hostname, { all: true });
  if (!addresses.length || addresses.some(({ address, family }) => (family === 6 && address.toLowerCase().startsWith('::ffff:')) || blocked.check(address, family === 4 ? 'ipv4' : 'ipv6'))) {
    throw new AppError('Callback host must resolve only to public addresses.', 400, '01');
  }
  return { url, address: addresses[0].address, family: addresses[0].family };
}

async function registerCallback(tenantId, url) {
  await callbackTarget(url);
  const secret = crypto.randomBytes(32).toString('hex');
  await db.query('INSERT INTO wa_api_callbacks (tenant_id, callback_url, signing_secret) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE callback_url = VALUES(callback_url), signing_secret = VALUES(signing_secret)', [tenantId, url, secret]);
  return { url, signingSecret: secret };
}

/**
 * Core's one webhook for every tenant linked to a Core Business: CORE_WA_CALLBACK_URL, signed with
 * CORE_WA_CALLBACK_SECRET. The secret lives only in this server's config and Core's; no API returns it.
 * Null when either is unset, so linked tenants fall back to their own registered callback.
 */
function coreDestination() {
  const url = (process.env.CORE_WA_CALLBACK_URL || '').trim();
  const secret = (process.env.CORE_WA_CALLBACK_SECRET || '').trim();
  return url && secret ? { callback_url: url, signing_secret: secret } : null;
}

/** True when the tenant's events go to Core: Core's webhook is configured and the tenant was made for a
 * Core Business that has Grovit switched on (core_business_provisioning). */
async function isLinkedToCore(tenantId) {
  if (!coreDestination()) return false;
  const [rows] = await db.query('SELECT 1 FROM core_business_provisioning WHERE tenant_id = ? AND enabled = 1 LIMIT 1', [tenantId]);
  return rows.length > 0;
}

async function dispatchPending() {
  // Only rows queued for a destination (target set). Other rows in this table, such as the chatbot's
  // dedup claims, have no target and are never sent.
  const [jobs] = await db.query('SELECT id, tenant_id, event_id, payload, target FROM wa_api_deliveries WHERE target IS NOT NULL AND delivered_at IS NULL AND attempts < 8 AND next_attempt_at <= NOW() AND (locked_until IS NULL OR locked_until < NOW()) ORDER BY id LIMIT 20');
  for (const job of jobs) {
    const [claimed] = await db.query('UPDATE wa_api_deliveries SET locked_until = DATE_ADD(NOW(), INTERVAL 1 MINUTE), attempts = attempts + 1 WHERE id = ? AND delivered_at IS NULL AND attempts < 8 AND (locked_until IS NULL OR locked_until < NOW())', [job.id]);
    if (!claimed.affectedRows) continue;
    try {
      let callback;
      if (job.target === 'core') {
        callback = coreDestination();
        if (!callback) throw new Error('Core callback not configured');
      } else {
        [[callback]] = await db.query('SELECT callback_url, signing_secret FROM wa_api_callbacks WHERE tenant_id = ?', [job.tenant_id]);
        if (!callback) throw new Error('No callback registered');
      }
      const { url, address, family } = await callbackTarget(callback.callback_url);
      const payload = typeof job.payload === 'string' ? JSON.parse(job.payload) : job.payload;
      const body = JSON.stringify({ eventId: job.event_id, ...payload });
      const timestamp = String(Math.floor(Date.now() / 1000));
      const signature = crypto.createHmac('sha256', callback.signing_secret).update(`${timestamp}.${body}`).digest('hex');
      await axios.post(url.href, body, {
        headers: { 'Content-Type': 'application/json', 'X-Grovit-Timestamp': timestamp, 'X-Grovit-Signature': `sha256=${signature}` },
        timeout: 5000, maxRedirects: 0, proxy: false,
        // Connect only to the address callbackTarget checked. Node 20+ asks for every address ({ all: true })
        // and needs an array then; a bare address makes it fail with "Invalid IP address: undefined".
        httpsAgent: new https.Agent({
          lookup: (_hostname, options, cb) => (options && options.all ? cb(null, [{ address, family }]) : cb(null, address, family))
        })
      });
      await db.query('UPDATE wa_api_deliveries SET delivered_at = NOW(), locked_until = NULL WHERE id = ?', [job.id]);
    } catch (error) {
      await db.query('UPDATE wa_api_deliveries SET locked_until = NULL, next_attempt_at = DATE_ADD(NOW(), INTERVAL LEAST(POWER(2, attempts) * 30, 3600) SECOND) WHERE id = ?', [job.id]);
      console.error('WhatsApp callback delivery failed', { eventId: job.event_id, error: error.message });
    }
  }
}

function startCallbackDispatcher() {
  const timer = setInterval(() => dispatchPending().catch(error => console.error('WhatsApp callback dispatcher failed', error.message)), 5000);
  timer.unref();
}

module.exports = { registerCallback, dispatchPending, startCallbackDispatcher, coreDestination, isLinkedToCore };
