"""View — KoboToolbox proxy routes (thin HTTP layer)."""
from fastapi import APIRouter, Header
from typing import Optional
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from controllers import test_connection, get_assets, cache_clear, is_demo
from controllers import kobo_controller as kc

router = APIRouter()

@router.post("/connect")
async def connect(body: dict):
    return await test_connection(body.get("token",""))

@router.get("/assets")
async def list_assets(x_kobo_token: Optional[str] = Header(None)):
    assets = await get_assets(x_kobo_token or "")
    return {"count":len(assets),"demo":is_demo(x_kobo_token or ""),"assets":assets}

@router.get("/assets/{uid}/submissions")
async def submissions(uid: str, x_kobo_token: Optional[str] = Header(None), limit: int = 100):
    from controllers import get_submissions
    data = await get_submissions(uid, x_kobo_token or "", limit)
    return {"count":len(data),"results":data}

@router.get("/config")
def config():
    return {"kobo_configured":bool(os.getenv("KOBO_TOKEN")),
            "mode":"live" if os.getenv("KOBO_TOKEN") else "demo",
            "api_url": kc.KOBO_API_URL}

@router.post("/cache/clear")
def clear():
    cache_clear()
    return {"message":"Cache cleared."}
