# Matchcraft ROAR API Reference — Orders Only

For a new project: pull orders from Matchcraft, send emails based on order data.

---

## Authentication

Three HTTP headers required on every request:

```
RoarAuthClientId: 1354                    (numeric)
RoarAuthUser: mmunir@vendasta.com         (email)
RoarAuthPassword: your-password           (text)
```

---

## Endpoints

| Environment | URL |
|---|---|
| **Production** | `https://roar.advertiserreports.com/rip/roar/request` |
| **Sandbox** | `https://aws-sandbox.advertiserreports.com:9801/rip/roar/request` |

Always use sandbox for development. Never test on production.

---

## Get All Orders (Full Account)

**Request:**
```json
{
  "operations": [{
    "operator": "getConnectAccount",
    "operands": {
      "account": {
        "operator": "READ",
        "orders": [{ "operator": "READ" }]
      }
    }
  }]
}
```

**Response:**
```json
{
  "operations": [{
    "operator": "getConnectAccount",
    "result": {
      "id": 12345,
      "name": "Gray TV Account",
      "orders": [
        {
          "id": 54321,
          "name": "Order 1 - Mexican Grill",
          "userStatus": "ACTIVE",
          "status": "ACTIVE",
          "segments": [/* ... */]
        },
        {
          "id": 54322,
          "name": "Order 2 - Pizza",
          "userStatus": "PAUSED",
          "status": "PAUSED",
          "segments": [/* ... */]
        }
      ]
    }
  }]
}
```

**Extract orders from response:**
```javascript
const result = data.operations[0].result;
const orders = result.orders || [];
orders.forEach(order => {
  console.log(order.id, order.name, order.userStatus);
});
```

---

## Get Specific Order + Budgets

**Request:**
```json
{
  "operations": [{
    "operator": "getConnectAccount",
    "operands": {
      "account": {
        "operator": "READ",
        "orders": [{
          "operator": "READ",
          "id": 54321,
          "budgetAndBiddingSettings": {
            "operator": "READ",
            "budgets": [{ "operator": "READ" }]
          }
        }]
      }
    }
  }]
}
```

**Response:**
```json
{
  "operations": [{
    "operator": "getConnectAccount",
    "result": {
      "orders": [{
        "id": 54321,
        "name": "Order 1 - Mexican Grill",
        "userStatus": "ACTIVE",
        "budgetAndBiddingSettings": {
          "budgets": [
            {
              "id": 1,
              "contractBeginDate": 20260501,
              "contractEndDate": 20260531,
              "targetRetailSpend": 5000,
              "targetMediaSpend": 4500
            },
            {
              "id": 2,
              "contractBeginDate": 20260601,
              "contractEndDate": 20260630,
              "targetRetailSpend": 5000,
              "targetMediaSpend": 4500
            }
          ]
        }
      }]
    }
  }]
}
```

**Extract budget from response:**
```javascript
const order = data.operations[0].result.orders[0];
const budgets = order.budgetAndBiddingSettings?.budgets || [];
const totalBudget = budgets.reduce((sum, b) =>
  sum + (b.targetRetailSpend || b.targetMediaSpend || 0), 0
);
console.log('Total budget:', totalBudget);
```

---

## Order Fields Reference

| Field | Type | Example | Notes |
|---|---|---|---|
| `id` | number | 54321 | Unique order ID |
| `name` | string | "Order 1 - Pizza" | User-visible name |
| `userStatus` | string | "ACTIVE" | ACTIVE \| PAUSED \| DELETED (uppercase) |
| `status` | string | "ACTIVE" | Read-only effective status |
| `segments` | array | `[{...}]` | Campaigns under this order |
| `budgetAndBiddingSettings` | object | `{budgets:[...]}` | Budget flights + bidding |
| `callTracking` | object | `{...}` | Call tracking config |
| `analytics` | object | `{...}` | GA linking |
| `labels` | array | `["tag1", "tag2"]` | Tags/labels (not fully documented) |
| `notes` | string | "Demo account" | Free-form notes |

---

## Budget Flight Fields

| Field | Type | Example | Notes |
|---|---|---|---|
| `id` | number | 1 | Budget ID |
| `contractBeginDate` | number | 20260501 | YYYYMMDD format |
| `contractEndDate` | number | 20260531 | YYYYMMDD format |
| `targetRetailSpend` | number | 5000 | Use this first (billed amount) |
| `targetMediaSpend` | number | 4500 | Fallback (actual ad spend) |
| `targetClicks` | number | 1000 | Click-based budget (optional) |
| `targetImpressions` | number | 50000 | Impression-based (optional) |

**Budget selection logic:**
```javascript
const spend = budget.targetRetailSpend || budget.targetMediaSpend || 0;
```

---

## Node.js Example (Fetch + Email)

```javascript
const fetch = require('node-fetch');

async function getOrders(clientId, username, password, orderId = null) {
  const payload = {
    operations: [{
      operator: 'getConnectAccount',
      operands: {
        account: {
          operator: 'READ',
          ...(orderId && { id: clientId }),
          orders: [{
            operator: 'READ',
            ...(orderId && { id: orderId }),
            budgetAndBiddingSettings: {
              operator: 'READ',
              budgets: [{ operator: 'READ' }]
            }
          }]
        }
      }
    }]
  };

  const response = await fetch('https://roar.advertiserreports.com/rip/roar/request', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'RoarAuthClientId': String(clientId),
      'RoarAuthUser': username,
      'RoarAuthPassword': password
    },
    body: JSON.stringify(payload),
    timeout: 30000  // 30s timeout for safety
  });

  if (!response.ok) {
    throw new Error(`API returned ${response.status}: ${response.statusText}`);
  }

  const data = await response.json();
  const result = data?.operations?.[0]?.result;
  if (!result) {
    throw new Error('Invalid response format from API');
  }

  return result.orders || [];
}

// Usage
const orders = await getOrders(1354, 'user@email.com', 'password');
orders.forEach(order => {
  const budgets = order.budgetAndBiddingSettings?.budgets || [];
  const totalSpend = budgets.reduce((sum, b) => 
    sum + (b.targetRetailSpend || b.targetMediaSpend || 0), 0
  );
  console.log(`${order.name}: $${totalSpend} (${order.userStatus})`);
  // Send email here
});
```

---

## Error Handling

### HTML Response (Credentials Wrong)

If response is HTML instead of JSON, check:
1. Username/password correct?
2. Client ID correct?
3. Account has API access enabled?
4. Using correct endpoint (production vs sandbox)?

```javascript
const contentType = response.headers.get('content-type') || '';
const text = await response.text();
if (!contentType.includes('json') || text.trim().startsWith('<')) {
  throw new Error(`API returned HTML. Check credentials and endpoint.`);
}
```

### Diagnostics in Response

If API returns 200 but data has errors, check for diagnostics:

```javascript
const order = result.orders?.[0];
if (order?.diagnostics?.length > 0) {
  console.warn('Order errors:', order.diagnostics);
  // diagnostics = [{ code: "...", message: "...", severity: "..." }]
}
```

### Timeout

Large accounts can take 30+ seconds. Always set timeout:

```javascript
const controller = new AbortController();
const timeoutId = setTimeout(() => controller.abort(), 45000);
try {
  const response = await fetch(url, { ..., signal: controller.signal });
} catch (e) {
  if (e.name === 'AbortError') {
    console.error('Request timed out');
  }
} finally {
  clearTimeout(timeoutId);
}
```

---

## Important Notes

1. **No native tags in Matchcraft** — `labels` field exists but is not fully documented. May need custom storage (DB) for order tagging.

2. **Status case sensitivity:**
   - Order `userStatus`: uppercase `"ACTIVE"` | `"PAUSED"` | `"DELETED"`
   - Segment `userStatus`: lowercase `"active"` | `"paused"` | `"deleted"`

3. **Always use READ operator** — unless you're mutating data (which requires `mutateConnectAccount`).

4. **Credentials via headers** — not in request body. The proxy (roar.js in ad-copy-editor) handles this.

5. **Partial data is OK** — API returns what it can even on partial failures. Check diagnostics to understand gaps.

6. **Only getConnectAccount for reads** — this is the main operation for read-only apps.

---

## Setup Checklist

- [ ] Node.js proxy running (see ad-copy-editor/server/routes/roar.js for example)
- [ ] Credentials stored securely (database or env vars, not hardcoded)
- [ ] Timeout set to 30-45 seconds
- [ ] Error handling for HTML responses (bad credentials)
- [ ] Test on sandbox first
- [ ] Email sending library wired up (Nodemailer, SendGrid, etc.)

---

## Reference Files

- **Working proxy example:** `/ad-copy-editor/server/routes/roar.js`
- **Full API docs:** `/ad-copy-editor/MATCHCRAFT_PLATFORM_CONTEXT.md`
- **Database schema example:** `/ad-copy-editor/server/db.js`

For more info on Matchcraft hierarchy (Account > Order > Segment > Ad Group > Ad), see MATCHCRAFT_PLATFORM_CONTEXT.md Part 1.
