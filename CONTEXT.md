# Ad Copy Editor — Project Context

Use this document to resume work in a new chat. Paste it at the start of the conversation.

---

## What This Is

A web app for generating Google Ads and Meta (Facebook/Instagram) ad copy for the Vendasta / Gray TV team. It connects to the Matchcraft (ROAR Connect) API to pull existing campaign data, then uses Google Gemini to generate new ad copy. It also serves as a **central Copy Library** — a searchable, filterable database of all generated ad copy with tagging, notes, color-coding, import/export, and inline editing.

**Runs as a Docker container** for cross-OS compatibility. Cloud-migration-ready (Railway/Render).

**Active branch:** `feature/nav-guard` → merging to `main` at v2.1.0. `main` was tagged v2.0.0 (Meta Ads + Arctic Teal) on 2026-06-06.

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
| Backend | Node.js + Express — reads `process.env.PORT \|\| process.env.SERVER_PORT \|\| 3001` |
| Database | SQLite via `better-sqlite3` v12, WAL mode, at `data/adcopy.db` |
| AI | Google Gemini via `@google/generative-ai@0.21` |
| Deployment | Docker `node:18-slim`, `./data:/app/data` bind mount, `stop_grace_period: 10s` |
| Router | React Router v6.30.3 with `<BrowserRouter>` — **do NOT use `useBlocker`**, it requires data-router context and crashes |

---

## Project Structure

```
/ad-copy-editor/
├── Dockerfile
├── docker-compose.yml
├── server/
│   ├── index.js                    # Express; serves client/dist/ in prod
│   ├── db.js                       # SQLite init, schema, migrations
│   └── routes/
│       ├── credentials.js          # GET/POST/PUT/DELETE /api/credentials
│       ├── roar.js                 # Matchcraft ROAR proxy
│       ├── generateMeta.js         # POST /api/generate/meta (+/more) ← NEW
│       ├── generate.js             # POST /api/generate (Google Ads, Gemini)
│       ├── generateVariations.js   # POST /api/generate/variations
│       ├── history.js              # CRUD /api/history + PATCH name/notes/color
│       ├── tags.js                 # CRUD /api/tags + task-tag assignments
│       ├── dataTransfer.js         # GET /api/data/export, POST /api/data/import
│       ├── policyCheck.js          # POST /api/policy-check
│       ├── policyExclusions.js     # CRUD /api/policy-exclusions
│       └── rewrite.js              # POST /api/rewrite/set|sitelink|callout
└── client/src/
    ├── App.jsx
    ├── index.css                   # Arctic Teal color scheme, global utilities
    ├── pages/
    │   ├── HomePage.jsx            # Copy Library — sortable table, filters
    │   ├── NewTaskPage.jsx         # Selectable tiles + single Proceed button
    │   ├── MatchcraftFlowPage.jsx  # Matchcraft API workflow (3 steps)
    │   ├── ManualFlowPage.jsx      # Manual Google Ads entry form
    │   ├── MetaFlowPage.jsx        # Meta Ads brief form ← NEW
    │   ├── OutputPage.jsx          # Output, inline edit, tags, notes (Google + Meta)
    │   └── SettingsPage.jsx        # 4 tabs (see below)
    ├── components/
    │   ├── layout/Header.jsx
    │   ├── ui/TagPicker.jsx
    │   ├── matchcraft/…
    │   ├── settings/
    │   │   ├── GeminiConfig.jsx
    │   │   └── PolicyExclusions.jsx
    │   └── output/
    │       ├── AdSetCard.jsx
    │       ├── MetaAdCard.jsx       ← NEW
    │       ├── SitelinkSection.jsx
    │       ├── PolicyChecker.jsx
    │       └── ExportPanel.jsx
    └── utils/
        ├── formatTime.js
        ├── charLimit.js
        ├── csvExport.js
        └── titleCase.js
```

**Critical route ordering in server/index.js:**
```js
app.use('/api/generate/meta', require('./routes/generateMeta'));  // MUST be before:
app.use('/api/generate', require('./routes/generate'));           // catches /generate/* otherwise
```

---

## Database Schema (current)

```sql
CREATE TABLE tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  workflow_type TEXT NOT NULL,         -- 'matchcraft' | 'manual'
  order_id TEXT,
  segment_name TEXT,
  business_focus TEXT,
  campaign_focus TEXT,
  ctas TEXT,
  landing_page TEXT,
  keywords TEXT,                       -- JSON array as text
  num_variants INTEGER,
  output_json TEXT,                    -- full AI output as JSON
  campaign_type TEXT DEFAULT 'GOOGLE_CONNECT_SEARCH',
  credential_id INTEGER DEFAULT 1,
  brief_json TEXT,                     -- full brief incl. Meta fields (see below)
  notes TEXT,
  color TEXT                           -- hex (#rrggbb) or NULL
);
```

Other tables: `api_credentials`, `gemini_config`, `policy_exclusions`, `tags`, `task_tags` — unchanged from v1.4.0.

**`brief_json` for Meta tasks:**
```json
{
  "businessFocus": "...",
  "campaignFocus": "...",
  "audience": "...",
  "landingPage": "https://...",
  "objective": "Traffic",
  "tone": "Professional",
  "cta": "Learn More",
  "adFormat": "META_SINGLE_IMAGE",
  "cardsPerCarousel": 3
}
```

---

## Campaign Types

| Internal key | Display label | Platform |
|---|---|---|
| GOOGLE_CONNECT_SEARCH | Search | Google Ads |
| GOOGLE_CONNECT_PERFORMANCE_MAX | PMax | Google Ads |
| GOOGLE_CONNECT_DISPLAY | Display | Google Ads |
| META_SINGLE_IMAGE | Meta · Single | Meta |
| META_CAROUSEL | Meta · Carousel | Meta |
| META_STORY | Meta · Story | Meta |

**Meta character limits:**
- Primary Text: 125 chars
- Headline: 40 chars
- Description: 30 chars
- Carousel card description: 20 chars

---

## Key Routes

### Google Ads
| Method | Path | Purpose |
|--------|------|---------|
| POST | /api/generate | Generate Google Ads copy (Gemini) |
| POST | /api/generate/variations | Generate additional variants for existing task |

### Meta Ads
| Method | Path | Purpose |
|--------|------|---------|
| POST | /api/generate/meta | Generate initial Meta ad variants |
| POST | /api/generate/meta/more | Generate additional Meta variants (reads brief_json from DB) |

**`/api/generate/meta` body:**
```json
{
  "businessFocus": "...",
  "campaignFocus": "...",
  "audience": "...",
  "landingPage": "https://...",     // optional — server scrapes URL
  "objective": "Traffic",
  "tone": "Professional",
  "cta": "Learn More",
  "adFormat": "META_SINGLE_IMAGE",  // or META_CAROUSEL / META_STORY
  "cardsPerCarousel": 3,
  "numVariants": 2,
  "existingGoogleCopy": "..."       // optional — for Adapt from Google flow
}
```

**`/api/generate/meta/more` body:**
```json
{ "taskId": 42, "numMore": 2 }
```
Reads `brief_json` from DB so no re-input needed.

### History / Library
| Method | Path | Purpose |
|--------|------|---------|
| GET | /api/history | List all tasks (with tags, color, campaign_type) |
| GET | /api/history/:id | Single task |
| POST | /api/history | Create task |
| PATCH | /api/history/:id/name | Rename |
| PATCH | /api/history/:id/notes | Save notes |
| PATCH | /api/history/:id/color | Set/clear row color |
| DELETE | /api/history/:id | Delete task |

### Tags, Settings, Export
Same as v1.4.0 — see tags.js, dataTransfer.js, policyCheck.js.

---

## Meta Ads — How It Works

### Landing Page Scraping (`generateMeta.js`)
```js
function fetchUrl(url, redirectsLeft = 3)   // Node built-in https/http, 6s timeout, follows 3 redirects
function extractText(html)                   // strips script/style/nav/footer, returns first 1800 chars
async function getLandingPageContext(url)    // safe wrapper — returns '' on any error
```
Non-blocking: if the URL fails, generation proceeds without context.

### Output Detection (`OutputPage.jsx`)
```js
const isMeta = output.platform === 'meta';  // set in output JSON by generateMeta.js
const adFormat = output.adFormat || 'META_SINGLE_IMAGE';
```
When `isMeta`:
- Renders `<MetaAdCard>` instead of `<AdSetCard>`
- Hides Sitelinks, Export panel, Policy Checker
- "Generate more" calls `/api/generate/meta/more`
- Shows "📱 Meta" workflow badge

### Adapt from Google Flow
From OutputPage (Google task) → "Adapt to Meta" button → `/new/meta?from=taskId`
MetaFlowPage detects `?from=taskId`, fetches the source task, extracts headlines/descriptions as `existingGoogleCopy`, pre-fills `businessFocus` and `campaignFocus`.

### MetaAdCard (`MetaAdCard.jsx`)
- `EditableField` component: click-to-edit inline with character counter
- `SingleImageCard`, `StoryCard`, `CarouselCard` sub-components
- Format badge (teal pill, no CTA badge in header)
- Copy button with SVG clipboard icon

---

## UI / Design

### Color Scheme — Arctic Teal
Brand color scale in `tailwind.config.js`:
```js
brand: {
  50:  '#EEF6F8',  // page background
  100: '#D0EFF5',  // active nav, tag pills, table header
  200: '#A8DDE8',  // card/input/button borders
  300: '#6ECADD',
  400: '#2CBDD6',  // hover borders, focus rings
  500: '#00A3BF',  // focus ring color
  600: '#008FAA',  // primary buttons (btn-primary)
  700: '#007A9A',  // button hover, dark accents, text
  800: '#005C78',
  900: '#1E3A47',  // dark headings
}
```

Global CSS classes (`index.css`):
- `.btn-primary` → `bg-brand-600` text-white, hover `bg-brand-700`
- `.btn-secondary` → white bg, `border-brand-200`, hover `bg-brand-50`
- `.input` → `border-brand-200`, focus `ring-brand-400`, `bg-white`
- `.card` → `bg-white rounded-xl border border-brand-200 shadow-sm`
- `body` → `bg-brand-50`

### Icons
All emojis replaced with **Heroicons-style stroke SVGs** (1.4–2px stroke, muted colors):
- `text-gray-400` for decorative/neutral icons
- `text-brand-500` for brand-accented icons
- `currentColor` for inherited-color icons
- Consistent sizes: `h-3 w-3` inline, `h-4 w-4` buttons, `h-5 w-5` nav/header, `h-7 w-7` tile icons

### Generate Buttons
All generate buttons use a play-triangle SVG (no ✨ sparkle):
```jsx
<svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
  <path d="M8 5v14l11-7z"/>
</svg>
```

### Language
- No "Gemini" in user-facing UI — use "AI agent" or "AI"
- "View raw AI output" (not "Gemini output")
- "Check policies using AI" (not "using Gemini AI")
- "Generating…" (not "Generating with Gemini…")

---

## NewTaskPage

Three selectable tiles (same height always — "Selected" indicator uses `opacity-0`/`opacity-100`, not conditional render):
- **Matchcraft API** — Google Ads, chain link icon
- **Manual Entry** — Google Ads, pencil icon
- **Meta Ads** — Meta, mobile icon

Single **Proceed →** button (static label). Platform badges use `brand-50/200` (not blue/indigo).

---

## Output Page Layout

Top → bottom:
1. Back to Library (chevron SVG)
2. Header: editable title + workflow badge (SVG icon) + date + "Adapt to Meta" button (Google only)
3. Tags: TagPicker
4. Notes: click-to-edit, **explicit Save / Cancel buttons** (not auto-save on blur)
5. Brief Summary: `<details>` collapsed
6. Generate More: 1–5 picker + Generate button (play SVG)
7. **Ad sets** (Google) or **Meta variants** (Meta)
8. Sitelinks / Callouts — Google only
9. Export panel — Google only
10. Policy Checker — Google only
11. Raw AI output: `<details>` collapsed

---

## Important Constraints

- **`useBlocker` is banned** — it calls `useDataRouterContext` internally, throws invariant with `<BrowserRouter>`, causes blank screen. The replacement is the `NavGuardProvider` in `client/src/components/NavGuard.jsx` (see Navigation Guard below).
- **node-fetch v3 is ESM-only** — cannot `require()` in CommonJS server. Use Node built-in `https`/`http` for URL fetching.
- **Route ordering matters** — `/api/generate/meta` must be registered before `/api/generate` in Express.
- **`startIndex` parameter** — passed to Meta prompt builder so additional variants label correctly (A,B,C → D,E...).

---

## Navigation Guard (v2.1.0)

Warns users before discarding an in-progress brief on the three flow pages (Manual / Matchcraft / Meta).

**Architecture** — `client/src/components/NavGuard.jsx`:
- `NavGuardProvider` — wraps the routes inside `BrowserRouter`. Holds a single `dirty` boolean and attaches one `beforeunload` listener while dirty.
- `useNavGuard()` — returns `{ dirty, setDirty, confirmNavigate }`. Use in non-owner consumers (e.g. Header).
- `useNavGuardOwner()` — same shape, but clears `dirty` on unmount. Flow pages use this so the flag never leaks between routes.
- `GuardedLink` — drop-in `<Link>` replacement. Renders `<a href>` so right-click "Open in new tab" still works; intercepts left-click and routes through `confirmNavigate`.

**Wiring**:
- Header logo + "Copy Library" + "+ New Task" are `GuardedLink`s.
- Each flow page's "← Back" button calls `confirmNavigate('/new')`.
- On any form field change → `setDirty(true)`. On successful generate → `setDirty(false)` immediately before `navigate('/output/:id')` so the redirect is silent.
- MatchcraftFlowPage marks dirty when a segment is selected (the first real progress step).

**Behavior table**:

| Trigger | Dirty state | Result |
|---|---|---|
| Header link click | clean | silent SPA nav |
| Header link click | dirty | `window.confirm("Leave page? Data will be lost.")` |
| ← Back button | dirty | same confirm |
| Refresh / tab close | dirty | native browser "Changes you made may not be saved" sheet |
| Successful Generate | n/a | guard cleared, redirect silent |

---

## Settings Page (4 tabs)

1. **Gemini Config** — API key + model selection (`gemini-2.5-flash` default)
2. **Policy Exclusions** — false positives table, CSV import/export
3. **API Credentials** — named credential sets, `is_default` flag, environment
4. **Library Management** — Export (JSON download), Import (merge JSON), Delete All Entries

---

## Copy Library (HomePage.jsx)

Sortable table: Color · Name · Tags · Notes · Campaign · Date · Sets

**Filters:** Date range · All Types (Matchcraft/Manual) · All Campaigns (`<optgroup>` — Google Ads: Search/PMax/Display, Meta Ads: Single/Carousel/Story) · All Tags

**Workflow column:** shows "Meta" for `campaign_type.startsWith('META_')`, else Matchcraft/Manual.

---

## Docker Notes

- Base image: `node:18-slim` (not alpine — breaks better-sqlite3 on Apple Silicon)
- Needs `apt-get install python3 make g++` for native module compilation
- DB path: `data/adcopy.db` (WAL + SHM siblings must stay together)
- Volume: `./data:/app/data` — only data dir persists, not code
- Graceful shutdown: SIGTERM/SIGINT → `db.close()` checkpoints WAL before exit

---

## Current Status

### v1.4.0 ✅
Docker · Matchcraft workflow · Manual workflow · Copy Library · Tags · Notes · Row color coding · Inline rename · Import/Export · Generate more variations · Policy Checker · Policy Exclusions · Rewrite buttons · Export panel

### v2.0.0 ✅ (Meta Ads + Arctic Teal)
- **Meta Ads** — Single Image/Video, Carousel (3–5 cards), Story & Reels
- **Multi-variant** generation (1–5 variants) for Meta
- **Landing page scraping** — server fetches URL, strips HTML, injects into prompt
- **Adapt from Google** — OutputPage "Adapt to Meta" button passes Google copy as reference
- **MetaAdCard** — inline editable fields with char counters per Meta limits
- **NewTaskPage** — 3 selectable tiles + single Proceed button (fixed-height tiles)
- **Arctic Teal** color scheme — full brand color replacement (teal family)
- **SVG icons** — all emojis replaced with minimal Heroicons-style stroke SVGs
- **Notes** — explicit Save/Cancel buttons (no auto-save on blur)
- **AI language** — no "Gemini" in UI copy
- **Play icon** — generate buttons use triangle SVG (no ✨)
- **STYLE_GUIDE.md** — portable Arctic Teal design system doc

### v2.1.0 ✅ (Navigation Guard)
- **NavGuardProvider** — shared `dirty` state + single `beforeunload` listener
- **GuardedLink** — header logo, Copy Library, + New Task all confirm before discarding work
- **useNavGuardOwner** — flow pages clear dirty on unmount, no cross-route leak
- Confirm dialog ("Leave page? Data will be lost.") fires on: header nav, ← Back button, in-app routing
- Native browser sheet fires on: tab close / refresh
- Successful generate clears the guard before redirect — output page loads silently

## Known Issues

- Sitelinks/callouts from Matchcraft API return empty arrays — extraction path not confirmed with real data yet.
