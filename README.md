# KoboMaster

KoboMaster is a unified humanitarian data platform that solves three real, documented operational problems packaged as a single deployable application connected to the KoboToolbox REST API.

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
A Progressive Web App that works fully offline. Field teams submit records through a simple form — data writes instantly to IndexedDB in the browser. When connectivity returns, one click syncs the queue to the server. The backend deduplicates every submission by UUID, making re-sync always safe. Directly addresses the connectivity constraints in rural and conflict-affected field contexts.

### KoboDesk
A support ticketing system built specifically for KoboToolbox coordinators. Tickets auto-categorise based on keyword analysis of the title and description — Form Design, API/Integration, Data Quality, Access/Permissions, Offline/Sync. Includes a triage dashboard with resolution metrics, status management, and a searchable knowledge base pre-loaded with answers to the six most common KoboToolbox support questions.

---

## Getting started

See [QUICKSTART.md](./QUICKSTART.md) for step-by-step setup instructions, or the built-in **Docs & API** tab inside the application.

---

## Connecting your KoboToolbox account

KoboMaster does not require an Asset UID. To connect:

1. Log in to [kf.kobotoolbox.org](https://kf.kobotoolbox.org)
2. Click your username → Account Settings → scroll to Security
3. Copy the **API token**
4. In KoboMaster, click the connection pill in the sidebar and paste the token
5. KoboMaster verifies the token and discovers all your survey forms automatically

---

## License

Copyright © 2026 Mr. Hackeric. All rights reserved.

This software is proprietary. See [LICENSE](./LICENSE) for full terms.

---