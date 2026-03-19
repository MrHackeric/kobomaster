// views/pages/DeskPage.tsx
import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { DeskController } from '../../controllers'
import { Ticket, KBArticle, DeskDashboard } from '../../types'
import { FadeUp, Stagger, StaggerItem, Toast, Spinner } from '../components/Shared'

const PRIORITY_BADGE: Record<string, string> = {
  Critical: 'badge-rose', High: 'badge-gold', Medium: 'badge-teal', Low: 'badge-slate',
}
const STATUS_BADGE: Record<string, string> = {
  Open: 'badge-rose', 'In Progress': 'badge-gold', Resolved: 'badge-green', Closed: 'badge-slate',
}

export const DeskPage: React.FC = () => {
  const [tab,      setTab]      = useState<'tickets' | 'new' | 'kb'>('tickets')
  const [tickets,  setTickets]  = useState<Ticket[]>([])
  const [articles, setArticles] = useState<KBArticle[]>([])
  const [dash,     setDash]     = useState<DeskDashboard | null>(null)
  const [loading,  setLoading]  = useState(false)
  const [kbQ,      setKbQ]      = useState('')
  const [form,     setForm]     = useState({
    title:'', description:'', category:'Form Design',
    priority:'Medium', reporter:'', contact:'',
  })
  const [toasts, setToasts] = useState<{ id:number; msg:string; type:'success'|'error'|'info'|'warn' }[]>([])

  const toast = (msg: string, type: 'success'|'error'|'info'|'warn' = 'info') => {
    const id = Date.now()
    setToasts(ts => [...ts, { id, msg, type }])
    setTimeout(() => setToasts(ts => ts.filter(t => t.id !== id)), 3500)
  }

  useEffect(() => {
    DeskController.dashboard().then(setDash)
    DeskController.tickets().then(setTickets)
    DeskController.kbArticles().then(setArticles)
  }, [])

  const submit = async () => {
    if (!form.title || !form.description) { toast('Title and description required.', 'warn'); return }
    setLoading(true)
    const r = await DeskController.createTicket(form as any)
    setLoading(false)
    if (r) {
      setTickets(ts => [r, ...ts])
      setForm({ title:'', description:'', category:'Form Design', priority:'Medium', reporter:'', contact:'' })
      toast('Ticket created!', 'success')
      setTab('tickets')
    } else {
      toast('Failed to create ticket.', 'error')
    }
  }

  const searchKB = async () => {
    const r = await DeskController.kbArticles(kbQ || undefined)
    setArticles(r)
  }

  const updateStatus = async (id: string, status: string) => {
    await DeskController.updateTicket(id, { status: status as any })
    setTickets(ts => ts.map(t => t.id === id ? { ...t, status: status as any } : t))
    toast(`Status updated to ${status}.`, 'success')
  }

  const TABS = [
    ['tickets', '🎫 Tickets'],
    ['new',     '＋ New Ticket'],
    ['kb',      '📚 Knowledge Base'],
  ] as const

  return (
    <div>
      <div className="toast-stack">
        <AnimatePresence>{toasts.map(t => <Toast key={t.id} message={t.msg} type={t.type}/>)}</AnimatePresence>
      </div>

      <FadeUp>
        <div className="page-header">
          <h1 className="page-title">🎫 KoboDesk</h1>
          <p className="page-sub">Support ticketing with auto-categorisation and knowledge base</p>
        </div>
      </FadeUp>

      {/* Dashboard KPIs */}
      {dash && (
        <FadeUp delay={.05}>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(110px,1fr))', gap:'.65rem', marginBottom:'1.5rem' }}>
            {[
              { l:'Total',    v: dash.total,       c:'var(--text)' },
              { l:'Open',     v: dash.open,        c:'var(--rose)' },
              { l:'Active',   v: dash.in_progress, c:'var(--gold)' },
              { l:'Resolved', v: dash.resolved,    c:'var(--green)' },
            ].map(k => (
              <div key={k.l} className="card" style={{ textAlign:'center', padding:'1rem' }}>
                <div style={{ fontSize:'1.7rem', fontWeight:900, color:k.c, fontFamily:'var(--display)' }}>{k.v}</div>
                <div style={{ fontSize:'.65rem', color:'var(--text3)', textTransform:'uppercase', letterSpacing:'.6px', marginTop:'.25rem' }}>{k.l}</div>
              </div>
            ))}
          </div>
        </FadeUp>
      )}

      {/* Tab bar */}
      <FadeUp delay={.08}>
        <div style={{ display:'flex', gap:'.3rem', marginBottom:'1.25rem', background:'var(--slate2)', padding:'.3rem', borderRadius:10, width:'fit-content', border:'1px solid var(--border)' }}>
          {TABS.map(([id, label]) => (
            <button key={id}
              style={{
                padding:'.38rem 1rem', borderRadius:8, border:'none',
                fontFamily:'var(--body)', fontSize:'.82rem',
                fontWeight: tab === id ? 600 : 400,
                background: tab === id ? 'var(--slate3)' : 'transparent',
                color:      tab === id ? 'var(--teal)'   : 'var(--text2)',
                cursor:'pointer', transition:'all .18s',
              }}
              onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>
      </FadeUp>

      {/* Tab content */}
      <AnimatePresence mode="wait">

        {/* Tickets */}
        {tab === 'tickets' && (
          <motion.div key="tickets"
            initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }}
            exit={{ opacity:0 }} transition={{ duration:.25 }}>
            {tickets.length === 0 ? (
              <div className="card" style={{ textAlign:'center', padding:'3rem', color:'var(--text2)' }}>
                <div style={{ fontSize:'2.5rem', marginBottom:'1rem' }}>🎫</div>
                <p>No tickets yet. Create the first one or run the database seeder.</p>
              </div>
            ) : (
              tickets.map((t, i) => (
                <motion.div key={t.id} className="ticket-row"
                  initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }}
                  transition={{ delay:i * .04 }}>
                  <div>
                    <div style={{ fontWeight:600, fontSize:'.9rem', marginBottom:'.35rem' }}>{t.title}</div>
                    <p style={{ fontSize:'.78rem', color:'var(--text2)', lineHeight:1.6, marginBottom:'.5rem' }}>
                      {t.description.slice(0, 140)}{t.description.length > 140 ? '…' : ''}
                    </p>
                    <div className="ticket-meta">
                      <span className={`badge ${PRIORITY_BADGE[t.priority] || 'badge-slate'}`}>{t.priority}</span>
                      <span className={`badge ${STATUS_BADGE[t.status]   || 'badge-slate'}`}>{t.status}</span>
                      <span className="badge badge-slate">{t.category}</span>
                      {t.reporter && (
                        <span style={{ fontSize:'.68rem', color:'var(--text3)' }}>by {t.reporter}</span>
                      )}
                    </div>
                  </div>
                  <div style={{ display:'flex', flexDirection:'column', gap:'.4rem', flexShrink:0 }}>
                    {t.status !== 'Resolved' && t.status !== 'Closed' && (
                      <button className="btn btn-ghost btn-sm"
                        onClick={() => updateStatus(t.id, 'Resolved')}>
                        Resolve
                      </button>
                    )}
                    {t.status === 'Open' && (
                      <button className="btn btn-ghost btn-sm"
                        onClick={() => updateStatus(t.id, 'In Progress')}>
                        Assign
                      </button>
                    )}
                  </div>
                </motion.div>
              ))
            )}
          </motion.div>
        )}

        {/* New ticket */}
        {tab === 'new' && (
          <motion.div key="new"
            initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }}
            exit={{ opacity:0 }} transition={{ duration:.25 }}>
            <div className="card" style={{ maxWidth:580 }}>
              <div className="card-head">
                <span className="card-icon">＋</span>
                <h3>New Ticket</h3>
              </div>

              <div className="form-group">
                <label className="form-label">Title *</label>
                <input className="input" placeholder="Brief description of the issue"
                  value={form.title} onChange={e => setForm(f => ({ ...f, title:e.target.value }))}/>
              </div>

              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea className="input" placeholder="Full details, steps to reproduce…"
                  value={form.description} onChange={e => setForm(f => ({ ...f, description:e.target.value }))}/>
              </div>

              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select className="input" value={form.category}
                    onChange={e => setForm(f => ({ ...f, category:e.target.value }))}>
                    {['Form Design','API / Integration','Data Quality','Offline / Sync','Access / Permissions','Other']
                      .map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="input" value={form.priority}
                    onChange={e => setForm(f => ({ ...f, priority:e.target.value }))}>
                    {['Low','Medium','High','Critical'].map(p => <option key={p}>{p}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Reporter</label>
                  <input className="input" placeholder="Your name"
                    value={form.reporter} onChange={e => setForm(f => ({ ...f, reporter:e.target.value }))}/>
                </div>
                <div className="form-group">
                  <label className="form-label">Contact</label>
                  <input className="input" placeholder="email@org.org"
                    value={form.contact} onChange={e => setForm(f => ({ ...f, contact:e.target.value }))}/>
                </div>
              </div>

              <motion.button className="btn btn-teal btn-full" whileTap={{ scale:.97 }}
                onClick={submit} disabled={loading}>
                {loading ? <><Spinner size={14}/> Submitting…</> : 'Submit Ticket'}
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* Knowledge Base */}
        {tab === 'kb' && (
          <motion.div key="kb"
            initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }}
            exit={{ opacity:0 }} transition={{ duration:.25 }}>
            <div style={{ display:'flex', gap:'.6rem', marginBottom:'1.25rem' }}>
              <input className="input" placeholder="Search knowledge base…"
                value={kbQ} style={{ maxWidth:400 }}
                onChange={e => setKbQ(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && searchKB()}/>
              <button className="btn btn-ghost" onClick={searchKB}>Search</button>
            </div>
            <Stagger style={{ display:'flex', flexDirection:'column', gap:'.75rem' }}>
              {articles.map(a => (
                <StaggerItem key={a.id}>
                  <div className="card" style={{ padding:'1.2rem' }}>
                    <div style={{ fontWeight:700, fontSize:'.92rem', marginBottom:'.3rem' }}>{a.title}</div>
                    <p style={{ fontSize:'.82rem', color:'var(--text2)', lineHeight:1.7, marginBottom:'.6rem' }}>
                      {a.content.slice(0, 200)}…
                    </p>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                      <div style={{ display:'flex', gap:'.35rem', flexWrap:'wrap' }}>
                        {a.tags?.split(',').slice(0, 4).map(tag => (
                          <span key={tag} className="badge badge-slate">{tag.trim()}</span>
                        ))}
                      </div>
                      <span style={{ fontSize:'.68rem', color:'var(--text3)' }}>{a.views} views</span>
                    </div>
                  </div>
                </StaggerItem>
              ))}
            </Stagger>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
