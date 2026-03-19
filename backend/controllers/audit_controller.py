"""
Controller — KoboAudit business logic.
Runs quality checks against a form asset, returns an AuditResult.
"""
from datetime import datetime
from uuid import uuid4
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from models import AuditResult, AuditIssue
from controllers.kobo_controller import get_assets, get_asset_detail, is_demo
import db


def _run_checks(asset: dict, detail: dict) -> AuditResult:
    issues, warnings, passed = [], [], []
    survey = detail.get("content", {}).get("survey", [])
    name   = asset.get("name", "Unnamed")
    uid    = asset.get("uid", "")

    # 1 — Duplicate field names
    seen, dupes = set(), set()
    for q in survey:
        fn = q.get("name", "")
        if fn in seen: dupes.add(fn)
        seen.add(fn)
    if dupes:
        issues.append({"code":"DUPLICATE_FIELD_NAMES",
            "message":f"Duplicate field names: {', '.join(sorted(dupes))}",
            "detail":"Duplicate names cause data overwrites and broken exports.",
            "fields":sorted(dupes)})
    else:
        passed.append("No duplicate field names")

    # 2 — Key fields missing required
    key_kw = ["patient_name","respondent","name","age","date","location","region","district"]
    missing = [q.get("name") for q in survey
               if any(k in (q.get("name") or "").lower() for k in key_kw)
               and not q.get("required")
               and q.get("type") not in ["note","calculate"]]
    if missing:
        warnings.append({"code":"MISSING_REQUIRED",
            "message":f"Key fields not marked required: {', '.join(str(f) for f in missing)}",
            "detail":"Mark critical identifier fields required to prevent blank submissions.",
            "fields":missing})
    else:
        passed.append("Key fields have required constraints")

    # 3 — Numeric fields without range constraints
    no_constraint = [q.get("name") for q in survey
                     if q.get("type") in ["integer","decimal"] and not q.get("constraint")]
    if no_constraint:
        warnings.append({"code":"MISSING_NUMERIC_CONSTRAINT",
            "message":f"Numeric fields with no range check: {', '.join(str(f) for f in no_constraint)}",
            "detail":"Add constraint (e.g. \". > 0 and . < 150\") to block impossible values.",
            "fields":no_constraint})
    else:
        passed.append("Numeric fields have range constraints")

    # 4 — Stale form (>12 months)
    mod = asset.get("date_modified","")
    if mod:
        try:
            age = (datetime.utcnow() - datetime.fromisoformat(mod.replace("Z",""))).days
            if age > 365:
                warnings.append({"code":"STALE_FORM",
                    "message":f"Form last updated {age} days ago",
                    "detail":"Review for outdated terminology or changed clinical guidelines.",
                    "fields":[]})
            else:
                passed.append(f"Form updated recently ({age} days ago)")
        except Exception:
            pass

    # 5 — No languages defined
    langs = [l for l in asset.get("summary",{}).get("languages",[]) if l]
    if not langs:
        warnings.append({"code":"NO_LANGUAGES",
            "message":"No languages defined in form metadata",
            "detail":"Required for correct label rendering in KoboCollect.",
            "fields":[]})
    else:
        passed.append(f"Languages defined: {', '.join(str(l) for l in langs)}")

    # 6 — Unlabelled fields
    no_label = [q.get("name") for q in survey
                if not q.get("label") and q.get("type") not in ["calculate","note"]]
    if no_label:
        issues.append({"code":"MISSING_LABELS",
            "message":f"Fields with no label: {', '.join(str(n) for n in no_label)}",
            "detail":"Unlabelled fields show as blank questions in KoboCollect.",
            "fields":no_label})
    else:
        passed.append("All fields have labels")

    score    = max(0, min(100, 100 - len(issues)*20 - len(warnings)*8))
    severity = "good" if score >= 80 else ("warning" if score >= 50 else "critical")

    return AuditResult(
        asset_uid=uid, form_name=name, score=score, severity=severity,
        issues=issues, warnings=warnings, passed=passed,
        field_count=len(survey),
        submission_count=asset.get("deployment__submission_count", 0),
    )


async def audit_single(asset_uid: str, token: str = "") -> dict:
    assets = await get_assets(token)
    asset  = next((a for a in assets if a["uid"] == asset_uid),
                  {"uid": asset_uid, "name": "Unknown", "date_modified": "", "summary": {}})
    detail = await get_asset_detail(asset_uid, token)
    result = _run_checks(asset, detail)

    conn = db.get_conn()
    conn.execute(
        "INSERT INTO audit_runs (id,asset_uid,form_name,score,issues,ran_at) VALUES (?,?,?,?,?,?)",
        (str(uuid4()), asset_uid, result.form_name, result.score,
         str(result.issues), datetime.utcnow().isoformat()+"Z")
    )
    conn.commit()
    conn.close()
    return result.to_dict()


async def audit_all(token: str = "") -> list:
    assets  = await get_assets(token)
    results = []
    for a in assets:
        detail = await get_asset_detail(a["uid"], token)
        results.append(_run_checks(a, detail).to_dict())
    return sorted(results, key=lambda r: r["score"])


async def list_forms(token: str = "") -> dict:
    assets = await get_assets(token)
    return {
        "count": len(assets),
        "demo":  is_demo(token),
        "forms": [{"uid":a.get("uid"),"name":a.get("name"),
                   "submissions":a.get("deployment__submission_count",0),
                   "modified":(a.get("date_modified") or "")[:10],
                   "languages":a.get("summary",{}).get("languages",[])}
                  for a in assets],
    }
