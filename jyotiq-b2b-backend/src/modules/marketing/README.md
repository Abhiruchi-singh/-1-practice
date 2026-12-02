# Marketing module

Ports **all** APIs from `grovit-marketing-api` into `grovit-api` under `/api/marketing/...`.

## Finance Advanced Analytics

The signed Core adapter in `src/modules/core-sso/core-sso.analytics.js` reuses
`services/Analytics/commonAnalyticsService.js` for the full Finance dashboard report. Core's Business
claim determines the account; browser-supplied account IDs are never accepted. It supports dates,
channel-qualified campaign/template filters and an owned contact filter. Contact summaries, trends,
top campaigns and top templates use the same recipient subset; untracked channel metrics stay null.
Daily dates use calendar days, including when the end is supplied as `23:59:59`.

`GET /api/auth/core/analytics/filter-options` searches/paginates account-owned campaign, template and
contact labels (20 by default, at most 50); IDs are scoped/validated by channel. No migrations or
stored-procedure edits are needed. See `GROVIT_BACKEND_SPEC.md` and Core `docs/central-login.md` §10.

## Base paths

| Area | New base |
|------|----------|
| WhatsApp | `/api/marketing/whatsapp` |
| SMS | `/api/marketing/sms` |
| Email | `/api/marketing/email` |
| Account | `/api/marketing/account` |
| Campaign | `/api/marketing/campaign` |
| Auth | `/api/marketing/auth` |
| User | `/api/marketing/user` |
| Admin | `/api/marketing/admin` |
| SuperAdmin | `/api/marketing/superadmin` |
| Transactions | `/api/marketing/transactions` |
| Marketing (core/ads) | `/api/marketing/marketing` |
| Contact | `/api/marketing/contact` |
| Doordash | `/api/marketing/doordash` |
| Entitlement | `/api/marketing/entitlement` |
| Inventory | `/api/marketing/inventory` |
| Lead Management | `/api/marketing/lead-management` |
| Notification | `/api/marketing/notification` |
| Order | `/api/marketing/order` |
| Catalog | `/api/marketing/catalog` |
| Catalog Order | `/api/marketing/catalog-order` |
| Chatbot | `/api/marketing/chatbot` |
| Subscription | `/api/marketing/subscription` |
| Meta | `/api/marketing/meta` |

## Rules

- Handler logic and request/response payloads are unchanged.
- Only the base path changed (e.g. `/api/Whatsapp` → `/api/marketing/whatsapp`).
- Controllers renamed to `Marketing*Controller` to avoid collisions with grovit-api modules.
- DB uses the shared grovit-api pool (`DB_NAME`, default `grovit_uat_db`).
- Marketing JWT/Basic middleware kept as-is under this module.
- Marketing WebSocket path: `/ws`.

## Calling marketing from other Grovit modules

prmoto is retired. Its API lives here, so other modules call this code in-process, never a `*.prmoto.com`
or `*.anlook.com` host and never this app's own URL over HTTP.

- `src/integrations/products/prmoto.service.js` is the entry point for the rest of Grovit (tenant signup, Core
  account setup, reviews, QR codes, catalogs, users). It returns the same `{ responseCode, responseMessage, ... }`
  shape the old prmoto API did:

  | Function | Runs |
  |---|---|
  | `register(tenantId, mobile, email, userName, countryCode)` | `sp_anlook_register`: creates the business's marketing account. `response.userid` is its `us_code`, stored in `tenants.prmoto_id` |
  | `executeTemplate({...})` | `executeTemplate` in `MarketingWhatsappController` (same as `POST /whatsapp/executeTemplate`) |
  | `sendMessage(token, userid, secret, contact, message)` | `sendInstantMessage` in `MarketingWhatsappController`; `token` is ignored |
  | `getCustomers(userid, pageIndex, recordPerPage)` | `getContactsV1` in `MarketingCampaignController` (same as `POST /campaign/v1.0/getContacts`) |

- Those three handlers are exported from their controllers (`module.exports.<name>`) and take the request body.
  The campaign runner and the cron send endpoints call `executeTemplate` the same way.
- Email open/click tracking links use `APPLICATION_BASE_URL`, then `BASE_URL`, then `API_URL`: set one of them to
  this API's public URL.
- Still pointing at prmoto hosts, to be moved: the `auth.prmoto.com` login routes in `MarketingUserController`
  and `utils/ssoUtils.js` (unused by the Grovit frontend), payments through `payin.prmoto.com`
  (`MarketingEntitlementController`, refunds in `MarketingWhatsappController`), and the `catalog.prmoto.com`
  default in `services/chatbot/chatbotEngine.js`.

## Frontend URL map

- `docs/MARKETING_URL_MAPPING.csv`
- `docs/MARKETING_URL_MAPPING.md`
- Repo copies: `/docs/MARKETING_URL_MAPPING.*`

**575** endpoints total.
