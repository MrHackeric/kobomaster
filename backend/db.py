"""
KoboMaster — Shared Database Layer
SQLite for development; swap DATABASE_URL for PostgreSQL in production.
"""

import os
import sqlite3
from pathlib import Path

DB_PATH = os.getenv("DATABASE_URL", str(Path(__file__).parent / "kobomaster.db"))


def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    return conn


def init_db():
    conn = get_conn()
    c = conn.cursor()

    # ── KoboDesk: tickets ──────────────────────────────────────────────────
    c.execute("""
        CREATE TABLE IF NOT EXISTS tickets (
            id          TEXT PRIMARY KEY,
            title       TEXT NOT NULL,
            description TEXT NOT NULL,
            category    TEXT NOT NULL,
            priority    TEXT NOT NULL DEFAULT 'Medium',
            status      TEXT NOT NULL DEFAULT 'Open',
            reporter    TEXT,
            contact     TEXT,
            assigned_to TEXT,
            created_at  TEXT NOT NULL,
            updated_at  TEXT NOT NULL
        )
    """)

    # ── KoboDesk: knowledge base articles ─────────────────────────────────
    c.execute("""
        CREATE TABLE IF NOT EXISTS kb_articles (
            id         TEXT PRIMARY KEY,
            title      TEXT NOT NULL,
            content    TEXT NOT NULL,
            tags       TEXT,
            views      INTEGER DEFAULT 0,
            created_at TEXT NOT NULL
        )
    """)

    # ── FieldSync: synced submissions ─────────────────────────────────────
    c.execute("""
        CREATE TABLE IF NOT EXISTS submissions (
            id           TEXT PRIMARY KEY,
            form_id      TEXT NOT NULL,
            device_id    TEXT,
            payload      TEXT NOT NULL,
            synced_at    TEXT NOT NULL,
            kobo_status  TEXT DEFAULT 'pending'
        )
    """)

    # ── KoboAudit: audit run results ──────────────────────────────────────
    c.execute("""
        CREATE TABLE IF NOT EXISTS audit_runs (
            id           TEXT PRIMARY KEY,
            asset_uid    TEXT NOT NULL,
            form_name    TEXT,
            score        INTEGER,
            issues       TEXT,
            ran_at       TEXT NOT NULL
        )
    """)

    conn.commit()
    conn.close()

    _seed_kb_articles()
    seed_demo_tickets()


def _seed_kb_articles():
    """Pre-populate knowledge base with common KoboToolbox support articles."""
    articles = [
        {
            "id": "kb-001",
            "title": "How to design skip logic in XLS Forms",
            "content": "Skip logic (relevance) controls which questions appear based on previous answers. Use the 'relevant' column in your XLS Form. Example: ${age} > 18 shows a question only for adults. Test with the KoboToolbox form preview before deploying.",
            "tags": "xls-forms,skip-logic,relevance,form-design",
        },
        {
            "id": "kb-002",
            "title": "Exporting data from KoboToolbox via API",
            "content": "Use the KoboToolbox REST API v2 to export submissions. Endpoint: GET /api/v2/assets/{uid}/data/?format=json. Include your API token in the Authorization header: Token YOUR_TOKEN. Use ?limit=5000 for bulk exports.",
            "tags": "api,export,data,rest",
        },
        {
            "id": "kb-003",
            "title": "Fixing duplicate submissions in KoboToolbox",
            "content": "Duplicate submissions occur when the same form is submitted multiple times, often due to poor connectivity. To detect duplicates: export data, use the _uuid field to identify exact duplicates, and use calculated fields with the once() function in XLS Forms to prevent re-entry.",
            "tags": "duplicates,data-quality,submissions",
        },
        {
            "id": "kb-004",
            "title": "Setting up offline data collection with KoboCollect",
            "content": "KoboCollect (Android app) works offline. Configure the server URL in settings (https://kc.kobotoolbox.org for HHI). Download forms while online. Submissions are queued locally and auto-synced when connectivity returns. For iOS, use Enketo web forms in offline mode.",
            "tags": "offline,kobocollect,android,sync",
        },
        {
            "id": "kb-005",
            "title": "Managing user permissions in KoboToolbox",
            "content": "Assign roles at the project level: View submissions, Add submissions, Edit submissions, Validate submissions. Go to Project Settings → Sharing. Use the 'Anyone can view' option for public data. API tokens are per-account — never share your token.",
            "tags": "permissions,users,sharing,security",
        },
        {
            "id": "kb-006",
            "title": "Using the REST services (webhooks) in KoboToolbox",
            "content": "REST Services push new submissions to an external URL automatically. Go to Settings → REST Services → Add Service. Set your endpoint URL, select JSON format. KoboToolbox will POST each new submission as it arrives. Useful for real-time dashboards and alerting.",
            "tags": "webhooks,rest-services,integration,realtime",
        },
    ]

    conn = get_conn()
    c = conn.cursor()
    from datetime import datetime
    now = datetime.utcnow().isoformat() + "Z"

    for a in articles:
        c.execute(
            "INSERT OR IGNORE INTO kb_articles (id, title, content, tags, views, created_at) VALUES (?,?,?,?,0,?)",
            (a["id"], a["title"], a["content"], a["tags"], now),
        )
    conn.commit()
    conn.close()


def seed_demo_tickets():
    """Seed demo tickets so KoboDesk dashboard isn't empty on first run."""
    conn = get_conn()
    count = conn.execute("SELECT COUNT(*) FROM tickets").fetchone()[0]
    if count > 0:
        conn.close()
        return

    from uuid import uuid4
    from datetime import datetime, timedelta
    import random

    demo = [
        ("Can't export CSV via API",       "Calling /api/v2/assets/{uid}/data/ returns 403 even with my token.",              "API / Integration",    "High"),
        ("Skip logic not working on mobile","Relevance condition ${age} > 18 shows question regardless of input in KoboCollect.","Form Design",         "Medium"),
        ("Duplicate submissions appearing", "Same record appears 3 times in export. Happened after poor connectivity.",         "Data Quality",         "High"),
        ("Offline sync fails on Android 14","KoboCollect v2024.3 fails to sync after upgrading Android. Queue stuck.",         "Offline / Sync",       "Critical"),
        ("Add user to project",             "How do I give a colleague view-only access to one form without sharing my token?", "Access / Permissions", "Low"),
        ("Weight field accepts negatives",  "No constraint set on weight_kg — submitted -5 kg for an infant.",                  "Data Quality",         "Medium"),
        ("Form label missing in French",    "French translation blank for 3 questions — shows field name instead of label.",    "Form Design",          "Low"),
        ("REST service webhook not firing", "Set up webhook to our server but it hasn't received any POSTs after 20 new submissions.","API / Integration","High"),
    ]

    statuses  = ["Open","Open","Open","In Progress","Resolved","Resolved","Closed","Open"]
    reporters = ["Field Coordinator","Data Manager","Epidemiologist","ICT Officer","Program Manager","Data Analyst","Field Officer","Tech Lead"]
    base      = datetime(2025, 1, 10)

    for i, (title, desc, cat, pri) in enumerate(demo):
        dt = (base + timedelta(days=i*12 + random.randint(0,6))).isoformat() + "Z"
        conn.execute(
            "INSERT OR IGNORE INTO tickets (id,title,description,category,priority,status,reporter,contact,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
            (str(uuid4()), title, desc, cat, pri, statuses[i], reporters[i], "", dt, dt)
        )

    conn.commit()
    conn.close()
