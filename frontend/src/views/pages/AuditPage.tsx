// views/pages/AuditPage.tsx
import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useApp } from '../../context/AppContext'
import { AuditController } from '../../controllers'
import { FadeUp, Stagger, StaggerItem, Spinner, Toast } from '../components/Shared'

// ── Backend response shape (matches backend to_dict() exactly) ─────────────
interface BackendIssue {
  code:    string
  message: string
  detail:  string
  fields:  string[]
}

interface BackendAuditResult {
  asset_uid:        string
  form_name:        string
  score:            number
  severity:         string   // "good" | "warning" | "critical"
  issues:           BackendIssue[]
  warnings:         BackendIssue[]
  passed:           string[]
  field_count:      number
  submission_count: number
  ran_at?:          string   // present in history records from DB
}

// ── Helpers ────────────────────────────────────────────────────────────────
const gradeClass = (score: number) => {
  if (score >= 85) return 'score-a'
  if (score >= 70) return 'score-b'
  if (score >= 50) return 'score-c'
  return 'score-d'
}

const gradeLabel = (score: number) => {
  if (score >= 85) return 'A'
  if (score >= 70) return 'B'
  if (score >= 50) return 'C'
  return 'D'
}

const scoreBarColor = (score: number) => {
  if (score >= 85) return 'var(--green)'
  if (score >= 70) return 'var(--teal)'
  if (score >= 50) return 'var(--gold)'
  return 'var(--rose)'
}

// Safe normaliser — turns any API response into a BackendAuditResult
const normalise = (raw: any): BackendAuditResult => ({
  asset_uid:        raw?.asset_uid        ?? raw?.uid ?? '',
  form_name:        raw?.form_name        ?? raw?.name ?? 'Unknown',
  score:            raw?.score            ?? 0,
  severity:         raw?.severity         ?? 'critical',
  issues:           Array.isArray(raw?.issues)   ? raw.issues   : [],
  warnings:         Array.isArray(raw?.warnings) ? raw.warnings : [],
  passed:           Array.isArray(raw?.passed)   ? raw.passed   : [],
  field_count:      raw?.field_count      ?? raw?.row_count ?? 0,
  submission_count: raw?.submission_count ?? raw?.submissions ?? 0,
  ran_at:           raw?.ran_at           ?? raw?.checked_at ?? '',
})

export const AuditPage: React.FC = () => {
  const { connect } = useApp()
  const [results,  setResults]  = useState<BackendAuditResult[]>([])
  const [history,  setHistory]  = useState<BackendAuditResult[]>([])
  const [loading,  setLoading]  = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [toasts,   setToasts]   = useState<
    { id: number; msg: string; type: 'success'|'error'|'info'|'warn' }[]
  >([])

  const toast = (msg: string, type: 'success'|'error'|'info'|'warn' = 'info') => {
    const id = Date.now()
    setToasts(ts => [...ts, { id, msg, type }])
    setTimeout(() => setToasts(ts => ts.filter(t => t.id !== id)), 3500)
  }

  useEffect(() => {
    AuditController.history().then(raw => {
      const runs = Array.isArray(raw) ? raw.map(normalise) : []
      setHistory(runs)
    })
  }, [])

  const runAll = async () => {
    if (!connect.token) return
    setLoading(true)
    try {
      const raw = await AuditController.auditAll(connect.token)
      const r   = (Array.isArray(raw) ? raw : []).map(normalise)
      setResults(r)
      if (r.length) toast(`Audited ${r.length} form${r.length !== 1 ? 's' : ''}.`, 'success')
      else          toast('No forms found or audit failed.', 'warn')
    } catch {
      toast('Audit failed — check backend connection.', 'error')
    }
    setLoading(false)
  }

  const runOne = async (uid: string) => {
    if (!connect.token) return
    setLoading(true)
    try {
      const raw = await AuditController.auditOne(uid, connect.token)
      if (raw) {
        const r = normalise(raw)
        setResults(prev => {
          const idx = prev.findIndex(x => x.asset_uid === uid)
          if (idx >= 0) { const n = [...prev]; n[idx] = r; return n }
          return [...prev, r]
        })
        toast(`Audited: ${r.form_name} — Score ${r.score}/100`,
              r.score >= 70 ? 'success' : 'warn')
      }
    } catch {
      toast('Single audit failed.', 'error')
    }
    setLoading(false)
  }

  const forms   = connect.forms ?? []
  const display = results.length > 0 ? results : history

  return (
    <div>
      {/* Toasts */}
      <div className="toast-stack">
        <AnimatePresence>
          {toasts.map(t => <Toast key={t.id} message={t.msg} type={t.type}/>)}
        </AnimatePresence>
      </div>

      {/* Header */}
      <FadeUp>
        <div className="page-header">
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:'1rem' }}>
            <div>
              <h1 className="page-title">🔍 KoboAudit</h1>
              <p className="page-sub">Automated quality scan across all your KoboToolbox forms</p>
            </div>
            <div style={{ display:'flex', gap:'.6rem', alignItems:'center' }}>
              {forms.length > 0 && (
                <span className="badge badge-teal">
                  {forms.length} form{forms.length !== 1 ? 's' : ''}
                </span>
              )}
              <motion.button className="btn btn-teal" whileTap={{ scale: .97 }}
                onClick={runAll} disabled={loading}>
                {loading
                  ? <><Spinner size={14}/> Scanning…</>
                  : '▶ Audit All Forms'}
              </motion.button>
            </div>
          </div>
        </div>
      </FadeUp>

      {/* Summary KPIs */}
      {display.length > 0 && (
        <FadeUp delay={.05}>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(120px,1fr))', gap:'.65rem', marginBottom:'1.5rem' }}>
            {[
              { label:'Forms audited',  value: display.length,                                                                   color:'var(--text)' },
              { label:'Avg score',      value: `${Math.round(display.reduce((a,r) => a + r.score, 0) / display.length)}/100`,    color:'var(--teal)' },
              { label:'Issues found',   value: display.reduce((a,r) => a + r.issues.length + r.warnings.length, 0),              color:'var(--gold)' },
              { label:'Need attention', value: display.filter(r => r.score < 70).length,                                         color:'var(--rose)' },
            ].map(kpi => (
              <div key={kpi.label} className="card" style={{ textAlign:'center', padding:'1rem' }}>
                <div style={{ fontSize:'1.7rem', fontWeight:900, color:kpi.color, fontFamily:'var(--display)' }}>
                  {kpi.value}
                </div>
                <div style={{ fontSize:'.65rem', color:'var(--text3)', textTransform:'uppercase', letterSpacing:'.6px', marginTop:'.25rem' }}>
                  {kpi.label}
                </div>
              </div>
            ))}
          </div>
        </FadeUp>
      )}

      {/* Results grid */}
      {display.length === 0 ? (
        <FadeUp delay={.1}>
          <div className="card" style={{ textAlign:'center', padding:'3rem', color:'var(--text2)' }}>
            <div style={{ fontSize:'2.5rem', marginBottom:'1rem' }}>🔍</div>
            <h3 style={{ fontFamily:'var(--display)', fontSize:'1.2rem', marginBottom:'.5rem' }}>
              No audit results yet
            </h3>
            <p style={{ fontSize:'.875rem' }}>
              Click <strong>Audit All Forms</strong> to scan your connected KoboToolbox forms.
            </p>
          </div>
        </FadeUp>
      ) : (
        <Stagger className="audit-cards">
          {display.map(result => {
            // Combine issues (critical) and warnings into one flat list with severity label
            const allIssues = [
              ...result.issues.map(i => ({ ...i, sev: 'critical' as const })),
              ...result.warnings.map(i => ({ ...i, sev: 'warning' as const })),
            ]
            const isExpanded = expanded === result.asset_uid

            return (
              <StaggerItem key={result.asset_uid}>
                <div className="audit-card">

                  {/* Card header */}
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'.85rem' }}>
                    <div style={{ minWidth:0, flex:1, paddingRight:'.75rem' }}>
                      <div style={{ fontWeight:700, fontSize:'.92rem', marginBottom:'.2rem', wordBreak:'break-word' }}>
                        {result.form_name}
                      </div>
                      <div style={{ fontSize:'.72rem', color:'var(--text3)' }}>
                        {result.submission_count} submission{result.submission_count !== 1 ? 's' : ''}
                        {result.ran_at ? ` · ${result.ran_at.slice(0, 10)}` : ''}
                        {result.field_count > 0 ? ` · ${result.field_count} fields` : ''}
                      </div>
                    </div>

                    {/* Score badge */}
                    <div style={{ textAlign:'center', flexShrink:0 }}>
                      <motion.div
                        className={`score-badge ${gradeClass(result.score)}`}
                        initial={{ scale: 0 }} animate={{ scale: 1 }}
                        transition={{ type:'spring', stiffness:260, damping:20 }}>
                        {gradeLabel(result.score)}
                      </motion.div>
                      <div style={{ fontSize:'.65rem', color:'var(--text3)', marginTop:'.2rem' }}>
                        {result.score}/100
                      </div>
                    </div>
                  </div>

                  {/* Score bar */}
                  <div className="prog-track" style={{ marginBottom:'.85rem' }}>
                    <motion.div className="prog-fill"
                      style={{ background: scoreBarColor(result.score) }}
                      initial={{ width: 0 }}
                      animate={{ width: `${result.score}%` }}
                      transition={{ duration: .8, ease: [.22, 1, .36, 1] }}/>
                  </div>

                  {/* Issues list */}
                  {allIssues.length > 0 ? (
                    <div>
                      {allIssues.slice(0, isExpanded ? undefined : 2).map((issue, i) => (
                        <div key={i}
                          className={`issue-row issue-${issue.sev}`}
                          style={{ marginBottom:'.35rem' }}>
                          <span style={{
                            fontWeight: 700, fontSize: '.65rem', flexShrink: 0,
                            color: issue.sev === 'critical' ? 'var(--rose)' : 'var(--gold)',
                            minWidth: 52,
                          }}>
                            {issue.sev === 'critical' ? '✗ CRITICAL' : '⚠ WARNING'}
                          </span>
                          <span style={{ fontSize:'.78rem', color:'var(--text2)' }}>
                            {issue.message ?? issue.code ?? 'Unknown issue'}
                          </span>
                        </div>
                      ))}

                      {allIssues.length > 2 && (
                        <button
                          onClick={() => setExpanded(isExpanded ? null : result.asset_uid)}
                          style={{ background:'none', border:'none', color:'var(--teal)',
                                   fontSize:'.75rem', cursor:'pointer', marginTop:'.25rem', padding:0 }}>
                          {isExpanded
                            ? '▲ Show less'
                            : `▼ +${allIssues.length - 2} more issue${allIssues.length - 2 !== 1 ? 's' : ''}`}
                        </button>
                      )}

                      {/* Passed checks (when expanded) */}
                      {isExpanded && result.passed.length > 0 && (
                        <div style={{ marginTop:'.75rem', paddingTop:'.75rem', borderTop:'1px solid var(--border)' }}>
                          {result.passed.map((p, i) => (
                            <div key={i} style={{ fontSize:'.75rem', color:'var(--green)',
                                                  display:'flex', alignItems:'center', gap:'.4rem', marginBottom:'.2rem' }}>
                              ✓ {p}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ fontSize:'.78rem', color:'var(--green)',
                                  display:'flex', alignItems:'center', gap:'.4rem' }}>
                      ✓ No issues detected
                      {result.passed.length > 0 && ` · ${result.passed.length} checks passed`}
                    </div>
                  )}

                  {/* Actions */}
                  <div style={{ display:'flex', justifyContent:'flex-end', marginTop:'.85rem', gap:'.5rem' }}>
                    {allIssues.length > 0 && (
                      <button
                        onClick={() => setExpanded(isExpanded ? null : result.asset_uid)}
                        className="btn btn-ghost btn-sm">
                        {isExpanded ? 'Collapse' : 'Details'}
                      </button>
                    )}
                    <button className="btn btn-ghost btn-sm"
                      onClick={() => runOne(result.asset_uid)}>
                      Re-scan
                    </button>
                  </div>
                </div>
              </StaggerItem>
            )
          })}
        </Stagger>
      )}
    </div>
  )
}