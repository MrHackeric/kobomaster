"""View — KoboDesk routes (thin HTTP layer)."""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from controllers import (create_ticket, update_ticket, list_tickets,
                         get_dashboard, list_kb, get_kb_article, create_kb_article)

router = APIRouter()

class TicketIn(BaseModel):
    title:       str
    description: str
    category:    Optional[str] = None
    priority:    Optional[str] = "Medium"
    reporter:    Optional[str] = "Anonymous"
    contact:     Optional[str] = ""

class TicketUpdate(BaseModel):
    status:      Optional[str] = None
    priority:    Optional[str] = None
    assigned_to: Optional[str] = None

@router.get("/tickets")
def tickets(status:Optional[str]=None, priority:Optional[str]=None, category:Optional[str]=None, limit:int=50):
    return list_tickets(status, priority, category, limit)

@router.post("/tickets", status_code=201)
def new_ticket(t: TicketIn):
    return create_ticket(t.title, t.description, t.category, t.priority or "Medium", t.reporter or "Anonymous", t.contact or "")

@router.patch("/tickets/{tid}")
def patch_ticket(tid: str, u: TicketUpdate):
    result = update_ticket(tid, u.status, u.priority, u.assigned_to)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result

@router.get("/dashboard")
def dashboard():
    return get_dashboard()

@router.get("/kb")
def kb(search: Optional[str] = None):
    return list_kb(search or "")

@router.get("/kb/{aid}")
def article(aid: str):
    result = get_kb_article(aid)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result

@router.post("/kb", status_code=201)
def new_article(body: dict):
    return create_kb_article(body.get("title",""), body.get("content",""), body.get("tags",""))
