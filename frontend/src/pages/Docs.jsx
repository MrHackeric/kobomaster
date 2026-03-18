import React, { useState } from "react";

const ENDPOINTS = [
  { method:"POST", path:"/api/kobo/connect",       group:"Connection",
    desc:"Validate a token and discover all your survey forms automatically.",
    body:`{ "token": "your_api_token_here" }`,
    resp:`{ "ok": true, "username": "karimi", "asset_count": 4, "assets": [...] }` },
  { method:"GET",  path:"/api/kobo/config",         group:"Connection",
    desc:"Check server-side configuration status.",
    resp:`{ "kobo_configured": true, "mode": "live" }` },
  { method:"GET",  path:"/api/audit/",              group:"KoboAudit",
    desc:"List all accessible forms with metadata.",
    resp:`{ "count": 4, "demo": false, "forms": [{ "uid":"abc","name":"Health Form"... }] }` },
  { method:"GET",  path:"/api/audit/run/{uid}",     group:"KoboAudit",
    desc:"Run a full quality audit on one form. Returns score, issues, warnings, passed checks.",
    resp:`{ "score": 72, "severity": "warning", "issues": [...], "warnings": [...], "passed": [...] }` },
  { method:"GET",  path:"/api/audit/run-all",       group:"KoboAudit",
    desc:"Audit every accessible form. Results sorted by score ascending (worst first).",
    resp:`{ "count": 4, "results": [...] }` },
  { method:"GET",  path:"/api/audit/history",       group:"KoboAudit",
    desc:"Return past audit runs stored in the database.",
    resp:`{ "runs": [{ "id":"...", "form_name":"...", "score":72, "ran_at":"..." }] }` },
  { method:"POST", path:"/api/fieldsync/sync",      group:"FieldSync",
    desc:"Receive a batch of offline submissions. Deduplicates by _uuid — safe to retry.",
    body:`{ "form_id": "health_screening", "device_id": "device_001", "submissions": [{"_uuid":"...","name":"Jane","age":28}] }`,
    resp:`{ "synced": 3, "skipped": 0, "message": "Sync complete. 3 new, 0 duplicate(s) skipped." }` },
  { method:"GET",  path:"/api/fieldsync/stats",     group:"FieldSync",
    desc:"Sync statistics — total submissions per form.",
    resp:`{ "total_synced": 42, "by_form": [{ "form_id":"health_screening","count":42 }] }` },
  { method:"GET",  path:"/api/desk/dashboard",      group:"KoboDesk",
    desc:"Triage metrics — ticket counts, resolution rate, breakdowns by category and priority.",
    resp:`{ "summary": { "total":12,"open":5,"critical_open":1,"resolution_rate":58.3 }, "by_category":[...] }` },
  { method:"GET",  path:"/api/desk/tickets",        group:"KoboDesk",
    desc:"List tickets. Filter with ?status=Open&priority=Critical&category=API+%2F+Integration",
    resp:`{ "count": 8, "tickets": [...] }` },
  { method:"POST", path:"/api/desk/tickets",        group:"KoboDesk",
    desc:"Create a ticket. Category is auto-detected from title + description if left blank.",
    body:`{ "title": "CSV export returns 403", "description": "API token is correct but...", "priority": "High" }`,
    resp:`{ "id": "uuid", "category": "API / Integration", "kb_suggestions": [...] }` },
  { method:"PATCH",path:"/api/desk/tickets/{id}",  group:"KoboDesk",
    desc:"Update ticket status, priority, or assignee.",
    body:`{ "status": "Resolved" }`,
    resp:`{ "message": "Updated.", "updated": { "status":"Resolved" } }` },
  { method:"GET",  path:"/api/desk/kb",             group:"KoboDesk",
    desc:"List all KB articles. Search with ?search=offline+sync",
    resp:`{ "articles": [{ "id":"kb-001","title":"...","content":"..." }] }` },
  { method:"GET",  path:"/api/health",              group:"System",
    desc:"Health check — confirms backend is running and returns mode.",
    resp:`{ "status": "healthy", "mode": "live", "timestamp": "2025-01-01T00:00:00Z" }` },
];

const MC = { GET:"var(--green)", POST:"var(--accent)", PATCH:"var(--amber)", DELETE:"var(--red)" };
const GROUPS = [...new Set(ENDPOINTS.map(e => e.group))];

function Endpoint({ ep }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ border:"1px solid var(--border)", borderRadius:10,
      marginBottom:6, overflow:"hidden", transition:"border-color 0.2s" }}
      className={open ? "" : ""}>
      <div style={{ display:"flex", alignItems:"center", gap:12, padding:"11px 16px",
        cursor:"pointer", background: open ? "var(--bg3)" : "var(--bg2)" }}
        onClick={() => setOpen(o => !o)}>
        <span style={{ fontSize:11, fontWeight:700, color:MC[ep.method],
          background:MC[ep.method]+"18", padding:"3px 8px", borderRadius:5,
          minWidth:52, textAlign:"center", fontFamily:"monospace" }}>
          {ep.method}
        </span>
        <code style={{ fontSize:12, color:"var(--teal)", fontFamily:"monospace", flex:1 }}>
          {ep.path}
        </code>
        <span style={{ fontSize:12, color:"var(--text2)", flex:2 }}>{ep.desc}</span>
        <span style={{ color:"var(--text3)", fontSize:11, flexShrink:0 }}>
          {open ? "▲" : "▼"}
        </span>
      </div>
      {open && (
        <div style={{ padding:"14px 16px", borderTop:"1px solid var(--border)",
          background:"var(--bg)" }}>
          {ep.body && (
            <>
              <div style={{ fontSize:10, fontWeight:700, color:"var(--text3)",
                marginBottom:6, textTransform:"uppercase", letterSpacing:1 }}>
                Request body
              </div>
              <div className="code-block">{ep.body}</div>
            </>
          )}
          <div style={{ fontSize:10, fontWeight:700, color:"var(--text3)",
            marginBottom:6, textTransform:"uppercase", letterSpacing:1,
            marginTop: ep.body ? 12 : 0 }}>
            Response
          </div>
          <div className="code-block">{ep.resp}</div>
        </div>
      )}
    </div>
  );
}

export default function Docs() {
  const [tab, setTab] = useState("start");

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-title-row">
          <div className="page-icon" style={{ background:"rgba(45,212,191,0.15)" }}>📖</div>
          <h1 className="page-title">Docs & API Reference</h1>
        </div>
        <p className="page-sub">
          Complete guide to KoboMaster — setup, connection, per-tool walkthroughs, and the full REST API.
        </p>
      </div>

      <div className="tabs">
        {[["start","Getting started"],["connect","Connecting"],
          ["tools","Using the tools"],["api","API reference"],["deploy","Deployment"]].map(([id,lbl]) => (
          <button key={id} className={`tab-btn ${tab===id?"active":""}`}
            onClick={() => setTab(id)}>{lbl}</button>
        ))}
      </div>

      {/* Getting started */}
      {tab === "start" && (
        <div className="animate-fade-up">
          <div className="card">
            <div className="card-header"><span className="card-title">What is KoboMaster?</span></div>
            <p style={{ fontSize:14, color:"var(--text2)", lineHeight:1.85, marginBottom:20 }}>
              KoboMaster is a unified humanitarian data platform with three tools built to solve
              real, documented problems in MSF and UN field operations — packaged as a single
              deployable application with a shared KoboToolbox API connection.
            </p>
            {[
              { icon:"🔍", name:"KoboAudit",  c:"var(--accent)",
                desc:"Scans every accessible KoboToolbox form and scores it 0–100. Detects duplicate field names, missing validation constraints, stale form versions, undefined languages, and unlabelled questions." },
              { icon:"📶", name:"FieldSync",   c:"var(--amber)",
                desc:"Progressive Web App that works fully offline. Submissions queue in IndexedDB and sync to the server when connectivity returns — with UUID-based deduplication so nothing is ever counted twice." },
              { icon:"🎫", name:"KoboDesk",   c:"var(--purple)",
                desc:"Support ticketing system for KoboToolbox users. Tickets auto-categorise by keyword analysis. Includes a triage dashboard, status management, and a searchable knowledge base." },
            ].map(t => (
              <div key={t.name} style={{ display:"flex", gap:14, padding:"14px 0",
                borderBottom:"1px solid var(--border)" }}>
                <div style={{ width:40, height:40, borderRadius:10, background:t.c+"20",
                  display:"flex", alignItems:"center", justifyContent:"center",
                  fontSize:18, flexShrink:0 }}>
                  {t.icon}
                </div>
                <div>
                  <div style={{ fontWeight:700, color:t.c, marginBottom:4, fontSize:14 }}>{t.name}</div>
                  <div style={{ fontSize:13, color:"var(--text2)", lineHeight:1.7 }}>{t.desc}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="card">
            <div className="card-header"><span className="card-title">Running locally</span></div>
            <div style={{ fontSize:13, color:"var(--text2)", lineHeight:1.9 }}>
              <strong style={{ color:"var(--text)" }}>1. Backend (FastAPI)</strong>
              <div className="code-block">{`cd kobomaster/backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000`}
              </div>
              <strong style={{ color:"var(--text)", display:"block", marginTop:16 }}>
                2. Frontend (React)
              </strong>
              <div className="code-block">{`cd kobomaster/frontend
npm install
npm start`}</div>
              <strong style={{ color:"var(--text)", display:"block", marginTop:16 }}>
                3. Verify backend
              </strong>
              <div className="code-block">http://localhost:8000/api/health</div>
              <p style={{ marginTop:8 }}>
                You should see <code style={{ color:"var(--teal)" }}>"status": "healthy"</code>.
                Then connect your KoboToolbox account via the sidebar pill.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Connecting */}
      {tab === "connect" && (
        <div className="animate-fade-up">
          <div className="card">
            <div className="card-header"><span className="card-title">How to get your API token</span></div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",
              gap:14, marginBottom:20 }}>
              {[
                ["1","Go to KoboToolbox",    "Visit kf.kobotoolbox.org and sign in to your account."],
                ["2","Open Account Settings","Click your username in the top-right corner → Account Settings."],
                ["3","Find the API token",   "Scroll to the Security section. You will see your API token (also labelled API key)."],
                ["4","Paste into KoboMaster","Click the connection pill in the sidebar and paste the token. KoboMaster connects and discovers your forms automatically."],
              ].map(([n, title, desc]) => (
                <div key={n} style={{ padding:"14px 16px", background:"var(--bg3)",
                  borderRadius:10, border:"1px solid var(--border)" }}>
                  <div style={{ fontSize:18, fontWeight:800, color:"var(--accent)", marginBottom:6 }}>{n}</div>
                  <div style={{ fontSize:13, fontWeight:700, color:"var(--text)", marginBottom:4 }}>{title}</div>
                  <div style={{ fontSize:12, color:"var(--text2)", lineHeight:1.6 }}>{desc}</div>
                </div>
              ))}
            </div>
            <div className="toast toast-info">
              <span>ℹ</span>
              <span>
                <strong>No Asset UID needed.</strong> KoboMaster calls{" "}
                <code style={{ color:"var(--teal)" }}>POST /api/kobo/connect</code> with
                your token and auto-discovers all your survey forms. The URL in your browser
                (<code style={{ color:"var(--text3)" }}>#/forms/abc123/landing</code>) is the
                web UI — not the API.
              </span>
            </div>
          </div>

          <div className="card">
            <div className="card-header"><span className="card-title">Which KoboToolbox server?</span></div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Server</th><th>API URL</th><th>Who uses it</th></tr></thead>
                <tbody>
                  <tr>
                    <td className="td-main">Public (default)</td>
                    <td><code style={{ color:"var(--teal)", fontSize:12 }}>https://kf.kobotoolbox.org/api/v2</code></td>
                    <td>Academic, general use, development</td>
                  </tr>
                  <tr>
                    <td className="td-main">Humanitarian (OCHA)</td>
                    <td><code style={{ color:"var(--teal)", fontSize:12 }}>https://kobo.humanitarianresponse.info/api/v2</code></td>
                    <td>MSF, UNHCR, WFP, Red Cross, UN agencies</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p style={{ fontSize:12, color:"var(--text2)", marginTop:12, lineHeight:1.7 }}>
              To use the OCHA server, set{" "}
              <code style={{ color:"var(--teal)" }}>KOBO_API_URL=https://kobo.humanitarianresponse.info/api/v2</code>{" "}
              in your backend <code>.env</code> file before starting the server.
            </p>
          </div>
        </div>
      )}

      {/* Tools */}
      {tab === "tools" && (
        <div className="animate-fade-up">
          {[
            { icon:"🔍", name:"KoboAudit", c:"var(--accent)", steps:[
              "Connect your KoboToolbox account via the sidebar.",
              "Your forms load automatically in the table on the KoboAudit page.",
              "Click Audit → next to any form for a detailed score (0–100) and full issue list.",
              "Or click ▶ Audit all forms to scan every form at once and compare scores side by side.",
              "Red items are critical issues that need immediate fixing. Orange are warnings. Green ticks are passed checks.",
              "In the all-forms table, click any row to open that form's full audit report below the table.",
            ]},
            { icon:"📶", name:"FieldSync", c:"var(--amber)", steps:[
              "Select a form from the dropdown. Enter your submission data as a JSON object in the input field.",
              "Click Save locally — the record writes instantly to IndexedDB in your browser.",
              "The queue counter updates. You can keep adding records even with no internet connection.",
              "To test offline mode: DevTools → Network → set to Offline. Submit records. Switch back to Online.",
              "When online, click ↑ Sync records. The backend deduplicates by UUID and stores new records.",
              "Duplicate or already-synced records are skipped automatically — always safe to re-run sync.",
            ]},
            { icon:"🎫", name:"KoboDesk", c:"var(--purple)", steps:[
              "Dashboard tab shows open ticket count, critical issues, resolution rate, and category/priority charts.",
              "+ New Ticket: fill in a title and description. Leave category blank — it auto-detects the type.",
              "After creating a ticket, relevant knowledge base articles are automatically surfaced.",
              "All Tickets: view every ticket. Update the status (Open → In Progress → Resolved) with the dropdown on each row.",
              "Knowledge Base: search 6 pre-loaded KoboToolbox help articles. Click any article to read it in full.",
            ]},
          ].map(tool => (
            <div key={tool.name} className="card">
              <div className="card-header">
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <span style={{ fontSize:18 }}>{tool.icon}</span>
                  <span className="card-title" style={{ color:tool.c }}>{tool.name}</span>
                </div>
              </div>
              <ol style={{ paddingLeft:20, lineHeight:2.3 }}>
                {tool.steps.map((s, i) => (
                  <li key={i} style={{ fontSize:13, color:"var(--text2)" }}>
                    <span style={{ color:"var(--text)" }}>{s}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      )}

      {/* API reference */}
      {tab === "api" && (
        <div className="animate-fade-up">
          <div className="card" style={{ marginBottom:16 }}>
            <div className="card-header"><span className="card-title">Authentication</span></div>
            <p style={{ fontSize:13, color:"var(--text2)", marginBottom:12, lineHeight:1.7 }}>
              Pass your KoboToolbox token via the{" "}
              <code style={{ color:"var(--teal)" }}>X-Kobo-Token</code> header. The frontend
              stores this in <code>sessionStorage</code> and injects it automatically on every request.
            </p>
            <div className="code-block">{`curl -H "X-Kobo-Token: your_token_here" \\
     http://localhost:8000/api/audit/`}</div>
          </div>

          {GROUPS.map(group => (
            <div key={group} style={{ marginBottom:24 }}>
              <div style={{ fontSize:11, fontWeight:700, color:"var(--text3)",
                letterSpacing:1, textTransform:"uppercase", marginBottom:10,
                padding:"0 4px" }}>
                {group}
              </div>
              {ENDPOINTS.filter(e => e.group === group).map((ep, i) => (
                <Endpoint key={i} ep={ep} />
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Deployment */}
      {tab === "deploy" && (
        <div className="animate-fade-up">
          <div className="card">
            <div className="card-header">
              <span className="card-title">Deploy to Render.com (free tier)</span>
            </div>
            <ol style={{ paddingLeft:20, lineHeight:2.6, fontSize:13, color:"var(--text2)" }}>
              {[
                ["Push to GitHub", `git init && git add .\ngit commit -m "Initial commit"\ngh repo create MrHackeric/kobomaster --public --source=. --push`],
                ["Connect on Render", "Go to render.com → New → Blueprint → connect your GitHub repo. Render reads render.yaml and deploys both backend and frontend automatically."],
                ["Set env vars (optional)", "In the Render dashboard → your backend service → Environment. KOBO_TOKEN is optional — users connect via the UI. Set KOBO_API_URL if using the OCHA server."],
                ["Update frontend URL", "Set REACT_APP_API_URL to your deployed backend URL, e.g. https://kobomaster-api.onrender.com"],
                ["Deploy", "Both services go live within minutes. First cold start on the free tier takes ~30 seconds."],
              ].map(([title, detail], i) => (
                <li key={i} style={{ marginBottom:8 }}>
                  <strong style={{ color:"var(--text)" }}>{title}</strong>
                  {detail.includes("\n") ? (
                    <div className="code-block" style={{ marginTop:6, fontSize:11 }}>{detail}</div>
                  ) : (
                    <div style={{ marginTop:4 }}>{detail}</div>
                  )}
                </li>
              ))}
            </ol>
          </div>

          <div className="card">
            <div className="card-header">
              <span className="card-title">Environment variables</span>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Variable</th><th>Required</th><th>Description</th></tr>
                </thead>
                <tbody>
                  {[
                    ["KOBO_TOKEN",       "Optional",  "badge-info",     "Pre-configure a server-side token. Users can also connect via the UI."],
                    ["KOBO_API_URL",     "Optional",  "badge-info",     "Default: kf.kobotoolbox.org. Change for OCHA server."],
                    ["DATABASE_URL",     "Optional",  "badge-info",     "Default: local SQLite. Use a PostgreSQL URL for production."],
                    ["REACT_APP_API_URL","Required",  "badge-critical", "Your deployed backend URL (frontend env var on Render)."],
                  ].map(([key, req, badge, desc]) => (
                    <tr key={key}>
                      <td><code style={{ color:"var(--teal)", fontSize:12 }}>{key}</code></td>
                      <td><span className={`badge ${badge}`}>{req}</span></td>
                      <td style={{ color:"var(--text2)" }}>{desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
