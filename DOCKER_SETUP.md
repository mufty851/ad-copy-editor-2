# Docker Setup for Ad Copy Editor

How to run the ad-copy-editor with Docker on macOS, Windows, or Linux.

The container runs a **production build**: the React frontend is built into `client/dist/` at image-build time, and the Express server serves both the API and the static frontend on a single port (3001). There is no Vite dev server or hot reload in the Docker setup.

Credentials (Matchcraft, Gemini) are entered via the in-app **Settings** UI and stored in a local SQLite database — they are **not** read from environment variables.

---

## Prerequisites

### Install Docker Desktop
- **macOS:** https://www.docker.com/products/docker-desktop
  - Apple Silicon (M1/M2/M3): Apple Silicon version
  - Intel Mac: Intel version
- **Windows:** https://www.docker.com/products/docker-desktop
  - Windows 10/11 Pro/Enterprise (or Home with WSL2)

After installation:
```bash
docker --version
docker compose version
```

---

## Quick Start

### 1. Build and start

From the project root:

```bash
docker compose up --build
```

First build takes a few minutes (downloads the Node image, installs npm dependencies, builds the React frontend). Later runs reuse cached layers and are fast.

To run detached:
```bash
docker compose up -d --build
```

You'll see:
```
Server running on http://localhost:3001
```

### 2. Open the app

The server serves both the API and the built frontend on a single port:

```
http://localhost:3001
```

### 3. Configure credentials (first run only)

In the app, click **Settings** in the top nav.

- **Gemini Config tab** — paste your Gemini API key, save.
- **API Credentials tab** — click **Add Credential**, give it a name (e.g. "Gray TV"), fill in:
  - ROAR Client ID (e.g. `1354` for the Matchcraft tenant)
  - ROAR Username (your Matchcraft login email)
  - ROAR Password (your Matchcraft password)
- Save.

Credentials persist in `./data/adcopy.db` on your machine — see "Database Persistence" below.

### 4. Stop the app

Foreground: `Ctrl+C`, then:
```bash
docker compose down
```

Or, if you want to preserve the running container exactly as-is (faster restart):
```bash
docker compose stop      # later resume with: docker compose start
```

---

## Database Persistence

The app's SQLite database lives at `./data/adcopy.db` on your host. The `./data` directory is bind-mounted into the container, so credentials, history, and config survive container restarts.

```bash
ls -la data/
# adcopy.db       — main database
# adcopy.db-wal   — write-ahead log (recent writes before checkpoint)
# adcopy.db-shm   — shared memory file
```

All three files matter — don't delete just one. To wipe and start fresh:
```bash
rm -rf data/
```

The next `docker compose up` will create an empty schema.

---

## For Teammates (New Devices)

1. Clone the repo
2. `cd ad-copy-editor`
3. `docker compose up --build`
4. Visit http://localhost:3001
5. Settings → enter Gemini key + Matchcraft credentials → save

Each device gets its own independent database. Credentials are not shared across machines.

---

## Troubleshooting

### "Cannot find Docker"
Docker Desktop not installed or not in PATH. Install from https://docker.com, restart terminal, verify with `docker --version`.

### "Port 3001 is already in use"
Another process owns 3001. Either kill it:
```bash
# macOS/Linux
lsof -i :3001
kill -9 <PID>

# Windows (PowerShell)
netstat -ano | findstr :3001
taskkill /PID <PID> /F
```
Or remap in `docker-compose.yml`:
```yaml
ports:
  - "3002:3001"
```
Then visit http://localhost:3002.

### Code changes not showing up
The image bakes a production build — there is no hot reload. After editing source files, rebuild:
```bash
docker compose up --build
```

### "volume mount failed" on Windows
1. Ensure Docker Desktop is running.
2. Keep the project folder out of OneDrive / Google Drive (those interfere with bind mounts).
3. `docker compose down` → restart Docker Desktop → `docker compose up --build`.

### Credentials disappeared after restart
Should not happen in v1.3.1+, but if it does:
- Verify `data/adcopy.db`, `data/adcopy.db-wal`, and `data/adcopy.db-shm` all exist on the host.
- Confirm `docker-compose.yml` has `./data:/app/data` (not `./adcopy.db:/app/adcopy.db`).
- If you upgraded from v1.3.0 or earlier, your old `adcopy.db` was at the project root, not in `data/`. Move it:
  ```bash
  mkdir -p data && mv adcopy.db data/
  ```

### Dev workflow with hot reload

The Docker setup is production-only. For fast iteration with Vite hot reload, run natively:

```bash
npm run install:all
npm start                # Vite dev server + Express backend, two ports
```

The native run reads/writes the same `./data/adcopy.db`, so you can switch between Docker and native without losing data.

---

## Understanding the Setup

### Dockerfile
- Base image: `node:18-slim` (Debian slim, ~200 MB)
- Build deps: `python3`, `make`, `g++` for the `better-sqlite3` native module
- Build steps: install root deps → install client deps → `npm run build` in client → start the server with `npm run server`
- Exposes port 3001 (server serves both API and `client/dist/`)

### docker-compose.yml
- Service: `app`
- Port: `3001:3001`
- Environment: `SERVER_PORT=3001`, `NODE_ENV=production`, `DB_DIR=/app/data`
- Volume: `./data:/app/data` — directory mount so SQLite's main, WAL, and SHM files all persist on the host
- `stop_grace_period: 10s` — gives the server time to checkpoint SQLite on SIGTERM before the container is destroyed

### server/index.js
- Handles SIGTERM and SIGINT so SQLite gets a clean close (and WAL checkpoint) on `docker compose down`.

### .dockerignore
- Excludes `node_modules`, build outputs, `.git`, `.env*`, the `data/` directory, `.claude/`, markdown files
- `.env.local` is excluded because the app does not read credentials from environment variables

---

## Common Commands

```bash
docker compose logs -f                 # follow live logs
docker compose up --build              # rebuild after source changes
docker compose exec app bash           # shell inside the running container
docker compose exec app npm list       # one-off command inside the container
docker compose down && docker compose up --build   # clean restart
```

---

## Cloud Migration (Future)

To deploy on Railway / Render / Fly:

1. Push code to GitHub (Dockerfile and docker-compose.yml are already there).
2. Connect the repo to the host.
3. The host builds the Dockerfile as-is.
4. Persist `/app/data/` via the host's volume / disk feature (the credentials live there).
5. First-time setup is the same: open the app → Settings → enter credentials.

No code changes needed.

---

## Questions?

- [CONTEXT.md](CONTEXT.md) — app architecture
- [MATCHCRAFT_API_REFERENCE.md](MATCHCRAFT_API_REFERENCE.md) — Matchcraft API details
- [HOW_TO_RUN_DOCKER.txt](HOW_TO_RUN_DOCKER.txt) — the short version of this guide
- [GIT_WORKFLOW.md](GIT_WORKFLOW.md) — branch and release process
- [package.json](package.json) — npm scripts
