# Grovit Backend — Integration Specification
### (For the AI Voice Calling project — read this before designing the integration)

> Context: Grovit-backend (a.k.a. "Jyotiq B2B backend") is the main business backend.
> The AI voice calling system is a **separate MERN project**. This document describes
> everything that project needs to know about Grovit-backend before integrating.

---

## 1. Stack & Architecture

| Item | Value |
|---|---|
| Runtime | Node.js, CommonJS (`require`, not ESM) |
| Framework | Express 4 (`src/app.js`, `src/server.js`) |
| Database | **MySQL** (`mysql2` pool). **Not MongoDB** — do not assume Mongoose models exist. |
| Data access style | Mixed: raw SQL via `mysql2` pool **and heavy use of stored procedures** (`CALL sp_*` — ~780 SP references across the codebase, especially in the marketing module) |
| Cache / Pub-sub | Redis (`redis`, `@socket.io/redis-adapter`, `rate-limit-redis` installed — Socket.io+Redis currently **commented out** in `server.js`) |
| Realtime | `socket.io` dep present but disabled; a `ws` WebSocket manager is active for the marketing module (`src/modules/marketing/websocket/wsManager`) on the same HTTP server |
| Port | `4000` default (`PORT` env). API base path: `/api`. CDN routes at `/w` |
| Structure | Modular monolith: `src/modules/<domain>/{routes,controller,service,repository,validator}.js` |
| Validation | Per-module validator middlewares (hand-rolled, no Joi/Zod) |
| Tests | Jest + supertest (`npm test`), sparse coverage |
| Run | `npm run dev` (nodemon) / `npm start` |

### Module list (`src/modules/`)
`addon, admin, analytics, astrologer, astrology-catalog, audit, auth, billing, catalog, catalog-customizer, chatbot-website, content, design-studio, entitlement, health, influencer, invoice, marketing, notification, onboarding, payment, plan, pricing, product, product-catalog, qr-codes, rbac, review, session-note, slot-management, subscription, tenant, upload, usage, user`

The **`marketing` module is the CRM/communications hub** — it contains WhatsApp, SMS, Email, Contacts, LeadManagement, Campaigns, Orders, Notifications, and its own auth. This is the module an AI calling feature will interact with most.

---

## 2. Authentication — TWO separate systems (important!)

### 2a. Main auth (`/api/auth`) — used by most modules
- `POST /api/auth/register` — `{ fullName, email, password, mobile?, role? }` (role defaults to `"admin"`)
- `POST /api/auth/login` — `{ email, password, loginRole? }` (`loginRole: "influencer"` is a special path)
- `GET /api/auth/me`, `POST /api/auth/logout` — require Bearer token
- `POST /api/auth/forgot-password`, `/verify-forgot-password-otp`, `/reset-password` — 6-digit email OTP flow (SHA-256 hashed, 10-min expiry, `auth_forgot_password_otps` table)
- **Token**: JWT signed with `JWT_SECRET` (HS256), expiry `JWT_EXPIRES_IN` (default `1d`).
- **Payload**: `{ userId, email, sessionUuid }` — note `userId`, not `sub`.
- **Session check**: every authenticated request verifies the token's SHA-256 hash exists as an active row in `user_sessions` — a valid JWT alone is rejected if the session was revoked/expired. **No refresh tokens** in main auth.
- Middleware: `src/middlewares/auth.middleware.js` → sets `req.user` (decoded JWT) + `req.accessToken`.

### 2b. Marketing auth (`/api/marketing/auth`) — legacy system merged in
- `POST /api/marketing/auth/register` — `{ email, password, organizationName }` → creates user + **client/organization** (`client_code`), auto-starts a trial subscription
- `POST /api/marketing/auth/login` → returns **access + refresh tokens**
- `POST /api/marketing/auth/refresh-token`, `/logout`, `/me`, `/add-staff`, `/staff`, `/roles`, `/dev-token`
- **Token**: JWT signed with `MARKETING_JWT_SECRET` (separate secret!), expiry `MARKETING_JWT_EXPIRY`.
- **Payload**: `{ sub, email, client_id, subscription_tier, ... }` — note `sub` and `client_id`, NOT `userId`.
- Middleware: `src/modules/marketing/config/jwtAuthMiddleware.js` → sets `req.user`, `req.userId` (from `sub`), `req.clientId`.
- Marketing also has a **Basic-auth API-client flow**: `CALL sp_api_client_authenticate(username, password, ip)` — used for server-to-server style endpoints (lead APIs).

### 2c. Core central login (`/api/auth/core`) — Finance / Pandit owners
Owners of a Core Business sign in through Core (`src/modules/core-sso/`) and get the same session as `POST /api/auth/login`.
- `GET /api/auth/core/start` → Core login → `GET /api/auth/core/callback` → frontend `/auth/finance/callback?ticket=` → `POST /api/auth/core/exchange` `{ ticket }` (web "Business Login").
- `POST /api/auth/core/mobile/exchange` `{ token }` — one-time sign-in from the Saarthi app. Saarthi logs in with native screens on Core's API, gets a 2-minute token from Core (`POST integrations/grovit/mobile-token/`) and opens the Grovit app with it. Grovit checks Core's signature (`purpose: mobile_signin`), accepts each `jti` once (`core_mobile_signin_tokens`, migrations-016), and signs in the existing linked account with the same response as `/api/auth/login`. It never creates an account. Errors: `{ responseCode: "01", responseMessage, data: { reason } }` with `reason` = `invalid_token` / `token_used` (401), `not_enabled` / `account_inactive` (403), `no_grovit_account` (404); on any of them the app shows its login screen.
- `POST /api/auth/core/backchannel-logout` — Core ends every Grovit session (web and mobile) of a signed-out Core session.
- Server-to-server from Core (JWT signed by Core, one `purpose` each): `/provision`, `/plans`, `/contacts`, `/contacts/opt-outs`, `/analytics/*`.
- Advanced Analytics for Finance: `GET /api/auth/core/analytics/daily?from=&to=&channel=&campaign_id=&template_id=&contact_id=` returns the full common report (summary, rates, trends, top campaigns/templates). Campaign/template filters require a channel and are mutually exclusive; every selected ID must belong to the signed Business's marketing account or answers 404. Contact-filtered sections all use recipient counts. Calendar days are preserved across timezones and an end-of-day `to` is accepted by the common service.
- `GET /api/auth/core/analytics/filter-options?kind=campaign|template|contact&channel=&search=&page=1&limit=20` provides account-scoped labels and channel-qualified IDs. Limit is capped at 50, search at 100 characters, page at 1000. Names are searched literally; no credentials/account IDs are returned. WhatsApp template options come from templates used in that account's campaigns. These read-only routes need no SQL migration.

> **Integration implication:** the AI calling service must decide which identity it impersonates/uses: a tenant-scoped main JWT, a marketing client JWT, or a new service credential (see §9 — Gaps).

**Finance scoped analytics (read-only):** `GET /api/auth/core/analytics/capabilities` reports the plan's analytics and channel access. `POST /api/auth/core/analytics/scoped-report` takes Core Client UUID scopes (1 to 20 scopes, at most 5000 clients) under a Core token of purpose `analytics_scoped` carrying the body's SHA-256. Clients resolve through `core_contact_links` (`sql/schema/migrations-015.sql`); a client with no unambiguous link counts as unlinked and contributes no totals.

### Response envelope conventions (two dialects!)
- Main modules: `{ responseCode: "00", responseMessage, data }` — `"00"` = success. Errors: `{ responseCode, responseMessage, data, debugMessage }`.
- Marketing module: `{ responseCode, responseMessage, response }` (note `response` not `data`), and **many marketing endpoints return HTTP 200 even for failures** — check `responseCode`, not status code.
- `AppError(message, httpStatus, responseCode)` is the standard throw; `errorMiddleware` formats it.

---

## 3. Multi-tenancy & RBAC

- Tenant = the business customer. Table `tenants`: `id` (bigint PK), `uuid`, `tenant_code` (unique, e.g. used in marketing as `client_code` analogue), `tenant_name`, `email`, `mobile`, `status` (ACTIVE/INACTIVE/SUSPENDED), `business_type`, `business_domain`, `country_code`, `timezone`, `currency_code`, `language_code`, `website_url`, `logo_url`, `prmoto_id` (the tenant's marketing account, `aks_user_login.us_code`, created in-process by `sp_anlook_register`; see `src/modules/marketing/README.md`), `meta_onboarding`.
- Tenant context is passed via **`x-tenant-id` header** or `:tenantId` URL param.
- Membership: `tenant_users` table — `(tenant_id, user_id, membership_status, is_owner)`. Middleware `requireTenantMember` (`src/modules/chatbot-website/chatbot-website.middleware.js`) enforces `membership_status='ACTIVE'`.
- RBAC: `requirePermission(permissionCode)` (`src/middlewares/rbac.middleware.js`) → `sp_*`/repo lookup of effective permissions for `(tenant_id, user_id)`. Currently **many routes have permission checks commented out** — only auth+membership enforced.
- Tenant endpoints: `POST/GET /api/tenants`, `/my`, `/:tenantId`, `/:tenantId/users`, `/:tenantId/details`, `/:tenantId/configuration`.
- `tenant_configurations` table stores per-tenant key/value config — natural place for AI-calling settings per tenant.

> **Integration implication:** every resource an AI call touches (contact, lead, booking, message) is tenant-scoped. The calling service must carry `tenant_id` through its own records and callbacks.

---

## 4. Communications integrations already present

| Channel | Provider | Where |
|---|---|---|
| WhatsApp Cloud API | Meta | `src/modules/marketing/services/Whatsapp/*`, webhook at `GET/POST /api/whatsapp/webhook` |
| SMS | Airtel (DLT templates, India) | `src/modules/marketing/services/SMS/*`, config via `AIRTEL_*` env vars |
| Email | SMTP (nodemailer) + Handlebars templates | `src/infrastructure/email/email.service.js`, `src/email-templates/` |
| Payments | Razorpay (`RAZORPAY_*`, webhook secret), Mercado Pago | `src/integrations/payments/` |
| LLM | OpenAI, Anthropic SDK, LangChain/LangGraph | `design-studio`, `chatbot` services |
| Voice calling | **None.** `twilio` v5 is in package.json but **not used anywhere** | — |

### WhatsApp webhook pattern (the model to copy for call-status callbacks)
`src/modules/marketing/whatsapp-api.routes.js`:
- `GET /api/whatsapp/webhook` — verification handshake (`hub.verify_token` vs `WA_VERIFY_TOKEN`)
- `POST /api/whatsapp/webhook` — **raw body captured** in `app.js` json verify hook (only for this path), HMAC-SHA256 of raw body checked against `x-hub-signature-256` header using `META_APP_SECRET`, then dispatched.
- Outbound messages: `POST /api/whatsapp/:tenantId/messages` behind `authMiddleware + requireTenantMember`.
- Outbound event delivery (`whatsappCallbacks.startCallbackDispatcher()`, from the `wa_api_deliveries` queue; `target` says where):
  - **Tenants linked to Core** (`core_business_provisioning` row with the tenant, `enabled = 1`) → Core's one webhook, `CORE_WA_CALLBACK_URL`, signed with the shared `CORE_WA_CALLBACK_SECRET` (`target = 'core'`). Core finds the account by `phoneNumberId`, so a new tenant needs no registration. Each event body carries `tenantId`.
  - **Other tenants** → their own URL registered with `PUT /api/whatsapp/:tenantId/callback` (owner only; returns a per-tenant signing secret) (`target = 'tenant'`).
  - Rows with no `target` (the chatbot's dedup claims) are never sent. Signature: `X-Grovit-Signature: sha256=<HMAC-SHA256 of "<X-Grovit-Timestamp>.<body>">`; up to 8 attempts with backoff; the host must be in `WA_CALLBACK_ALLOWED_HOSTS`.

> If the AI calling service POSTs call events into Grovit, a new webhook route will need the same raw-body treatment added in `app.js` (currently only `/api/whatsapp/webhook` gets `req.rawBody`).

---

## 5. Events & async plumbing

- **Outbox pattern**: services insert rows into `outbox_events` (event_name like `auth.registered.v1`, versioned) inside DB transactions; `event-dispatcher` polls every `OUTBOX_POLL_INTERVAL_MS` (5s) and publishes to an **in-memory** event bus (`in-memory-event-bus.js`). Registry is nearly empty today (`event-registry.js` only handles `health.pinged.v1`) — external delivery to another service would need a new subscriber that HTTP-posts, or the calling service polls an endpoint.
- **Audit**: `audit_logs` / `admin_action_logs` written inside transactions on every significant action.
- **Tenant webhooks** (catalog domain): `webhook-dispatcher.js` — looks up `catalog_webhooks` per tenant+event, POSTs `{ event, data, tenantId }` with `X-Webhook-Signature: <hmac-sha256 hex>`, logs to `catalog_webhook_logs`. Good precedent for pushing call events to tenants.
- Notifications module: `POST /api/notifications` — in-app notifications (`notifications`, `notification_reads` tables), audiences USER/TENANT/etc., no push/SMS fan-out.
- Email campaign + WhatsApp callback schedulers are `setInterval` loops started in `server.js`.

---

## 6. Database shape (what exists — `grovit_structure.sql`, ~121 tables)

Core: `users` (id, uuid, full_name, email, country_code, mobile, password_hash, status, role, is_chat_agent…), `user_sessions`, `tenants`, `tenant_users`, `tenant_user_roles`, `roles`, `permissions`, `role_permissions`.

Business: `subscriptions`, `plans`, `plan_*`, `entitlement_*`, `usage_counters`, `usage_events`, `tenant_quota`, `quota_addons`, `invoices`, `payments`, `pending_payments`, `overage_bills`.

Comms/CRM: `conversations`, `messages`, `notifications`, `media_uploads`, `catalog_webhooks`, `catalog_webhook_logs`, `meta_onboarding`, `visitors`, `widgets`.

Scheduling: `slot_*` (bookings, schedules, resources), `astrology_bookings`, `session_notes`, `tenant_schedules`.

**Marketing-module tables are NOT in the dump** — they are accessed almost exclusively through stored procedures (`CALL sp_*`) on the same MySQL instance (`DB_NAME`, default `grovit_uat_db`). Contacts, leads, audiences, campaigns, WhatsApp creds live behind SPs like `sp_contact_add_audience_to_group_v1`, `sp_anlook_get_whatsapp_credetials`, `sp_api_client_authenticate`. Ask for the SP signatures you need — they are the effective API for CRM data.

---

## 7. Environment variables (names only — get values from the team)

`PORT, NODE_ENV, DB_HOST/PORT/USER/PASSWORD/NAME/CONNECTION_LIMIT, JWT_SECRET, JWT_EXPIRES_IN, JWT_REFRESH_SECRET, JWT_REFRESH_EXPIRY, MARKETING_JWT_SECRET, MARKETING_JWT_REFRESH_SECRET, MARKETING_JWT_EXPIRY, MARKETING_JWT_REFRESH_EXPIRY, SMTP_*, FROM_EMAIL, REDIS_URL, RAZORPAY_*, MERCADO_PAGO_TOKEN, OPENAI_API_KEY, AIRTEL_*, META_APP_SECRET, WA_VERIFY_TOKEN, WHATSAPP_API_VERSION, WHATSAPP_UPLOAD_API_VERSION, META_ADS_API_VERSION, API_URL, BASE_URL, APPLICATION_BASE_URL, CHAT_UI_URL, CDN_SERVER_PORT, WS_PORT, OUTBOX_*, RATE_LIMIT_*, SCRAPER_*, GOOGLE_MAPS_API_KEY, CHAAFO_API_*, PAYMENT_API_AUTH, MERCHANT_ID, QR_SCAN_BASE_URL, CATALOG_BASE_URL, PAYMENT_PAGE_URL, PACKKY_API_AUTH`

CORS: `origin: true` (reflects any origin), credentials enabled — no allowlist work needed for dev, but tighten for prod.

---

## 8. What the AI calling project must decide / ask for (checklist)

**Identity & auth**
1. Which Grovit identity initiates a call — end user JWT, tenant-level service token, or a new shared-secret/HMAC service-to-service credential? (No service-account mechanism exists today — needs building on the Grovit side, or use the marketing Basic-auth client flow via `sp_api_client_authenticate`.)
2. Should the AI service validate Grovit JWTs itself (shared `JWT_SECRET`) or call `GET /api/auth/me`?
3. Tenant mapping: store `tenant_id` (bigint) and/or `tenant_code`/`uuid` on every call record.

**Data access**
4. How does the AI service get the callee's phone number & context — Grovit exposes a contacts/leads read API (currently SP-backed; may need new REST endpoints), or does Grovit push contact payload when requesting a call?
5. Where do call records live — AI service's Mongo only, or mirrored into Grovit (new `call_logs`-style tables + endpoints)? Grovit convention = new module under `src/modules/` + routes mounted in `src/routes/index.js`.
6. Should answered/missed calls create entities in Grovit — leads, bookings (`slot_bookings`), conversations/messages rows, notifications?

**Callbacks & realtime**
7. Direction of webhooks: AI service → Grovit (call started/ended, transcript, recording URL) needs a new webhook endpoint + raw-body capture + HMAC verify (copy the `/api/whatsapp/webhook` pattern). Grovit → AI service (place call, hangup, fetch status) needs the AI service's base URL + auth as env vars.
8. Realtime UI updates — reuse the existing `ws` marketing socket, enable socket.io, or is polling acceptable?
9. Recording storage — Grovit has `media_uploads` + a CDN route mount (`/w`); decide if recordings upload there or stay in the AI service's storage.

**Cross-cutting**
10. Billing/entitlement: should AI minutes consume `usage_counters`/`tenant_quota` and require an entitlement check (`marketing/config/requireUsageLimit.js` exists)?
11. Phone provider: Twilio lib already installed but unused in Grovit — will the AI service own the telephony provider (Twilio/Exotel/Plivo) entirely? Recommended: yes, keep telephony credentials out of Grovit.
12. Environments: Grovit default DB is `grovit_uat_db` — confirm UAT vs prod URLs/secrets for both services.
13. Phone formats: `libphonenumber-js` is available in Grovit; numbers stored as `country_code` + `mobile` on `users`/`tenants` — marketing contacts are behind SPs, confirm their format (E.164?).

---

## 9. Known gaps / gotchas for the integrator

- No API-key/service-account auth for external services yet — must be added, or reuse JWT/Basic patterns.
- `req.rawBody` is only captured for `/api/whatsapp/webhook` — any new signed webhook path needs the `app.js` verify hook extended.
- Redis/Socket.io are present but disabled — don't rely on them.
- Marketing endpoints often return HTTP 200 with `responseCode: '01'` on failure — always inspect the body.
- Two JWT secrets (`JWT_SECRET` vs `MARKETING_JWT_SECRET`) with different claim shapes — verify which one a given endpoint expects.
- `.env.example` contains unresolved git conflict markers — use the real `.env` keys list above.
- Heavy stored-procedure dependency: adding new CRM reads usually means writing a new `sp_*` or asking the DB owner for one.

---

## 10. Key files to reference in Grovit-backend

| Concern | File |
|---|---|
| App wiring / CORS / rawBody | `src/app.js`, `src/server.js` |
| Route mounting | `src/routes/index.js` |
| Main auth | `src/modules/auth/*`, `src/middlewares/auth.middleware.js` |
| Marketing auth | `src/modules/marketing/controllers/MarketingAuthController.js`, `src/modules/marketing/config/jwtAuthMiddleware.js` |
| Tenant membership | `src/modules/chatbot-website/chatbot-website.middleware.js`, `src/modules/tenant/*` |
| Response format | `src/common/utils/api-response.js`, `src/common/errors/app-error.js`, `src/middlewares/error.middleware.js` |
| Webhook precedent (inbound, signed) | `src/modules/marketing/whatsapp-api.routes.js` |
| Webhook precedent (outbound to tenants) | `src/common/utils/webhook-dispatcher.js`, `src/modules/marketing/services/Whatsapp/whatsappCallbacks.js` |
| Outbox events | `src/infrastructure/events/*`, `outbox_events` table |
| Contacts/Leads (SP-backed) | `src/modules/marketing/services/ContactManagement/`, `services/LeadManagement/` |
| DB pool / transactions / SPs | `src/config/db.js`, `src/infrastructure/database/{mysql-client,transaction-manager,stored-procedure}.js` |
| Env | `src/config/env.js`, `src/modules/marketing/config/configKeys.js` |
| Schema dump | `grovit_structure.sql` (main DB only — marketing tables are behind stored procedures) |
