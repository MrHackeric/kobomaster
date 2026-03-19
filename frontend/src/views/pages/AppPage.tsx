// views/pages/AppPage.tsx — App shell: connect panel + sidebar + tool pages
import React, { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useApp } from '../../context/AppContext'
import { AppModel } from '../../models/AppModel'
import { KoboController } from '../../controllers'
import { SidebarContent, PageTransition, FadeUp, Toast, Spinner } from '../components/Shared'
import { AuditPage }     from './AuditPage'
import { FieldSyncPage } from './FieldSyncPage'
import { DeskPage }      from './DeskPage'
import { DocsPage }      from './DocsPage'

const ease = [0.22, 1, 0.36, 1] as const

/* ── Connect panel ──────────────────────────────────────────────────────── */
const ConnectPanel: React.FC = () => {
  const { connect, setConnect, setTool } = useApp()
  const [showTok, setShowTok] = useState(false)
  const [loading, setLoading] = useState(false)
  const [toasts,  setToasts]  = useState<{ id:number; msg:string; type:'success'|'error'|'info'|'warn' }[]>([])

  const toast = (msg: string, type: 'success'|'error'|'info'|'warn' = 'info') => {
    const id = Date.now()
    setToasts(ts => [...ts, { id, msg, type }])
    setTimeout(() => setToasts(ts => ts.filter(t => t.id !== id)), 3500)
  }

  const handleConnect = async () => {
    if (!connect.token.trim()) { toast('Enter your API token.', 'warn'); return }
    setLoading(true)
    const r = await KoboController.connect(connect.token)
    setLoading(false)
    if (r.ok) {
      const forms = r.forms ?? []
      setConnect(s => AppModel.setConnected(s, r.username || 'Connected', forms, r.demo ?? false))
      sessionStorage.setItem('km_token', connect.token)
      toast(`Connected! ${forms.length} form${forms.length !== 1 ? 's' : ''} found.`, 'success')
      setTool('audit')
    } else {
      setConnect(s => AppModel.setError(s, r.error))
      toast(r.error || 'Connection failed.', 'error')
    }
  }

  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'center',
                  justifyContent:'center', minHeight:'60vh', padding:'2rem' }}>
      <div className="toast-stack">
        <AnimatePresence>{toasts.map(t => <Toast key={t.id} message={t.msg} type={t.type}/>)}</AnimatePresence>
      </div>

      <FadeUp style={{ width:'100%', maxWidth:440 }}>
        <div style={{ textAlign:'center', marginBottom:'2rem' }}>
          <div style={{ fontSize:'2.5rem', marginBottom:'.75rem' }}>🔗</div>
          <h1 style={{ fontFamily:'var(--display)', fontSize:'clamp(1.6rem,3.5vw,2.2rem)', marginBottom:'.5rem' }}>
            Connect to KoboToolbox
          </h1>
          <p style={{ color:'var(--text2)', fontSize:'.9rem' }}>
            Enter your API token to start auditing and managing your forms.
          </p>
        </div>

        <div className="card" style={{ padding:'1.75rem' }}>
          <div className="form-group">
            <label className="form-label">
              API Token
              <span style={{ color:'var(--text3)', fontWeight:400, marginLeft:'.4rem' }}>
                Account Settings → Security
              </span>
            </label>
            <div style={{ position:'relative' }}>
              <input
                className="input"
                type={showTok ? 'text' : 'password'}
                placeholder="Paste your KoboToolbox API token…"
                value={connect.token}
                onChange={e => setConnect(s => AppModel.setToken(s, e.target.value))}
                onKeyDown={e => e.key === 'Enter' && handleConnect()}
                style={{ paddingRight:'3.5rem' }}
              />
              <button onClick={() => setShowTok(v => !v)} style={{
                position:'absolute', right:'.65rem', top:'50%', transform:'translateY(-50%)',
                background:'none', border:'none', color:'var(--text3)', fontSize:'.68rem', cursor:'pointer',
              }}>
                {showTok ? 'Hide' : 'Show'}
              </button>
            </div>
            <p className="form-hint">Supports kf.kobotoolbox.org and kobo.humanitarianresponse.info</p>
          </div>

          <AnimatePresence>
            {connect.error && (
              <motion.div initial={{ opacity:0, y:-6 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}
                style={{ background:'var(--rose-dim)', border:'1px solid rgba(244,63,94,.22)',
                         borderRadius:8, padding:'.65rem .9rem', fontSize:'.8rem',
                         color:'#fca5a5', marginBottom:'1rem' }}>
                ⚠ {connect.error}
              </motion.div>
            )}
          </AnimatePresence>

          <motion.button className="btn btn-teal btn-full" whileTap={{ scale:.97 }}
            onClick={handleConnect} disabled={loading}>
            {loading ? <><Spinner size={15}/> Connecting…</> : 'Connect →'}
          </motion.button>

          <div style={{ marginTop:'1.5rem', padding:'1rem', background:'var(--slate3)', borderRadius:8 }}>
            <p style={{ fontSize:'.72rem', fontWeight:700, color:'var(--text2)', marginBottom:'.5rem' }}>
              How to get your token
            </p>
            <ol style={{ paddingLeft:'1.1rem', display:'flex', flexDirection:'column', gap:'.35rem' }}>
              {[
                <>Go to <a href="https://kf.kobotoolbox.org" target="_blank" rel="noreferrer"
                   style={{ color:'var(--teal)', textDecoration:'underline' }}>kf.kobotoolbox.org</a> and sign in</>,
                <>Click your username → <strong>Account Settings</strong></>,
                <>Scroll to <strong>Security</strong> → copy the API token</>,
              ].map((step, i) => (
                <li key={i} style={{ fontSize:'.78rem', color:'var(--text2)' }}>{step}</li>
              ))}
            </ol>
          </div>
        </div>
      </FadeUp>
    </div>
  )
}

/* ── App Page ────────────────────────────────────────────────────────────── */
interface Props {
  drawerOpen:    boolean
  setDrawerOpen: (v: boolean | ((prev: boolean) => boolean)) => void
}

export const AppPage: React.FC<Props> = ({ drawerOpen, setDrawerOpen }) => {
  const { connect, tool, setTool, setConnect } = useApp()

  const handleDisconnect = useCallback(() => {
    setConnect(s => AppModel.disconnect(s))
    sessionStorage.removeItem('km_token')
    setTool('audit')
  }, [setConnect, setTool])

  const sidebarProps = {
    tool, setTool,
    connected:   connect.connected,
    username:    connect.username,
    onDisconnect: handleDisconnect,
  }

  const renderTool = () => {
    if (!connect.connected) return <ConnectPanel />
    switch (tool) {
      case 'audit':     return <AuditPage />
      case 'fieldsync': return <FieldSyncPage />
      case 'desk':      return <DeskPage />
      case 'docs':      return <DocsPage />
      default:          return <AuditPage />
    }
  }

  return (
    <div style={{ paddingTop:'var(--nav-h)' }}>

      {/* Mobile drawer overlay */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            style={{ display:'block', position:'fixed', inset:0,
                     background:'rgba(0,0,0,.65)', backdropFilter:'blur(4px)', zIndex:60 }}
            initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            onClick={() => setDrawerOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Mobile drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.aside
            style={{ display:'block', position:'fixed', left:0, top:0, bottom:0,
                     width:'min(260px, 85vw)', zIndex:70, background:'var(--slate2)',
                     borderRight:'1px solid var(--border2)', overflowY:'auto' }}
            initial={{ x:'-100%' }} animate={{ x:0 }} exit={{ x:'-100%' }}
            transition={{ duration:.28, ease }}>
            <div style={{ display:'flex', justifyContent:'flex-end', padding:'.75rem' }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setDrawerOpen(false)}>
                ✕ Close
              </button>
            </div>
            <SidebarContent {...sidebarProps} onClose={() => setDrawerOpen(false)} />
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Shell */}
      <div className="app-shell">
        {/* Desktop sidebar */}
        <aside className="sidebar">
          <SidebarContent {...sidebarProps} />
        </aside>

        {/* Main content */}
        <main className="app-content">
          <PageTransition k={connect.connected ? tool : 'connect'}>
            {renderTool()}
          </PageTransition>
        </main>
      </div>
    </div>
  )
}