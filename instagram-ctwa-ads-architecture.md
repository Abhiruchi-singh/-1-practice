# Instagram CTWA Ads on Grovit — Backend Architecture & Runbook

> **Architecture document:** How Grovit runs Click-to-WhatsApp (CTWA) ads on Instagram — every Meta asset needed, every API used, the full click-to-conversion flow, and the steps to follow on the Grovit backend.
>
> **Audience:** Business stakeholders, product teams, backend engineers, marketing team.

---

## 1. What We Are Building

We want to run **Instagram ads where the call-to-action button opens a WhatsApp chat** instead of a website. This format is called **Click to WhatsApp (CTWA)**.

The user journey is:

**User sees ad on Instagram → taps "Send WhatsApp Message" → WhatsApp opens with a pre-filled greeting → Grovit receives the message → our bot/team replies → lead converts → we report the conversion back to Meta.**

The important business idea is simple:

**Instagram ad click → WhatsApp conversation (not a landing page) → Grovit handles the chat → Meta learns which ads actually converted.**

```mermaid
flowchart LR
    IG["Instagram User"] -->|"Taps ad"| WA["WhatsApp Chat"]
    WA --> G["Grovit Backend"]
    G -->|"Replies, qualifies"| WA
    G -->|"Conversion event"| META["Meta (Ads Optimization)"]
```

## 2. Why CTWA, and Why Through Grovit

| Reason | Explanation |
|---|---|
| No landing page needed | The click opens a chat. Zero page-build cost, zero page-load drop-off |
| Verified phone number for free | The moment a user messages, we get their real WhatsApp number — better than any form fill |
| Grovit already owns WhatsApp | Grovit is our communication layer (WhatsApp, Email, SMS). CTWA chats land in the same place as all our other messages |
| 72-hour free window | A conversation started by a CTWA ad is free of WhatsApp charges for 72 hours |
| Full attribution | Meta gives us a click ID (`ctwa_clid`). We can tell Meta "this chat became a paying customer" and Meta optimizes the ads automatically |

## 3. Architecture at a Glance

```mermaid
flowchart TB
    subgraph EXT["1. META WORLD - where the ad lives"]
        IGAPP["Instagram App<br/>(ad shown here)"]:::u
        ADS["Meta Ad System<br/>Campaign, Ad Set, Ad"]:::g
    end
    subgraph GROVIT["2. GROVIT - our backend"]
        CAMP["AD MANAGER MODULE<br/>creates campaigns via API"]:::c
        HOOK["WEBHOOK RECEIVER<br/>catches incoming chats"]:::c
        CHAT["CHAT / BOT ENGINE<br/>replies, qualifies lead"]:::c
        ATTR["ATTRIBUTION STORE<br/>saves ctwa_clid per chat"]:::c
        CONV["CONVERSION REPORTER<br/>tells Meta what converted"]:::c
    end
    subgraph META2["3. META APIS - what we call"]
        MAPI["Marketing API<br/>ads, campaigns, insights"]:::p
        CAPI["WhatsApp Cloud API<br/>send/receive messages"]:::p
        CONVAPI["Conversions API<br/>report conversions"]:::p
    end
    USER["End User"]:::u -->|"1. Taps ad"| IGAPP
    IGAPP -->|"2. Opens WhatsApp"| WAUSER["User's WhatsApp"]:::u
    WAUSER -->|"3. Message + referral"| HOOK
    CAMP --> MAPI
    HOOK --> ATTR
    ATTR --> CHAT
    CHAT --> CAPI
    CAPI -->|"Reply shown"| WAUSER
    CHAT -->|"Lead converted"| CONV
    CONV --> CONVAPI
    CONVAPI -->|"Optimizes delivery"| ADS
    MAPI --> ADS
    classDef u fill:#dbeafe,stroke:#2563eb,color:#111
    classDef c fill:#ede9fe,stroke:#7c3aed,color:#111
    classDef q fill:#fef9c3,stroke:#ca8a04,color:#111
    classDef p fill:#ccfbf1,stroke:#0d9488,color:#111
    classDef g fill:#ffedd5,stroke:#ea580c,color:#111
    classDef ok fill:#dcfce7,stroke:#16a34a,color:#111
    classDef x fill:#fee2e2,stroke:#dc2626,color:#111
```

**How to read it:**

- **Box 1 (Meta world):** Instagram only *shows* the ad. The ad itself is created and delivered by Meta's ad system, which Grovit controls through the Marketing API.
- **Box 2 (Grovit):** Five jobs. Create ads, receive the incoming chat, reply to the user, remember which ad brought the user, and report conversions back.
- **Box 3 (Meta APIs):** Three separate APIs with three separate purposes — ads go out through Marketing API, chats come in through WhatsApp Cloud API webhooks, conversions go back through Conversions API.
- **The loop is closed:** Meta learns which ad produced a paying customer and shows the ad to more people like them.

---

## 4. The Meta Assets — What Must Exist Before Anything Works

Nothing runs until these six assets exist and are **linked to each other inside one Meta Business Manager**.

```mermaid
flowchart TB
    BM["META BUSINESS MANAGER<br/>owns everything below"]:::g
    BM --> PAGE["Facebook Page<br/>the ad's public identity"]:::c
    BM --> WABA["WhatsApp Business Account (WABA)<br/>the number users message"]:::c
    BM --> ADACC["Ad Account<br/>holds payment method + campaigns"]:::c
    BM --> APP["Meta Developer App<br/>our API key + permissions"]:::c
    PAGE <-->|"must be linked"| IG["Instagram Professional Account<br/>required for IG placement"]:::c
    PAGE <-->|"must be linked"| WABA
    APP -->|"token manages"| ADACC
    classDef u fill:#dbeafe,stroke:#2563eb,color:#111
    classDef c fill:#ede9fe,stroke:#7c3aed,color:#111
    classDef p fill:#ccfbf1,stroke:#0d9488,color:#111
    classDef g fill:#ffedd5,stroke:#ea580c,color:#111
```

**Each box explained:**

| Box | What it is | Why we need it |
|---|---|---|
| Meta Business Manager | Meta's container for all business assets | Everything below must live in (or be shared into) the same BM, otherwise linking fails |
| Facebook Page | The public identity behind every ad | **Mandatory even for Instagram-only ads** — Meta requires a Page as the ad's sponsor identity |
| WABA | Our WhatsApp Business Account (Cloud API) | The number users land on after tapping the ad. Must be a WhatsApp **Business Platform/Cloud API** number, ideally the same one Grovit already uses |
| Ad Account | Billing + campaign container | Needs an active payment method. All campaign API calls hit `/act_<AD_ACCOUNT_ID>/...` |
| Meta Developer App | Our API identity | Issues the access token, holds permissions, receives webhooks |
| Instagram Professional Account | The IG profile the ad can show as | Required **only for Instagram placement**. Must be a **Professional** (Business/Creator) account linked to the same Page |

**Two links are the usual failure points:**

1. **WABA number ↔ Facebook Page** — done in Page Settings → Linked Accounts → WhatsApp. Without this link, ad creation fails with *"WhatsApp phone number is not linked to your account"*.
2. **Instagram account ↔ Facebook Page** — the IG account must be Professional and connected to the Page, otherwise Instagram placement is unavailable.

---

## 5. Requirements to Run Instagram Ads — Full Checklist

### 5.1 Meta-side requirements

| # | Requirement | Where it is done | Status |
|---|---|---|---|
| R1 | Meta Business Manager account | business.facebook.com | REQUIRED |
| R2 | Business verification (legal name, documents) | BM → Security Centre | REQUIRED for Advanced API access; recommended anyway |
| R3 | Facebook Page for the brand | facebook.com/pages | REQUIRED |
| R4 | Instagram **Professional** account linked to the Page | IG app → Professional dashboard | REQUIRED for IG placement |
| R5 | WABA with Cloud API phone number | Grovit embedded signup / Meta WhatsApp Manager | REQUIRED |
| R6 | WABA phone number linked to the Facebook Page | Page → Settings → Linked accounts → WhatsApp | REQUIRED — CTWA fails without it |
| R7 | Ad account with valid payment method | Ads Manager → Billing | REQUIRED |
| R8 | Meta Developer App (mode: Live) | developers.facebook.com | REQUIRED for API-driven flow |
| R9 | System user + non-expiring access token | BM → System Users | REQUIRED for backend (user tokens expire) |

### 5.2 Instagram-specific requirements

| # | Requirement | Note |
|---|---|---|
| I1 | IG account type = Professional (Business or Creator) | Personal accounts cannot run ads |
| I2 | IG account linked to the same Facebook Page | Page → Linked accounts → Instagram |
| I3 | IG account ID used as `instagram_user_id`/`instagram_actor_id` in the ad creative | Otherwise the ad shows as the FB Page even on Instagram |
| I4 | Targeting must include Instagram placements | `publisher_platforms: ["instagram"]` (or Advantage+ placements) |

### 5.3 Grovit-side requirements

| # | Requirement | Note |
|---|---|---|
| G1 | Store Meta credentials: `app_id`, `app_secret`, system-user token, `ad_account_id`, `page_id`, `waba_id`, `phone_number_id`, `ig_user_id`, `dataset_id` | Secrets manager, never in code |
| G2 | Webhook endpoint subscribed to `whatsapp_business_account` → `messages` field | Where CTWA chats arrive |
| G3 | Attribution store: conversation ↔ `ctwa_clid` ↔ `source_id` (ad ID) | Needed to report conversions |
| G4 | Ad ↔ campaign mapping table | `source_id` in the webhook is the **ad** ID; campaign/ad-set names need a Marketing API lookup |
| G5 | Conversion reporter: job that POSTs events to the dataset when a lead converts | Closes the loop with Meta |
| G6 | Reply automation or agent inbox for incoming CTWA chats | Speed matters — ad money is wasted on unanswered chats |

### 5.4 API permissions the Meta App must hold

| Permission | Why |
|---|---|
| `ads_management` | Create/manage campaigns, ad sets, ads |
| `ads_read` | Read campaigns, insights/reporting |
| `business_management` | See and manage assets inside Business Manager |
| `pages_show_list`, `pages_read_engagement`, `pages_manage_ads` | Work with the Page the ads run under |
| `whatsapp_business_management` | Manage WABA, phone numbers, datasets |
| `whatsapp_business_messaging` | Send/receive WhatsApp messages |
| `whatsapp_business_manage_events` | Send conversion events (CAPI for Business Messaging) |
| `instagram_basic` | Resolve the linked IG account |

**Access levels:** Standard access works if Grovit only advertises for assets in its own BM. If Grovit will manage CTWA ads for **tenant businesses'** ad accounts, the App needs **Advanced Access via Meta App Review** plus the *Marketing API Access Tier* feature.

---

## 6. The Complete API Catalogue

### Which Meta API is needed for what

Before the list of calls — this table answers **"which Meta API do we need to run Instagram CTWA ads?"**:

| Meta API (official name) | What it does for us | Required for Instagram CTWA ads? |
|---|---|---|
| **Meta Marketing API** (`graph.facebook.com`) | The ONLY API that creates and runs Instagram ad campaigns — campaigns, ad sets, creatives, ads, budgets | **REQUIRED — this is the ads API** |
| **Meta WhatsApp Cloud API** (WhatsApp Business Platform) | Receives the chats users start after tapping the ad; sends our auto-replies and templates | **REQUIRED for CTWA** (the chat side) |
| **Meta Conversions API for Business Messaging** | Reports back which WhatsApp chats became customers, so Meta optimizes ad delivery | Recommended |
| **Meta Insights API** (part of Marketing API) | Spend, impressions, clicks per ad — including an Instagram-only breakdown | Recommended |
| **Meta Business Management API** (part of Graph API) | Lists Pages, ad accounts, WABAs inside Business Manager during setup | Setup only |
| **Instagram Graph API** | Manages *organic* Instagram content — posts, comments, profile insights | **NOT needed for ads** |

> **Key point:** "Instagram Ads API" does not exist as a separate product. To run Instagram ads you call the **Meta Marketing API** and select Instagram as the placement inside the ad set.

Base URL for everything: `https://graph.facebook.com/v25.0` (use the newest stable version; anything older than v25 is expiring/deprecated as of late 2026).

### A. Discovery / setup — Meta Graph API & Business Management API (run once, save the IDs)

| # | Call | Purpose |
|---|---|---|
| A1 | `GET /me/accounts` | List Facebook Pages the token can use → get `page_id` |
| A2 | `GET /{page_id}?fields=instagram_business_account` | Get the linked `ig_user_id` for the creative |
| A3 | `GET /me/adaccounts` or `GET /{business_id}/owned_ad_accounts` | Get `ad_account_id` |
| A4 | `GET /{business_id}/owned_whatsapp_business_accounts` | Get `waba_id` |
| A5 | `GET /{waba_id}/phone_numbers` | Get `phone_number_id` + display number |
| A6 | `POST /{waba_id}/dataset` | Create/get the `dataset_id` for conversion events |
| A7 | `POST /{app_id}/subscriptions` | Subscribe the app's webhook to `whatsapp_business_account` |

### B. Ad creation — Meta Marketing API (4 objects, created in order)

A Meta ad is **four stacked objects**. Skipping or misordering them is the most common integration bug.

```mermaid
flowchart LR
    C["1. CAMPAIGN<br/>objective + budget"] --> S["2. AD SET<br/>audience + destination=WHATSAPP<br/>+ Instagram placement"] --> CR["3. AD CREATIVE<br/>image/video + text +<br/>WhatsApp CTA button"] --> A["4. AD<br/>links ad set to creative<br/>→ goes to Meta review"]
```

**B1. Campaign**

```bash
POST /act_{AD_ACCOUNT_ID}/campaigns
  name=Grovit CTWA - Instagram
  objective=OUTCOME_ENGAGEMENT        # also allowed: OUTCOME_LEADS, OUTCOME_SALES, OUTCOME_TRAFFIC
  special_ad_categories=[]
  status=PAUSED                        # create paused, activate later
```

**B2. Ad set** — this is where "Instagram" and "WhatsApp" are actually chosen:

```bash
POST /act_{AD_ACCOUNT_ID}/adsets
  campaign_id={CAMPAIGN_ID}
  billing_event=IMPRESSIONS
  optimization_goal=CONVERSATIONS      # optimize for WhatsApp conversations
  destination_type=WHATSAPP            # ← this makes it a CTWA ad
  promoted_object={"page_id":"{PAGE_ID}","whatsapp_phone_number":"{WA_NUMBER}"}
  daily_budget=2000                    # in paise/cents
  bid_strategy=LOWEST_COST_WITHOUT_CAP
  targeting={"geo_locations":{"countries":["IN"]},
             "publisher_platforms":["instagram"],          # IG placement
             "instagram_positions":["stream","story","reels","explore"]}
  start_time=... / end_time=...
  status=PAUSED
```

**B3. Creative** — what the user sees + the WhatsApp button:

```bash
# first upload the image if not already in the library:
POST /act_{AD_ACCOUNT_ID}/adimages   → returns image_hash
POST /act_{AD_ACCOUNT_ID}/advideos   → for video creatives

POST /act_{AD_ACCOUNT_ID}/adcreatives
  name=CTWA Creative 1
  object_story_spec={
    "page_id":"{PAGE_ID}",
    "instagram_user_id":"{IG_USER_ID}",       # shows as the IG profile
    "link_data":{
      "image_hash":"{IMAGE_HASH}",
      "link":"https://api.whatsapp.com/send",
      "name":"Ad headline",
      "message":"Primary text of the ad",
      "call_to_action":{
        "type":"WHATSAPP_MESSAGE",
        "value":{"app_destination":"WHATSAPP"}
      },
      "page_welcome_message":"<JSON>"          # optional: greeting + ice-breaker buttons
    }
  }
```

`page_welcome_message` lets us customize the pre-filled greeting ("Hi! I want to know about…") and add up to 3 **ice-breaker** buttons (≤80 chars each) so the user can start the chat with one tap.

**B4. Ad**

```bash
POST /act_{AD_ACCOUNT_ID}/ads
  adset_id={AD_SET_ID}
  creative={"creative_id":"{CREATIVE_ID}"}
  status=PAUSED        # flip to ACTIVE after Meta review clears
```

### C. Conversation — Meta WhatsApp Cloud API (already Grovit's domain)

| # | Call | Purpose |
|---|---|---|
| C1 | **Webhook** — `whatsapp_business_account` → `messages` | Receives the user's first message **plus the `referral` object** |
| C2 | `POST /{phone_number_id}/messages` | Send replies (free-form within the 24h/72h window; templates outside it) |
| C3 | `GET /{waba_id}/message_templates` | Fetch approved templates for follow-ups |

**The webhook payload that matters** — a CTWA-originated message carries a `referral` block no other message has:

```json
"messages": [{
  "from": "91XXXXXXXXXX",
  "id": "wamid.XXX",
  "type": "text",
  "text": {"body": "Hi! I want to know more"},
  "referral": {
    "source_type": "ad",
    "source_id": "120XXXXXXXXX",          // the AD id
    "source_url": "https://fb.me/XXX",
    "headline": "Ad headline",
    "body": "Ad primary text",
    "media_type": "image",
    "ctwa_clid": "ARAkLk..."               // ← THE CLICK ID, save this
  }
}]
```

> Note: ads placed on **WhatsApp Status** no longer send `ctwa_clid` — another reason to keep placements on Instagram/Facebook surfaces.

### D. Conversion reporting — Meta Conversions API for Business Messaging

When a CTWA user converts (pays, books, subscribes):

```bash
POST /{DATASET_ID}/events
{
  "data":[{
    "event_name":"Purchase",              # or LeadSubmitted, etc.
    "event_time":<unix_ts>,               # max 7 days in the past
    "action_source":"business_messaging",
    "messaging_channel":"whatsapp",
    "user_data":{
      "whatsapp_business_account_id":"{WABA_ID}",
      "ctwa_clid":"<saved click id>",      # join key back to the ad click
      "page_id":"{PAGE_ID}"               # required when no ctwa_clid
    },
    "custom_data":{"value":499,"currency":"INR"}
  }]
}
```

### E. Reporting — Meta Insights API

```bash
GET /act_{AD_ACCOUNT_ID}/insights?level=ad
    &fields=campaign_name,ad_name,spend,impressions,clicks,cpc,actions
    &time_range={"since":"2026-11-01","until":"2026-11-27"}
```

Grovit-side math: Meta gives spend/clicks; our attribution store gives chats and conversions → **cost per conversation and cost per converted customer**.

### F. Instagram-specific touchpoints — Meta Marketing API fields & Instagram Graph API

**Important clarification for the team:** there is **no separate "Instagram Ads API."** Ads that appear on Instagram are created entirely through the **Marketing API** — Instagram is chosen as a *placement* inside the ad set. The Instagram Graph API manages organic IG content (posts, comments, IG insights) and is **not required** to run ads.

What we touch for Instagram, specifically:

| # | Instagram touchpoint | Exact API / field | When used |
|---|---|---|---|
| IG-1 | Find the IG account linked to our Page | `GET /{page_id}?fields=instagram_business_account` | Setup — returns the `ig_user_id` |
| IG-2 | Make the ad appear **as our IG profile** | `instagram_user_id` inside `object_story_spec` (step B3) | Creative creation |
| IG-3 | Choose **Instagram** as the ad surface | ad set `targeting.publisher_platforms: ["instagram"]` | Ad set creation |
| IG-4 | Pick which IG surfaces | `targeting.instagram_positions: ["stream","story","reels","explore"]` | Ad set creation |
| IG-5 | IG-only performance report | `GET /{ad_id}/insights?breakdowns=publisher_platform` | Reporting — splits spend/results Instagram vs Facebook |
| IG-6 | (Optional) Read IG profile info | `GET /{ig-user-id}?fields=username,name,profile_picture_url` — Instagram Graph API | Display/validation only |

---

## 7. End-to-End Swimlane — One User, Start to Finish

```mermaid
sequenceDiagram
    autonumber
    actor U as Instagram user
    participant IG as Instagram
    participant WA as WhatsApp
    participant G as Grovit Backend
    participant DB as Grovit DB
    participant M as Meta APIs
    rect rgba(120,160,255,0.15)
    Note over G,M: PHASE A - Setup (once)
    G->>M: Discovery calls A1-A7
    M-->>G: page_id, ig_user_id, ad_account_id, waba_id, dataset_id
    G->>DB: Store IDs + system user token
    end
    rect rgba(255,200,120,0.15)
    Note over G,M: PHASE B - Launch the ad
    G->>M: Upload image → campaign → ad set (destination WHATSAPP, IG placement) → creative → ad
    M-->>G: ad_id (reviewed & approved by Meta)
    end
    rect rgba(120,220,160,0.15)
    Note over U,G: PHASE C - Click to chat
    U->>IG: Sees ad, taps "Send WhatsApp Message"
    IG->>WA: Chat opens with pre-filled greeting
    U->>WA: Sends message
    WA-->>G: Webhook: message + referral {source_id, ctwa_clid}
    G->>DB: Save conversation + ctwa_clid + ad mapping
    G->>WA: Auto-reply / agent / bot flow
    end
    rect rgba(200,160,255,0.15)
    Note over G,M: PHASE D - Convert & close the loop
    U->>WA: Becomes a paying customer
    G->>M: POST /{dataset_id}/events (Purchase + ctwa_clid)
    M-->>IG: Meta optimizes: show ad to more users like this
    end
    rect rgba(120,160,255,0.15)
    Note over G,M: PHASE E - Report
    G->>M: GET /insights (spend, clicks)
    G->>DB: Join with conversations & conversions
    G-->>G: Dashboard: cost per chat, cost per customer
    end
```

**How to read it:**

- **Phase A** happens once per business; **Phase B** once per campaign. Phases C–E run continuously.
- The `ctwa_clid` in Phase C is the single most important field in the whole integration — without it stored, Phase D cannot attribute conversions.
- Meta review (end of Phase B) is real wall-clock time — typically minutes to a few hours; ads cannot serve until approved.

### What the user actually sees — ad tap to WhatsApp chat

```mermaid
flowchart TB
    subgraph PHONE["USER'S PHONE SCREEN"]
        direction TB
        IG2["1. Instagram feed — user sees our ad<br/>button: 'Send WhatsApp Message'"]:::u
        TAP["2. User taps the button"]:::u
        OPEN["3. WhatsApp app opens directly<br/>chat with OUR business number"]:::p
        GREET["4. Pre-filled greeting already typed<br/>'Hi! I want to know more'"]:::q
        SEND["5. User taps send"]:::u
        AUTO["6. INSTANT AUTO-REPLY from Grovit<br/>welcome text + tappable buttons"]:::ok
        FLOW["7. Bot flow or live agent<br/>continues the conversation"]:::c
    end
    IG2 --> TAP --> OPEN --> GREET --> SEND --> AUTO --> FLOW
    classDef u fill:#dbeafe,stroke:#2563eb,color:#111
    classDef c fill:#ede9fe,stroke:#7c3aed,color:#111
    classDef q fill:#fef9c3,stroke:#ca8a04,color:#111
    classDef p fill:#ccfbf1,stroke:#0d9488,color:#111
    classDef ok fill:#dcfce7,stroke:#16a34a,color:#111
```

**Who controls each step on the screen:**

| Step on screen | Controlled by | How |
|---|---|---|
| Ad + "Send WhatsApp Message" button | Marketing API creative | `call_to_action.type = WHATSAPP_MESSAGE` (step B3) |
| Pre-filled greeting text | Ad creative | `page_welcome_message` field — we write it per ad |
| Ice-breaker buttons (optional) | Ad creative | Inside `page_welcome_message` (max 3) |
| **Instant auto-reply** | **Grovit backend** | Webhook arrives → Grovit immediately calls `POST /{phone_number_id}/messages` |
| Everything after | Grovit | Bot flow / agent inbox — our normal chat handling |

**The auto-reply Grovit sends** (interactive message with buttons, sent automatically the moment the webhook fires):

```bash
POST /{phone_number_id}/messages
{
  "messaging_product": "whatsapp",
  "to": "91XXXXXXXXXX",
  "type": "interactive",
  "interactive": {
    "type": "button",
    "body": {"text": "Hi! Welcome to Grovit. What are you looking for today?"},
    "action": {"buttons": [
      {"type":"reply","reply":{"id":"jyotiq","title":"JyotiQ"}},
      {"type":"reply","reply":{"id":"karmeq","title":"Karmeq"}},
      {"type":"reply","reply":{"id":"finance","title":"Finance"}}
    ]}
  }
}
```

> The user never types "Hi" and waits — the greeting is pre-filled by the ad, and our reply lands in under a second because the webhook triggers it automatically.

---

## 8. Steps to Follow on Grovit — The Runbook

| Step | Who | What |
|---|---|---|
| 1 | Admin | Create/verify Meta Business Manager; verify the business |
| 2 | Admin | Ensure Facebook Page exists; link IG Professional account to it |
| 3 | Admin | Ensure WABA (Cloud API number) is live in Grovit; link the WA number to the Page |
| 4 | Admin | Create ad account + add payment method |
| 5 | Eng | Create Meta Developer App; request all permissions in §5.4; go Live; complete App Review if managing tenants' accounts |
| 6 | Eng | Create system user, generate non-expiring token, store all IDs in Grovit secrets |
| 7 | Eng | Subscribe webhook to `whatsapp_business_account` / `messages` |
| 8 | Eng | Build ad-manager module (B1–B4 calls); build attribution store for `referral`/`ctwa_clid` |
| 9 | Marketing | Provide creative (image/video), headline, primary text, welcome message, ice-breakers |
| 10 | Eng+Marketing | Create campaign → ad set → creative → ad via API; wait for Meta review; set ACTIVE |
| 11 | Grovit | Receive chats → tag with ad source → reply within minutes |
| 12 | Eng | On conversion, fire Conversions API event with `ctwa_clid` |
| 13 | Team | Weekly: pull Insights, join with Grovit data, report cost-per-chat and cost-per-conversion |

---

## 9. Costs, Limits and Gotchas

| Item | Rule |
|---|---|
| 72-hour free window | CTWA-started conversations carry no WhatsApp conversation charge for 72h |
| Ad review | Every ad goes through Meta review before it can serve — plan launch lag |
| `ctwa_clid` absence | WhatsApp Status placement sends `referral` without `ctwa_clid` — prefer IG placements |
| Token expiry | User tokens expire in ~60 days — always use system-user tokens in the backend |
| Rate limits | Marketing API throttles per app+ad-account; Advanced access raises limits |
| Event window | Conversion events older than 7 days are rejected; Meta does not deduplicate events — dedupe on our side |
| One dataset per Page | A Page links to exactly one dataset; reuse it |

## 10. Open Questions

| # | Question | Owner |
|---|---|---|
| Q1 | One shared ad account for all Grovit products, or one ad account per Business/domain? | Business |
| Q2 | Do we run ads for tenant businesses (needs Advanced Access + App Review) or only for Grovit's own brands? | Business + Eng |
| Q3 | Which conversion event counts as "the lead converting" — purchase, booking created, or qualified lead? | Product |
| Q4 | Bot flow or human agents answering CTWA chats? Response-time target? | Product + Ops |
| Q5 | WABA already connected to a BSP — is the number Cloud API and can it be linked to the Page? | Eng |

## 11. Glossary

| Term | Meaning |
|---|---|
| CTWA | Click to WhatsApp — ad CTA that opens a WhatsApp chat |
| WABA | WhatsApp Business Account |
| `ctwa_clid` | Meta's click ID — the join key between an ad click and a later conversion |
| `referral` | Webhook block present **only** on messages that came from an ad |
| Ad set `destination_type` | Where a click lands; `WHATSAPP` = CTWA |
| Dataset | Meta's event bucket for the Conversions API |
| Ice-breakers | Tappable pre-written questions shown when the chat opens |
