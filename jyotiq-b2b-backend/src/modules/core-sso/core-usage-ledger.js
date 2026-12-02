/**
 * Core usage ledger — invoice-grade message counts for Core billing.
 *
 * Grovit has three separate usage stores (tenant_quota, addon_user_usage and
 * usage_events) but none of them count actual message sends; they only meter
 * entities (contacts, templates, campaigns, users). The real send records live
 * in the marketing send-log tables, which is what this module reads:
 *
 *   WhatsApp : aks_whatsapp_logs      (one row per Meta send attempt, with
 *               sticky flags accepted/sent/delivered/read/failed/responded
 *               updated by the delivery-status webhook)
 *   SMS      : sms_send_log (single sends) + sms_campaign_recipient (campaigns)
 *   Email    : email_send_log (single sends) + email_campaign_recipients
 *
 * Identity: every log table is keyed by the marketing (prmoto) account id,
 * which tenants store as tenants.prmoto_id. That id is the us_code (e.g.
 * "A1001"), while some log tables write the numeric aks_user_login.pk_user_id
 * instead — so every query matches on BOTH ids to be safe.
 *
 * Billable rule (agreed with Core): rows where the provider accepted the send.
 *   WhatsApp: any of the accepted/sent/delivered/read flags set, or a live
 *             status — excluding failed, skipped, opted_out and the pre-send
 *             "queued" bookkeeping rows, which are identifiable because real
 *             campaign rows carry a numeric campaign_id while the bookkeeping
 *             inserts write the literal string 'CAMPAIGN'.
 *   SMS/Email: status 'sent' (provider accepted; delivery receipts do not
 *             exist — see the response `semantics` note).
 *
 * Timezone: Core bills by IST calendar month. The DB session offset is
 * measured once per report (UNIX_TIMESTAMP skew — works without MySQL tz
 * tables), then IST month bounds are translated into session wall-clock
 * bounds so plain `col >= ?` comparisons are exact on any server timezone.
 *
 * Every channel is independent: a schema surprise in one table surfaces as a
 * warning for that service only, never a silent zero and never a 500.
 */
const db = require('../../config/db');

const IST_OFFSET_MIN = 330;
const BILLABLE_WA_STATUSES = ['accepted', 'sent', 'delivered', 'read'];
const NON_BILLABLE_WA_STATUSES = ['submitted', 'skipped', 'failed', 'opted_out', 'pending'];

/**
 * IST calendar-month bounds for `YYYY-MM` (default: current IST month).
 * @returns {{start:string,end:string,month:string}} half-open [start, end)
 */
const istMonthBounds = (month) => {
  let year, mon;
  if (month && /^\d{4}-\d{2}$/.test(month)) {
    const [y, m] = month.split('-').map(Number);
    if (m >= 1 && m <= 12) { year = y; mon = m; }
  }
  if (!year) {
    const istNow = new Date(Date.now() + IST_OFFSET_MIN * 60000);
    year = istNow.getUTCFullYear();
    mon = istNow.getUTCMonth() + 1;
  }
  const pad = (n) => String(n).padStart(2, '0');
  const next = mon === 12 ? { y: year + 1, m: 1 } : { y: year, m: mon + 1 };
  return {
    month: `${year}-${pad(mon)}`,
    start: `${year}-${pad(mon)}-01 00:00:00`,
    end: `${next.y}-${pad(next.m)}-01 00:00:00`
  };
};

/**
 * Translate IST wall-clock bounds into DB-session wall-clock bounds.
 * Log timestamps are written with NOW() (session tz), so we measure the
 * session's UTC offset from the server and shift the bounds by the same
 * amount — no reliance on MySQL timezone tables.
 */
const sessionMonthBounds = async (bounds) => {
  const [[row]] = await db.query(
    'SELECT UNIX_TIMESTAMP(UTC_TIMESTAMP()) - UNIX_TIMESTAMP(NOW()) AS offset_sec'
  );
  const sessionOffsetMs = -(Number(row.offset_sec) || 0) * 1000;
  const shift = (istStr) => {
    const utcMs = Date.parse(istStr.replace(' ', 'T') + '+05:30');
    const d = new Date(utcMs + sessionOffsetMs);
    return d.toISOString().slice(0, 19).replace('T', ' ');
  };
  return { start: shift(bounds.start), end: shift(bounds.end) };
};

/**
 * Resolve a tenant's marketing identity: the us_code stored in
 * tenants.prmoto_id plus the numeric aks_user_login.pk_user_id.
 * @returns {{usCode:string, pkUserId:number|null}|null}
 */
const marketingIdentity = async (prmotoId) => {
  if (!prmotoId) return null;
  const [rows] = await db.query(
    `SELECT pk_user_id, us_code FROM aks_user_login
      WHERE us_code = ? OR pk_user_id = ? LIMIT 1`,
    [String(prmotoId), Number(prmotoId) || -1]
  );
  // resolved=false when the id isn't in aks_user_login: still count by the
  // raw us_code (log rows may be keyed by it directly), but flag the link so
  // the report can warn instead of silently trusting it.
  if (!rows.length) return { usCode: String(prmotoId), pkUserId: null, resolved: false };
  return { usCode: rows[0].us_code || String(prmotoId), pkUserId: rows[0].pk_user_id, resolved: true };
};

/** Both id forms as bind params; tables mix the two conventions. */
const idPair = (id) => [id.usCode, String(id.pkUserId ?? id.usCode)];

/** Does a table exist? Unknown log tables warn instead of crashing the report. */
const tableExists = async (name) => {
  const [rows] = await db.query(
    'SELECT COUNT(*) AS c FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?',
    [name]
  );
  return rows[0].c > 0;
};

/** Does a column exist? Lets us pick whichever date/status column the table has. */
const columnExists = async (table, column) => {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS c FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column]
  );
  return rows[0].c > 0;
};

/**
 * Count rows in a log table within the IST month for either id form.
 * @param {string} table
 * @param {string} userCol  userid column name
 * @param {Object} id       marketingIdentity result
 * @param {Object} bounds   istMonthBounds result
 * @param {string} dateCol  timestamp column
 * @param {string} extra    extra AND-clause (e.g. status filter)
 */
const countLogRows = async (table, userCol, id, bounds, dateExpr, extra = '') => {
  const [[row]] = await db.query(
    `SELECT COUNT(*) AS cnt FROM ${table}
      WHERE ${userCol} IN (?, ?)
        AND ${dateExpr} >= ?
        AND ${dateExpr} < ?
        ${extra}`,
    [...idPair(id), bounds.start, bounds.end]
  );
  return Number(row.cnt) || 0;
};

/**
 * WhatsApp billable sends for one marketing user in the IST month.
 * Counts each Meta-accepted send attempt once (retries are separate Meta
 * charges, so separate rows are correct). Excludes rows that never reached
 * Meta: failures, consent/governance skips, and the queued bookkeeping rows
 * identifiable by the literal 'CAMPAIGN' campaign_id.
 *
 * Two send paths exist and both must be counted:
 *   aks_whatsapp_logs — legacy campaign/template path (keyed by prmoto id)
 *   wa_api_messages   — newer WhatsApp API path (keyed by tenant_id; each
 *                       outbound row is a send attempt = a Meta charge)
 */
const whatsappUsage = async (id, tenantId, bounds, warnings) => {
  const legacyAvailable = id && (await tableExists('aks_whatsapp_logs'));
  let row = { billable: 0, failed: 0, excluded: 0 };

  if (legacyAvailable) {
    const statusFilter = NON_BILLABLE_WA_STATUSES.map(() => '?').join(',');
    const dateCol = (await columnExists('aks_whatsapp_logs', 'indate')) ? 'indate' : 'created_at';
    // Free service-window replies are not Meta-billable (same exclusion the
    // messaging-limit code uses); only apply it when the column exists.
    const categoryClause = (await columnExists('aks_whatsapp_logs', 'message_category'))
      ? "AND (message_category IS NULL OR LOWER(message_category) NOT IN ('service', 'user_initiated'))"
      : '';
    // The non-billable statuses stay INSIDE the billable CASE (not the WHERE)
    // so the failed/excluded breakdown columns actually count those rows.
    const [[countRow]] = await db.query(
      `SELECT
         SUM(CASE WHEN (IFNULL(accepted,0)+IFNULL(sent,0)+IFNULL(delivered,0)+IFNULL(\`read\`,0) > 0
                        OR COALESCE(status,'') IN (${BILLABLE_WA_STATUSES.map(() => '?').join(',')}))
                   AND COALESCE(status,'') NOT IN (${statusFilter})
             THEN 1 ELSE 0 END) AS billable,
         SUM(CASE WHEN COALESCE(status,'') = 'failed' OR IFNULL(failed,0) > 0 THEN 1 ELSE 0 END) AS failed,
         SUM(CASE WHEN COALESCE(status,'') IN ('skipped','opted_out','submitted','pending') THEN 1 ELSE 0 END) AS excluded
       FROM aks_whatsapp_logs
       WHERE fk_user_id IN (?, ?)
         AND ${dateCol} >= ?
         AND ${dateCol} < ?
         AND (campaign_id IS NULL OR campaign_id <> 'CAMPAIGN')
         ${categoryClause}`,
      [
        ...BILLABLE_WA_STATUSES,
        ...NON_BILLABLE_WA_STATUSES,
        ...idPair(id),
        bounds.start, bounds.end
      ]
    );
    row = countRow || row;
  } else if (id) {
    warnings.push('aks_whatsapp_logs table not found — campaign whatsapp usage unavailable');
  }

  let apiCount = null;
  if (await tableExists('wa_api_messages')) {
    const [[apiRow]] = await db.query(
      `SELECT COUNT(*) AS cnt FROM wa_api_messages
        WHERE tenant_id = ?
          AND direction = 'outbound'
          AND COALESCE(status,'') NOT IN ('failed','skipped','pending','queued')
          AND created_at >= ?
          AND created_at < ?`,
      [tenantId, bounds.start, bounds.end]
    );
    apiCount = Number(apiRow.cnt) || 0;
  } else {
    warnings.push('wa_api_messages table not found — api-path whatsapp usage unavailable');
  }

  const legacy = legacyAvailable ? (Number(row.billable) || 0) : null;
  return {
    // null when NEITHER path could be counted — callers treat null as
    // "usage unavailable" (fail-open guard / billable_count:null in payload)
    billable: legacy === null && apiCount === null ? null : (legacy || 0) + (apiCount || 0),
    breakdown: {
      campaign_path: legacy,
      api_path: apiCount,
      failed: Number(row.failed) || 0,
      excluded_not_sent: Number(row.excluded) || 0
    }
  };
};

/** SMS: campaign recipient sends + single sends (best-effort table lookup). */
const smsUsage = async (id, bounds, warnings) => {
  const out = { campaign: null, single_send: null };

  if (await tableExists('sms_campaign_recipient')) {
    // Pick whichever send-time column the table actually has; fall back to the
    // campaign's creation timestamp (close enough for monthly bucketing).
    const recipientDateCols = ['sent_at', 'updated_at', 'created_at'];
    const found = [];
    for (const col of recipientDateCols) {
      if (await columnExists('sms_campaign_recipient', col)) found.push(`r.${col}`);
    }
    const dateExpr = found.length
      ? `COALESCE(${found.join(', ')}, c.created_at)`
      : 'c.created_at';
    const [[row]] = await db.query(
      `SELECT COUNT(*) AS cnt
         FROM sms_campaign_recipient r
         INNER JOIN sms_campaign c ON c.id = r.campaign_id
        WHERE r.userid IN (?, ?)
          AND r.status = 'sent'
          AND ${dateExpr} >= ?
          AND ${dateExpr} < ?`,
      [...idPair(id), bounds.start, bounds.end]
    );
    out.campaign = Number(row.cnt) || 0;
  } else {
    warnings.push('sms_campaign_recipient table not found — campaign sms usage unavailable');
  }

  // Single (non-campaign) sends are written by sp_sms_log_insert; the table
  // name lives in the procedure, so detect the conventional name.
  const singleTable = (await tableExists('sms_send_log')) ? 'sms_send_log'
    : (await tableExists('aks_sms_logs')) ? 'aks_sms_logs' : null;
  if (singleTable) {
    const dateCol = (await columnExists(singleTable, 'sent_at')) ? 'sent_at' : 'created_at';
    out.single_send = await countLogRows(
      singleTable, 'userid', id, bounds, dateCol,
      "AND status = 'sent'"
    );
  } else {
    warnings.push('single-send sms log table not found — non-campaign sms usage unavailable');
  }

  const parts = [out.campaign, out.single_send].filter((v) => v !== null);
  return {
    billable: parts.length ? parts.reduce((a, b) => a + b, 0) : null,
    breakdown: out
  };
};

/** Email: transactional send log + campaign recipient sends. */
const emailUsage = async (id, bounds, warnings) => {
  const out = { single_send: null, campaign: null };

  if (await tableExists('email_send_log')) {
    out.single_send = await countLogRows(
      'email_send_log', 'userid', id, bounds, 'sent_at',
      "AND status = 'sent'"
    );
  } else {
    warnings.push('email_send_log table not found — transactional email usage unavailable');
  }

  if (await tableExists('email_campaign_recipients')) {
    out.campaign = await countLogRows(
      'email_campaign_recipients', 'userid', id, bounds,
      'COALESCE(sent_at, created_at)',
      "AND status = 'sent'"
    );
  } else {
    warnings.push('email_campaign_recipients table not found — campaign email usage unavailable');
  }

  const parts = [out.single_send, out.campaign].filter((v) => v !== null);
  return {
    billable: parts.length ? parts.reduce((a, b) => a + b, 0) : null,
    breakdown: out
  };
};

/**
 * Build the messaging-usage section of the Core usage payload.
 *
 * @param {number} tenantId
 * @param {string} prmotoId - tenants.prmoto_id (marketing us_code)
 * @param {string} [month]  - 'YYYY-MM', defaults to current IST month
 * @returns {{month:string, period:{start,end}, messaging:Object, warnings:string[], usage_unavailable:boolean}}
 */
const buildUsageLedger = async (tenantId, prmotoId, month) => {
  const bounds = istMonthBounds(month);
  const warnings = [];

  // Translate IST month bounds into DB-session wall-clock once; if the skew
  // query ever fails, fall back to raw IST bounds (session == IST is the
  // deployment norm) and flag it so the numbers are auditable.
  let qBounds = bounds;
  try {
    qBounds = await sessionMonthBounds(bounds);
  } catch (e) {
    warnings.push(`timezone probe failed (${e.message}) — compared log times as IST`);
  }

  if (!prmotoId) {
    warnings.push('marketing account not linked (tenants.prmoto_id is NULL) — legacy message usage cannot be reported');
    const wa = await whatsappUsage(null, tenantId, qBounds, warnings).catch((e) => {
      warnings.push(`whatsapp api-path usage query failed: ${e.message}`);
      return { billable: null, breakdown: null };
    });
    return {
      month: bounds.month,
      period: { start: bounds.start, end: bounds.end, timezone: 'Asia/Kolkata' },
      messaging: {
        whatsapp_msgs: {
          billable_count: wa.billable,
          semantics: 'meta_accepted_sends (api_path only — legacy path needs prmoto link)',
          breakdown: wa.breakdown
        },
        sms_msgs: { billable_count: null, semantics: 'unavailable — needs prmoto link', breakdown: null },
        email_msgs: { billable_count: null, semantics: 'unavailable — needs prmoto link', breakdown: null }
      },
      warnings,
      usage_unavailable: true
    };
  }

  const identity = await marketingIdentity(prmotoId);
  if (identity && !identity.resolved) {
    // Not in aks_user_login: pk_user_id form can't be counted, but rows keyed
    // by the raw us_code may still exist — count what we can and flag it.
    warnings.push(`marketing id '${prmotoId}' not found in aks_user_login — counting us_code-keyed rows only`);
  }

  const [whatsapp, sms, email] = await Promise.all([
    whatsappUsage(identity, tenantId, qBounds, warnings).catch((e) => {
      warnings.push(`whatsapp usage query failed: ${e.message}`);
      return { billable: null, breakdown: null };
    }),
    smsUsage(identity, qBounds, warnings).catch((e) => {
      warnings.push(`sms usage query failed: ${e.message}`);
      return { billable: null, breakdown: null };
    }),
    emailUsage(identity, qBounds, warnings).catch((e) => {
      warnings.push(`email usage query failed: ${e.message}`);
      return { billable: null, breakdown: null };
    })
  ]);

  return {
    month: bounds.month,
    period: { start: bounds.start, end: bounds.end, timezone: 'Asia/Kolkata' },
    messaging: {
      whatsapp_msgs: {
        billable_count: whatsapp.billable,
        semantics: 'meta_accepted_sends',
        breakdown: whatsapp.breakdown
      },
      sms_msgs: {
        billable_count: sms.billable,
        semantics: 'provider_accepted (no delivery receipts)',
        breakdown: sms.breakdown
      },
      email_msgs: {
        billable_count: email.billable,
        semantics: 'smtp_accepted (bounces not tracked)',
        breakdown: email.breakdown
      }
    },
    warnings,
    usage_unavailable: warnings.length > 0
  };
};

/**
 * Lightweight counter for the send-path guard: this IST month's billable
 * WhatsApp sends for one tenant. Returns null when counting is impossible
 * (no identity and no api-path data), so callers can fail-open.
 *
 * @param {number} tenantId
 * @param {string|null} prmotoId - tenants.prmoto_id (us_code), may be null
 * @param {string} [month] - 'YYYY-MM', defaults to current IST month
 * @returns {Promise<number|null>}
 */
const countWhatsAppUsed = async (tenantId, prmotoId, month) => {
  const bounds = istMonthBounds(month);
  let qBounds = bounds;
  try {
    qBounds = await sessionMonthBounds(bounds);
  } catch (_) { /* compare as IST — deployment norm */ }

  const identity = prmotoId ? await marketingIdentity(prmotoId) : null;
  const warnings = [];
  const result = await whatsappUsage(identity, tenantId, qBounds, warnings);
  if (result.billable === null) return null;
  return result.billable;
};

module.exports = { buildUsageLedger, istMonthBounds, countWhatsAppUsed };
