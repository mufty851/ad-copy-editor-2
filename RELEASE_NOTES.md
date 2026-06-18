# Release Notes — MC Ads Copy Editor

---

## v2.1.0 — Navigation Guard & Style Polish
*Released: 2026-06-18*

### What's New
- **Unsaved-change guard** — navigating away from an in-progress flow page now prompts for confirmation, preventing accidental data loss.
- **SVG icon system** — all emoji icons replaced with minimal 2D SVG icons in muted teal/gray for a consistent, professional look.
- **Style guide & sample library exports** — standardized copy patterns and exportable sample sets added to the Copy Library.

### Bug Fixes
- Removed `useBlocker` dependency (incompatible with `<BrowserRouter>`) and replaced with a custom navigation guard that works reliably.
- Fixed tile height shift on selection in the New Task page.

---

## v2.0.0 — Meta Ads & Arctic Teal
*Released: 2026-06-06*

### What's New
- **Meta Ads support** — generate ad copy for Facebook/Instagram in three formats: Single Image, Carousel, and Story, with multi-variant output per format.
- **Arctic Teal color scheme** — full UI redesign with a cohesive Arctic Teal palette replacing the previous theme.
- **Generate button polish** — play icons added to all generate/run buttons; Gemini branding references cleaned up throughout.
- **Landing page scraping** — URL input now scrapes landing page content to inform copy generation.
- **Save/Cancel on notes** — inline notes editing now has explicit Save and Cancel controls.

---

## v1.4.0 — Copy Library
*Released: ~2026-05-28*

### What's New
- **Copy Library** — central searchable/filterable database of all generated ad copy.
  - Tags, notes, color-coded rows, inline rename, and rename history.
  - Campaign filter and custom date range picker.
  - Import/Export (JSON) for backup and cross-instance sharing.
- **Table view** — redesigned Library page with sortable table, notes column, and redesigned tag picker.
- **Library Management tab** — Clear All and bulk management moved here to reduce accidental deletions.

### Bug Fixes & Polish
- Aligned header max-width with Copy Library table (7xl).
- Muted table workflow labels and removed tag colors for cleaner scanning.
- Replaced native `<select>` chevron with a consistent custom one across all dropdowns.

---

## v1.0.0 — Initial Release
*Released: ~2026-05-15*

### What's New
- **Google Ads copy generation** — connects to the Matchcraft (ROAR Connect) API to pull existing campaign data, then uses Google Gemini to generate headlines, descriptions, and ad copy variations.
- **Multi-credential support** — store and switch between multiple Matchcraft API credentials; workflow state resets cleanly on credential switch.
- **SQLite persistence** — all generated copy and credentials stored in a local SQLite database with WAL mode, persisted across Docker container restarts via a bind mount.
- **Docker deployment** — single `docker compose up --build` gets the full stack running on any OS.
- **Policy check** — built-in policy exclusion rules flag copy that may violate ad platform policies before submission.

### Infrastructure
- Express backend serving a statically built React + Vite + TailwindCSS frontend.
- SQLite via `better-sqlite3` v12 at `data/adcopy.db`.
- Docker (`node:18-slim`) with `./data:/app/data` bind mount and 10s stop grace period.
