// views/pages/LandingPage.tsx
import React from 'react'
import { motion } from 'framer-motion'
import { FadeUp, Stagger, StaggerItem } from '../components/Shared'

interface Props { onLaunch: () => void }
const ease = [0.22, 1, 0.36, 1] as const

const TOOLS = [
  {
    num: '01', icon: '🔍', title: 'KoboAudit',
    desc: 'Connects to the KoboToolbox REST API and runs automated quality checks across all accessible forms — scoring each 0–100 for data integrity.',
    tags: ['Duplicate detection', 'Constraint validation', 'Stale form alerts', 'Quality score'],
  },
  {
    num: '02', icon: '📡', title: 'FieldSync',
    desc: 'Offline-first Progressive Web App that queues form submissions in IndexedDB when connectivity drops and syncs with UUID-based deduplication when back online.',
    tags: ['Offline-first', 'IndexedDB queue', 'UUID deduplication', 'Auto-sync'],
  },
  {
    num: '03', icon: '🎫', title: 'KoboDesk',
    desc: 'Support ticketing system with keyword-based auto-categorisation, triage dashboard, status management, and a searchable knowledge base.',
    tags: ['Auto-categorisation', 'Priority triage', 'Knowledge base', 'Status tracking'],
  },
]

const TERMINAL_LINES = [
  { prompt:'$', cmd:'kobomaster audit --all', out:'' },
  { prompt:'', cmd:'', out:'Connecting to KoboToolbox API…', cls:'t-out' },
  { prompt:'', cmd:'', out:'✓ Connected. 6 forms found.', cls:'t-ok' },
  { prompt:'', cmd:'', out:'', cls:'' },
  { prompt:'', cmd:'', out:'[88] Health Screening — Kenya         ✓ Good', cls:'t-ok' },
  { prompt:'', cmd:'', out:'[72] WASH Assessment Q4               ⚠ 2 issues', cls:'t-warn' },
  { prompt:'', cmd:'', out:'[31] Nutrition Survey (2023 — stale)  ✗ 4 issues', cls:'t-err' },
  { prompt:'', cmd:'', out:'', cls:'' },
  { prompt:'', cmd:'', out:'Audit complete. Report: audit_2024_11.html', cls:'t-ok' },
  { prompt:'$', cmd:'_', out:'' },
]

export const LandingPage: React.FC<Props> = ({ onLaunch }) => (
  <div>
    {/* ── HERO ──────────────────────────────────────────────────────────── */}
    <section className="hero">
      <div className="hero-bg">
        <div className="hero-grid" />
        <motion.div className="hero-orb hero-orb-1"
          animate={{ x:[0,-40,0], y:[0,30,0] }} transition={{ duration:14, repeat:Infinity, ease:'easeInOut' }}/>
        <motion.div className="hero-orb hero-orb-2"
          animate={{ x:[0,30,0], y:[0,-40,0] }} transition={{ duration:18, repeat:Infinity, ease:'easeInOut' }}/>
      </div>

      <div className="hero-inner">
        {/* Text */}
        <div className="hero-text">
          <FadeUp>
            <div className="hero-eyebrow badge badge-teal" style={{ marginBottom:'1.2rem' }}>
              <motion.span className="hero-eyebrow-dot" animate={{ opacity:[1,.3,1] }} transition={{ duration:2, repeat:Infinity }}/>
              Humanitarian Data Platform
            </div>
          </FadeUp>

          <FadeUp delay={.1}>
            <h1 className="hero-h1">
              One platform.<br/>
              Three tools for{' '}
              <span className="gradient-text serif">field data</span>.
            </h1>
          </FadeUp>

          <FadeUp delay={.2}>
            <p className="hero-sub">
              KoboMaster unifies KoboAudit, FieldSync, and KoboDesk — giving MSF and UN field teams automated form quality scanning, offline-first data sync, and structured application support in one place.
            </p>
          </FadeUp>

          <FadeUp delay={.3}>
            <div className="hero-actions">
              <motion.button className="btn btn-teal btn-lg" whileTap={{ scale:.97 }} onClick={onLaunch}>
                Launch Platform →
              </motion.button>
              <a href="https://github.com/MrHackeric/kobomaster" target="_blank" rel="noreferrer"
                 className="btn btn-ghost btn-lg">
                GitHub ↗
              </a>
            </div>
          </FadeUp>

          <FadeUp delay={.4}>
            <div className="hero-tags">
              {['Python FastAPI','React TypeScript','KoboToolbox API v2','SQLite','Framer Motion'].map(t=>(
                <span key={t} className="badge badge-slate">{t}</span>
              ))}
            </div>
          </FadeUp>
        </div>

        {/* Terminal */}
        <div className="hero-visual">
          <motion.div className="terminal"
            initial={{ opacity:0, x:40 }} animate={{ opacity:1, x:0 }}
            transition={{ duration:.65, delay:.45, ease }}>
            <div className="terminal-bar">
              <div className="t-dot" style={{ background:'#ef4444' }}/>
              <div className="t-dot" style={{ background:'#f59e0b' }}/>
              <div className="t-dot" style={{ background:'#22c55e' }}/>
              <span className="terminal-title">kobomaster — audit</span>
            </div>
            <div className="terminal-body">
              {TERMINAL_LINES.map((line, i) => (
                <motion.div key={i} className="t-line"
                  initial={{ opacity:0 }} animate={{ opacity:1 }}
                  transition={{ delay:.9 + i*.12, duration:.25 }}>
                  {line.prompt && <span className="t-prompt">{line.prompt}</span>}
                  {line.cmd && <span className={line.cmd === '_' ? '' : 't-cmd'}>{
                    line.cmd === '_'
                      ? <motion.span className="t-cursor" animate={{ opacity:[1,0,1] }} transition={{ duration:.9, repeat:Infinity }}/>
                      : line.cmd
                  }</span>}
                  {line.out && <span className={line.cls}>{line.out}</span>}
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>

    {/* ── STATS ─────────────────────────────────────────────────────────── */}
    <motion.div className="stats-strip"
      initial={{ opacity:0 }} whileInView={{ opacity:1 }}
      viewport={{ once:true }} transition={{ duration:.5 }}>
      {[['3','Integrated tools'],['0','Manual audit steps'],['100%','Offline capable'],['Any','KoboToolbox account']].map(([n,l])=>(
        <div key={l}><div className="stat-n serif">{n}</div><div className="stat-l">{l}</div></div>
      ))}
    </motion.div>

    {/* ── TOOLS ─────────────────────────────────────────────────────────── */}
    <section style={{ padding:'6rem clamp(1rem,4vw,2rem)' }}>
      <div className="wrap">
        <motion.div initial={{ opacity:0, y:18 }} whileInView={{ opacity:1, y:0 }}
          viewport={{ once:true }} transition={{ duration:.45 }} style={{ marginBottom:'2.5rem' }}>
          <p className="eyebrow" style={{ marginBottom:'.7rem' }}>Platform tools</p>
          <h2 style={{ fontFamily:'var(--display)', fontSize:'clamp(1.6rem,3.5vw,2.4rem)', letterSpacing:'-.3px' }}>
            Built for humanitarian field operations.
          </h2>
        </motion.div>
        <Stagger className="features-grid">
          {TOOLS.map(t=>(
            <StaggerItem key={t.title}>
              <motion.div className="feat-card" whileHover={{ y:-4, borderColor:'var(--border2)' }}>
                <div className="feat-num serif">{t.num}</div>
                <div className="feat-icon">{t.icon}</div>
                <h3 className="feat-title">{t.title}</h3>
                <p className="feat-desc">{t.desc}</p>
                <div style={{ display:'flex', flexWrap:'wrap', gap:'.35rem', marginTop:'.9rem' }}>
                  {t.tags.map(tag=>(
                    <span key={tag} className="badge badge-teal" style={{ fontSize:'.62rem' }}>{tag}</span>
                  ))}
                </div>
              </motion.div>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>

    {/* ── WHY ───────────────────────────────────────────────────────────── */}
    <section style={{ padding:'6rem clamp(1rem,4vw,2rem)', background:'var(--slate2)' }}>
      <div className="wrap">
        <motion.div initial={{ opacity:0, y:18 }} whileInView={{ opacity:1, y:0 }}
          viewport={{ once:true }} transition={{ duration:.45 }} style={{ marginBottom:'2.5rem' }}>
          <p className="eyebrow" style={{ marginBottom:'.7rem' }}>Why it exists</p>
          <h2 style={{ fontFamily:'var(--display)', fontSize:'clamp(1.4rem,3vw,2rem)', maxWidth:580 }}>
            KoboToolbox is powerful. Managing it across field programmes is not.
          </h2>
        </motion.div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(100%,240px),1fr))', gap:'1.1rem' }}>
          {[
            { icon:'⚠', title:'Silent form degradation',  desc:'Duplicate fields, missing constraints, and stale versions accumulate invisibly. KoboAudit detects all of them automatically.' },
            { icon:'📶', title:'Connectivity in the field', desc:'Submissions lost when internet drops. FieldSync queues everything locally and syncs with deduplication when connectivity returns.' },
            { icon:'🔁', title:'Unstructured support',     desc:'Field officer questions go to email, WhatsApp, phone. KoboDesk centralises them with auto-categorisation and a knowledge base.' },
            { icon:'🎯', title:'MSF-specific context',     desc:'Built after studying documented MSF operational gaps. Every feature addresses a real, known problem in humanitarian field data management.' },
          ].map((c, i) => (
            <motion.div key={c.title}
              initial={{ opacity:0, y:20 }} whileInView={{ opacity:1, y:0 }}
              viewport={{ once:true }} transition={{ duration:.4, delay:i*.08 }}
              style={{ background:'var(--slate3)', border:'1px solid var(--border)', borderRadius:'var(--r-lg)', padding:'1.3rem' }}>
              <div style={{ fontSize:'1.5rem', marginBottom:'.6rem' }}>{c.icon}</div>
              <h4 style={{ fontSize:'.95rem', fontWeight:700, marginBottom:'.4rem' }}>{c.title}</h4>
              <p style={{ fontSize:'.83rem', color:'var(--text2)', lineHeight:1.75 }}>{c.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>

    {/* ── CTA ───────────────────────────────────────────────────────────── */}
    <section className="cta-section">
      <motion.div className="cta-glow" animate={{ scale:[1,1.08,1] }} transition={{ duration:6, repeat:Infinity, ease:'easeInOut' }}/>
      <div className="wrap" style={{ position:'relative', zIndex:1 }}>
        <motion.div initial={{ opacity:0, y:22 }} whileInView={{ opacity:1, y:0 }}
          viewport={{ once:true }} transition={{ duration:.5 }}>
          <h2 style={{ fontFamily:'var(--display)', fontSize:'clamp(1.8rem,4vw,2.8rem)', marginBottom:'.8rem' }}>
            Ready to clean up your KoboToolbox?
          </h2>
          <p style={{ color:'var(--text2)', marginBottom:'2rem', fontSize:'.95rem' }}>
            Connect with your API token and start auditing in under 60 seconds.
          </p>
          <motion.button className="btn btn-teal btn-lg" whileTap={{ scale:.97 }} onClick={onLaunch}>
            Launch KoboMaster →
          </motion.button>
        </motion.div>
      </div>
    </section>

    {/* ── FOOTER ────────────────────────────────────────────────────────── */}
    <footer className="l-footer">
      <span style={{ fontFamily:'var(--display)', fontSize:'1rem' }}>
        Kobo<span style={{ color:'var(--teal)' }}>Master</span>
      </span>
      <div className="l-footer-links">
        {[['GitHub','https://github.com/MrHackeric/kobomaster'],
          ['Live','https://kobomaster.onrender.com'],
          ['LinkedIn','https://linkedin.com/in/karimi-muriithi-eric']].map(([l,h])=>(
          <a key={l} href={h} target="_blank" rel="noreferrer">{l}</a>
        ))}
      </div>
      <span style={{ fontSize:'.72rem', color:'var(--text3)' }}>© 2025 Karimi Muriithi Eric</span>
    </footer>
  </div>
)
