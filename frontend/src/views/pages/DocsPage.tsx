// views/pages/DocsPage.tsx
import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FadeUp } from '../components/Shared'

const ease = [0.22, 1, 0.36, 1] as const

// ── Data ─────────────────────────────────────────────────────────────────────
const SECTIONS = [
  {
    id: 'connection',
    title: 'Connection',
    icon: '🔗',
    endpoints: [
      {
        tag: 'POST', path: '/api/kobo/connect',
        desc: 'Validate a KoboToolbox API token and list all accessible survey forms.',
        auth: false,
        body: `{ "token": "your-api-token" }`,
        response: `{
  "ok": true,
  "username": "field_coordinator",
  "asset_count": 6,
  "assets": [
    { "uid": "abc123", "name": "Health Screening", "submissions": 324 }
  ]
}`,
      },
      {
        tag: 'GET', path: '/api/kobo/assets',
        desc: 'List all accessible survey forms for the authenticated token.',
        auth: true,
        body: null,
        response: `{ "count": 6, "demo": false, "assets": [...] }`,
      },
      {
        tag: 'GET', path: '/api/health',
        desc: 'Health check — returns service status and current mode.',
        auth: false,
        body: null,
        response: `{ "status": "healthy", "mode": "live", "timestamp": "2024-11-15T08:00:00Z" }`,
      },
    ],
  },
  {
    id: 'audit',
    title: 'KoboAudit',
    icon: '🔍',
    endpoints: [
      {
        tag: 'GET', path: '/api/audit/run-all',
        desc: 'Run quality checks across every accessible form. Returns results sorted by score (worst first).',
        auth: true,
        body: null,
        response: `{
  "count": 3,
  "results": [
    {
      "asset_uid": "abc123",
      "form_name": "Health Screening",
      "score": 72,
      "severity": "warning",
      "issues": [{ "code": "MISSING_LABELS", "message": "Fields with no label: height_cm" }],
      "warnings": [{ "code": "MISSING_NUMERIC_CONSTRAINT", "message": "Numeric fields with no range check: age" }],
      "passed": ["No duplicate field names", "Key fields have required constraints"],
      "field_count": 18,
      "submission_count": 324
    }
  ]
}`,
      },
      {
        tag: 'GET', path: '/api/audit/run/{uid}',
        desc: 'Audit a single form by its asset UID. Stores the result in audit history.',
        auth: true,
        body: null,
        response: `{ "asset_uid": "abc123", "form_name": "...", "score": 88, "severity": "good", ... }`,
      },
      {
        tag: 'GET', path: '/api/audit/history',
        desc: 'Return the last 50 audit run records from the database.',
        auth: false,
        body: null,
        response: `{ "runs": [{ "id": "uuid", "asset_uid": "...", "form_name": "...", "score": 72, "ran_at": "..." }] }`,
      },
    ],
  },
  {
    id: 'fieldsync',
    title: 'FieldSync',
    icon: '📡',
    endpoints: [
      {
        tag: 'POST', path: '/api/fieldsync/sync',
        desc: 'Sync a batch of offline submissions. Deduplicates by UUID — same ID is never stored twice.',
        auth: true,
        body: `{
  "submissions": [
    {
      "uuid": "unique-id-001",
      "form_id": "health_screening",
      "device_id": "device_042",
      "payload": { "patient_name": "Amina Hassan", "age": 34 }
    }
  ]
}`,
        response: `{ "synced": 1, "duplicates": 0, "total": 1 }`,
      },
      {
        tag: 'GET', path: '/api/fieldsync/submissions',
        desc: 'List all synced FieldSync submissions stored in the database.',
        auth: false,
        body: null,
        response: `{ "count": 6, "submissions": [{ "id": "...", "form_id": "...", "synced_at": "..." }] }`,
      },
    ],
  },
  {
    id: 'desk',
    title: 'KoboDesk',
    icon: '🎫',
    endpoints: [
      {
        tag: 'GET', path: '/api/desk/dashboard',
        desc: 'Ticket summary statistics — totals by status, category, and priority.',
        auth: false,
        body: null,
        response: `{
  "total": 8, "open": 4, "in_progress": 2, "resolved": 2,
  "by_category": { "Form Design": 2, "API / Integration": 2, "Data Quality": 2, "Offline / Sync": 1 },
  "by_priority": { "Critical": 1, "High": 3, "Medium": 3, "Low": 1 }
}`,
      },
      {
        tag: 'GET', path: '/api/desk/tickets',
        desc: 'List tickets. Filter with query params: ?status=Open&category=Form+Design&priority=High',
        auth: false,
        body: null,
        response: `{ "tickets": [{ "id": "uuid", "title": "...", "status": "Open", "category": "Form Design" }] }`,
      },
      {
        tag: 'POST', path: '/api/desk/tickets',
        desc: 'Create a new support ticket. Category is auto-assigned by keyword if omitted.',
        auth: false,
        body: `{
  "title": "Skip logic not working on mobile",
  "description": "The relevance condition \${age} < 5 is not hiding the MUAC field.",
  "priority": "Medium",
  "reporter": "Field Coordinator",
  "contact": "coordinator@org.org"
}`,
        response: `{ "id": "uuid", "title": "...", "category": "Form Design", "status": "Open", ... }`,
      },
      {
        tag: 'PATCH', path: '/api/desk/tickets/{id}',
        desc: 'Update ticket status, priority, or assigned_to.',
        auth: false,
        body: `{ "status": "In Progress", "assigned_to": "ict@org.org" }`,
        response: `{ "updated": true }`,
      },
      {
        tag: 'GET', path: '/api/desk/kb',
        desc: 'List or search knowledge base articles. Search with ?q=offline',
        auth: false,
        body: null,
        response: `{ "articles": [{ "id": "uuid", "title": "...", "tags": "offline,sync", "views": 63 }] }`,
      },
    ],
  },
]

const TAG_STYLE: Record<string, { bg: string; color: string; border: string }> = {
  GET:   { bg:'rgba(13,173,168,.12)',  color:'var(--teal)',  border:'rgba(13,173,168,.3)' },
  POST:  { bg:'rgba(16,185,129,.12)',  color:'var(--green)', border:'rgba(16,185,129,.3)' },
  PATCH: { bg:'rgba(230,168,23,.12)',  color:'var(--gold)',  border:'rgba(230,168,23,.3)'  },
  DELETE:{ bg:'rgba(244,63,94,.12)',   color:'var(--rose)',  border:'rgba(244,63,94,.3)'   },
}

// ── Components ────────────────────────────────────────────────────────────────
const MethodBadge: React.FC<{ tag: string }> = ({ tag }) => {
  const s = TAG_STYLE[tag] ?? TAG_STYLE.GET
  return (
    <span style={{
      fontSize: '.6rem', fontWeight: 800, padding: '.22rem .6rem',
      borderRadius: 5, flexShrink: 0, letterSpacing: '.5px',
      background: s.bg, color: s.color, border: `1px solid ${s.border}`,
      fontFamily: 'var(--body)',
    }}>
      {tag}
    </span>
  )
}

const CodeBlock: React.FC<{ code: string; label?: string }> = ({ code, label }) => (
  <div style={{ marginTop: '.6rem' }}>
    {label && (
      <div style={{ fontSize: '.6rem', fontWeight: 700, color: 'var(--text3)',
                    textTransform: 'uppercase', letterSpacing: '.8px', marginBottom: '.3rem' }}>
        {label}
      </div>
    )}
    <pre style={{
      background: 'var(--slate)', border: '1px solid var(--border)',
      borderRadius: 8, padding: '.75rem 1rem',
      fontSize: '.74rem', color: '#a5f3fc',
      fontFamily: 'monospace', overflowX: 'auto',
      lineHeight: 1.65, margin: 0,
    }}>
      {code.trim()}
    </pre>
  </div>
)

const EndpointRow: React.FC<{
  tag: string; path: string; desc: string; auth: boolean
  body: string | null; response: string
}> = ({ tag, path, desc, auth, body, response }) => {
  const [open, setOpen] = useState(false)

  return (
    <div style={{
      background: 'var(--slate2)', border: '1px solid var(--border)',
      borderRadius: 'var(--r)', overflow: 'hidden',
      marginBottom: '.5rem',
      transition: 'border-color .2s',
    }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--border2)')}
      onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}>

      {/* Row header — always visible */}
      <button
        onClick={() => setOpen(v => !v)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center',
          gap: '.85rem', padding: '.85rem 1.1rem',
          background: 'none', border: 'none', cursor: 'pointer',
          textAlign: 'left', flexWrap: 'wrap',
        }}>
        <MethodBadge tag={tag} />
        <span style={{
          fontFamily: 'monospace', fontSize: '.82rem',
          color: 'var(--text)', flex: 1, minWidth: 180,
        }}>
          {path}
        </span>
        {auth && (
          <span style={{ fontSize: '.62rem', color: 'var(--gold)',
                         background: 'rgba(230,168,23,.1)',
                         border: '1px solid rgba(230,168,23,.2)',
                         padding: '.15rem .5rem', borderRadius: 20 }}>
            🔑 token required
          </span>
        )}
        <span style={{ fontSize: '.78rem', color: 'var(--text2)', flex: 2, minWidth: 200 }}>
          {desc}
        </span>
        <span style={{ color: 'var(--text3)', fontSize: '.8rem', flexShrink: 0 }}>
          {open ? '▲' : '▼'}
        </span>
      </button>

      {/* Expandable detail */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="detail"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: .25, ease }}>
            <div style={{
              padding: '0 1.1rem 1.1rem',
              borderTop: '1px solid var(--border)',
              paddingTop: '.9rem',
            }}>
              {body && <CodeBlock code={body} label="Request body" />}
              <CodeBlock code={response} label="Response" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────
export const DocsPage: React.FC = () => {
  const [activeSection, setActiveSection] = useState('connection')

  return (
    <div>
      <FadeUp>
        <div className="page-header">
          <h1 className="page-title">📖 Docs & API Reference</h1>
          <p className="page-sub">
            KoboMaster REST API — endpoints, request shapes, and response examples.
            Click any endpoint to expand its request/response detail.
          </p>
        </div>
      </FadeUp>

      {/* Auth note */}
      <FadeUp delay={.05}>
        <div className="card" style={{ marginBottom: '1.5rem', padding: '1rem 1.25rem', borderColor: 'rgba(230,168,23,.2)', background: 'rgba(230,168,23,.04)' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '.75rem' }}>
            <span style={{ fontSize: '1.1rem', flexShrink: 0 }}>🔑</span>
            <div>
              <p style={{ fontSize: '.83rem', fontWeight: 700, color: 'var(--text)', marginBottom: '.25rem' }}>
                Authentication
              </p>
              <p style={{ fontSize: '.8rem', color: 'var(--text2)', lineHeight: 1.65 }}>
                KoboAudit and FieldSync endpoints require an{' '}
                <code style={{ background: 'var(--slate3)', padding: '1px 6px', borderRadius: 4, fontSize: '.75rem', color: 'var(--teal)' }}>
                  x-kobo-token
                </code>{' '}
                header containing your KoboToolbox API token.
                KoboDesk and health endpoints require no authentication.
              </p>
            </div>
          </div>
        </div>
      </FadeUp>

      {/* Section tab bar */}
      <FadeUp delay={.08}>
        <div style={{
          display: 'flex', gap: '.35rem', flexWrap: 'wrap',
          marginBottom: '1.25rem', padding: '.3rem',
          background: 'var(--slate2)', borderRadius: 12,
          border: '1px solid var(--border)', width: 'fit-content',
        }}>
          {SECTIONS.map(s => (
            <button key={s.id}
              onClick={() => setActiveSection(s.id)}
              style={{
                padding: '.38rem .9rem', borderRadius: 8,
                border: 'none', fontFamily: 'var(--body)', fontSize: '.82rem',
                cursor: 'pointer', transition: 'all .18s',
                fontWeight: activeSection === s.id ? 600 : 400,
                background: activeSection === s.id ? 'var(--slate3)' : 'transparent',
                color: activeSection === s.id ? 'var(--teal)' : 'var(--text2)',
              }}>
              {s.icon} {s.title}
            </button>
          ))}
        </div>
      </FadeUp>

      {/* Endpoints for active section */}
      <AnimatePresence mode="wait">
        {SECTIONS.filter(s => s.id === activeSection).map(section => (
          <motion.div key={section.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: .22, ease }}>

            <div style={{ display: 'flex', alignItems: 'center', gap: '.6rem', marginBottom: '1rem' }}>
              <span style={{ fontSize: '1.3rem' }}>{section.icon}</span>
              <h2 style={{ fontFamily: 'var(--display)', fontSize: '1.2rem', color: 'var(--text)' }}>
                {section.title}
              </h2>
              <span className="badge badge-slate">
                {section.endpoints.length} endpoint{section.endpoints.length !== 1 ? 's' : ''}
              </span>
            </div>

            {section.endpoints.map((ep, i) => (
              <EndpointRow key={`${ep.tag}-${ep.path}`} {...ep} />
            ))}
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Footer links */}
      <FadeUp delay={.1}>
        <div style={{ marginTop: '2rem', display: 'flex', gap: '.75rem', flexWrap: 'wrap' }}>
          <a href="http://localhost:8000/docs" target="_blank" rel="noreferrer"
             className="btn btn-teal btn-sm">
            Swagger UI (local) ↗
          </a>
          <a href="https://github.com/MrHackeric/kobomaster" target="_blank" rel="noreferrer"
             className="btn btn-ghost btn-sm">
            GitHub ↗
          </a>
          <a href="https://kobomaster.onrender.com/docs" target="_blank" rel="noreferrer"
             className="btn btn-ghost btn-sm">
            Swagger UI (prod) ↗
          </a>
        </div>
      </FadeUp>
    </div>
  )
}