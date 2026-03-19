"""View — FieldSync routes (thin HTTP layer)."""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from controllers import sync_batch, list_submissions, get_stats, delete_submission

router = APIRouter()

class SyncPayload(BaseModel):
    form_id:     str
    device_id:   Optional[str] = "unknown"
    submissions: List[dict]

@router.post("/sync")
async def sync(body: SyncPayload):
    return sync_batch(body.form_id, body.device_id or "unknown", body.submissions)

@router.get("/submissions")
async def subs(form_id: Optional[str] = None, limit: int = 50):
    return list_submissions(form_id or "", limit)

@router.get("/stats")
async def stats():
    return get_stats()

@router.delete("/submissions/{sid}")
async def delete(sid: str):
    return delete_submission(sid)
