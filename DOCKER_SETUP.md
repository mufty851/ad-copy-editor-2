# Docker Setup for Ad Copy Editor

This guide explains how to run the ad-copy-editor using Docker. Docker ensures the same environment on macOS, Windows, and Linux without platform-specific issues.

---

## Prerequisites

### Install Docker Desktop
- **macOS:** https://www.docker.com/products/docker-desktop
  - Apple Silicon (M1/M2/M3): Get the Apple Silicon version
  - Intel Mac: Get the Intel version
- **Windows:** https://www.docker.com/products/docker-desktop
  - Requires Windows 10/11 Pro/Enterprise (or Home with WSL2)
  - Download the Windows installer

After installation:
```bash
docker --version          # Should show: Docker version XX.XX.XX
docker-compose --version  # Should show: Docker Compose version XX.XX.XX
```

---

## Quick Start (5 minutes)

### 1. Create Credentials File

In the project root, create `.env.local` (copy from `.env.template`):

```bash
# macOS/Linux
cp .env.template .env.local

# Windows (PowerShell)
Copy-Item .env.template -Destination .env.local
```

Then edit `.env.local` and fill in your credentials:
```
ROAR_CLIENT_ID=1354
ROAR_USERNAME=mmunir@vendasta.com
ROAR_PASSWORD=your_actual_password
GEMINI_API_KEY=your_actual_gemini_key
```

**IMPORTANT:** Never commit `.env.local` to git. It's already in `.gitignore`.

### 2. Start the App

```bash
cd /path/to/ad-copy-editor
docker-compose up
```

Wait for the output:
```
  VITE v4.x.x  ready in XXX ms

  ➜  Local:   http://localhost:5173/
  ➜  press h to show help
```

### 3. Access the App

- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:3001

### 4. Stop the App

```bash
# Press Ctrl+C in terminal, or in another terminal:
docker-compose down
```

---

## Database Persistence

Your database (`adcopy.db`) persists automatically:

```bash
docker-compose up      # Start
# ... use the app ...
docker-compose down    # Stop

docker-compose up      # Start again
# Your data is still there!
```

The database is stored on your machine, not in the Docker container.

---

## For Teammates (New Devices)

### Setup

1. **Clone the repo** (or pull latest)
2. **Create `.env.local`**
   ```bash
   cp .env.template .env.local
   ```
3. **Fill in credentials** (same credentials as yours)
4. **Start Docker**
   ```bash
   docker-compose up
   ```
5. **Done!** Visit http://localhost:5173

Each device gets its own independent database.

---

## Troubleshooting

### Error: "Cannot find Docker"

**Solution:** Docker Desktop not installed or not in PATH
- Install Docker Desktop from https://docker.com
- Restart terminal/IDE after installation
- Test: `docker --version`

### Error: "Port 3001 is already in use"

Another app is using port 3001.

**Option 1 (Quick):** Kill the other app
```bash
# macOS/Linux
lsof -i :3001
kill -9 <PID>

# Windows (PowerShell)
netstat -ano | findstr :3001
taskkill /PID <PID> /F
```

**Option 2 (Docker change):** Use different ports in docker-compose.yml
```yaml
ports:
  - "3002:3001"   # Use external port 3002
  - "5174:5173"   # Use external port 5174
```

Then visit http://localhost:3002 and http://localhost:5174

### Error: "volume mount failed"

Usually a permissions issue on Windows.

**Solution:**
1. Ensure Docker Desktop is running
2. Ensure project folder is not in OneDrive/Google Drive (causes issues)
3. Try: `docker-compose down` → close Docker → restart Docker → `docker-compose up`

### Error: ".env.local not found"

Docker-compose can't find your credentials file.

**Solution:**
```bash
# Make sure you're in the project root directory
pwd    # Should show: .../ad-copy-editor

# Create .env.local
cp .env.template .env.local

# Fill it with actual credentials (don't use placeholders)
# Then try again
docker-compose up
```

### App starts but API calls fail

**Likely issue:** Credentials are wrong or environment variable not read

**Solutions:**
1. Check `.env.local` has correct values (not placeholders)
2. Stop and restart: `docker-compose down` → `docker-compose up`
3. Check logs for errors:
   ```bash
   docker-compose logs
   ```

### Database not persisting

**Check:** Is `adcopy.db` in the project root?
```bash
ls -la adcopy.db    # macOS/Linux
dir adcopy.db       # Windows
```

If missing, database is lost. It will be recreated on next `docker-compose up`.

---

## Understanding the Setup

### Dockerfile
- **Base image:** Node.js 18 LTS (Alpine, ~150MB)
- **Installs:** npm dependencies
- **Runs:** `npm start` (both server + frontend)
- **Exposes:** ports 3001 (backend) + 5173 (frontend)

### docker-compose.yml
- **Service:** `app` (single service runs both server and client)
- **Volumes:**
  - `.:/app` — mounts your project code
  - `/app/node_modules` — prevents overwriting from host
  - `./adcopy.db:/app/adcopy.db` — persists database
- **Environment:** reads from `.env.local`
- **Ports:** 3001 (backend), 5173 (frontend)

### .dockerignore
- Excludes unnecessary files from Docker image (keeps it small)
- Similar to `.gitignore`

---

## Development Workflow

### Making Code Changes

Changes to your code automatically reload in the container:

```bash
# Terminal 1: Keep this running
docker-compose up

# Terminal 2: Edit files
# Changes appear at http://localhost:5173 (hot reload)
```

If changes don't appear:
1. Hard refresh browser (Cmd+Shift+R or Ctrl+Shift+R)
2. Restart Docker: `docker-compose down` → `docker-compose up`

### Viewing Logs

```bash
# See all logs
docker-compose logs

# Follow logs (live)
docker-compose logs -f

# Just backend
docker-compose logs app | grep "Express"

# Just frontend
docker-compose logs app | grep "VITE"
```

### Running Commands Inside Container

```bash
# Interactive bash shell in container
docker-compose exec app bash

# Run a one-off command
docker-compose exec app npm list
```

---

## Performance Notes

- **First run:** Slower (downloads Docker image ~150MB, installs npm)
- **Subsequent runs:** Fast (everything cached)
- **Code changes:** Near-instant (hot reload via Vite)
- **Database:** Fast (local file, not remote)

---

## Cloud Migration (Future)

When you're ready to deploy to Railway/Render:

1. Push code to GitHub (including Dockerfile + docker-compose.yml)
2. Create Railway account → connect GitHub repo
3. Railway auto-builds and deploys using your Dockerfile
4. That's it! Same container, now on the cloud.

No code changes needed.

---

## Next Steps

1. ✅ Install Docker Desktop
2. ✅ Create `.env.local` with credentials
3. ✅ Run `docker-compose up`
4. ✅ Visit http://localhost:5173
5. ✅ Test the Matchcraft flow
6. ✅ Share Dockerfile with teammates

---

## Questions?

- Check `CONTEXT.md` for app architecture
- Check `MATCHCRAFT_API_REFERENCE.md` for API details
- See `package.json` for npm scripts (e.g., `npm start`)
