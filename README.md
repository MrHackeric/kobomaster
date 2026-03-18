# KoboMaster

KoboMaster is a unified humanitarian data platform that solves three real, documented operational problems in organisations like MSF, UNHCR, and UN field programmes — packaged as a single deployable application connected to the KoboToolbox REST API.

---

## Why it exists

Humanitarian data teams managing KoboToolbox deployments across multiple field projects consistently face three problems with no adequate tooling:

**Forms degrade silently.** Duplicate field names, missing validation constraints, stale form versions, and unlabelled questions accumulate across deployments with no visibility until they cause data collection failures in the field.

**Connectivity kills data.** Field teams lose submissions when internet drops mid-collection. KoboCollect queues locally, but there is no lightweight web-based alternative with reliable offline support and conflict-safe sync.

**Support has no structure.** Coordinators managing KoboToolbox across ten field projects receive questions over WhatsApp, email, and Slack with no categorisation, no triage, and no shared knowledge base.

KoboMaster addresses all three.

---

## What it does

### KoboAudit
Connects to the KoboToolbox REST API and runs automated quality checks across every accessible form. Detects duplicate field names, missing required constraints on key fields, numeric fields without range validation, forms not updated in over 12 months, missing language definitions, and unlabelled questions. Each form receives a score from 0 to 100 with severity rating and specific, actionable fixes. Audit history is stored for tracking improvement over time.

### FieldSync
A Progressive Web App that works fully offline. Field teams submit records through a simple form — data writes instantly to IndexedDB in the browser. When connectivity returns, one click syncs the queue to the server. The backend deduplicates every submission by UUID, making re-sync always safe. Directly addresses the connectivity constraints MSF faces in rural and conflict-affected field contexts.

### KoboDesk
A support ticketing system built specifically for KoboToolbox coordinators. Tickets auto-categorise based on keyword analysis of the title and description — Form Design, API/Integration, Data Quality, Access/Permissions, Offline/Sync. Includes a triage dashboard with resolution metrics, status management, and a searchable knowledge base pre-loaded with answers to the six most common KoboToolbox support questions.

---

## Getting started

See [QUICKSTART.md](./QUICKSTART.md) for step-by-step setup instructions, or the built-in **Docs & API** tab inside the application.

---

## Architecture

KoboMaster follows an MVC structure across both the backend and frontend.

**Backend (Python / FastAPI)**

```
backend/
  models/       Data classes — KoboAsset, AuditResult, Ticket, SyncSubmission
  controllers/  Business logic — kobo_controller, audit_controller, desk_controller, fieldsync_controller
  routers/      HTTP views — thin FastAPI routes that delegate to controllers
  db.py         SQLite schema and seed data
  main.py       Application entry point
```

**Frontend (React)**

```
frontend/src/
  models/       KoboModel.js (constants), SyncStore.js (IndexedDB)
  controllers/  AuditController, FieldSyncController, DeskController, KoboController
  context/      KoboContext — global connection state
  pages/        KoboAudit, FieldSync, KoboDesk, Docs
  App.jsx       Shell with sidebar navigation and connection modal
```

---

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Python · FastAPI · SQLite |
| Offline storage | IndexedDB via idb |
| Frontend | React · Recharts |
| Data source | KoboToolbox REST API v2 |
| Deployment | Render.com |

---

## Connecting your KoboToolbox account

KoboMaster does not require an Asset UID. To connect:

1. Log in to [kf.kobotoolbox.org](https://kf.kobotoolbox.org)
2. Click your username → Account Settings → scroll to Security
3. Copy the **API token**
4. In KoboMaster, click the connection pill in the sidebar and paste the token
5. KoboMaster verifies the token and discovers all your survey forms automatically

For the OCHA humanitarian server (used by MSF and UN agencies), set `KOBO_API_URL=https://kobo.humanitarianresponse.info/api/v2` in the backend `.env` file.

---

## License

Copyright © 2025 Karimi Muriithi Eric. All rights reserved.

This software is proprietary. See [LICENSE](./LICENSE) for full terms.

---

## Author

**Karimi Muriithi Eric** — Computer Science Graduate, ICT Authority Intern, Humanitarian Tech Builder

[LinkedIn](https://linkedin.com/in/karimi-muriithi-eric) · [GitHub](https://github.com/MrHackeric)
