"""
Controller — FieldSync business logic.
Offline submission deduplication and sync.
"""
import json
from datetime import datetime
from uuid import uuid4
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
import db


def sync_batch(form_id: str, device_id: str, submissions: list) -> dict:
    """
    Receive a batch of offline submissions.
    Deduplicates by _uuid — safe to re-run at any time.
    """
    conn    = db.get_conn()
    saved   = 0
    skipped = 0
    errors  = []

    for sub in submissions:
        sub_id = sub.get("_uuid") or str(uuid4())
        exists = conn.execute("SELECT id FROM submissions WHERE id=?", (sub_id,)).fetchone()
        if exists:
            skipped += 1
            continue
        try:
            conn.execute(
                "INSERT INTO submissions (id,form_id,device_id,payload,synced_at,kobo_status) "
                "VALUES (?,?,?,?,?,?)",
                (sub_id, form_id, device_id or "unknown",
                 json.dumps(sub), datetime.utcnow().isoformat()+"Z", "synced")
            )
            saved += 1
        except Exception as e:
            errors.append({"id": sub_id, "error": str(e)})

    conn.commit()
    conn.close()
    return {
        "synced":  saved,
        "skipped": skipped,
        "errors":  errors,
        "message": f"Sync complete. {saved} new, {skipped} duplicate(s) skipped.",
    }


def list_submissions(form_id: str = "", limit: int = 50) -> dict:
    conn  = db.get_conn()
    query = "SELECT * FROM submissions"
    args: list = []
    if form_id:
        query += " WHERE form_id=?"
        args.append(form_id)
    query += " ORDER BY synced_at DESC LIMIT ?"
    args.append(limit)
    rows = conn.execute(query, args).fetchall()
    conn.close()
    results = []
    for r in rows:
        row = dict(r)
        try:
            row["payload"] = json.loads(row["payload"])
        except Exception:
            pass
        results.append(row)
    return {"count": len(results), "results": results}


def get_stats() -> dict:
    conn  = db.get_conn()
    total = conn.execute("SELECT COUNT(*) FROM submissions").fetchone()[0]
    by_form = conn.execute(
        "SELECT form_id, COUNT(*) as count FROM submissions GROUP BY form_id"
    ).fetchall()
    conn.close()
    return {"total_synced": total, "by_form": [dict(r) for r in by_form]}


def delete_submission(submission_id: str) -> dict:
    conn = db.get_conn()
    conn.execute("DELETE FROM submissions WHERE id=?", (submission_id,))
    conn.commit()
    conn.close()
    return {"message": "Deleted."}
