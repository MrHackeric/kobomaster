# KoboMaster — Quick Start

## 1. Start the backend

```bash
cd backend
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Verify it's running: http://localhost:8000/api/health

---

## 2. Start the frontend

```bash
cd frontend
npm install
npm start
# Opens at http://localhost:3000
```

---

## 3. Connect your KoboToolbox account

1. Open the app at **http://localhost:3000**
2. Click the **amber pill** in the sidebar that says "Demo mode — click to connect"
3. In the modal, paste your **API token**:
   - Go to [kf.kobotoolbox.org](https://kf.kobotoolbox.org)
   - Click your username (top-right) → **Account Settings**
   - Scroll to **Security** → copy the **API token**
4. Click **Connect →**
5. KoboMaster verifies your token and discovers all your forms automatically
6. The sidebar pill turns green with your username ✓

> **No Asset UID needed.** The `#/forms/abc123/landing` URL in your browser
> is the web interface — not the API. KoboMaster handles the API automatically.

---

## 4. Using each tool

### 🔍 KoboAudit
- Your forms appear automatically in the table
- Click **Audit →** next to any form for a score (0–100) + full issue list
- Click **▶ Audit all forms** to scan everything at once

### 📶 FieldSync
- Select a form, enter JSON data, click **Save locally**
- Records queue in IndexedDB — works fully offline
- Click **↑ Sync records** to push to the server when online
- Test offline: DevTools → Network → Offline → submit → go Online → Sync

### 🎫 KoboDesk
- **Dashboard** — metrics, charts, recent tickets
- **+ New Ticket** — paste title + description; category auto-detects
- **All Tickets** — update status per row with the dropdown
- **Knowledge Base** — search 6 pre-loaded KoboToolbox help articles

### 📖 Docs & API
- Full guide + interactive API reference built into the app

---

## 5. Deploy (Render.com free tier)

```bash
git init && git add . && git commit -m "Initial commit"
gh repo create MrHackeric/kobomaster --public --source=. --push
```

Then: render.com → **New** → **Blueprint** → connect the repo → deploy.
