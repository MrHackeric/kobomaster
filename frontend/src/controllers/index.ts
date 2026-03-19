// controllers/index.ts — All API calls. No UI, no state.
import axios from 'axios'
import type { KoboForm, SyncSubmission, Ticket, KBArticle, DeskDashboard } from '../types'

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '' })

// ── KoboToolbox connection ─────────────────────────────────────────────────
// Backend returns: { ok, username, asset_count, assets: [...] }
// "assets" not "forms" — map it here
export const KoboController = {
  async connect(token: string): Promise<{
    ok: boolean; username: string; forms: KoboForm[]; demo: boolean; error: string
  }> {
    try {
      const r = await api.post('/api/kobo/connect', { token })
      const d = r.data ?? {}

      // Backend field is "assets", frontend expects "forms"
      const rawForms = Array.isArray(d.assets) ? d.assets : []
      const forms: KoboForm[] = rawForms.map((a: any) => ({
        uid:         a.uid         ?? '',
        name:        a.name        ?? 'Unnamed',
        submissions: a.submissions ?? a.deployment__submission_count ?? 0,
        modified:    a.modified    ?? (a.date_modified ?? '').slice(0, 10),
        languages:   Array.isArray(a.languages) ? a.languages : [],
        row_count:   a.row_count   ?? 0,
      }))

      return {
        ok:       d.ok === true,
        username: d.username ?? 'Connected',
        forms,
        demo:     d.demo ?? false,
        error:    '',
      }
    } catch (e: any) {
      return {
        ok: false, username: '', forms: [], demo: false,
        error: e.response?.data?.detail || e.response?.data?.error || e.message || 'Connection failed.',
      }
    }
  },
}

// ── KoboAudit ──────────────────────────────────────────────────────────────
// Backend /run/{uid}   returns a single result dict
// Backend /run-all     returns { count, results: [...] }
// Backend /history     returns { runs: [...] }  — DB rows, issues stored as string
export const AuditController = {
  async auditOne(uid: string, token: string): Promise<any> {
    try {
      const r = await api.get(`/api/audit/run/${uid}`, {
        headers: { 'x-kobo-token': token },
      })
      return r.data
    } catch { return null }
  },

  async auditAll(token: string): Promise<any[]> {
    try {
      const r = await api.get('/api/audit/run-all', {
        headers: { 'x-kobo-token': token },
      })
      const d = r.data ?? {}
      return Array.isArray(d.results) ? d.results : Array.isArray(d) ? d : []
    } catch { return [] }
  },

  async history(): Promise<any[]> {
    try {
      const r = await api.get('/api/audit/history')
      const d = r.data ?? {}
      const runs = Array.isArray(d.runs) ? d.runs : []
      // DB stores issues as Python repr string — parse safely
      return runs.map((row: any) => {
        let issues:   any[] = []
        let warnings: any[] = []
        try {
          if (typeof row.issues === 'string' && row.issues.startsWith('[')) {
            // Replace Python repr with JSON-compatible string
            const cleaned = row.issues
              .replace(/'/g, '"')
              .replace(/True/g, 'true')
              .replace(/False/g, 'false')
              .replace(/None/g, 'null')
            const parsed = JSON.parse(cleaned)
            if (Array.isArray(parsed)) issues = parsed
          } else if (Array.isArray(row.issues)) {
            issues = row.issues
          }
        } catch { /* leave as empty */ }

        return {
          asset_uid:        row.asset_uid   ?? '',
          form_name:        row.form_name   ?? 'Unknown',
          score:            row.score       ?? 0,
          severity:         row.severity    ?? 'warning',
          issues,
          warnings,
          passed:           [],
          field_count:      0,
          submission_count: 0,
          ran_at:           row.ran_at      ?? '',
        }
      })
    } catch { return [] }
  },
}

// ── FieldSync ──────────────────────────────────────────────────────────────
export const FieldSyncController = {
  async sync(submissions: unknown[], token: string): Promise<{ synced: number; duplicates: number }> {
    try {
      const r = await api.post('/api/fieldsync/sync', { submissions },
        { headers: { 'x-kobo-token': token } })
      return r.data
    } catch { return { synced: 0, duplicates: 0 } }
  },

  async list(): Promise<SyncSubmission[]> {
    try {
      const r = await api.get('/api/fieldsync/submissions')
      const d = r.data ?? {}
      const rows = Array.isArray(d.submissions) ? d.submissions : []
      return rows.map((row: any): SyncSubmission => ({
        id:          row.id         ?? row.uuid ?? '',
        form_id:     row.form_id    ?? '',
        device_id:   row.device_id  ?? '',
        payload:     row.payload    ?? {},
        synced_at:   row.synced_at  ?? '',
        kobo_status: row.kobo_status ?? 'synced',
      }))
    } catch { return [] }
  },
}

// ── KoboDesk ───────────────────────────────────────────────────────────────
export const DeskController = {
  async dashboard(): Promise<DeskDashboard | null> {
    try {
      const r = await api.get('/api/desk/dashboard')
      return r.data ?? null
    } catch { return null }
  },

  async tickets(filters?: Record<string, string>): Promise<Ticket[]> {
    try {
      const r = await api.get('/api/desk/tickets', { params: filters })
      const d = r.data ?? {}
      return Array.isArray(d.tickets) ? d.tickets : []
    } catch { return [] }
  },

  async createTicket(data: Partial<Ticket>): Promise<Ticket | null> {
    try {
      const r = await api.post('/api/desk/tickets', data)
      return r.data ?? null
    } catch { return null }
  },

  async updateTicket(id: string, data: Partial<Ticket>): Promise<boolean> {
    try {
      await api.patch(`/api/desk/tickets/${id}`, data)
      return true
    } catch { return false }
  },

  async kbArticles(q?: string): Promise<KBArticle[]> {
    try {
      const r = await api.get('/api/desk/kb', { params: q ? { q } : {} })
      const d = r.data ?? {}
      return Array.isArray(d.articles) ? d.articles : []
    } catch { return [] }
  },
}