/**
 * Model — KoboMaster data shape constants and helpers.
 * Pure data definitions — no API calls, no side effects.
 */

export const AUDIT_SEVERITY = {
  good:     { label: "Good",     color: "var(--green)",  badge: "badge-good"     },
  warning:  { label: "Warning",  color: "var(--amber)",  badge: "badge-warning"  },
  critical: { label: "Critical", color: "var(--red)",    badge: "badge-critical" },
};

export const TICKET_PRIORITIES = ["Low", "Medium", "High", "Critical"];
export const TICKET_STATUSES   = ["Open", "In Progress", "Resolved", "Closed"];
export const TICKET_CATEGORIES = [
  "Form Design", "API / Integration", "Data Quality",
  "Access / Permissions", "Offline / Sync", "Other",
];

export const PRIORITY_COLORS = {
  Low:      "var(--green)",
  Medium:   "var(--amber)",
  High:     "#f97316",
  Critical: "var(--red)",
};

export const STATUS_BADGES = {
  "Open":        "badge-open",
  "In Progress": "badge-progress",
  "Resolved":    "badge-resolved",
  "Closed":      "badge-info",
};

export const DEMO_FORMS = [
  { id: "health_screening", name: "Health Screening Form" },
  { id: "wash_assessment",  name: "Water & Sanitation Assessment" },
  { id: "nutrition_survey", name: "Nutrition Survey" },
  { id: "protection_monitoring", name: "Protection Monitoring" },
];
