"""
Controller — KoboToolbox API service layer.
All KoboToolbox HTTP calls live here. Returns plain dicts/lists.

BUG FIX: /api/v2/me/ returns 404 on kf.kobotoolbox.org.
Instead we validate the token by calling /api/v2/assets/?limit=1
which succeeds for any valid token and also gives us the username
from the response headers / asset owner field.
"""

import httpx
import os
from datetime import datetime

KOBO_API_URL = os.getenv("KOBO_API_URL", "https://kf.kobotoolbox.org/api/v2")
_env_token   = os.getenv("KOBO_TOKEN", "")

_cache: dict = {}
CACHE_TTL    = 120   # seconds


# ── Cache helpers ─────────────────────────────────────────────────────────────
def _ch_get(key):
    e = _cache.get(key)
    if e and (datetime.utcnow() - e["ts"]).seconds < CACHE_TTL:
        return e["data"]
    return None

def _ch_set(key, data):
    _cache[key] = {"ts": datetime.utcnow(), "data": data}

def cache_clear():
    _cache.clear()

def _hdr(token: str) -> dict:
    return {"Authorization": f"Token {token}"}

def active_token(token: str = "") -> str:
    return token or _env_token

def is_demo(token: str = "") -> bool:
    return not active_token(token)


# ── Connection test ───────────────────────────────────────────────────────────
async def test_connection(token: str) -> dict:
    """
    Validate a token by listing assets (limit=1).
    Returns profile-like dict on success, error dict on failure.
    We do NOT call /me/ — that path returns 404 on kf.kobotoolbox.org.
    """
    token = token.strip()
    if not token:
        return {"ok": False, "error": "Token is required."}

    async with httpx.AsyncClient(timeout=15) as client:
        try:
            r = await client.get(
                f"{KOBO_API_URL}/assets/?format=json&limit=100&asset_type=survey",
                headers=_hdr(token),
            )
            if r.status_code == 401:
                return {"ok": False, "error": "Token rejected by KoboToolbox (401 Unauthorized). Check that you copied it correctly."}
            if r.status_code == 403:
                return {"ok": False, "error": "Access denied (403). Your token may not have permission to list assets."}
            r.raise_for_status()
        except httpx.HTTPStatusError as e:
            return {"ok": False, "error": f"KoboToolbox returned {e.response.status_code}. Check your API URL setting."}
        except Exception as e:
            return {"ok": False, "error": f"Could not reach KoboToolbox: {str(e)}"}

        data   = r.json()
        assets = data.get("results", [])

        # Try to get username from first asset's owner field
        username = "Connected"
        if assets:
            owner = assets[0].get("owner__username") or assets[0].get("owner", "")
            if owner and isinstance(owner, str) and not owner.startswith("http"):
                username = owner

    return {
        "ok":          True,
        "username":    username,
        "asset_count": len(assets),
        "assets":      _format_assets(assets),
    }


# ── Assets ────────────────────────────────────────────────────────────────────
async def get_assets(token: str = "") -> list:
    tk = active_token(token)
    if not tk:
        return _demo_assets()

    cache_key = f"assets_{tk[:8]}"
    cached = _ch_get(cache_key)
    if cached:
        return cached

    async with httpx.AsyncClient(timeout=20) as client:
        r = await client.get(
            f"{KOBO_API_URL}/assets/?format=json&limit=100&asset_type=survey",
            headers=_hdr(tk),
        )
        r.raise_for_status()
        results = r.json().get("results", [])

    _ch_set(cache_key, results)
    return results


async def get_asset_detail(asset_uid: str, token: str = "") -> dict:
    tk = active_token(token)
    if not tk:
        return _demo_asset_detail(asset_uid)

    cache_key = f"detail_{tk[:8]}_{asset_uid}"
    cached = _ch_get(cache_key)
    if cached:
        return cached

    async with httpx.AsyncClient(timeout=20) as client:
        r = await client.get(
            f"{KOBO_API_URL}/assets/{asset_uid}/?format=json",
            headers=_hdr(tk),
        )
        r.raise_for_status()
        data = r.json()

    _ch_set(cache_key, data)
    return data


async def get_submissions(asset_uid: str, token: str = "", limit: int = 5000) -> list:
    tk = active_token(token)
    if not tk:
        return _demo_submissions()

    cache_key = f"subs_{tk[:8]}_{asset_uid}"
    cached = _ch_get(cache_key)
    if cached:
        return cached

    async with httpx.AsyncClient(timeout=30) as client:
        r = await client.get(
            f"{KOBO_API_URL}/assets/{asset_uid}/data/?format=json&limit={limit}",
            headers=_hdr(tk),
        )
        r.raise_for_status()
        results = r.json().get("results", [])

    _ch_set(cache_key, results)
    return results


# ── Formatting ────────────────────────────────────────────────────────────────
def _format_assets(raw: list) -> list:
    return [
        {
            "uid":         a.get("uid"),
            "name":        a.get("name", "Unnamed"),
            "submissions": a.get("deployment__submission_count", 0),
            "modified":    (a.get("date_modified") or "")[:10],
            "languages":   a.get("summary", {}).get("languages", []),
            "row_count":   a.get("summary", {}).get("row_count", 0),
        }
        for a in raw if a.get("asset_type") == "survey"
    ]


# ── Demo data ─────────────────────────────────────────────────────────────────
def _demo_assets():
    return [
        {"uid":"demo_001","name":"Health Screening Form",        "asset_type":"survey","deployment__submission_count":142,"date_modified":"2024-11-15T10:22:00Z","summary":{"languages":["English","French"],"row_count":34},"owner__username":"demo_user"},
        {"uid":"demo_002","name":"Water & Sanitation Assessment","asset_type":"survey","deployment__submission_count":88, "date_modified":"2024-10-03T08:45:00Z","summary":{"languages":["English"],"row_count":27},"owner__username":"demo_user"},
        {"uid":"demo_003","name":"Nutrition Survey (Outdated)", "asset_type":"survey","deployment__submission_count":210,"date_modified":"2023-04-20T14:30:00Z","summary":{"languages":["English"],"row_count":19},"owner__username":"demo_user"},
        {"uid":"demo_004","name":"Protection Monitoring",        "asset_type":"survey","deployment__submission_count":55, "date_modified":"2024-12-01T09:00:00Z","summary":{"languages":["English","Swahili","French"],"row_count":41},"owner__username":"demo_user"},
    ]

def _demo_asset_detail(uid):
    names = {"demo_001":"Health Screening Form","demo_002":"Water & Sanitation Assessment","demo_003":"Nutrition Survey (Outdated)","demo_004":"Protection Monitoring"}
    return {
        "uid": uid, "name": names.get(uid, "Demo Form"),
        "content": {"survey": [
            {"type":"text",       "name":"patient_name",       "label":["Patient name"]},
            {"type":"integer",    "name":"age",                 "label":["Age"]},
            {"type":"select_one", "name":"gender",              "label":["Gender"]},
            {"type":"text",       "name":"patient_name",       "label":["Patient name (duplicate)"]},
            {"type":"integer",    "name":"weight_kg",           "label":["Weight (kg)"]},
            {"type":"text",       "name":"weight_kg",           "label":["Weight (dup field name)"]},
            {"type":"geopoint",   "name":"location",            "label":["Location"]},
            {"type":"select_one", "name":"malnutrition_status","label":["Malnutrition status"],"required":"true"},
        ]},
    }

def _demo_submissions():
    import random
    from datetime import timedelta
    random.seed(99)
    base = datetime(2024, 1, 1)
    return [
        {"_id":i+1,"_submission_time":(base+timedelta(days=random.randint(0,300))).isoformat(),
         "patient_name":f"Patient {i}","age":random.randint(1,80),"gender":random.choice(["male","female"])}
        for i in range(80)
    ]
