"""
KoboMaster — KoboToolbox API Client
Supports both env-configured token AND per-request token (any user can connect).
Token priority: request param > environment variable > demo mode
"""

import os
import httpx
from datetime import datetime

KOBO_API_URL = "https://kf.kobotoolbox.org/api/v2"
_env_token   = os.getenv("KOBO_TOKEN", "")

_cache: dict = {}
CACHE_TTL    = 120


def _cache_get(key):
    e = _cache.get(key)
    if e and (datetime.utcnow() - e["ts"]).seconds < CACHE_TTL:
        return e["data"]
    return None

def _cache_set(key, data):
    _cache[key] = {"ts": datetime.utcnow(), "data": data}

def cache_clear():
    _cache.clear()

def _headers(token: str) -> dict:
    return {"Authorization": f"Token {token}"}


async def test_connection(token: str) -> dict:
    """Test a token — returns user profile + all accessible survey assets."""
    async with httpx.AsyncClient(timeout=15) as client:
        try:
            me = await client.get(f"{KOBO_API_URL}/me/", headers=_headers(token))
            me.raise_for_status()
            profile = me.json()
        except Exception as e:
            return {"ok": False, "error": f"Invalid token or server unreachable: {str(e)}"}

        try:
            assets_r = await client.get(
                f"{KOBO_API_URL}/assets/?format=json&limit=100&asset_type=survey",
                headers=_headers(token)
            )
            assets_r.raise_for_status()
            assets = assets_r.json().get("results", [])
        except Exception:
            assets = []

    return {
        "ok": True,
        "username": profile.get("username", "Unknown"),
        "email":    profile.get("email", ""),
        "asset_count": len(assets),
        "assets": [
            {
                "uid":         a.get("uid"),
                "name":        a.get("name", "Unnamed"),
                "submissions": a.get("deployment__submission_count", 0),
                "modified":    (a.get("date_modified") or "")[:10],
                "languages":   a.get("summary", {}).get("languages", []),
                "row_count":   a.get("summary", {}).get("row_count", 0),
            }
            for a in assets if a.get("asset_type") == "survey"
        ],
    }


async def get_assets(token: str = "") -> list:
    tk = token or _env_token
    if not tk:
        return _demo_assets()

    cached = _cache_get(f"assets_{tk[:8]}")
    if cached:
        return cached

    async with httpx.AsyncClient(timeout=20) as client:
        r = await client.get(
            f"{KOBO_API_URL}/assets/?format=json&limit=100&asset_type=survey",
            headers=_headers(tk)
        )
        r.raise_for_status()
        results = r.json().get("results", [])

    _cache_set(f"assets_{tk[:8]}", results)
    return results


async def get_submissions(asset_uid: str, token: str = "", limit: int = 5000) -> list:
    tk = token or _env_token
    if not tk:
        return _demo_submissions()

    cached = _cache_get(f"subs_{tk[:8]}_{asset_uid}")
    if cached:
        return cached

    async with httpx.AsyncClient(timeout=30) as client:
        r = await client.get(
            f"{KOBO_API_URL}/assets/{asset_uid}/data/?format=json&limit={limit}",
            headers=_headers(tk)
        )
        r.raise_for_status()
        results = r.json().get("results", [])

    _cache_set(f"subs_{tk[:8]}_{asset_uid}", results)
    return results


async def get_asset_detail(asset_uid: str, token: str = "") -> dict:
    tk = token or _env_token
    if not tk:
        return _demo_asset_detail(asset_uid)

    cached = _cache_get(f"detail_{tk[:8]}_{asset_uid}")
    if cached:
        return cached

    async with httpx.AsyncClient(timeout=20) as client:
        r = await client.get(
            f"{KOBO_API_URL}/assets/{asset_uid}/?format=json",
            headers=_headers(tk)
        )
        r.raise_for_status()
        data = r.json()

    _cache_set(f"detail_{tk[:8]}_{asset_uid}", data)
    return data


def is_demo_mode(token: str = "") -> bool:
    return not (token or _env_token)


# ── Demo data ─────────────────────────────────────────────────────────────────

def _demo_assets():
    return [
        {"uid": "demo_001", "name": "Health Screening Form",         "asset_type": "survey",
         "deployment__submission_count": 142, "date_modified": "2024-11-15T10:22:00Z",
         "summary": {"languages": ["English", "French"], "row_count": 34}},
        {"uid": "demo_002", "name": "Water & Sanitation Assessment", "asset_type": "survey",
         "deployment__submission_count": 88,  "date_modified": "2024-10-03T08:45:00Z",
         "summary": {"languages": ["English"], "row_count": 27}},
        {"uid": "demo_003", "name": "Nutrition Survey (Outdated)",   "asset_type": "survey",
         "deployment__submission_count": 210, "date_modified": "2023-04-20T14:30:00Z",
         "summary": {"languages": ["English"], "row_count": 19}},
        {"uid": "demo_004", "name": "Protection Monitoring",         "asset_type": "survey",
         "deployment__submission_count": 55,  "date_modified": "2024-12-01T09:00:00Z",
         "summary": {"languages": ["English", "Swahili", "French"], "row_count": 41}},
    ]

def _demo_asset_detail(uid):
    names = {"demo_001": "Health Screening Form", "demo_002": "Water & Sanitation Assessment",
             "demo_003": "Nutrition Survey (Outdated)", "demo_004": "Protection Monitoring"}
    return {
        "uid": uid, "name": names.get(uid, "Demo Form"),
        "content": {"survey": [
            {"type": "text",       "name": "patient_name",       "label": ["Patient name"]},
            {"type": "integer",    "name": "age",                 "label": ["Age"]},
            {"type": "select_one", "name": "gender",              "label": ["Gender"]},
            {"type": "text",       "name": "patient_name",       "label": ["Patient name (duplicate)"]},
            {"type": "integer",    "name": "weight_kg",           "label": ["Weight (kg)"]},
            {"type": "text",       "name": "weight_kg",           "label": ["Weight (dup field name)"]},
            {"type": "geopoint",   "name": "location",            "label": ["Location"]},
            {"type": "select_one", "name": "malnutrition_status", "label": ["Malnutrition status"], "required": "true"},
        ]},
    }

def _demo_submissions():
    import random
    from datetime import timedelta
    random.seed(99)
    base = datetime(2024, 1, 1)
    return [
        {"_id": i+1,
         "_submission_time": (base + timedelta(days=random.randint(0,300))).isoformat(),
         "patient_name": f"Patient {i}", "age": random.randint(1,80),
         "gender": random.choice(["male","female"])}
        for i in range(80)
    ]
