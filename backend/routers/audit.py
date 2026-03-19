"""View — KoboAudit routes (thin HTTP layer)."""
from fastapi import APIRouter, Header
from typing import Optional
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from controllers import list_forms, audit_single, audit_all
import db

router = APIRouter()

@router.get("/")
async def forms(x_kobo_token: Optional[str] = Header(None)):
    return await list_forms(x_kobo_token or "")

@router.get("/run/{asset_uid}")
async def run(asset_uid: str, x_kobo_token: Optional[str] = Header(None)):
    return await audit_single(asset_uid, x_kobo_token or "")

@router.get("/run-all")
async def run_all(x_kobo_token: Optional[str] = Header(None)):
    results = await audit_all(x_kobo_token or "")
    return {"count":len(results),"results":results}

@router.get("/history")
def history():
    conn = db.get_conn()
    rows = conn.execute("SELECT * FROM audit_runs ORDER BY ran_at DESC LIMIT 50").fetchall()
    conn.close()
    return {"runs":[dict(r) for r in rows]}
