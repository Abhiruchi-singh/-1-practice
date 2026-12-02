# Grovit → Core — Usage & Entitlements API

**Audience:** Core platform developers
**Scope:** Read-only billing data for **Core-managed (CORE-sourced) tenants**. Grovit reports what each Business consumed and what its plan allows; **Core owns all pricing, invoicing, and payment collection.**

Base URL:

```
https://api-live.grovit.ai/api
```

All endpoints are under `/auth/core`. There is no body on any of these — everything the call needs is in the bearer token.

---

## Authentication

Every request carries a **short-lived RS256 JWT signed by Core**, sent as `Authorization: Bearer <token>`. This is the same scheme as the existing provisioning/contacts routes — verified against Core's public JWKS.

### Token requirements

| Constraint | Required value |
|---|---|
| Signature | `RS256`, verified against Core's JWKS (discovery doc `jwks_uri`) |
| `iss` claim | Core's configured issuer |
| `aud` claim | `grovit` |
| `kid` header | must resolve to a key in Core's JWKS |
| `typ` header | `"provision+jwt"` |
| `purpose` claim | `"usage"` or `"entitlements"` — must match the endpoint called |
| `business_id` claim | the Core Business id being queried |
| Lifetime | `exp - iat` ≤ **300 seconds** (rejected if longer) |

The `purpose` claim is the anti-replay control: a token minted for `/usage` is **rejected on `/entitlements`** and vice-versa.

### Error responses

All errors are `{ "error": "<reason>", "message": "<detail>" }` with a non-2xx status.

| Condition | Status | `error` |
|---|---|---|
| No `Authorization` header / empty token | 401 | `invalid_token` — *"Missing Core token."* |
| Malformed JWT | 401 | `invalid_token` — *"Malformed token."* |
| Bad signature / wrong audience / expired | 401 | `invalid_token` |
| `typ` ≠ `provision+jwt`, or `purpose` mismatch | 401 | `invalid_token` — *"Not a Core provisioning token."* |
| `exp - iat` > 300 s | 401 | `invalid_token` — *"Core provisioning token lives too long."* |
| `business_id` missing from claims | 400 | `invalid_request` — *"Token names no Business."* |
| Business not provisioned in Grovit | 409 | `not_provisioned` — *"Grovit is not switched on for this Business."* |
| Grovit SSO not configured server-side | 503 | — |

> **Note on `usage_unavailable`:** a `200` response can still carry `usage_unavailable: true` with a `warnings[]` array when part of the usage could not be counted (e.g. an unlinked marketing account, a missing log table). A channel that could not be counted reports `billable_count: null` — **never a guessed zero**. Core should treat `null` as *"do not invoice from this field"*, not as zero.

---

## `GET /auth/core/usage` — month-to-date billable usage

**`purpose` = `"usage"`**

Returns the Business's usage for the current IST calendar month: per-channel billable message counts (from the actual send logs), the plan's included allowance, quota counters for non-message entities, and the active member roster for seat reconciliation.

### Response `200`

```json
{
  "data": {
    "business_id": "7d1b6c2e-9f0a-4c1e-9a3b-2f5d5e4c1a01",
    "enabled": true,
    "plan_code": "ADVANCE_YEARLY",
    "month": "2026-11",
    "period": {
      "start": "2026-11-01 00:00:00",
      "end":   "2026-12-01 00:00:00",
      "timezone": "Asia/Kolkata"
    },
    "messaging": {
      "whatsapp_msgs": {
        "billable_count": 0,
        "semantics": "meta_accepted_sends",
        "breakdown": {
          "campaign_path": 0,
          "api_path": 0,
          "failed": 0,
          "excluded_not_sent": 0
        },
        "included": null,
        "enforced_cap": null,
        "plan_disabled": false
      },
      "sms_msgs": {
        "billable_count": 0,
        "semantics": "provider_accepted (no delivery receipts)",
        "breakdown": { "campaign": 0, "single_send": null }
      },
      "email_msgs": {
        "billable_count": 0,
        "semantics": "smtp_accepted (bounces not tracked)",
        "breakdown": { "single_send": 0, "campaign": 0 }
      }
    },
    "warnings": [],
    "usage_unavailable": false,
    "services": [],
    "members": [
      {
        "email": "astroraaga.ai+member@gmail.com",
        "name": "Demo Finance Advisor",
        "is_owner": true,
        "since": "2026-11-10T18:30:00.000Z"
      }
    ]
  }
}
```

### Field guide

| Field | Meaning |
|---|---|
| `business_id` | Echo of the `business_id` claim — the only Business this token can ever read |
| `enabled` | Whether Grovit is switched on for this Business in Core |
| `plan_code` | Grovit plan code of the active `CORE-` subscription mirror (null if none) |
| `month` | The IST calendar month these counts cover (`YYYY-MM`) |
| `period` | Exact half-open `[start, end)` bounds in IST |
| `messaging.<channel>.billable_count` | **Gross count of provider-accepted sends** this month. `null` = unavailable |
| `messaging.<channel>.semantics` | What `billable_count` actually means for that channel (see below) |
| `messaging.whatsapp_msgs.included` | The plan's advertised monthly WhatsApp allowance (`included_qty` / quota base). `null` = unmetered/unlimited |
| `messaging.whatsapp_msgs.enforced_cap` | The number Grovit **hard-blocks** sends at, if any. `null` = no send-time block (soft cap) |
| `messaging.whatsapp_msgs.plan_disabled` | `true` if the plan turns WhatsApp off → all sends blocked |
| `services[]` | Quota-store counters for **non-message** entities (e.g. `USERS`, contacts, templates). `overage_units` from the quota engine |
| `members[]` | Active tenant members (email, name, is_owner, joined) — seat count = `members.length` |

### What the counts actually mean — read before invoicing

- **WhatsApp `billable_count`** = gross number of **Meta-accepted send attempts** (accepted/sent/delivered/read) across both send paths — campaign/template log **and** the newer API message table. Each retry is a separate Meta charge, so attempts are counted (that is what Meta bills). Excludes: `failed`, `skipped`, `opted_out`, `pending`/`queued` bookkeeping rows, and free `service`/`user_initiated` conversation-window replies.
- **SMS / Email `billable_count`** = rows the provider/SMTP **accepted** (`status = 'sent'`). There are **no delivery receipts** — a send counted here may later fail at the carrier. Reconcile against the provider if you need delivered-only billing.

### Included vs. extra — who computes what

**Core computes overage; Grovit does not.** Grovit reports *gross* usage and the plan's *included* figure:

```
overage_units = max(0, whatsapp_msgs.billable_count - whatsapp_msgs.included)
```

- `enforced_cap` and `included` are **independent**: a plan can include `500` with a soft cap (`enforced_cap: null`, sends continue past 500 and Core bills the extra) or a hard cap (`enforced_cap: 500`, Grovit blocks at 500).
- Grovit never sends a pre-computed `overage` for messaging — the quota engine's `overage_units` in `services[]` is **not** reliable for messages (the message counter isn't quota-tracked). Use the formula above on `messaging.*`.

---

## `GET /auth/core/entitlements` — what the plan allows

**`purpose` = `"entitlements"`**

Returns the effective entitlement set of the Business's active subscription mirror — every module, feature, and entity the plan grants, after addons and overrides are merged.

### Response `200` — with an active plan

```json
{
  "data": {
    "business_id": "7d1b6c2e-9f0a-4c1e-9a3b-2f5d5e4c1a01",
    "enabled": true,
    "plan_code": "ADVANCE_YEARLY",
    "subscription_status": "ACTIVE",
    "entitlements": [
      {
        "access_type": "MODULE",
        "access_code": "WHATSAPP_MARKETING",
        "enabled": true,
        "included_qty": 0,
        "addon_qty": 0,
        "total_qty": 0,
        "overage_allowed": false,
        "hard_limit": false,
        "sources": ["PLAN"]
      },
      {
        "access_type": "ENTITY",
        "access_code": "MESSAGE",
        "enabled": true,
        "included_qty": 500,
        "addon_qty": 0,
        "total_qty": 500,
        "overage_allowed": true,
        "hard_limit": false,
        "sources": ["PLAN"]
      }
    ]
  }
}
```

### Response `200` — no active plan

When the Business exists in Grovit but has no active subscription mirror (plan removed / not yet provisioned):

```json
{
  "data": {
    "business_id": "...",
    "enabled": true,
    "plan_code": null,
    "entitlements": [],
    "reason": "plan_unavailable"
  }
}
```

### Entitlement row fields

| Field | Meaning |
|---|---|
| `access_type` | `PRODUCT` \| `MODULE` \| `FEATURE` \| `ENTITY` |
| `access_code` | e.g. `WHATSAPP_MARKETING`, `MESSAGE`, `ADVANCED_AUTOMATION` |
| `enabled` | Whether this access is on for the Business |
| `included_qty` | Quantity from the base plan (`0` = none/unlimited depending on type) |
| `addon_qty` | Quantity added by purchased addons |
| `total_qty` | `included_qty + addon_qty` |
| `overage_allowed` | The tenant may exceed `total_qty` — Core bills the extra |
| `hard_limit` | Hard stop at `total_qty` — Grovit blocks beyond it |
| `sources` | Where the row came from (`PLAN`, `ADDON`, `OVERRIDE`, …) |

---

## Reference — enforcement & status codes

How Grovit reacts at send time to the values above (relevant if you change plan data and wonder why sends stop):

| Tenant / plan state | Send behavior | Code surfaced |
|---|---|---|
| Tenant `status` ≠ `ACTIVE` (suspended via provisioning) | All WhatsApp sends blocked | `09` — `account_suspended` |
| WhatsApp module/entity `enabled = false` | All WhatsApp sends blocked | `09` — `feature_disabled` |
| Usage ≥ `enforced_cap` (hard cap) | WhatsApp sends blocked | `10` — `plan_cap_reached` |
| `overage_allowed = true`, no `hard_limit` | Sends continue past `included`; Core bills overage | — |
| `CORE_USAGE_INGEST_URL` unset (default) | Grovit makes **no** outbound usage push | — |

**Guard semantics:** every WhatsApp send path (campaigns, templates, direct API, booking reminders, order receipts) resolves the sender to a tenant and applies the rules above **only when `tenant.source = 'CORE'`** — DIRECT tenants are untouched. Blocks are read-only and fail-open on infrastructure errors.

---

## Push reporter (optional, off by default)

Grovit can also **push** the same usage payload to Core on a schedule (default 6 h) instead of being polled. It is **inert unless configured**:

| Env var | Purpose |
|---|---|
| `CORE_USAGE_INGEST_URL` | Core's ingest endpoint — reporter is OFF until this is set |
| `CORE_USAGE_INGEST_TOKEN` | Optional bearer token Grovit sends on the push |
| `CORE_USAGE_REPORT_INTERVAL_MS` | Cadence override (default `21600000` = 6 h) |

Payload shape = the `data` object of `GET /auth/core/usage` (same fields). **Do not configure this until Core's ingest API is agreed.**

---

## Sanity checklist for Core integration

- [ ] Sign tokens with the key whose `kid` appears in Core's published JWKS
- [ ] `aud` exactly `grovit`; `iss` exactly the issuer Grovit has configured
- [ ] `purpose` matches the endpoint; `typ` = `provision+jwt`; lifetime ≤ 300 s
- [ ] `business_id` = the Core Business id — one token reads exactly one Business
- [ ] Treat `billable_count: null` as *unavailable*, never as `0`
- [ ] Compute message overage as `max(0, billable_count - included)` — **not** `services[].overage_units`
- [ ] `members.length` = active seats for the seat line
- [ ] `usage_unavailable: true` → check `warnings[]` before trusting the numbers

*Generated against the deployed build on `api-live.grovit.ai`. Responses shown are real live calls.*
