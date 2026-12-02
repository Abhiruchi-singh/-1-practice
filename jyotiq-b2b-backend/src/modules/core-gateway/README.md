# Core gateway

A server-to-server surface that lets **Core** (the only caller) operate a Grovit tenant's features on behalf of a signed-in Core member. Grovit does no end-user login here; Core vouches for the member with a signed token.

Code: `src/modules/core-gateway/` (`gateway.js` auth and plan gate, `gateway.routes.js` router, `features/*.js` feature route tables).

**Everything for the Core connection lives in this folder.** Features only call Grovit's existing services and utilities; they never change them. Add new Core-facing code here, not in the feature modules it calls.

## Base path

```
/api/auth/core/gateway/<feature><path>
```

Example: `GET /api/auth/core/gateway/bookings/orders?status=CONFIRMED`. `<feature>` is the key in `features/index.js` (`bookings`, `whatsapp-marketing`); `<path>` is a route from the feature's table. A trailing slash is ignored.

## Token

`Authorization: Bearer <jwt>`, a Core-signed token verified like the provisioning tokens (`oidc.verifyProvisionToken(token, 'gateway')`). Claims:

| Claim | Meaning |
| --- | --- |
| `purpose` | must be `gateway` |
| `business_id` | Core Business; mapped to the Grovit tenant |
| `feature` | feature key, e.g. `bookings` (`_manifest` for the manifest) |
| `method` | HTTP method of this request |
| `path` | concrete feature-relative path, no query string, no trailing slash, e.g. `/orders/42` (`/` for the manifest) |
| `actor` | `{ member_id, role }` of the Core member acting |
| `body_sha256` | hex SHA-256 of the raw request body; required whenever the body is non-empty |

### Request binding

The token is only valid for the exact request it was minted for. Grovit refuses (`401 invalid_token`) when any of these differ:

- `feature`, `method` or `path` do not match the request (the path claim is the concrete path, so `/orders/42` does not authorize `/orders/43`);
- the body is non-empty and `body_sha256` is absent, or `body_sha256` does not match the SHA-256 of the raw bytes received (an empty body with a signed hash must still match);
- the raw body was not captured while a parsed body exists (fails closed).

Missing `business_id` or `actor.member_id` / `actor.role` is `400 invalid_request`.

## Tenant resolution

`ctx.tenantId` is resolved only from the signed `business_id` (marketing account lookup). A `tenantId` / `tenant_id` in a body, query or path is never trusted; handlers always use `ctx.tenantId`, and body keys named `tenantId` / `tenant_id` are stripped, as are `createdBy` / `created_by` (audit attribution is set by Grovit: slot create routes pass `createdBy: null`, since `created_by` columns hold Grovit user ids). Handlers receive `ctx = { businessId, tenantId, actor, marketingUserId, marketingCode }`; the last two are the tenant's legacy marketing account (`aks_user_login.pk_user_id` / `us_code`) from the same lookup, used by the WhatsApp campaign tables. They are never returned to Core.

## Module gate

Each feature declares a `module`; the request is allowed only if the tenant's effective entitlements enable that module. Bookings uses `BOOKINGS_MANAGEMENT`. Otherwise `403 not_in_plan`. `_manifest` needs no module.

## Responses and errors

Success: `200 { "data": <handler result> }` with `Cache-Control: no-store`. The `data` key is always present: a handler that returns nothing (the slot deletes) answers `{ "data": null }`, since Core treats a body without `data` as a failure.

Failure: `{ "error": "<code>", "message": "<text>" }`.

| Status | `error` | When |
| --- | --- | --- |
| 400 | `invalid_request` | bad or missing path id, query or body value; token without business or actor |
| 401 | `invalid_token` | token invalid, expired, wrong purpose, or not bound to this request |
| 403 | `not_in_plan` | module not enabled for the tenant |
| 409 | `not_provisioned` | Grovit is not switched on for the Business (`marketingAccountRow` refuses with 409) |
| 409 | `invalid_request` | the Business has no marketing account yet (`marketing_account_missing` is not a gateway reason code, so it is reported as `invalid_request`) |
| 404 | `not_found` | unknown feature/path, or a record that does not exist for this tenant |
| 5xx | `failed` | unexpected error (`Request failed.`; details only in server logs) |

Handler errors with a 4xx `status` (`{ message, status }`) pass through with their message; everything else becomes `500 failed`.

## Manifest

`GET /api/auth/core/gateway/_manifest` (token `feature=_manifest`, `method=GET`, `path=/`) returns every feature, whether this tenant has its module enabled, and its routes:

```json
{ "data": { "features": [ { "feature": "bookings", "module": "BOOKINGS_MANAGEMENT", "enabled": true, "routes": [ { "method": "GET", "path": "/orders" } ] } ] } }
```

## Adding a feature

1. Create `src/modules/core-gateway/features/<feature>.js` exporting `{ module: '<MODULE_CODE>', routes: [[METHOD, '/express/:pattern', async (ctx, req) => data], ...] }`. Handlers return the data to wrap in `{ data }` and throw `{ message, status }` for client errors. Order matters for Express matching (put `/orders/preview` before `/orders/:orderId`).
2. Register it in `features/index.js`: `module.exports = { bookings: require('./bookings'), <feature>: require('./<feature>') }`.
3. Always use `ctx.tenantId`; parse path ids and query values yourself (400 on bad input); verify ownership of any record addressed by id before reading or writing it.
4. Add tests under `tests/core-gateway.<feature>.test.js` mocking the services (see `tests/core-gateway.bookings.test.js`), including tenant override and not-owned (404) cases, and update this document. `tests/core-gateway.wire.test.js` drives the real `createApp()` (raw-body capture, mount order, body hash) for end-to-end checks.

## Feature: `bookings` (module `BOOKINGS_MANAGEMENT`, 41 routes)

Paths below are relative to `/api/auth/core/gateway/bookings`. Path ids (`:orderId`, `:resourceId`, `:mappingId`, `:scheduleId`, `:overrideId`) must be positive integers; `:date` and any required `date` query must be `YYYY-MM-DD`. Services: `catalog` = `product-catalog/catalog.service`, `slot` = `slot-management/slot.service`, `influencer` = `influencer/influencer.service`. Actor identity is passed to catalog writes as `{ userId: null, source: 'core', coreMemberId: actor.member_id }`.

### Dashboard

| Route | Query / body | Grovit service |
| --- | --- | --- |
| `GET /orders` | query `status`, `service_id`, `provider_id`, `date_from`, `date_to`, `client_mobile`; rows always carry `client_mobile`, `amount_paid` | `catalog.listOrders` |
| `GET /orders/:orderId` | | `catalog.getOrderDetails` (404 if not this tenant's) |
| `POST /orders/:orderId/status` | body `order_status` | `catalog.updateOrderStatusDetails` |
| `POST /orders/:orderId/payment` | record payment; body (camelCase, only these keys are forwarded): `amountPaid` (required, number or numeric string, at least 0), `paymentMethod` (optional: `CREDIT_CARD`, `DEBIT_CARD`, `CASH`, `QR`, `PAYMENT_GATEWAY`; when set Grovit re-prices the fee and derives payment status and stage), `extraPurchaseAmount` (optional, at least 0). Every other key (`id`, `orderStatus`, `paymentStatus`, `paymentStage`, Razorpay ids, tenant keys) is dropped; order status changes go through `/status` | `catalog.updateOrderStatus` |
| `POST /orders/:orderId/customer` | body customer fields | `catalog.updateOrderCustomerDetails` |
| `POST /orders/:orderId/referral` | body `referral_code` | `catalog.updateOrderReferral` |
| `POST /orders/:orderId/reschedule-offer` | body `advisor_name`, `slots` (exactly 3 `{date, time}`) | `catalog.rescheduleBooking` |
| `GET /calendar` | query `date_from`, `date_to` (required), `resource_id`, `service_id` | `slot.getCalendarView` |

### Manual booking

| Route | Query / body | Grovit service |
| --- | --- | --- |
| `GET /catalog` | query passed through (tenant stripped); every catalogue type, as Grovit's own manual booking page requests it (it sends no `catalogType`) | `catalog.getPublicCatalog` |
| `GET /payment-method-fees` | | `catalog.getTenantPaymentMethodFees` |
| `POST /orders/preview` | body order draft (`client_name`, `client_mobile`, `client_email` accepted) | `catalog.calculateTaxAndDiscountSummary` |
| `GET /referrals/validate` | query `code` (required), `client_mobile` | `influencer.validateReferralCode` |
| `POST /orders` | body order (`BOOKING` / `MANUAL`) | `catalog.createOrder` |
| `GET /availability` | query `service_id`, `date` (required), `variant_ids` (comma list), `interval_minutes` | `slot.getAvailableSlots` |
| `GET /booked-slots` | | `catalog.bookedSlot` |

### Hosts (resources)

Every `:resourceId` route first checks the resource belongs to the tenant (`slot.repository.findResourceById`) and returns `404 Resource not found` otherwise, before any read or write. Service calls receive `{ ...body, ...pathIds, ...query, tenantId: ctx.tenantId }`: path ids and tenant win over body.

| Route | Query / body | Grovit service |
| --- | --- | --- |
| `GET /resources` | query `status`, `resource_type` | `slot.listResources` |
| `POST /resources` | body resource fields (`name`, `resource_type`, `description`, `color`, `is_owner`, `status`) | `slot.createResource` |
| `PUT /resources/:resourceId` | body fields to change | `slot.updateResource` |
| `DELETE /resources/:resourceId` | | `slot.deleteResource` |
| `GET /resources/:resourceId/services` | | `slot.getResourceServices` |
| `POST /resources/:resourceId/services` | body `service_id`, `variant_id` | `slot.addResourceService` |
| `DELETE /resources/:resourceId/services/:mappingId` | | `slot.removeResourceService` |
| `GET /resources/:resourceId/schedules` | query `date`, `session` | `slot.getSchedules` |
| `POST /resources/:resourceId/schedules` | body `schedule_type`, `day_of_week` / `specific_date`, `session`, `start_time`, `end_time`, `is_active` | `slot.saveSchedule` |
| `PUT /resources/:resourceId/schedules/:scheduleId` | body fields to change | `slot.updateSchedule` |
| `DELETE /resources/:resourceId/schedules/:scheduleId` | | `slot.deleteSchedule` |
| `GET /resources/:resourceId/overrides` | query `date_from`, `date_to` | `slot.getOverrides` |
| `POST /resources/:resourceId/overrides` | body `override_date`, `override_type`, `start_time`, `end_time`, `reason` | `slot.createOverride` |
| `DELETE /resources/:resourceId/overrides/:overrideId` | | `slot.deleteOverride` |
| `GET /resources/:resourceId/effective-schedule` | query `date` (required) | `slot.getEffectiveResourceSchedule` |

### Business hours

Same argument rule: `{ ...body, ...pathIds, ...query, tenantId: ctx.tenantId }`.

| Route | Query / body | Grovit service |
| --- | --- | --- |
| `GET /schedules` | | `slot.getTenantSchedules` |
| `POST /schedules` | body `schedule_type`, `day_of_week` / `specific_date`, `session`, `start_time`, `end_time` | `slot.createTenantSchedule` |
| `PUT /schedules/:scheduleId` | body fields to change | `slot.updateTenantSchedule` |
| `DELETE /schedules/:scheduleId` | | `slot.deleteTenantSchedule` |
| `GET /schedule-overrides` | query `from`, `to`, `type` | `slot.getTenantOverrides` |
| `POST /schedule-overrides` | body `override_date`, `override_type`, `start_time`, `end_time`, `reason` | `slot.createTenantOverride` |
| `POST /schedule-overrides/bulk` | body bulk override payload | `slot.bulkCreateTenantOverrides` |
| `PUT /schedule-overrides/:overrideId` | body fields to change | `slot.updateTenantOverride` |
| `DELETE /schedule-overrides/:overrideId` | | `slot.deleteTenantOverride` |
| `DELETE /schedule-overrides/date/:date` | | `slot.deleteTenantOverridesByDate` |
| `GET /schedule-overrides/check` | query `date` (required) | `slot.checkTenantAvailabilityForDate` |

## Feature: `whatsapp-marketing` (module `WHATSAPP_MARKETING`, 14 routes)

Code: `features/whatsapp.js`, registered as `whatsapp-marketing` (Core already uses `/integrations/grovit/whatsapp/` for its consent messages). Reads, campaign pause/resume, creating text templates and campaigns, and test sends over the existing WhatsApp marketing services. Every campaign route first checks `CampaignServices.verifyCampaignOwnership(campaignId, ctx.marketingCode)`; a campaign of another account is `404` and nothing is read or written. Rows are mapped to the snake_case shapes below, so `fk_user_id`, `us_code`, tokens and other internal columns never reach Core. `phone_number_id` (5-20 digits) picks a sender; when absent the tenant's first connected number is used (`409` if none).

| Route | Input | Service | Result |
| --- | --- | --- | --- |
| `GET /senders` | | `aks_whatsapp_credentials` of `ctx.marketingUserId` | `[{ phone_number_id, phone_number, status }]` |
| `GET /templates` | query `phone_number_id`, `after` (Meta cursor) | `whatsappApi.listTemplates` | `{ results: [{ id, name, language, status, category, components }], next_cursor }` |
| `POST /templates` | body: see below | `WhatsappServices.getWhatsappCredentialsV2` + `whatsappUtils.createWhatsappTemplate` (as Grovit's `POST /v1.0/createTemplate`) | `{ id, name, language, status, category }`; `status` is Meta's (`PENDING` until approved) |
| `GET /library` | | `WhatsappServices.getLibraryTemplatesV1` | `[{ id, name, body, image_url, type, language, category }]` |
| `GET /campaigns` | | `CampaignServices.getCampaignsV1` + skipped counts | `[{ id, name, channel, status, template_id, template_name, start_at, end_at, created_at, skipped }]` |
| `POST /campaigns` | body: see below | `CampaignServices.createCampaignV2` + `insertWhatsappCampaignContacts` | `{ id, name, recipients, queued, opted_out, instant }` |
| `POST /campaigns/test` | body `{ contact, template_name, language, header_params, body_params, phone_number_id? }` | `whatsappApi.sendTemplate` | `{ status, message_id }` |
| `GET /campaigns/:campaignId` | | `getCampaignFunnelAnalytics` | `{ campaign, counts, calculated, ... }` without the owner id |
| `GET /campaigns/:campaignId/messages` | query `status` | `WhatsappServices.getAllWhatsappLogsV1` | `[message]` |
| `GET /campaigns/:campaignId/recipients` | query `page` (1-10000), `limit` (1-100, default 50) | `getCampaignContactsByCampaignId` | `{ results: [{ id, name, phone, country_code, status, opt_in, updated_at }], pagination }` |
| `POST /campaigns/:campaignId/status` | body `{ "status": "running" \| "paused" }` | `changeCampaignStatus` (`Y` / `N`) | `{ id, status }`; `409` with the procedure's message when refused |
| `GET /messages` | query `date_from`, `date_to` (required, YYYY-MM-DD, at most 92 days), `page`, `limit` | `WhatsappServices.getAllWhatsappLogs` | `{ results: [message], page, has_more }` |
| `GET /messaging-limit` | query `phone_number_id` | `whatsappApi.getMessagingLimit` | `{ phone_number_id, daily_limit, effective_daily_limit, used_recipients, remaining_allowance, window_hours, tier, is_unlimited }` |
| `GET /number-status` | query `phone_number_id` | `whatsappApi.getNumberStatus` | `{ phone_number_id, quality_rating, ban_state, restriction_type, restriction_expiry, connection_state, checked_at }` |

`message` is `{ id, message_id, phone, contact_name, template_name, campaign_id, campaign_name, status, category, error_code, error, sent_at }` (missing columns are `null`).

**Errors.** Core reads a Grovit 403 as "not in plan" and a 409 as "account not ready", so WhatsApp refusals that mean something else (no number connected, the number not available to the tenant, a contact who opted out, Meta's daily limit, a template not approved, the campaign procedure refusing) are answered `400 invalid_request` with their own message.

**Templates used by a campaign or test send** must exist on the sender in that `language` and be `APPROVED` (else 404 / 400). A media header (image, video, document) or a link button whose address takes a value is refused (400): neither can be filled here yet. `header_params` (at most one) and `body_params` (at most ten) must match the template's `{{n}}` counts.

**`POST /templates`** body: `name` (lowercase letters, digits, `_`), `category` (`MARKETING` or `UTILITY`), `language` (`en`, `en_US`, ...), `body` (at most 1024 characters, values `{{1}}`, `{{2}}`, ... without gaps) with `body_examples` (one sample per value), optional `header_text` (60 characters, at most one `{{1}}`, then `header_example`), `footer` (60 characters, no values) and `buttons` (at most 3: `QUICK_REPLY {text}`, `URL {text, url}` with a fixed `https://` address, `PHONE_NUMBER {text, phone_number}` like `+919800000001`). Meta's refusal message is passed on as 400. Text templates only; media headers are not built here.

**`POST /campaigns`** body: `name` (80 characters; spaces become `_`), `template_name`, `language`, `header_params`, `body_params`, optional `phone_number_id`, `schedule` and `members` (1-5000 of `{ mobile, name }`, mobile with country code; duplicates are merged). `schedule` is `{ "mode": "now" }` (start now, India time, `instant = Y`) or `{ "mode": "repeat", "start_at": "YYYY-MM-DD HH:mm", "end_at": ..., "every_days": 1-90 }` (`instant = N`, interval in minutes): the two modes Grovit's own wizard offers. Purpose is marketing (`2`). Contacts with `opt_in = 0` are not queued (`opted_out` counts them); at send time Grovit's campaign runner still applies its own consent rules. Campaign and template creation count toward the tenant's Grovit usage (`SubscriptionAddonService`) like Grovit's own screens.

Core decides who is in `members` (its consented, visible Clients and CRM contacts) and checks the plan's WhatsApp allowance before calling; Core fills `contact` of a test send with the member's own phone.

## Feature: `email-marketing` (module `EMAIL_MARKETING`, 16 routes)

Code: `features/email.js`, registered as `email-marketing`. SMTP sender setup, template CRUD, campaigns with funnel counts and per-recipient tracking, the one-off send log, per-address history and test sends over the existing `Email/emailServices` and `Email/emailCampaignServices`. Every service call uses `ctx.marketingCode` as the legacy userid; a `userid` / `tenantId` in the body or query is ignored. Templates and campaigns are fetched with the tenant code first, so a record of another account is `404` and nothing is read or written. Rows are mapped to snake_case so `userid`, `us_code` and other internal columns never reach Core. The SMTP password is write-only: it is never returned and never logged.

| Route | Input | Service | Result |
| --- | --- | --- | --- |
| `GET /sender` | | `EmailServices.getSmtpConfig` | `{ configured, host, port, username, from_name, from_email, use_ssl, active }`; never the password. No config: `{ configured: false, ...nulls }` |
| `PUT /sender` | body `{ host, port, username, password?, from_name?, from_email, use_ssl }` | `saveSmtpConfig` | same shape as `GET /sender`. `password` is required on first setup; blank on update keeps the stored password |
| `GET /templates` | | `listTemplates` | `[{ id, name, subject, body_html, variables, created_at, updated_at }]` |
| `POST /templates` | body `{ name (≤120), subject (≤250), body_html (≤200000) }` | `createTemplate` (+ `getTemplate` re-read) | the created template; `{{var}}` names are extracted from subject + body |
| `GET /templates/:templateId` | | `getTemplate` | one template (404 when not the tenant's) |
| `PUT /templates/:templateId` | same body as create | `updateTemplate` | the updated template |
| `DELETE /templates/:templateId` | | `deleteTemplate` | `{ id, deleted: true }` |
| `POST /test` | body `{ template_id, variables, to: { email, name } }` | `executeTemplate` | `{ status: 'sent', message_id }`; a send failure is 400 with the error text |
| `GET /campaigns` | query `page`, `limit` (1-100, default 20) | `listCampaigns` | `{ results: [campaign], page, has_more }` |
| `POST /campaigns` | body: see below | `createCampaign` + `addRecipientsBulk` + `executeCampaign` / `updateStatus('queued')` | `{ id, name, status: 'running' | 'queued', recipients, scheduled_at }` |
| `GET /campaigns/:campaignId` | | `getCampaign` + `getCampaignAnalytics` | `{ campaign, counts: { submitted, pending, sent, failed, opened, clicked } }` |
| `GET /campaigns/:campaignId/recipients` | query `page`, `limit` (1-100, default 50) | `getCampaignRecipients` | `{ results: [recipient], page, has_more }` |
| `POST /campaigns/:campaignId/cancel` | | `cancelCampaign` | `{ id, status: 'cancelled' }` |
| `DELETE /campaigns/:campaignId` | | `deleteCampaign` (draft/queued only) | `{ id, deleted: true }` |
| `GET /logs` | query `page`, `limit` (1-100, default 50) | `getSendLogs` | `{ results: [log], page, has_more }` |
| `GET /history` | query `email` (required), `page`, `limit` | `getEmailsByRecipient` | `{ results: [history], totals: { transactional, campaigns, all }, page, has_more }` |

`campaign` is `{ id, name, status, template_id, template_name, schedule_type, scheduled_at, created_at, started_at, completed_at, total_recipients, sent, failed, opened, clicked }` (missing columns are `null`). `recipient` is `{ id, email, name, status, error, sent_at, opened_at, open_count, clicked_at, click_count }`. `log` is `{ id, template_id, template_name, email, name, subject, status, error, sent_at }`. `history` rows are `{ source: 'test' | 'campaign', id, campaign_id, campaign_name, template_name, subject, status, error, sent_at, opened_at, clicked_at }`, newest first (transactional sends show as `source: 'test'`).

**Errors.** A stored procedure refusal (`status` not `SUCCESS`) is answered `400 invalid_request` with the SP's message — never `409`, which Core reads as "account not ready".

**`POST /campaigns`** body: `name` (≤120), `template_id` (must be the tenant's template, else 404), `schedule` (`{ "mode": "now" }` or `{ "mode": "scheduled", "send_at": "YYYY-MM-DD HH:mm" }` India wall-clock, not more than 2 minutes in the past; stored as `YYYY-MM-DDTHH:mm:00` like Grovit's own UI), `variables` (`{ key: string }`, applied to every recipient), `recipients` (1-5000 of `{ email, name?, variables? }`; invalid emails are 400 and duplicates by lower-cased email merge). Instant campaigns execute fire-and-forget and answer `status: 'running'`; scheduled ones are queued for the in-process poller and answer `status: 'queued'`. `recipients` in the response is the count actually added after dedupe. Per-recipient `variables` override campaign `variables` at send time; open/click tracking is injected automatically.

Core decides who is in `recipients` (its consented, visible Clients and CRM contacts) and checks the plan's email allowance before calling; Core fills `to` of a test send with the member's own email.
