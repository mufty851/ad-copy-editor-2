# Ad Copy Editor — Project Context

Use this document to resume work in a new chat. Paste it at the start of the conversation.

---

## What This Is

A web app for generating Google Search Ad copy for the Vendasta / Gray TV team. It connects to the Matchcraft (ROAR Connect) API to pull existing campaign data, then uses Google Gemini to generate new ad copy in Matchcraft's bulk-upload format.

**Now runs as a Docker container** for cross-OS compatibility (macOS + Windows). Cloud-migration-ready (Railway/Render).

### Run Commands

**Docker (recommended):**
```bash
cd /Users/anupmunir/Desktop/Claude\ Projects/ad-copy-editor
docker-compose up         # Start app
docker-compose down       # Stop app
docker-compose up --build # After code changes
```

**Local (legacy):** `npm start` (only if not using Docker)

**App URL:** http://localhost:3001 (single URL serves both API + frontend)

---

## User

- **Name:** Anup Munir — mmunir@vendasta.com
- **Role:** Manages Google Search Ads through the Matchcraft platform for the Gray TV account team at Vendasta
- **Matchcraft Client ID:** 1354
- **Team setup:** Multi-device deployment for teammates via Docker. Cloud migration planned for the future.
- **Preferences:** Docker for cross-OS deployment, Google Gemini for AI, CSV export for Google Sheets, no direct API writes to Matchcraft

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18 + Vite + TailwindCSS (built statically, served by Express) |
| Backend | Node.js + Express (port 3001, uses `SERVER_PORT` env var not `PORT`) |
| Database | SQLite via `better-sqlite3` v12 |
| AI | Google Gemini via `@google/generative-ai@0.21` |
| Export | CSV download |
| **Deployment** | **Docker (node:18-slim base) + docker-compose** |

---

## Project Structure

```
/ad-copy-editor/
├── Dockerfile                    # Docker image build (node:18-slim, builds frontend)
├── docker-compose.yml            # Container orchestration (port 3001, db volume)
├── .dockerignore                 # Excludes **/node_modules, .vite, etc.
├── .env.template                 # Template for credentials (use Settings page instead)
├── DOCKER_SETUP.md               # Docker setup guide for teammates
├── package.json                  # Root — concurrently runs server + client
├── adcopy.db                     # SQLite database (auto-created)
├── server/
│   ├── index.js                  # Express app on SERVER_PORT (not PORT)
│   ├── db.js                     # SQLite init + schema + migrations
│   └── routes/
│       ├── credentials.js        # GET/POST /api/credentials
│       ├── roar.js               # POST /api/roar (ROAR proxy), GET /api/roar/test
│       ├── generate.js           # POST /api/generate (Gemini)
│       ├── history.js            # CRUD /api/history
│       ├── policyCheck.js        # POST /api/policy-check (Gemini compliance audit)
│       ├── policyExclusions.js   # CRUD /api/policy-exclusions (false positive DB)
│       └── rewrite.js            # POST /api/rewrite/* (rewrite headlines/sitelinks/callouts)
└── client/
    └── src/
        ├── App.jsx               # Router
        ├── pages/
        │   ├── HomePage.jsx              # Task history list
        │   ├── NewTaskPage.jsx           # Workflow picker
        │   ├── MatchcraftFlowPage.jsx    # API workflow (3 steps)
        │   ├── ManualFlowPage.jsx        # Manual entry form
        │   ├── OutputPage.jsx            # Generated output + inline policy violations
        │   └── SettingsPage.jsx          # Tabbed: Gemini Config, Policy Exclusions, API Credentials
        ├── components/
        │   ├── layout/Header.jsx
        │   ├── matchcraft/
        │   │   ├── OrderFetcher.jsx      # Order ID input + fetch
        │   │   ├── SegmentSelector.jsx   # List Google segments
        │   │   ├── ExistingDataPanel.jsx # Show pulled ads/keywords
        │   │   └── BriefForm.jsx         # Brief + Generate button
        │   ├── settings/
        │   │   ├── GeminiConfig.jsx      # Gemini API key + model selection
        │   │   └── PolicyExclusions.jsx  # Table of false positives + CSV import/export
        │   └── output/
        │       ├── AdSetCard.jsx         # Per-set headlines/descriptions + inline violations + edit buttons
        │       ├── SitelinkSection.jsx   # Sitelinks + callouts + inline violations
        │       ├── PolicyChecker.jsx     # Brief summary + collapsible full details
        │       └── ExportPanel.jsx       # Copy all + CSV download
        └── utils/
            ├── charLimit.js             # LIMITS constants + charColor()
            ├── csvExport.js             # generateCSV(), downloadCSV(), setToClipboardText()
            └── titleCase.js
```

---

## Database Schema

```sql
-- Singleton row for credentials (id always = 1)
CREATE TABLE credentials (
  id INTEGER PRIMARY KEY DEFAULT 1,
  roar_client_id TEXT,
  roar_username TEXT,
  roar_password TEXT,
  roar_environment TEXT DEFAULT 'production',
  roar_custom_endpoint TEXT,   -- overrides environment if set
  gemini_api_key TEXT,
  gemini_model TEXT DEFAULT 'gemini-2.5-flash',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Task history
CREATE TABLE tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  workflow_type TEXT NOT NULL,   -- 'matchcraft' | 'manual'
  order_id TEXT,
  segment_name TEXT,
  business_focus TEXT,
  campaign_focus TEXT,
  ctas TEXT,
  landing_page TEXT,
  keywords TEXT,                 -- JSON array stored as text
  num_variants INTEGER,
  output_json TEXT               -- Full Gemini output as JSON
);

-- Policy exclusions (false positives to prevent re-flagging)
CREATE TABLE policy_exclusions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  rule TEXT NOT NULL,
  message TEXT,
  exclusion_text TEXT NOT NULL,
  reason TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(rule, exclusion_text)   -- Prevent duplicate exclusions
);
```

Note: `gemini_model` was added via `ALTER TABLE` migration in `db.js` (runs on startup). `policy_exclusions` table is auto-created on first run.

---

## Key Implementation Details

### ROAR API (server/routes/roar.js)

- **Production endpoint:** `https://roar.advertiserreports.com/rip/roar/request`
- **Sandbox endpoint:** `https://aws-sandbox.advertiserreports.com:9801/rip/roar/request`
- **Custom endpoint:** if set in Settings, appends `/rip/roar/request` automatically
- **Auth:** HTTP headers — `RoarAuthClientId`, `RoarAuthUser`, `RoarAuthPassword`
- **Request format:**
  ```json
  {
    "operations": [{
      "operator": "getConnectAccount",
      "operands": { "account": { ...account payload... } }
    }]
  }
  ```
- **Response format:** `data.operations[0].result` contains the account object
- **Legacy format:** frontend still sends `requestDocument.requests[]` in some places — proxy auto-converts it
- **HTML detection:** if response is HTML, throws descriptive error with page title + content snippet

> **Critical fix history:** The original endpoint `advantage.advertiserreports.com/` is the Angular web portal — it always returns HTML regardless of credentials. The correct API path is `/rip/roar/request` on `roar.advertiserreports.com`. Discovered by reading a working audit app's `server.js`.

### Gemini Generation (server/routes/generate.js)

- Model: read from `credentials.gemini_model` in DB, default `gemini-2.5-flash`
- Available models (selectable in Settings): `gemini-2.5-flash`, `gemini-2.5-pro`, `gemini-2.0-flash`, `gemini-2.0-flash-lite`
- Generates: 15 headlines (≤30 chars) + 4 descriptions (≤90 chars) per set, all Title Case
- Output pipe format: `Headline Text|0` (Matchcraft bulk upload format)
- Parses raw Gemini text into structured `sets[]`, `sitelinks[]`, `callouts[]`
- Sitelinks: Title (≤25 chars) + Desc1 (≤25 chars) + Desc2 (≤25 chars) + URL
- Callouts: plain text, ≤25 chars each

> **Note:** `gemini-1.5-pro` is deprecated (404 from Google API). Always use 2.x models.

### Settings Page (client/src/pages/SettingsPage.jsx)

**Three tabs:**
1. **Gemini Config** — API key + model dropdown (4 options, default `gemini-2.5-flash`)
2. **Policy Exclusions** — Table of false positives with CSV import/export
3. **API Credentials** — Client ID, Username, Password, Environment, Custom Endpoint, Test Connection

- Passwords/keys shown as `••••••••` if already set; submitting unchanged keeps existing value
- "Test Connection" calls `GET /api/roar/test`

### Policy Checker (server/routes/policyCheck.js)

- Endpoint: `POST /api/policy-check`
- Input: `{ sets, sitelinks, callouts }`
- Gemini audits against 4 compliance pillars:
  1. Editorial & Professional Standards (excessive punctuation, capitalization, word repetition, phone numbers, business names)
  2. Misrepresentation & Claims (superlatives, improbable promises, clickbait, brand impersonation, orphaned offers)
  3. Personalized Advertising (sensitive categories, negative life events, housing/employment/credit neutrality)
  4. Industry-Specific Restrictions (healthcare, alcohol, financial services)
- Fetches all `policy_exclusions` from DB and passes as "KNOWN FALSE POSITIVES" to Gemini
- Returns: `{ compliant, violations: [...], summary }`
- Each violation includes: `severity` (error/warning), `pillar`, `rule`, `message`, `location`, `suggestion`

### Policy Exclusions (server/routes/policyExclusions.js)

- Endpoint: `GET /api/policy-exclusions` — returns all exclusions ordered by creation date
- Endpoint: `POST /api/policy-exclusions` — adds new exclusion with UNIQUE constraint on (rule, exclusion_text)
- Returns error "This exclusion already exists" if duplicate detected
- Endpoint: `DELETE /api/policy-exclusions/:id` — removes exclusion by ID
- Frontend UI: table with Rule, Exclusion Text, Message, Reason, Added Date, Delete button
- CSV export/import for syncing between devices

### Rewrite Endpoints (server/routes/rewrite.js)

- `POST /api/rewrite/set` — regenerate 3 headlines for a set, preserving must-include text
- `POST /api/rewrite/sitelink` — regenerate title (≤25) + 2 descriptions (≤25 each)
- `POST /api/rewrite/callout` — regenerate single callout (≤25 chars)

### Important: SERVER_PORT vs PORT

The server uses `process.env.SERVER_PORT` (not `PORT`) to avoid conflict with the Claude preview tool which injects `PORT=5173`. All start scripts pass `SERVER_PORT=3001`.

### Server Serves Frontend (Docker setup)

`server/index.js` was updated to serve the built React frontend from `client/dist/`:
- If `client/dist/` exists → Express serves it as static files + catch-all route for client-side routing
- If not → just runs as API server (local dev fallback)
- Single URL: http://localhost:3001 serves both API and frontend in Docker

---

## Docker Setup (Production-Style Deployment)

### Architecture

**Single container** running Express, which:
1. Serves API endpoints at `/api/*`
2. Serves the pre-built React frontend (from `client/dist/`)
3. All on port 3001

**Why static build instead of Vite dev server:**
After hours of debugging, Vite dev server had irreconcilable path-resolution issues with Docker on macOS (Apple Silicon). Vite would reference host paths instead of container paths, breaking module imports. Static build eliminates this entirely.

### Files

**`Dockerfile`** (node:18-slim base):
```dockerfile
FROM node:18-slim
WORKDIR /app
RUN apt-get update && apt-get install -y python3 make g++ && apt-get clean
COPY package*.json ./
RUN npm install
COPY client/package*.json ./client/
RUN cd client && npm install
COPY . .
RUN cd client && npm run build       # Build React → client/dist/
EXPOSE 3001
CMD ["npm", "run", "server"]          # Server only (serves frontend statically)
```

**`docker-compose.yml`**:
```yaml
services:
  app:
    build: .
    ports:
      - "3001:3001"
    environment:
      - SERVER_PORT=3001
      - NODE_ENV=production
    volumes:
      - ./adcopy.db:/app/adcopy.db    # Only DB persists (no code mount!)
    command: npm run server
```

**`.dockerignore`** (critical — uses `**/node_modules` to exclude ALL nested node_modules):
```
**/node_modules
**/.vite
**/dist
**/build
.git
.env
.env.local
adcopy.db
.DS_Store
*.md
.claude
Dockerfile
docker-compose.yml
```

### Critical Lessons (do not repeat these mistakes)

1. **Use `node:18-slim`, not `node:18-alpine`** — Alpine breaks native modules (better-sqlite3) on Apple Silicon.

2. **Install Python in image** — `apt-get install python3 make g++` required for native module compilation.

3. **Install BOTH root + client dependencies separately** — root has Express/SQLite, client has React/Vite. Two separate `npm install` steps.

4. **`.dockerignore` MUST use `**/node_modules`** — plain `node_modules` only matches top-level. Without `**/`, host's stale `client/node_modules` gets copied into image and overwrites the fresh install (this caused all the Vite path errors).

5. **Don't mount `.:/app` as volume** — Caused Vite to reference host paths in error messages, even after deleting node_modules. Mount only the database.

6. **Build frontend statically, don't run Vite dev server in Docker** — too many path resolution issues. Use `npm run build` to create `client/dist/`, serve via Express.

### Workflow

**Start:** `docker-compose up`
**Stop:** `docker-compose down`
**After code changes:** `docker-compose up --build` (rebuilds image with new code)

### For Teammates

1. Install Docker Desktop
2. Clone repo
3. `docker-compose up`
4. Visit http://localhost:3001
5. Enter credentials via Settings page (saved to local SQLite, persists across restarts)

### Cloud Migration Path (Future)

Same Dockerfile works on Railway/Render:
1. Push to GitHub
2. Connect repo to Railway
3. Auto-deploys on push
4. Optionally swap SQLite for PostgreSQL when adding multi-user auth

---

## Current Status

### Fully Working
- **Docker deployment** — `docker-compose up` runs the app on http://localhost:3001 ✅
- **Cross-OS support** — Same `docker-compose up` command works on macOS + Windows ✅
- **Static frontend build** — React app built into `client/dist/`, served by Express ✅
- `npm start` — local dev fallback (server on 3001, Vite on 5173)
- **ROAR API connection** — Test Connection returns "Connected!" ✅
- Settings — tabbed interface (Gemini Config, Policy Exclusions, API Credentials)
- Manual Flow — brief + keywords → Gemini → output → CSV → saved to history
- **Policy Checker** — Gemini audits against 4 compliance pillars, flags violations with severity
- **Policy Exclusions** — database of false positives (UNIQUE on rule + text), CSV import/export
- **Inline Violation Display** — violations shown directly on headlines/descriptions with color-coding
  - Red boxes for errors, yellow for warnings
  - Ignore and Edit buttons on each violation
  - "Ignore All" button at set level for bulk dismissal
- **Progress Indicator** — animated pulsing dots + progress bar during policy check
- **Collapsible Summary** — brief violation summary at top, full details collapsible below
- **Edit Buttons** — quick edit (✎) visible on all headlines/descriptions (not just violations)
- Output page — ad sets with char-count indicators, per-set copy, CSV export, sitelinks/callouts
- History — home page lists all tasks, clicking reopens output
- CSV export in Matchcraft bulk-upload pipe format (no "|0" suffix)
- Gemini generation with configurable model (default `gemini-2.5-flash`)
- **Matchcraft flow UI rewritten** — correct Account → Order → Segment flow (see below)

### Matchcraft Flow — Rebuilt, Awaiting Real Data Test

The Matchcraft workflow now follows the correct two-call pattern (matching the `matchcraft-audit` reference app):

**Call 1 — on "Fetch Account":**
```json
{ "account": { "operator": "READ", "id": <accountId>, "orders": [{ "operator": "READ" }] } }
```
Returns: account name + list of orders (name, ID, status)

**Call 2 — when user selects an order from dropdown:**
```json
{ "account": { "id": <accountId>, "orders": [{ "id": <orderId>, "segments": [{ "operator": "READ", "segmentUrls": {...}, "adGroups": [{ "ads": [...], "positiveKeywords": [...] }] }] }] } }
```
Returns: full segment data — landing page, existing RSA ads, keywords

**Segment select** — no 3rd API call; extracts from Call 2 data directly.

The **Account ID** is the numeric advertiser account ID shown in the AdVantage UI (different from the RoarAuthClientId credential and different from Order IDs). The user had previously been entering Order IDs directly — this is now fixed.

### Not Yet Tested End-to-End
- **Matchcraft full flow** — UI is built correctly but hasn't been run with a real Account ID yet
- **Sitelinks/callouts from API** — extraction currently returns empty arrays; will need to verify actual path in real API response

---

## Phase 3.3: Enhanced Gemini Prompts & Website Verbiage Control ✅

### Features Added

**1. Website Verbiage Intensity Slider**
- **Location:** BriefForm.jsx, after "Campaign Type" selector
- **Range:** 0-100% with dynamic labels (Minimal / Medium / Maximum)
- **Default:** 50% (Medium)
- **Effect:** Controls how much "Visit Our Website" / "Learn More Online" language appears in generated copy
- **Implementation:** Passed to `/api/generate` as `websiteVerbageLevel` parameter

**2. Dual Gemini Prompt System (V1/V2)**
- **V1 (buildAdPromptV1):** Original prompt, backward compatible fallback
- **V2 (buildAdPromptV2):** Enhanced prompt with:
  - Character limit examples: "Fresh Tacos Daily"|0 (17/30 chars) ✓ vs "This Title Is Way Too Long"|0 (26/30 chars) ✗
  - Website verbiage tuning based on slider value
  - Headline variety requirement: different angles per set (benefits → features → urgency)
  - Strengthened prohibited content warnings (healthcare, alcohol, gambling flagged as ERRORS)
  - Better formatting and instructions

**3. Settings Page Prompt Version Toggle**
- **Location:** SettingsPage.jsx, "Google Gemini API" section
- **UI:** Checkbox "Use Enhanced Gemini Prompt (V2)"
- **Default:** V2 (recommended for better quality)
- **Per-credential:** Each saved credential can independently use V1 or V2
- **Display:** Current prompt version shown on each credential card

**4. Database Migration**
- **Column added:** `gemini_prompt_version` in `api_credentials` table (default 'v2')
- **Non-destructive:** Only adds column if missing, runs automatically on startup

**5. Rewrite Button UI** ✅ **FULLY IMPLEMENTED**
- **Ad Set Rewrite:** ⟳ button on AdSetCard header (next to Copy button)
- **Sitelink Rewrite:** ⟳ button on each individual sitelink (appears on hover)
- **Callout Rewrite:** ⟳ button on each individual callout (appears on hover)
- **Backend:** `POST /api/rewrite/set`, `POST /api/rewrite/sitelink`, `POST /api/rewrite/callout` endpoints fully functional
- **Loading states:** All buttons show "Regenerating..." during API call

---

## Known Issues / Tech Debt

1. **Sitelinks location in API response** — current extraction returns `sitelinks: [], callouts: []`. PDF docs show they live at `account.google.sitelinks[]` / `account.google.callouts[]` (account-level), but this hasn't been confirmed with real data yet.

2. **Account name in test connection** — returns `"Account #connected"` instead of the real account name. Not a blocker.

---

## What To Do Next

Priority order:

1. **End-to-end test Matchcraft flow** — enter a real Account ID, fetch account, select order from dropdown, select segment, review pulled ads/keywords/landing page, fill brief, generate, export.
2. **Fix sitelinks extraction** — once tested with real data, update `MatchcraftFlowPage.jsx` `handleSegmentSelect()` to pull sitelinks from the correct location in the API response.
3. **Investigate account name** — log the full `result` object from a real API call to find the correct field for the account name in test connection.
4. **Test Docker on Windows** — copy project to a Windows machine, install Docker Desktop, run `docker-compose up`, verify app loads at http://localhost:3001.
5. **Push to GitHub for team** — make repo, share with teammates, document Docker setup.

## Future Roadmap

### Cloud Deployment (when ready)
- Push to GitHub
- Deploy to Railway or Render (same Dockerfile works)
- Cost: $5-20/month
- Auto-deploys on every push

### Multi-User Web App (later phase)
- Add authentication (Passport.js + bcrypt + JWT)
- Migrate SQLite → PostgreSQL
- Each teammate gets login + isolated workspace
- ~4-6 hours of additional work

---

## Setup Instructions for New MacBook

### Prerequisites
- **macOS 11+** (Intel or Apple Silicon)
- **Homebrew** installed (https://brew.sh)
- **Docker Desktop** installed (https://www.docker.com/products/docker-desktop)

### Option A: Docker Setup (Recommended) — Single Command, Zero Configuration

Best for: Running the app, not modifying code

```bash
# 1. Clone or copy the project
git clone https://github.com/<your-repo>/ad-copy-editor.git
cd ad-copy-editor

# 2. Start the app
docker-compose up

# 3. Visit in browser
# Open http://localhost:3001

# 4. Enter credentials in Settings
# - Go to ⚙️ Settings (top right)
# - Tab: API Credentials
# - Enter Matchcraft Client ID, Username, Password, Environment
# - Tab: Gemini Config
# - Enter Google Gemini API key
# - Click "Test Connection" to verify

# 5. To stop
# Press Ctrl+C in terminal, or:
docker-compose down
```

**For code changes:**
```bash
docker-compose up --build   # Rebuilds image with new code
```

### Option B: Local Development Setup — For Editing Code

Best for: Making changes, testing locally without Docker

#### Step 1: Install Dependencies

```bash
# Install Node.js and npm (if not already installed)
brew install node@18

# Verify versions
node --version  # Should be v18.x
npm --version

# Clone the project
git clone https://github.com/<your-repo>/ad-copy-editor.git
cd ad-copy-editor

# Install root dependencies (Express, SQLite, etc.)
npm install

# Install client dependencies (React, Vite, TailwindCSS)
cd client
npm install
cd ..
```

#### Step 2: Configure Environment

Create `.env` file in project root (copy from `.env.template`):

```bash
cp .env.template .env
```

Edit `.env`:
```
GEMINI_API_KEY=your-google-gemini-api-key-here
ROAR_CLIENT_ID=1354
ROAR_USERNAME=your-email@vendasta.com
ROAR_PASSWORD=your-password
ROAR_ENVIRONMENT=production
```

#### Step 3: Start Development Servers

```bash
# From project root, start both Express and Vite
npm start

# This runs two servers concurrently:
# - Express API: http://localhost:3001/api/*
# - Vite frontend: http://localhost:5173
```

**In your browser:** Visit http://localhost:3001 (Express serves the frontend)

#### Step 4: Make Changes

Edit files in `server/` or `client/src/`:
- **API changes:** `server/routes/*.js` — restart Express (Ctrl+C, npm start)
- **Frontend changes:** `client/src/**/*.jsx` — Vite hot-reloads automatically
- **Database changes:** `server/db.js` — migrations run on startup

#### Step 5: Build for Docker (Optional)

If you want to test the Docker build locally before pushing:

```bash
# Build React into client/dist/
npm run build

# Then Docker will use this static build
docker-compose up
```

---

## File Locations (Important)

### Credentials Storage
- **Local:** `adcopy.db` (SQLite, same directory as package.json)
- **Persists across:** App restarts, code changes, even Docker rebuilds
- **Shared between machines:** No (each machine has its own copy)

### Export Formats
- **CSV:** Downloaded to your Downloads folder (Matchcraft bulk-upload format)
- **History:** Stored in `adcopy.db` tasks table, visible on Home page

### Database Backup
Before updating code, backup your database:
```bash
cp adcopy.db adcopy.db.backup
```

---

## Common Tasks

### Reset Everything to Fresh State
```bash
# Delete database (erases all history and credentials)
rm adcopy.db

# Restart
docker-compose up --build
# or
npm start
```

### View App Logs (Docker)
```bash
docker-compose logs -f app
```

### View App Logs (Local Development)
- Express logs print to terminal
- React console logs visible in browser DevTools (F12)

### Test API Endpoint Directly
```bash
curl -X GET http://localhost:3001/api/history
```

### Check if Ports Are Available
```bash
# Port 3001 (Express)
lsof -i :3001

# Port 5173 (Vite, local dev only)
lsof -i :5173
```

### Troubleshooting

**"Port 3001 already in use"**
```bash
# Find what's using it
lsof -i :3001

# Kill the process (replace PID with actual number)
kill -9 <PID>
```

**"Docker daemon not running"**
- Open Docker Desktop from Applications → Utilities

**"npm install fails"**
```bash
# Clear npm cache and try again
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

**"Vite dev server not hot-reloading"**
- Check `client/src/` file is saved
- Hard refresh browser (Cmd+Shift+R)
- Restart `npm start`

---

## Deployment to Cloud (Future)

When ready to deploy to production (Railway, Render, Heroku):

1. Push code to GitHub
2. Create account on Railway or Render
3. Connect GitHub repo
4. Set environment variables:
   - `GEMINI_API_KEY`
   - `ROAR_CLIENT_ID`
   - `ROAR_USERNAME`
   - `ROAR_PASSWORD`
   - `ROAR_ENVIRONMENT`
   - `SERVER_PORT=3001`
5. Deploy — same Dockerfile works
6. Database: Start with SQLite; migrate to PostgreSQL later if adding multi-user auth

---

## Quick Reference: Commands Cheat Sheet

| Task | Docker | Local Dev |
|------|--------|-----------|
| **Start** | `docker-compose up` | `npm start` |
| **Stop** | `docker-compose down` | `Ctrl+C` |
| **Rebuild** | `docker-compose up --build` | `npm start` (auto-reload) |
| **Logs** | `docker-compose logs -f` | Terminal output |
| **Reset** | `rm adcopy.db` + restart | `rm adcopy.db` + `npm start` |
| **URL** | http://localhost:3001 | http://localhost:3001 |
