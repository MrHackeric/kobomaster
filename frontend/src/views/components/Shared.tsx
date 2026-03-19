// views/components/Shared.tsx
import React, { useState, useEffect, ReactNode } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Tool } from '../../types'

const ease = [0.22, 1, 0.36, 1] as const

/* ── Page transition ──────────────────────────────────────────────────── */
export const PageTransition: React.FC<{ children: ReactNode; k: string }> = ({ children, k }) => (
  <AnimatePresence mode="wait">
    <motion.div key={k}
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: .28, ease }}>
      {children}
    </motion.div>
  </AnimatePresence>
)

/* ── Fade-up wrapper ──────────────────────────────────────────────────── */
export const FadeUp: React.FC<{ children: ReactNode; delay?: number; className?: string; style?: React.CSSProperties }> = ({
  children, delay = 0, className, style,
}) => (
  <motion.div className={className} style={style}
    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
    transition={{ duration: .45, ease, delay }}>
    {children}
  </motion.div>
)

/* ── Stagger ──────────────────────────────────────────────────────────── */
export const Stagger: React.FC<{ children: ReactNode; className?: string; style?: React.CSSProperties }> = ({
  children, className, style,
}) => (
  <motion.div className={className} style={style}
    initial="h" animate="v"
    variants={{ v: { transition: { staggerChildren: .09 } } }}>
    {children}
  </motion.div>
)

export const StaggerItem: React.FC<{ children: ReactNode; className?: string; style?: React.CSSProperties }> = ({
  children, className, style,
}) => (
  <motion.div className={className} style={style}
    variants={{
      h: { opacity: 0, y: 18 },
      v: { opacity: 1, y: 0, transition: { duration: .42, ease } },
    }}>
    {children}
  </motion.div>
)

/* ── Spinner ──────────────────────────────────────────────────────────── */
export const Spinner: React.FC<{ size?: number; color?: string }> = ({ size = 16, color = 'var(--teal)' }) => (
  <motion.div animate={{ rotate: 360 }} transition={{ duration: .7, repeat: Infinity, ease: 'linear' }}
    style={{ width: size, height: size, borderRadius: '50%', flexShrink: 0,
             border: '2px solid rgba(13,173,168,.2)', borderTopColor: color }} />
)

/* ── Toast ────────────────────────────────────────────────────────────── */
type ToastType = 'success' | 'error' | 'info' | 'warn'
const TOAST_COLORS: Record<ToastType, { bg: string; border: string; icon: string }> = {
  success: { bg: 'rgba(16,185,129,.1)',  border: 'rgba(16,185,129,.25)', icon: '✓' },
  error:   { bg: 'rgba(244,63,94,.1)',   border: 'rgba(244,63,94,.25)',  icon: '!' },
  warn:    { bg: 'rgba(230,168,23,.1)',  border: 'rgba(230,168,23,.25)', icon: '⚠' },
  info:    { bg: 'rgba(13,173,168,.1)',  border: 'rgba(13,173,168,.22)', icon: 'i' },
}
export const Toast: React.FC<{ message: string; type?: ToastType }> = ({ message, type = 'info' }) => {
  const c = TOAST_COLORS[type]
  return (
    <motion.div initial={{ opacity:0, y:12, scale:.94 }} animate={{ opacity:1, y:0, scale:1 }}
      exit={{ opacity:0, scale:.92 }}
      style={{ background:c.bg, border:`1px solid ${c.border}`, borderRadius:10,
               padding:'.65rem 1rem', fontSize:'.82rem', color:'var(--text)',
               display:'flex', alignItems:'center', gap:'.5rem', backdropFilter:'blur(8px)' }}>
      <span style={{ fontWeight:700, opacity:.8 }}>{c.icon}</span>
      {message}
    </motion.div>
  )
}

/* ── Top navbar ───────────────────────────────────────────────────────── */
interface NavProps {
  page: 'landing' | 'app'
  onNav: (p: 'landing' | 'app') => void
  connected?: boolean
  username?: string
  onMenuClick?: () => void
}
export const Navbar: React.FC<NavProps> = ({ page, onNav, connected, username, onMenuClick }) => {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 16)
    window.addEventListener('scroll', h, { passive: true })
    return () => window.removeEventListener('scroll', h)
  }, [])

  return (
    <motion.header className="topnav"
      initial={{ y: -60, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
      transition={{ duration: .45, ease }}
      style={{ boxShadow: scrolled ? '0 1px 0 var(--border)' : 'none' }}>

      <div style={{ display:'flex', alignItems:'center', gap:'.75rem' }}>
        {page === 'app' && (
          <button className="mobile-menu-btn" onClick={onMenuClick} aria-label="Menu">
            ☰ Menu
          </button>
        )}
        <button className="topnav-brand" onClick={() => onNav('landing')}>
          <div className="topnav-mark">
            <svg viewBox="0 0 24 24" fill="none" width="15" height="15">
              <path d="M12 3L3 8v8l9 5 9-5V8z" stroke="#0B1420" strokeWidth="1.5" strokeLinejoin="round"/>
              <path d="M12 3v13M3 8l9 5 9-5" stroke="#0B1420" strokeWidth="1.5" strokeLinejoin="round"/>
            </svg>
          </div>
          <span className="topnav-name">Kobo<span>Master</span></span>
        </button>
      </div>

      <div className="topnav-right">
        {connected && username && (
          <span className="badge badge-teal">● {username}</span>
        )}
        {page === 'landing' ? (
          <motion.button className="btn btn-teal btn-sm" whileTap={{ scale: .97 }}
            onClick={() => onNav('app')}>
            Launch App →
          </motion.button>
        ) : (
          <button className="btn btn-ghost btn-sm" onClick={() => onNav('landing')}>← Home</button>
        )}
        <a href="https://github.com/MrHackeric/kobomaster" target="_blank" rel="noreferrer"
           className="btn btn-ghost btn-sm" style={{ display:'flex' }}>
          GitHub ↗
        </a>
      </div>
    </motion.header>
  )
}

/* ── Sidebar nav ──────────────────────────────────────────────────────── */
const NAV_ITEMS = [
  { id:'audit',     icon:'🔍', label:'KoboAudit',   desc:'Form quality scanner' },
  { id:'fieldsync', icon:'📡', label:'FieldSync',    desc:'Offline-first sync' },
  { id:'desk',      icon:'🎫', label:'KoboDesk',     desc:'Support ticketing' },
  { id:'docs',      icon:'📖', label:'Docs',         desc:'API & guides' },
] as const

interface SidebarProps {
  tool: Tool
  setTool: (t: Tool) => void
  connected: boolean
  username: string
  onDisconnect: () => void
  onClose?: () => void
}

export const SidebarContent: React.FC<SidebarProps> = ({ tool, setTool, connected, username, onDisconnect, onClose }) => (
  <>
    <div className="sidebar-logo">
      <div className="sidebar-logo-mark">
        <svg viewBox="0 0 24 24" fill="none" width="18" height="18">
          <path d="M12 3L3 8v8l9 5 9-5V8z" stroke="#0B1420" strokeWidth="1.5" strokeLinejoin="round"/>
          <path d="M12 3v13M3 8l9 5 9-5" stroke="#0B1420" strokeWidth="1.5" strokeLinejoin="round"/>
        </svg>
      </div>
      <div className="sidebar-logo-name">Kobo<span>Master</span></div>
      <div style={{ fontSize:'.68rem', color:'var(--text3)', marginTop:'.15rem' }}>Humanitarian Data Platform</div>
    </div>

    {connected && (
      <div style={{ margin:'0 .8rem .4rem', padding:'.6rem .8rem', background:'var(--teal-dim)', borderRadius:8, border:'1px solid var(--teal-glow)' }}>
        <div style={{ fontSize:'.68rem', color:'var(--teal)', fontWeight:700, marginBottom:'.15rem' }}>● Connected</div>
        <div style={{ fontSize:'.75rem', color:'var(--text2)' }}>{username}</div>
        <button className="btn btn-ghost btn-sm btn-full" style={{ marginTop:'.5rem' }} onClick={onDisconnect}>
          Disconnect
        </button>
      </div>
    )}

    <div className="sidebar-section">
      <div className="sidebar-section-label">Tools</div>
      {NAV_ITEMS.map(item => (
        <motion.div key={item.id} className={`nav-item${tool === item.id ? ' active' : ''}`}
          onClick={() => { setTool(item.id as Tool); onClose?.() }}
          whileTap={{ scale: .97 }}>
          <span className="nav-item-icon">{item.icon}</span>
          <div>
            <div>{item.label}</div>
            <div style={{ fontSize:'.65rem', opacity:.6, fontWeight:400 }}>{item.desc}</div>
          </div>
          {tool === item.id && (
            <motion.div layoutId="nav-indicator"
              style={{ marginLeft:'auto', width:3, height:16, borderRadius:2, background:'var(--teal)' }}/>
          )}
        </motion.div>
      ))}
    </div>

    <div className="sidebar-footer">
      <div style={{ fontSize:'.68rem', color:'var(--text3)' }}>
        KoboMaster v2.0 · <a href="https://github.com/MrHackeric/kobomaster" target="_blank" rel="noreferrer" style={{ color:'var(--teal)' }}>GitHub ↗</a>
      </div>
    </div>
  </>
)
