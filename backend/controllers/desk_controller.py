"""
Controller — KoboDesk business logic.
Ticket management, auto-categorisation, knowledge base.
"""
from datetime import datetime
from uuid import uuid4
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
import db

VALID_STATUSES  = ["Open","In Progress","Resolved","Closed"]
VALID_PRIORITIES= ["Low","Medium","High","Critical"]
VALID_CATEGORIES= ["Form Design","API / Integration","Data Quality",
                   "Access / Permissions","Offline / Sync","Other"]


def auto_categorise(title: str, desc: str) -> str:
    text = (title + " " + desc).lower()
    if any(k in text for k in ["api","token","webhook","rest","export","integration","endpoint","http","curl"]):
        return "API / Integration"
    if any(k in text for k in ["offline","sync","kobocollect","android","connectivity","queue","network"]):
        return "Offline / Sync"
    if any(k in text for k in ["duplicate","quality","missing","blank","constraint","validation","wrong value"]):
        return "Data Quality"
    if any(k in text for k in ["permission","access","login","share","user","account","403","401"]):
        return "Access / Permissions"
    if any(k in text for k in ["form","xls","skip","logic","label","question","survey","field","relevant"]):
        return "Form Design"
    return "Other"


def _search_kb(query: str, limit: int = 5) -> list:
    words = query.lower().split()
    conn  = db.get_conn()
    rows  = conn.execute("SELECT * FROM kb_articles ORDER BY views DESC").fetchall()
    conn.close()
    scored = []
    for r in rows:
        row  = dict(r)
        text = (row["title"] + " " + row["content"] + " " + (row["tags"] or "")).lower()
        score = sum(text.count(w) for w in words)
        if score > 0:
            scored.append((score, row))
    scored.sort(key=lambda x: -x[0])
    return [r for _, r in scored[:limit]]


# ── Ticket operations ─────────────────────────────────────────────────────────
def create_ticket(title, description, category=None, priority="Medium",
                  reporter="Anonymous", contact="") -> dict:
    now = datetime.utcnow().isoformat() + "Z"
    tid = str(uuid4())
    cat = category or auto_categorise(title, description)
    conn = db.get_conn()
    conn.execute(
        "INSERT INTO tickets (id,title,description,category,priority,status,"
        "reporter,contact,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)",
        (tid, title, description, cat, priority, "Open", reporter, contact or "", now, now)
    )
    conn.commit()
    conn.close()
    return {"id": tid, "category": cat, "kb_suggestions": _search_kb(title+" "+description, 2)}


def update_ticket(ticket_id: str, status=None, priority=None, assigned_to=None) -> dict:
    conn   = db.get_conn()
    ticket = conn.execute("SELECT * FROM tickets WHERE id=?", (ticket_id,)).fetchone()
    if not ticket:
        conn.close()
        return {"error": "Ticket not found."}
    updates = {}
    if status      and status      in VALID_STATUSES:   updates["status"]      = status
    if priority    and priority    in VALID_PRIORITIES:  updates["priority"]    = priority
    if assigned_to is not None:                          updates["assigned_to"] = assigned_to
    if updates:
        updates["updated_at"] = datetime.utcnow().isoformat() + "Z"
        set_clause = ", ".join(f"{k}=?" for k in updates)
        conn.execute(f"UPDATE tickets SET {set_clause} WHERE id=?",
                     list(updates.values()) + [ticket_id])
        conn.commit()
    conn.close()
    return {"message": "Updated.", "updated": updates}


def list_tickets(status=None, priority=None, category=None, limit=50) -> dict:
    conn  = db.get_conn()
    query = "SELECT * FROM tickets WHERE 1=1"
    args: list = []
    if status:   query += " AND status=?";   args.append(status)
    if priority: query += " AND priority=?"; args.append(priority)
    if category: query += " AND category=?"; args.append(category)
    query += " ORDER BY created_at DESC LIMIT ?"
    args.append(limit)
    rows = conn.execute(query, args).fetchall()
    conn.close()
    return {"count": len(rows), "tickets": [dict(r) for r in rows]}


def get_dashboard() -> dict:
    conn = db.get_conn()
    total    = conn.execute("SELECT COUNT(*) FROM tickets").fetchone()[0]
    open_c   = conn.execute("SELECT COUNT(*) FROM tickets WHERE status='Open'").fetchone()[0]
    critical = conn.execute("SELECT COUNT(*) FROM tickets WHERE priority='Critical' AND status!='Closed'").fetchone()[0]
    resolved = conn.execute("SELECT COUNT(*) FROM tickets WHERE status IN ('Resolved','Closed')").fetchone()[0]
    by_cat   = conn.execute("SELECT category, COUNT(*) as count FROM tickets GROUP BY category").fetchall()
    by_stat  = conn.execute("SELECT status,   COUNT(*) as count FROM tickets GROUP BY status").fetchall()
    by_pri   = conn.execute("SELECT priority, COUNT(*) as count FROM tickets GROUP BY priority").fetchall()
    recent   = conn.execute("SELECT * FROM tickets ORDER BY created_at DESC LIMIT 5").fetchall()
    conn.close()
    return {
        "summary": {"total": total, "open": open_c, "critical_open": critical,
                    "resolved": resolved, "resolution_rate": round(resolved/total*100,1) if total else 0},
        "by_category": [dict(r) for r in by_cat],
        "by_status":   [dict(r) for r in by_stat],
        "by_priority": [dict(r) for r in by_pri],
        "recent_tickets": [dict(r) for r in recent],
    }


# ── KB operations ─────────────────────────────────────────────────────────────
def list_kb(search: str = "") -> dict:
    if search:
        return {"articles": _search_kb(search)}
    conn  = db.get_conn()
    rows  = conn.execute("SELECT * FROM kb_articles ORDER BY views DESC").fetchall()
    conn.close()
    return {"articles": [dict(r) for r in rows]}


def get_kb_article(article_id: str) -> dict:
    conn = db.get_conn()
    conn.execute("UPDATE kb_articles SET views=views+1 WHERE id=?", (article_id,))
    conn.commit()
    row = conn.execute("SELECT * FROM kb_articles WHERE id=?", (article_id,)).fetchone()
    conn.close()
    if not row:
        return {"error": "Article not found."}
    return dict(row)


def create_kb_article(title: str, content: str, tags: str = "") -> dict:
    now = datetime.utcnow().isoformat() + "Z"
    aid = str(uuid4())
    conn = db.get_conn()
    conn.execute("INSERT INTO kb_articles (id,title,content,tags,views,created_at) VALUES (?,?,?,?,0,?)",
                 (aid, title, content, tags, now))
    conn.commit()
    conn.close()
    return {"id": aid, "message": "Article created."}
