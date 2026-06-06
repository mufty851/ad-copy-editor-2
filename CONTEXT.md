# Ad Copy Editor — Project Context

Use this document to resume work in a new chat. Paste it at the start of the conversation.

---

## What This Is

A web app for generating Google Ads copy (Search, Performance Max, Display) for the Vendasta / Gray TV team. It connects to the Matchcraft (ROAR Connect) API to pull existing campaign data, then uses Google Gemini to generate new ad copy in Matchcraft's bulk-upload format.

As of v1.4.0 it also serves as a **central Copy Library** — a searchable, filterable database of all generated ad copy with tagging, notes, color-coding, import/export, and inline editing.

**Runs as a Docker container** for cross-OS compatibility. Cloud-migration-ready (Railway/Render).

---

## Run Commands

**Docker (recommended):**
```bash
docker compose up --build   # After any code change
docker compose up           # Start without rebuild
docker compose down         # Stop
```

**Local dev (hot-reload):**
```bash
# Terminal 1 — backend
cd server && node index.js
# Terminal 2 — frontend
cd client && npm run dev
# Frontend: http://localhost:5173   Backend: http://localhost:3001
```

**App URL (Docker):** http://localhost:3001

---

## User

- **Name:** Anup Munir — mmunir@vendasta.com
- **Role:** Manages Google Ads through Matchcraft for the Gray TV account team at Vendasta
- **Matchcraft Client ID:** 1354
- **Preferences:** Docker deployment, Google Gemini for AI, no direct API writes to Matchcraft

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18 + Vite + TailwindCSS (built statically, served by Express) |
| Backend | Node.js + Express (`SERVER_PORT=3001`, not `PORT` — avoids clash with Vite's PORT=5173) |
| Database | SQLite via `better-sqlite3` v12, WAL mode, at `data/adcopy.db` |
| AI | Google Gemini via `@google/generative-ai@0.21` |
| Deployment | Docker `node:18-slim`, `./data:/app/data` bind mount, `stop_grace_period: 10s` |

---

## Project Structure

```
/ad-copy-editor/
├── Dockerfile
├── docker-compose.yml              # DB_DIR=/app/data, volume: ./data:/app/data
├── server/
│   ├── index.js                    # Express; serves client/dist/ in prod
│   ├── db.js                       # SQLite init, schema, migrations
│   └── routes/
│       ├── credentials.js          # GET/POST/PUT/DELETE /api/credentials
│       ├── roar.js                 # Matchcraft ROAR proxy
│       ├── generate.js             # POST /api/generate (Gemini)
│       ├── generateVariations.js   # POST /api/generate/variations
│       ├── history.js              # CRUD /api/history + PATCH name/notes/color
│       ├── tags.js                 # CRUD /api/tags + task-tag assignments
│       ├── dataTransfer.js         # GET /api/data/export, POST /api/data/import
│       ├── policyCheck.js          # POST /api/policy-check
│       ├── policyExclusions.js     # CRUD /api/policy-exclusions
│       └── rewrite.js              # POST /api/rewrite/set|sitelink|callout
└── client/src/
    ├── App.jsx
    ├── pages/
    │   ├── HomePage.jsx            # Copy Library — sortable table, filters
    │   ├── NewTaskPage.jsx         # Workflow picker
    │   ├── MatchcraftFlowPage.jsx  # Matchcraft API workflow (3 steps)
    │   ├── ManualFlowPage.jsx      # Manual entry form
    │   ├── OutputPage.jsx          # Ad copy output, inline edit, tags, notes
    │   └── SettingsPage.jsx        # 4 tabs (see below)
    ├── components/
    │   ├── layout/Header.jsx       # max-w-7xl, matches table width
    │   ├── ui/TagPicker.jsx        # Dropdown to add tags, pills with × to remove
    │   ├── matchcraft/…
    │   ├── settings/
    │   │   ├── GeminiConfig.jsx
    │   │   └── PolicyExclusions.jsx
    │   └── output/
    │       ├── AdSetCard.jsx
    │       ├── SitelinkSection.jsx
    │       ├── PolicyChecker.jsx
    │       └── ExportPanel.jsx
    └── utils/
        ├── formatTime.js
        ├── charLimit.js
        ├── csvExport.js
        └── titleCase.js
```

---

## Database Schema (current)

```sql
CREATE TABLE api_credentials (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  roar_client_id TEXT,
  roar_username TEXT,
  roar_password TEXT,
  roar_environment TEXT DEFAULT 'production',
  roar_custom_endpoint TEXT,
  is_default INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE gemini_config (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  gemini_api_key TEXT,
  gemini_model TEXT DEFAULT 'gemini-2.5-flash',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  workflow_type TEXT NOT NULL,         -- 'matchcraft' | 'manual'
  order_id TEXT,
  segment_name TEXT,                   -- editable inline on OutputPage + Library
  business_focus TEXT,
  campaign_focus TEXT,
  ctas TEXT,
  landing_page TEXT,
  keywords TEXT,                       -- JSON array as text
  num_variants INTEGER,
  output_json TEXT,                    -- full Gemini output as JSON
  campaign_type TEXT DEFAULT 'GOOGLE_CONNECT_SEARCH',
  credential_id INTEGER DEFAULT 1,
  brief_json TEXT,                     -- {business_focus, campaign_focus, ...}
  notes TEXT,                          -- free-text, click-to-edit on OutputPage
  color TEXT                           -- hex row color (#rrggbb) or NULL
);

CREATE TABLE policy_exclusions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  rule TEXT NOT NULL,
  message TEXT,
  exclusion_text TEXT NOT NULL,
  reason TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(rule, exclusion_text)
);

CREATE TABLE tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  color TEXT NOT NULL DEFAULT '#6366f1',  -- stored but not displayed (tags are neutral gray)
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE task_tags (
  task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (task_id, tag_id)
);
```

All new columns added safely via `ALTER TABLE` migrations in `db.js` (runs on startup).

---

## Key Routes

| Method | Path | Purpose |
|--------|------|---------|
| GET | /api/history | List all tasks (with tags, color, campaign_type) |
| GET | /api/history/:id | Single task |
| POST | /api/history | Create task |
| PATCH | /api/history/:id/name | Rename task |
| PATCH | /api/history/:id/notes | Save notes |
| PATCH | /api/history/:id/color | Set/clear row color |
| DELETE | /api/history/:id | Delete task |
| DELETE | /api/history/clear-all | Delete all tasks |
| GET | /api/tags | All tags |
| POST | /api/tags | Create tag |
| DELETE | /api/tags/:id | Delete tag |
| GET | /api/tags/task/:taskId | Tags for a task |
| PUT | /api/tags/task/:taskId | Replace task's tags `{ tagIds: [...] }` |
| GET | /api/data/export | Download full DB as JSON |
| POST | /api/data/import | Merge an export JSON into local DB |

---

## Settings Page (4 tabs)

1. **Gemini Config** — API key + model selection (`gemini-2.5-flash` default)
2. **Policy Exclusions** — false positives table, CSV import/export
3. **API Credentials** — named credential sets, `is_default` flag, environment
4. **Library Management** — Export (JSON download), Import (merge JSON), Delete All Entries

---

## Copy Library (HomePage.jsx)

Sortable table with columns: Color · Name · Tags · Notes · Campaign · Date · Sets

**Filters:** All Dates / Today / This Week / This Month / Custom Range (date pickers) · All Types · All Campaigns (Search / PMax / Display) · All Tags

**Sorting:** click Name, Date, Sets, or Color column headers

**Inline features (no navigation required):**
- Click color dot → swatch picker (8 colors + Remove)
- Click name → rename inline, saves on blur
- Delete button appears on row hover

---

## Output Page (OutputPage.jsx)

Layout order (top → bottom):
1. Header: editable title (click to rename) + workflow badge + date
2. Tags: TagPicker (dropdown to add, pill × to remove)
3. Notes: inline click-to-edit, auto-saves on blur
4. Brief Summary: `<details>` collapsed by default
5. Generate More: compact row (1–5 sets)
6. **Ad sets** — primary content
7. Sitelinks / Callouts
8. Export panel
9. Policy Checker
10. Raw Gemini output (collapsible)

---

## Campaign Types

| Internal key | Display | Headlines | Descriptions | Long headlines |
|---|---|---|---|---|
| GOOGLE_CONNECT_SEARCH | Search | 15 (≤30 chars) | 4 (≤90 chars) | — |
| GOOGLE_CONNECT_PERFORMANCE_MAX | PMax | 15 (≤30 chars) | 5 (≤90 chars) | 5 (≤90 chars) |
| GOOGLE_CONNECT_DISPLAY | Display | 5 (≤30 chars) | 5 (≤90 chars) | 1 (≤90 chars) |

---

## Import / Export Format

```json
{
  "version": 1,
  "exported_at": "ISO timestamp",
  "tasks": [...],
  "tags": [...],
  "task_tags": [{"task_id": n, "tag_id": n}],
  "policy_exclusions": [...]
}
```

Import strategy: upsert tags by name (remap IDs), insert tasks with `OR IGNORE` (skip duplicates), remap task_tags, upsert policy exclusions.

Use IDs 8001+ for test data to avoid collisions with real data.

---

## Matchcraft ROAR API

- **Production:** `https://roar.advertiserreports.com/rip/roar/request`
- **Sandbox:** `https://aws-sandbox.advertiserreports.com:9801/rip/roar/request`
- **Auth headers:** `RoarAuthClientId`, `RoarAuthUser`, `RoarAuthPassword`
- **Envelope:** `{ operations: [{ operator: "getConnectAccount", operands: { account: payload } }] }`
- **Two-call flow:** fetch account → select order → extract segment from same response
- **HTML detection:** if response is HTML, throws descriptive error

---

## Docker Notes

- Base image: `node:18-slim` (not alpine — breaks better-sqlite3 on Apple Silicon)
- Needs `apt-get install python3 make g++` for native module compilation
- DB path: `data/adcopy.db` (WAL + SHM siblings must stay together)
- Volume: `./data:/app/data` — only data dir persists, not code
- Graceful shutdown: SIGTERM/SIGINT → `db.close()` checkpoints WAL before exit

---

## Current Status (v1.4.0)

- Docker deployment ✅
- Matchcraft workflow (fetch account → order → segment → brief → generate) ✅
- Manual workflow ✅
- Copy Library (sortable table, tag/type/campaign/date/custom-range filters) ✅
- Tags (create, assign, filter) ✅
- Notes (inline edit, auto-save) ✅
- Row color coding + sort by color ✅
- Inline rename (library + output page) ✅
- Import / Export (JSON, full DB round-trip) ✅
- Generate More Variations ✅
- Policy Checker (4 pillars, Gemini-based) ✅
- Policy Exclusions (false positive DB) ✅
- Rewrite buttons (set / sitelink / callout) ✅
- Export panel (pipe format for Matchcraft bulk upload) ✅

## Known Issues

- Sitelinks/callouts from Matchcraft API return empty arrays — extraction path not confirmed with real data yet.
