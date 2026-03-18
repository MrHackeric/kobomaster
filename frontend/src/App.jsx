import React, { useState } from "react";
import { useKobo } from "./context/KoboContext";
import { KoboController } from "./controllers/KoboController";
import KoboAudit from "./pages/KoboAudit";
import FieldSync  from "./pages/FieldSync";
import KoboDesk   from "./pages/KoboDesk";
import Docs       from "./pages/Docs";

const TOOLS = [
  { id:"audit",     label:"KoboAudit",  icon:"🔍", tagline:"Form quality scanner",   color:"#4f8ef7" },
  { id:"fieldsync", label:"FieldSync",   icon:"📶", tagline:"Offline-first sync",      color:"#f59e0b" },
  { id:"desk",      label:"KoboDesk",   icon:"🎫", tagline:"Support & knowledge base", color:"#a78bfa" },
  { id:"docs",      label:"Docs & API", icon:"📖", tagline:"Full documentation",       color:"#2dd4bf" },
];

function ConnectModal({ onClose }) {
  const { connect, disconnect, isLive } = useKobo();
  const [token,   setToken]   = useState("");
  const [loading, setLoading] = useState(false);
  const [err,     setErr]     = useState("");
  const [show,    setShow]    = useState(false);

  const handleConnect = async () => {
    if (!token.trim()) { setErr("Paste your API token to connect."); return; }
    setLoading(true); setErr("");
    try {
      const data = await KoboController.connect(token);
      if (data.ok) {
        connect(token.trim(), { username: data.username, asset_count: data.asset_count });
        onClose();
      } else {
        setErr(data.error || "Connection failed.");
      }
    } catch {
      setErr("Could not reach the KoboMaster backend. Is it running on port 8000?");
    } finally { setLoading(false); }
  };

  return (
    <div className="connect-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="connect-modal">
        <div style={{ textAlign:"center", marginBottom:28 }}>
          <div style={{ fontSize:36, marginBottom:10 }}>🔗</div>
          <h2 style={{ fontSize:22, fontWeight:800, color:"var(--text)", marginBottom:8 }}>
            Connect KoboToolbox
          </h2>
          <p style={{ fontSize:13, color:"var(--text2)", lineHeight:1.7 }}>
            Paste your API token to connect your account.<br/>
            KoboMaster discovers your forms automatically — no Asset UID needed.
          </p>
        </div>

        <div style={{ background:"var(--bg3)", border:"1px solid var(--border2)", borderRadius:10,
          padding:"12px 16px", marginBottom:20, fontSize:12, color:"var(--text2)", lineHeight:2 }}>
          <strong style={{ color:"var(--text)", display:"block", marginBottom:4 }}>
            How to find your API token
          </strong>
          1. Go to <a href="https://kf.kobotoolbox.org" target="_blank" rel="noreferrer"
            style={{ color:"var(--accent)" }}>kf.kobotoolbox.org</a><br/>
          2. Click your <strong style={{ color:"var(--text)" }}>username</strong> (top-right corner)<br/>
          3. Select <strong style={{ color:"var(--text)" }}>Account Settings</strong><br/>
          4. Scroll to <strong style={{ color:"var(--text)" }}>Security</strong> → copy the <strong style={{ color:"var(--text)" }}>API token</strong>
        </div>

        {err && (
          <div className="toast toast-error" style={{ marginBottom:14 }}>
            <span>⚠</span> {err}
          </div>
        )}

        <div className="form-group">
          <label className="form-label">API Token</label>
          <div style={{ position:"relative" }}>
            <input
              type={show ? "text" : "password"}
              value={token}
              onChange={e => setToken(e.target.value)}
              placeholder="Paste your KoboToolbox API token"
              onKeyDown={e => e.key === "Enter" && handleConnect()}
              style={{ paddingRight:72 }}
            />
            <button className="btn btn-xs btn-ghost"
              style={{ position:"absolute", right:6, top:"50%", transform:"translateY(-50%)" }}
              onClick={() => setShow(s => !s)}>
              {show ? "Hide" : "Show"}
            </button>
          </div>
          <span className="form-hint">
            Stored only in this browser session. Never sent anywhere except KoboToolbox.
          </span>
        </div>

        <div style={{ display:"flex", gap:10, marginTop:4 }}>
          <button className="btn btn-primary" style={{ flex:1 }}
            onClick={handleConnect} disabled={loading}>
            {loading
              ? <><div className="spinner spinner-sm" /> Connecting…</>
              : "Connect →"}
          </button>
          <button className="btn btn-ghost" onClick={() => { disconnect(); onClose(); }}>
            Demo mode
          </button>
        </div>

        {isLive && (
          <button className="btn btn-danger btn-sm"
            style={{ width:"100%", marginTop:10 }}
            onClick={() => { disconnect(); onClose(); }}>
            Disconnect current account
          </button>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const { koboUser, isLive } = useKobo();
  const [active,      setActive]      = useState("audit");
  const [showConnect, setShowConnect] = useState(false);

  return (
    <div className="shell">
      {/* ── Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">
            <div className="brand-icon">📋</div>
            <span className="brand-name">KoboMaster</span>
          </div>
          <div className="brand-sub">Humanitarian data toolkit</div>
          <div
            className={`conn-pill ${isLive ? "connected" : "demo"}`}
            onClick={() => setShowConnect(true)}
            title="Click to manage connection"
          >
            <span className={`conn-dot ${isLive ? "live" : ""}`} />
            {isLive
              ? `${koboUser?.username || "Connected"} · ${koboUser?.asset_count ?? "?"} forms`
              : "Demo mode — click to connect"}
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">Tools</div>
          {TOOLS.map((t, i) => (
            <button
              key={t.id}
              className={`nav-item ${active === t.id ? "active" : ""}`}
              onClick={() => setActive(t.id)}
              style={{ animationDelay:`${i * 0.05}s` }}
            >
              <div className="nav-item-icon">{t.icon}</div>
              <div className="nav-item-text">
                <span className="nav-item-label">{t.label}</span>
                <span className="nav-item-tagline">{t.tagline}</span>
              </div>
            </button>
          ))}

          <div className="nav-section" style={{ marginTop:12 }}>Account</div>
          <button className="nav-item" onClick={() => setShowConnect(true)}>
            <div className="nav-item-icon">⚡</div>
            <div className="nav-item-text">
              <span className="nav-item-label">Connection</span>
              <span className="nav-item-tagline">
                {isLive ? "Live · click to manage" : "Click to connect"}
              </span>
            </div>
          </button>
        </nav>

        <div className="sidebar-footer">
          <a href="https://github.com/MrHackeric/kobomaster"
            target="_blank" rel="noreferrer" className="footer-link">
            GitHub ↗
          </a>
          <span style={{ color:"var(--border2)" }}>·</span>
          <a href="http://localhost:8000/docs"
            target="_blank" rel="noreferrer" className="footer-link">
            API docs ↗
          </a>
        </div>
      </aside>

      {/* ── Content */}
      <main className="content">
        {active === "audit"     && <KoboAudit />}
        {active === "fieldsync" && <FieldSync />}
        {active === "desk"      && <KoboDesk />}
        {active === "docs"      && <Docs />}
      </main>

      {showConnect && <ConnectModal onClose={() => setShowConnect(false)} />}
    </div>
  );
}
