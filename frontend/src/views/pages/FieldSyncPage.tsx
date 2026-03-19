// views/pages/FieldSyncPage.tsx
import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FieldSyncController } from '../../controllers'
import { SyncSubmission } from '../../types'
import { FadeUp, Toast } from '../components/Shared'

export const FieldSyncPage: React.FC = () => {
  const [subs,   setSubs]   = useState<SyncSubmission[]>([])
  const [toasts, setToasts] = useState<{ id:number; msg:string; type:'success'|'error'|'info'|'warn' }[]>([])

  const toast = (msg: string, type: 'success'|'error'|'info'|'warn' = 'info') => {
    const id = Date.now()
    setToasts(ts => [...ts, { id, msg, type }])
    setTimeout(() => setToasts(ts => ts.filter(t => t.id !== id)), 3500)
  }

  useEffect(() => { FieldSyncController.list().then(setSubs) }, [])

  const statusColor = (s: string) =>
    s === 'synced' ? 'var(--green)' : s === 'pending' ? 'var(--gold)' : 'var(--rose)'

  return (
    <div>
      <div className="toast-stack">
        <AnimatePresence>{toasts.map(t => <Toast key={t.id} message={t.msg} type={t.type}/>)}</AnimatePresence>
      </div>

      <FadeUp>
        <div className="page-header">
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:'1rem' }}>
            <div>
              <h1 className="page-title">📡 FieldSync</h1>
              <p className="page-sub">Offline-first submission queue with UUID deduplication</p>
            </div>
            <span className="badge badge-teal">{subs.length} submission{subs.length !== 1 ? 's' : ''}</span>
          </div>
        </div>
      </FadeUp>

      {/* KPIs */}
      <FadeUp delay={.05}>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(120px,1fr))', gap:'.65rem', marginBottom:'1.5rem' }}>
          {[
            { l:'Total synced',  v: subs.length,                                    c:'var(--teal)' },
            { l:'Forms covered', v: new Set(subs.map(s => s.form_id)).size,         c:'var(--text)' },
            { l:'Devices',       v: new Set(subs.map(s => s.device_id)).size,       c:'var(--gold)' },
            { l:'Pending',       v: subs.filter(s => s.kobo_status==='pending').length, c:'var(--rose)' },
          ].map(kpi => (
            <div key={kpi.l} className="card" style={{ textAlign:'center', padding:'1rem' }}>
              <div style={{ fontSize:'1.7rem', fontWeight:900, color:kpi.c, fontFamily:'var(--display)' }}>{kpi.v}</div>
              <div style={{ fontSize:'.65rem', color:'var(--text3)', textTransform:'uppercase', letterSpacing:'.6px', marginTop:'.25rem' }}>{kpi.l}</div>
            </div>
          ))}
        </div>
      </FadeUp>

      {subs.length === 0 ? (
        <FadeUp delay={.1}>
          <div className="card" style={{ textAlign:'center', padding:'3rem', color:'var(--text2)' }}>
            <div style={{ fontSize:'2.5rem', marginBottom:'1rem' }}>📡</div>
            <h3 style={{ fontFamily:'var(--display)', fontSize:'1.2rem', marginBottom:'.5rem' }}>No submissions yet</h3>
            <p style={{ fontSize:'.875rem' }}>
              Submissions queued offline appear here after sync.<br/>
              Run <code style={{ background:'var(--slate3)', padding:'2px 6px', borderRadius:4, fontSize:'.78rem' }}>seed_database.py</code> to load test data.
            </p>
          </div>
        </FadeUp>
      ) : (
        <>
          <FadeUp delay={.08}>
            <div className="card" style={{ marginBottom:'1rem', padding:'.85rem 1.2rem' }}>
              <p style={{ fontSize:'.8rem', color:'var(--text2)' }}>
                <strong style={{ color:'var(--text)' }}>How FieldSync works:</strong>{' '}
                Field submissions queue in IndexedDB when offline. On reconnection, submissions sync here
                with UUID-based deduplication — the same UUID is never stored twice.
              </p>
            </div>
          </FadeUp>

          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Form</th>
                  <th>Device</th>
                  <th>Synced</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {subs.map((s, i) => (
                  <motion.tr key={s.id}
                    initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }}
                    transition={{ delay:i * .04, duration:.3 }}>
                    <td>
                      <span style={{ fontFamily:'monospace', fontSize:'.72rem', color:'var(--text3)' }}>
                        {s.id.slice(0, 8)}…
                      </span>
                    </td>
                    <td className="td-main">{s.form_id}</td>
                    <td style={{ color:'var(--text2)' }}>{s.device_id}</td>
                    <td style={{ color:'var(--text3)', fontSize:'.75rem' }}>{s.synced_at?.slice(0, 16)}</td>
                    <td>
                      <span style={{ fontSize:'.7rem', fontWeight:700, color:statusColor(s.kobo_status) }}>
                        {s.kobo_status.toUpperCase()}
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
