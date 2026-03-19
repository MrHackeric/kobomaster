"""
Model — KoboToolbox data structures and validation.
Pure data classes, no business logic.
"""
from dataclasses import dataclass, field
from typing import Optional


@dataclass
class KoboAsset:
    uid: str
    name: str
    submissions: int = 0
    modified: str = ""
    languages: list = field(default_factory=list)
    row_count: int = 0


@dataclass
class AuditIssue:
    code: str
    message: str
    detail: str
    fields: list = field(default_factory=list)


@dataclass
class AuditResult:
    asset_uid: str
    form_name: str
    score: int
    severity: str          # "good" | "warning" | "critical"
    issues: list = field(default_factory=list)
    warnings: list = field(default_factory=list)
    passed: list = field(default_factory=list)
    field_count: int = 0
    submission_count: int = 0

    def to_dict(self):
        return {
            "asset_uid":        self.asset_uid,
            "form_name":        self.form_name,
            "score":            self.score,
            "severity":         self.severity,
            "issues":           self.issues,
            "warnings":         self.warnings,
            "passed":           self.passed,
            "field_count":      self.field_count,
            "submission_count": self.submission_count,
        }


@dataclass
class Ticket:
    id: str
    title: str
    description: str
    category: str
    priority: str
    status: str
    reporter: str
    contact: str
    created_at: str
    updated_at: str
    assigned_to: str = ""


@dataclass
class KBArticle:
    id: str
    title: str
    content: str
    tags: str
    views: int
    created_at: str


@dataclass
class SyncSubmission:
    uuid: str
    form_id: str
    device_id: str
    payload: str           # JSON string
    synced_at: str
    kobo_status: str = "synced"
