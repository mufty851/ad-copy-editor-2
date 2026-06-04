# MatchCraft Platform & ROAR Connect API
## Complete Developer Context for Gray TV Projects
*Last updated: April 2026 | Based on official API docs + confirmed field testing*

---

## Part 1 — MatchCraft Platform Concepts

### What is MatchCraft?
MatchCraft is a digital advertising management platform that sits between
media companies (like Gray TV) and ad channels (Google Ads, Bing Ads).
It manages campaign setup, budgets, and optimization on behalf of local
advertisers. The ROAR Connect API is how you programmatically interact
with the platform.

---

### Platform Hierarchy

```
Program (Gray TV's MatchCraft instance)
  └── Account
        └── Order (shared budget container)
              └── Segment (= Google/Bing Campaign)
                    └── Ad Group (= Google Ad Group / Category)
                          ├── Positive Keywords
                          ├── Negative Keywords
                          └── Ads (RSAs)
```

---

### Object Definitions

#### Account
The top-level container. Groups orders together and provisions them
into the same channel account (e.g. one Google Ads account).

- One account = one Google Ads account + one Bing Ads account
- Contains multiple orders
- Has its own timezone, billing settings, channel configurations

**NOT the same as a Google Ads account** — it's a MatchCraft wrapper
around one or more channel accounts.

**Key fields:**
```
id                    numeric account ID
name                  account name
timeZoneId            account timezone
bingImportEnabled     whether Bing is enabled for this account
google                Google channel settings
bing                  Bing channel settings (includes campaignNameSuffix)
orders[]              all orders in this account
userStatus            ACTIVE | PAUSED | DELETED
status                effective status (read-only)
```

---

#### Order
A budget container that groups one or more segments (campaigns) together.
Think of it as the **advertiser contract** or **billing period** — it
defines the shared budget that segments spend against.

**Key concept:** An Order is NOT a Google Ads campaign. It is the
business/contractual layer. The actual advertising campaigns are Segments.

**One order can have:**
- Multiple segments running on Google AND Bing simultaneously
- Multiple budget flights (monthly billing periods)
- Different segments with different geo targets
- Call tracking numbers
- Analytics linking

**Key fields:**
```
id                        numeric order ID
externalId                partner's own ID for this order
name                      order name
userStatus                ACTIVE | PAUSED | DELETED (uppercase)
status                    effective status (read-only, uppercase)
budgetAndBiddingSettings  contains all budget flights + bidding config
segments[]                all campaigns belonging to this order
callTracking              call tracking number configuration
analytics                 Google Analytics linking
labels                    tags/labels on the order
notes                     notes attached to the order
campaignManager           assigned sales/campaign manager
businessVertical          industry category
managementHierarchy       sales rep assignment (Gray TV specific)
```

**Status distinction:**
- `userStatus` = what the user set (ACTIVE/PAUSED/DELETED)
- `status` = effective status (read-only) — may differ if order has
  no current budget, no active segments, etc.

---

#### Budget (Flight)
A budget flight is a **monthly billing period** within an order.
Each flight has a start date, end date, and spend target.

**Key concept:** Orders have multiple flights — one per month typically.
The total of all flights = the campaign's total contracted spend.

**Key fields:**
```
id                    numeric budget ID
externalId            partner's own ID for this budget
contractBeginDate     YYYYMMDD (e.g. 20260401)
contractEndDate       YYYYMMDD (e.g. 20260430)
targetRetailSpend     billed amount to client (use this first)
targetMediaSpend      actual media spend (use as fallback)
mediaFraction         portion of retail spend allocated to media
targetClicks          click-based budget (alternative to spend)
targetImpressions     impression-based budget (alternative to spend)
suppressRolloverAndExtension  prevent budget rollover
```

**Important:** Always use `targetRetailSpend` first, fall back to
`targetMediaSpend` if not set.

---

#### Segment
A segment is a **campaign** on a specific channel. One segment =
one Google Ads campaign OR one Bing Ads campaign.

**Key concept:** For every Google segment, there is typically a
corresponding Bing segment that is a mirror copy. The Bing segment
is identified by a suffix on the name (default: `-b`).

**Segment types:**
```
GOOGLE_CONNECT_SEARCH        Standard Google Search campaign
GOOGLE_CONNECT_VIDEO         Google Video/YouTube campaign (LINK only)
GOOGLE_CONNECT_PERFORMANCE_MAX  Google Performance Max
GOOGLE_CONNECT_DISPLAY       Google Display campaign
BING_SEARCH                  Bing/Microsoft Search campaign
FACEBOOK_CONNECT             Facebook/Meta campaign
```

**Note:** `BING_SEARCH` segments cannot be created manually via ADD.
They are created automatically when `createBingAds` is enabled on
the Bing account object.

**Key fields:**
```
id                    numeric segment ID
externalId            partner's own ID
name                  segment/campaign name
type                  segment type (see above)
userStatus            active | paused | deleted (lowercase)
status                effective status (read-only)
budgetPreference      0-1, preferred share of order budget (optional)
segmentUrls           default landing page URL settings
biddingStrategy       bidding config (if useChannelBidding = true)
languages[]           targeted languages
geographicTargets[]   geo targeting (inclusions + exclusions)
negativeKeywords[]    segment-level negative keywords
adSchedules[]         ad scheduling settings
calls[]               call asset extensions
adGroups[]            ad groups within this segment
googleCampaign        raw Google Ads campaign object
diagnostics[]         errors/warnings on this segment
```

**Status distinction:**
- `userStatus` = lowercase: `"active"`, `"paused"`, `"deleted"`
- `status` = effective status (read-only)

**Identifying Google vs Bing segments:**
```javascript
const bingSuffix = accountData?.bing?.campaignNameSuffix || '-b';
const isGoogleSeg = !seg.name?.toLowerCase().endsWith(bingSuffix.toLowerCase());
const isBingSeg = seg.name?.toLowerCase().endsWith(bingSuffix.toLowerCase());
```

---

#### Ad Group (Category)
An ad group within a segment. In MatchCraft, ad groups are often
created from **taxonomy categories** (e.g. "Mexican Food To Go",
"Casual Restaurants") rather than being manually named.

**Key concept:** Ad groups can be **subscribed to taxonomy categories**,
which means MatchCraft auto-populates and updates keywords and RSAs
based on the category definition. This is the typical Gray TV setup.

**Key fields:**
```
googleAdGroup         Google Ads ad group object
  .name               ad group name ← confirmed path
  .status             ad group status
categoryId            taxonomy category ID (if subscribed)
subscribeRsas         auto-update ads from taxonomy
subscribeKeyphrases   auto-update keywords from taxonomy
ads[]                 ads in this ad group
positiveKeywords[]    positive keywords (AdGroupKeyword objects)
negativeKeywords[]    negative keywords (AdGroupKeyword objects)
diagnostics[]         errors/warnings
```

---

#### AdGroupKeyword
A keyword attached to an ad group — can be positive or negative.

**CONFIRMED FIELD PATH (tested):**
```javascript
kw.googleAdGroupCriterion.keyword.text       // keyword text
kw.googleAdGroupCriterion.keyword.matchType  // BROAD | PHRASE | EXACT
kw.googleAdGroupCriterion.negative           // true = negative keyword
```

**Common mistake:** The path is NOT `googleAdGroupKeyword.text` —
it is `googleAdGroupCriterion.keyword.text`.

**Segment-level negative keywords** use the same path:
```javascript
seg.negativeKeywords[].googleAdGroupCriterion.keyword.text
```

---

#### Ad (RSA — Responsive Search Ad)
An ad within an ad group. For search campaigns, these are
Responsive Search Ads (RSAs) with up to 15 headlines and 4 descriptions.

**CONFIRMED FIELD PATHS (tested):**
```javascript
ad.googleAdGroupAd.ad.finalUrls[]                              // landing page URLs
ad.googleAdGroupAd.ad.responsiveSearchAd.headlines[].text      // up to 15 headlines
ad.googleAdGroupAd.ad.responsiveSearchAd.descriptions[].text   // up to 4 descriptions
```

---

#### Geographic Target
Geo targets can be inclusions OR exclusions — they live in the same
`geographicTargets[]` array, distinguished by the `negative` flag.

**Types:**
- **Proximity** — radius around lat/lng coordinates
- **Location** — named place (city, state, country, etc.)
- **Postal code** — zip code with optional radius

**CONFIRMED FIELD PATHS (tested):**
```javascript
seg.geographicTargets[].googleCampaignCriterion.negative        // true = exclusion
seg.geographicTargets[].googleCampaignCriterion.type            // PROXIMITY | LOCATION etc.
// For proximity targets:
seg.geographicTargets[].googleCampaignCriterion.proximity.geoPoint.latitudeInMicroDegrees
seg.geographicTargets[].googleCampaignCriterion.proximity.geoPoint.longitudeInMicroDegrees
// Divide microdegrees by 1,000,000 to get decimal degrees
// For location targets:
seg.geographicTargets[].description    // human readable name
```

---

### MatchCraft vs Google Ads — Terminology Map

| MatchCraft | Google Ads | Notes |
|---|---|---|
| Account | MCC / Account | MatchCraft wraps a Google Ads account |
| Order | Campaign Group / Shared Budget | Budget container, NOT a campaign |
| Budget / Flight | Budget | Monthly billing period within an order |
| Segment | Campaign | One-to-one mapping |
| Bing Segment | Microsoft Ads Campaign | Auto-created mirror of Google segment |
| Ad Group | Ad Group | Same concept |
| Category | — | MatchCraft taxonomy category (no GA equivalent) |
| AdGroupKeyword | Keyword | Same concept, different field paths |
| RSA | Responsive Search Ad | Same concept |
| Geographic Target | Location Targeting | Same concept |
| Segment URL | Final URL | Landing page at campaign level |
| Ad final URL | Final URL | Landing page at ad level |
| Call Asset | Call Extension | Phone number extension |
| userStatus (Order) | Status | Uppercase: ACTIVE/PAUSED/DELETED |
| userStatus (Segment) | Status | Lowercase: active/paused/deleted |

---

### Gray TV Specific Concepts

**Product ID:**
A numeric identifier shown on the Wide Orbit order form next to
"Search Engine Marketing (SEM)". This is a Gray TV / Wide Orbit concept,
not a MatchCraft concept. Gray TV requires all segment names to be
prefixed with this ID (e.g. `245345_Mexican Grill` or `245345 - FIFA`).
Different Gray TV clients may use different identification methods.

**Segment naming convention:**
`{productId}_{segment name}` or `{productId} - {segment name}`
- Google: `245345_Mexican Grill`
- Bing mirror: `245345_Mexican Grill-b`

**Budget flights = Wide Orbit line items:**
The monthly budget flights in MatchCraft correspond to the line items
in the Wide Orbit order form. Each line item = one monthly flight.

---

## Part 2 — ROAR Connect API Reference

### Environments

| Environment | Host | Port | Use for |
|---|---|---|---|
| Production | roar.advertiserreports.com | 443 | Live campaigns |
| Sandbox | aws-sandbox.advertiserreports.com | 9801 | Development/testing |

Always use sandbox for development. Never test mutations on production.

---

### Authentication

Three credentials required as HTTP headers on every request:

| Header | Description | Example |
|---|---|---|
| RoarAuthClientId | Numeric client ID | 1354 |
| RoarAuthUser | Email address | user@company.com |
| RoarAuthPassword | Password | (user's password) |

**Never hardcode credentials.** Always take from user input per session.

---

### API Design Principles

1. **Single endpoint** — all operations go to `/` via POST
2. **Operator pattern** — add `operator: 'READ'` to any nested object
   you want returned. Absence of operator = don't fetch that level.
3. **Partial failures** — if a top-level object fails, child objects
   are skipped. Diagnostics are returned at the failing level.
4. **Channel prefix rule** — any field starting with `google`, `bing`,
   or `facebook` followed by characters is a channel API object.
   All other fields are MatchCraft platform fields.
5. **Two operations** — `getConnectAccount` (read) and
   `mutateConnectAccount` (write). Most app development only needs read.

---

### Request Format

```javascript
// Standard read request
{
  "RoarAuthClientId": clientId,    // number
  "RoarAuthUser": user,            // string
  "RoarAuthPassword": pass,        // string
  "requestDocument": {
    "requests": [{
      "requestType": "getConnectAccount",
      "requestData": {
        "operator": "READ",
        // nest child objects with operator: 'READ' to fetch them
      }
    }]
  }
}
```

---

### Operations Reference

#### getConnectAccount
Reads account structure. The main operation for all read-based apps.

**Cost:** 1 read operation

**Warning from docs:** Reading the entire account structure can take
a long time for accounts with many keywords. Only query what you need
using the READ operator at each required level.

```javascript
// Minimal — just get accounts list
requestType: "getConnectAccount",
requestData: {
  operator: "READ",
  orders: [{ operator: "READ" }]
}

// Full order data with segments, keywords, ads
requestType: "getConnectAccount",
requestData: {
  operator: "READ",
  id: accountId,
  google: {
    operator: "READ",
    conversionActions: [{ operator: "READ" }]
  },
  orders: [{
    operator: "READ",
    id: orderId,           // omit to get all orders
    budgetAndBiddingSettings: {
      operator: "READ",
      budgets: [{ operator: "READ" }]
    },
    segments: [{
      operator: "READ",
      segmentUrls: { operator: "READ" },
      calls: [{ operator: "READ" }],
      geographicTargets: [{ operator: "READ" }],
      negativeKeywords: [{ operator: "READ" }],
      adGroups: [{
        operator: "READ",
        ads: [{ operator: "READ" }],
        positiveKeywords: [{ operator: "READ" }],
        negativeKeywords: [{ operator: "READ" }]
      }]
    }]
  }]
}
```

#### mutateConnectAccount
Creates, updates, or deletes objects. Supported operators per level:
`ADD`, `UPDATE`, `DELETE`, `LINK`, `UNLINK`

**Cost:** 1 create operation

**Important workflow for updates:**
1. First `getConnectAccount` to fetch current state
2. Modify the desired fields
3. Set `operator: "UPDATE"` on the object
4. `mutateConnectAccount` with the modified object

#### resubmitConnectDisapprovals
Resubmits disapproved ads/keywords for review.
**Use carefully** — repeated resubmissions can cause account suspension.

#### getBusinessVerticals
Returns list of business vertical IDs and names (taxonomy categories).

#### getManagementHierarchies
Returns sales hierarchy structure (Gray TV specific — sales reps/markets).

---

### Response Format

```javascript
{
  "requestUuid": "uuid-string",
  "operations": [{
    "operationUuid": "uuid-string",
    "operator": "getConnectAccount",
    "operands": {
      "account": { /* what you sent */ }
    },
    "result": {
      /* the account data */
      id: number,
      name: string,
      orders: [{ /* order objects */ }]
    }
  }]
}
```

**Accessing the data:**
```javascript
const result = data.operations[0].result;
const orders = result.orders || [];
const segments = orders[0]?.segments || [];
```

---

### Error Handling

Errors appear as `diagnostics` arrays on any object level:

```javascript
// Check for diagnostics at order level
const order = result.orders?.[0];
if (order?.diagnostics?.length > 0) {
  console.warn('Order diagnostics:', order.diagnostics);
}
```

Common error check pattern:
```javascript
try {
  const res = await fetch('/roar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message);
  const result = data.operations?.[0]?.result;
  if (!result) throw new Error('No result returned');
  return result;
} catch (e) {
  console.error('ROAR API error:', e.message);
  throw e;
}
```

---

### Node.js Proxy (Required)

Browser apps cannot call the ROAR API directly due to CORS restrictions.
A Node.js proxy is required. This is the confirmed working pattern:

```javascript
// server.js
const express = require('express');
const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(express.static('public'));

app.post('/roar', async (req, res) => {
  const { env, ...body } = req.body;
  const host = env === 'sandbox'
    ? 'aws-sandbox.advertiserreports.com:9801'
    : 'roar.advertiserreports.com:443';
  try {
    const response = await fetch(`https://${host}/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await response.json();
    res.json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.listen(3000, () => console.log('Server running on port 3000'));
```

Frontend calls `/roar`, proxy forwards to ROAR API, returns JSON.

---

### Timeout Handling

Always wrap API calls in a timeout — ROAR can be slow for large accounts:

```javascript
function fetchWithTimeout(url, options, ms) {
  return Promise.race([
    fetch(url, options),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Timed out after ' + Math.round(ms/1000) + 's')), ms)
    )
  ]);
}

// Recommended timeouts
// ROAR API read (small): 15 seconds
// ROAR API read (full order with keywords): 30 seconds
// Gemini PDF extraction: 45 seconds
// Gemini NLP (simple): 20 seconds
// Gemini NLP (complex): 30 seconds
```

---

## Part 3 — Confirmed Field Paths (Tested in Production)

These paths have been confirmed working against real Gray TV accounts.

```javascript
// ── ACCOUNT LEVEL ──
accountData.id
accountData.name
accountData.timeZoneId
accountData.bing.campaignNameSuffix          // default: '-b'
accountData.google.conversionActions[]
  .googleConversionAction.name
  .googleConversionAction.status             // ENABLED | REMOVED | HIDDEN
  .googleConversionAction.primaryForGoal     // boolean, defaults true if unset

// ── ORDER LEVEL ──
order.id
order.name
order.userStatus                             // uppercase: ACTIVE | PAUSED | DELETED
order.status                                 // effective status (read-only)
order.budgetAndBiddingSettings.budgets[]
  .contractBeginDate                         // YYYYMMDD as number
  .contractEndDate                           // YYYYMMDD as number
  .targetRetailSpend                         // use this first
  .targetMediaSpend                          // fallback if above not set

// ── SEGMENT LEVEL ──
segment.id
segment.name
segment.type                                 // GOOGLE_CONNECT_SEARCH | BING_SEARCH etc.
segment.userStatus                           // lowercase: active | paused | deleted
segment.status                              // effective status (read-only)
segment.segmentUrls.finalUrl                 // segment-level landing page URL
segment.calls[]
  .googleAsset.callAsset.phoneNumber
  .googleAsset.callAsset.countryCode
segment.geographicTargets[]
  .googleCampaignCriterion.negative          // true = exclusion, false = inclusion
  .googleCampaignCriterion.type              // PROXIMITY | LOCATION etc.
  .googleCampaignCriterion.proximity.geoPoint.latitudeInMicroDegrees
  .googleCampaignCriterion.proximity.geoPoint.longitudeInMicroDegrees
  .description                               // human readable location name
segment.negativeKeywords[]
  .googleAdGroupCriterion.keyword.text       // ← CONFIRMED CORRECT PATH
  .googleAdGroupCriterion.keyword.matchType

// ── AD GROUP LEVEL ──
adGroup.googleAdGroup.name                   // ad group name ← CONFIRMED
adGroup.categoryId                           // taxonomy category ID if subscribed
adGroup.positiveKeywords[]
  .googleAdGroupCriterion.keyword.text       // ← CONFIRMED CORRECT PATH
  .googleAdGroupCriterion.keyword.matchType  // BROAD | PHRASE | EXACT
  .googleAdGroupCriterion.negative           // false for positive keywords
adGroup.negativeKeywords[]
  .googleAdGroupCriterion.keyword.text       // ← CONFIRMED CORRECT PATH
  .googleAdGroupCriterion.negative           // true for negative keywords

// ── AD LEVEL ──
ad.googleAdGroupAd.ad.finalUrls[]            // ad-level landing page URLs
ad.googleAdGroupAd.ad.responsiveSearchAd
  .headlines[].text                          // up to 15 headlines
  .descriptions[].text                       // up to 4 descriptions
```

---

## Part 4 — Common Code Patterns

### Identify Google vs Bing segments
```javascript
const bingSuffix = (accountData?.bing?.campaignNameSuffix || '-b').toLowerCase();
const googleSegs = segments.filter(s =>
  !s.name?.toLowerCase().endsWith(bingSuffix) &&
  (s.userStatus || s.status || '').toLowerCase() !== 'deleted'
);
const bingSegs = segments.filter(s =>
  s.name?.toLowerCase().endsWith(bingSuffix) &&
  (s.userStatus || s.status || '').toLowerCase() !== 'deleted'
);
```

### Filter active segments only
```javascript
const activeSegs = segments.filter(s =>
  (s.userStatus || s.status || '').toLowerCase() !== 'deleted'
);
```

### Get total budget from flights
```javascript
const budgets = orderData.budgetAndBiddingSettings?.budgets || [];
const total = budgets.reduce((sum, b) =>
  sum + (b.targetRetailSpend || b.targetMediaSpend || 0), 0
);
```

### Collect all keywords
```javascript
const keywords = [];
const negKeywords = [];
segments.forEach(seg => {
  // Segment-level negatives
  (seg.negativeKeywords || []).forEach(kw => {
    const text = kw.googleAdGroupCriterion?.keyword?.text || '';
    if (text) negKeywords.push({ text, level: 'segment', segment: seg.name });
  });
  // Ad group level
  (seg.adGroups || []).forEach(ag => {
    const agName = ag.googleAdGroup?.name || 'unnamed';
    (ag.positiveKeywords || []).forEach(kw => {
      const text = kw.googleAdGroupCriterion?.keyword?.text || '';
      if (text) keywords.push({ text, adGroup: agName, segment: seg.name });
    });
    (ag.negativeKeywords || []).forEach(kw => {
      const text = kw.googleAdGroupCriterion?.keyword?.text || '';
      if (text) negKeywords.push({ text, level: 'adGroup', adGroup: agName, segment: seg.name });
    });
  });
});
```

### Collect all ad copy
```javascript
const adCopy = [];
segments.forEach(seg => {
  (seg.adGroups || []).forEach(ag => {
    const agName = ag.googleAdGroup?.name || 'unnamed';
    (ag.ads || []).forEach(ad => {
      const rsa = ad.googleAdGroupAd?.ad?.responsiveSearchAd;
      if (rsa) {
        (rsa.headlines || []).forEach(h => {
          if (h.text) adCopy.push({ type: 'headline', text: h.text, adGroup: agName });
        });
        (rsa.descriptions || []).forEach(d => {
          if (d.text) adCopy.push({ type: 'description', text: d.text, adGroup: agName });
        });
      }
    });
  });
});
```

### Get geo inclusions vs exclusions
```javascript
const targets = seg.geographicTargets || [];
const inclusions = targets.filter(t => !t.googleCampaignCriterion?.negative);
const exclusions = targets.filter(t => t.googleCampaignCriterion?.negative === true);
// Note: 115 country exclusions is the standard MatchCraft default exclusion list
const isStandardExclusionList = exclusions.length >= 110;
```

---

## Part 5 — Things NOT in the Docs (Learned from Testing)

1. **Keyword path** — docs imply `googleAdGroupKeyword` but actual
   confirmed path is `googleAdGroupCriterion.keyword.text`

2. **Segment userStatus is lowercase** — `"active"/"paused"/"deleted"`
   but Order userStatus is uppercase `"ACTIVE"/"PAUSED"/"DELETED"`

3. **Always check both `userStatus` and `status`** — some segments
   only have one or the other populated

4. **Budget amounts** — `targetRetailSpend` is what the client was
   charged; `targetMediaSpend` is actual ad spend. For budget auditing,
   use `targetRetailSpend` first

5. **Standard geo exclusions** — MatchCraft adds ~115 country exclusions
   by default. Don't flag these as issues — they're expected

6. **Bing segment creation** — cannot be created via API ADD. Only
   created automatically by MatchCraft when Bing is enabled

7. **Large account performance** — fetching all keywords for a large
   account can be slow (30+ seconds). Always use timeouts

8. **Partial failures** — the API returns partial data even on error.
   Always check `diagnostics` arrays for warnings at each level

---

## Part 6 — What Still Needs Confirmation

- [ ] Exact pagination mechanism for large result sets
- [ ] Official rate limits (requests per minute/hour)
- [ ] Full list of `type` values for GeographicTarget
- [ ] Ad schedule field structure
- [ ] Bid strategy field paths
- [ ] Label/tag field paths at segment and ad group level
- [ ] Facebook segment field paths
- [ ] Performance Max asset group structure
- [ ] Full Diagnostic object structure (code, message, severity fields)
- [ ] Session/token expiry behavior
