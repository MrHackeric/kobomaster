// types/index.ts

export type Tool = 'landing' | 'audit' | 'fieldsync' | 'desk' | 'docs'

export interface KoboForm {
  uid: string
  name: string
  submissions: number
  modified: string
  languages: string[]
  row_count: number
}

export interface ConnectState {
  token: string
  connected: boolean
  username: string
  forms: KoboForm[]
  demo: boolean
  error: string
}

// ── KoboAudit ─────────────────────────────────────────────────────────────
export interface AuditIssue {
  code: string
  severity: 'critical' | 'warning' | 'info'
  message: string
}

export interface AuditResult {
  uid: string
  name: string
  score: number
  grade: string
  issues: AuditIssue[]
  checked_at: string
  submissions: number
}

// ── FieldSync ──────────────────────────────────────────────────────────────
export interface SyncSubmission {
  id: string
  form_id: string
  device_id: string
  payload: Record<string, unknown>
  synced_at: string
  kobo_status: string
}

// ── KoboDesk ──────────────────────────────────────────────────────────────
export type TicketStatus   = 'Open' | 'In Progress' | 'Resolved' | 'Closed'
export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Critical'
export type TicketCategory = 'Form Design' | 'API / Integration' | 'Data Quality' | 'Offline / Sync' | 'Access / Permissions' | 'Other'

export interface Ticket {
  id: string
  title: string
  description: string
  category: TicketCategory
  priority: TicketPriority
  status: TicketStatus
  reporter: string
  contact: string
  assigned_to: string
  created_at: string
  updated_at: string
}

export interface KBArticle {
  id: string
  title: string
  content: string
  tags: string
  views: number
  created_at: string
}

export interface DeskDashboard {
  total: number
  open: number
  in_progress: number
  resolved: number
  by_category: Record<string, number>
  by_priority: Record<string, number>
}
