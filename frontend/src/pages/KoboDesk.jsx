import React, { useEffect, useState, useCallback } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { DeskController } from "../controllers/DeskController";
import { TICKET_PRIORITIES, TICKET_STATUSES, TICKET_CATEGORIES,
         PRIORITY_COLORS, STATUS_BADGES } from "../models/KoboModel";

const BLANK = { title:"", description:"", category:"", priority:"Medium", reporter:"", contact:"" };

export default function KoboDesk() {
  const [tab,     setTab]     = useState("dashboard");
  const [dash,    setDash]    = useState(null);
  const [tickets, setTickets] = useState([]);
  const [kb,      setKb]      = useState([]);
  const [kbQ,     setKbQ]     = useState("");
  const [article, setArticle] = useState(null);
  const [form,    setForm]    = useState(BLANK);
  const [toast,   setToast]   = useState(null);
  const [submitting, setSub]  = useState(false);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 5000);
  };

  const loadDash    = useCallback(async () => {
    try { setDash(await DeskController.getDashboard()); } catch {}
  }, []);
  const loadTickets = useCallback(async () => {
    try { const d = await DeskController.getTickets(); setTickets(d.tickets || []); } catch {}
  }, []);
  const loadKb      = useCallback(async (q = "") => {
    try { const d = await DeskController.getKB(q); setKb(d.articles || []); } catch {}
  }, []);

  useEffect(() => { loadDash(); loadTickets(); loadKb(); }, [loadDash, loadTickets, loadKb]);

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const submitTicket = async e => {
    e.preventDefault();
    if (!form.title || !form.description) {
      showToast("Title and description are required.", "error"); return;
    }
    setSub(true);
    try {
      const r = await DeskController.createTicket(form);
      showToast(`Ticket created · Auto-category: ${r.category}`);
      if (r.kb_suggestions?.length) {
        setTimeout(() => showToast(`💡 Related KB: "${r.kb_suggestions[0].title}"`), 1800);
      }
      setForm(BLANK);
      loadDash(); loadTickets();
    } catch { showToast("Submission failed.", "error"); }
    finally { setSub(false); }
  };

  const updateStatus = async (id, status) => {
    await DeskController.updateStatus(id, status);
    loadDash(); loadTickets();
  };

  const openArticle = async id => {
    const a = await DeskController.getArticle(id);
    setArticle(a);
  };

  const objArr = obj => Object.entries(obj || {}).map(([name, value]) => ({ name, value }));

  const TOOLTIP_STYLE = {
    background:"var(--bg2)", border:"1px solid var(--border2)",
    borderRadius:8, color:"var(--text)", fontSize:12,
  };

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-title-row">
          <div className="page-icon" style={{ background:"rgba(167,139,250,0.15)" }}>🎫</div>
          <h1 className="page-title">KoboDesk</h1>
        </div>
        <p className="page-sub">
          Support ticketing with auto-categorisation, a triage dashboard, and a searchable
          knowledge base — built for KoboToolbox coordinators managing field teams.
        </p>
      </div>

      {toast && (
        <div className={`toast toast-${toast.type}`}>
          <span>{toast.type === "success" ? "✓" : "⚠"}</span>{toast.msg}
        </div>
      )}

      <div className="tabs">
        {[["dashboard","Dashboard"],["tickets","All Tickets"],
          ["submit","+ New Ticket"],["kb","Knowledge Base"]].map(([id, lbl]) => (
          <button key={id} className={`tab-btn ${tab === id ? "active" : ""}`}
            onClick={() => setTab(id)}>{lbl}</button>
        ))}
      </div>

      {/* ── Dashboard */}
      {tab === "dashboard" && dash && (
        <>
          <div className="stats-grid">
            {[
              { val:dash.summary.total,        lbl:"Total tickets",  c:"var(--accent)" },
              { val:dash.summary.open,          lbl:"Open",           c:"var(--amber)"  },
              { val:dash.summary.critical_open, lbl:"Critical open",  c:"var(--red)"    },
              { val:`${dash.summary.resolution_rate}%`, lbl:"Resolution rate", c:"var(--green)" },
            ].map((s,i) => (
              <div key={i} className="stat-card" style={{ "--stat-color":s.c }}>
                <div className="stat-val">{s.val}</div>
                <div className="stat-lbl">{s.lbl}</div>
              </div>
            ))}
          </div>

          <div className="grid-2">
            <div className="card">
              <div className="card-header"><span className="card-title">By category</span></div>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart
                  data={dash.by_category.map(r => ({ name:r.category.replace(" / ","/"), value:r.count }))}
                  margin={{ left:-20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fontSize:9, fill:"var(--text3)" }}
                    interval={0} angle={-18} textAnchor="end" height={46} />
                  <YAxis tick={{ fontSize:11, fill:"var(--text3)" }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="value" fill="var(--accent)" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="card">
              <div className="card-header"><span className="card-title">By priority</span></div>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart
                  data={dash.by_priority.map(r => ({ name:r.priority, value:r.count }))}
                  margin={{ left:-20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fontSize:11, fill:"var(--text3)" }} />
                  <YAxis tick={{ fontSize:11, fill:"var(--text3)" }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="value" radius={[4,4,0,0]}
                    fill="var(--accent)"
                    label={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <span className="card-title">Recent tickets</span>
              <button className="btn btn-ghost btn-xs" onClick={() => setTab("tickets")}>
                View all →
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Title</th><th>Category</th><th>Priority</th><th>Status</th><th>Date</th></tr>
                </thead>
                <tbody>
                  {(dash.recent_tickets || []).map(t => (
                    <tr key={t.id}>
                      <td className="td-main">{t.title}</td>
                      <td>{t.category}</td>
                      <td>
                        <span className="badge" style={{
                          background: PRIORITY_COLORS[t.priority] + "22",
                          color: PRIORITY_COLORS[t.priority],
                          border: `1px solid ${PRIORITY_COLORS[t.priority]}44`,
                        }}>{t.priority}</span>
                      </td>
                      <td>
                        <span className={`badge ${STATUS_BADGES[t.status] || "badge-info"}`}>
                          {t.status}
                        </span>
                      </td>
                      <td>{t.created_at?.slice(0, 10)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ── All tickets */}
      {tab === "tickets" && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">All tickets ({tickets.length})</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Title</th><th>Category</th><th>Priority</th>
                  <th>Reporter</th><th>Status</th><th>Update</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map(t => (
                  <tr key={t.id}>
                    <td className="td-main">{t.title}</td>
                    <td>{t.category}</td>
                    <td>
                      <span className="badge" style={{
                        background: PRIORITY_COLORS[t.priority] + "22",
                        color: PRIORITY_COLORS[t.priority],
                        border: `1px solid ${PRIORITY_COLORS[t.priority]}44`,
                      }}>{t.priority}</span>
                    </td>
                    <td>{t.reporter || "—"}</td>
                    <td>
                      <span className={`badge ${STATUS_BADGES[t.status] || "badge-info"}`}>
                        {t.status}
                      </span>
                    </td>
                    <td>
                      <select className="status-select" value={t.status}
                        onChange={e => updateStatus(t.id, e.target.value)}>
                        {TICKET_STATUSES.map(s => <option key={s}>{s}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── New ticket */}
      {tab === "submit" && (
        <div className="card" style={{ maxWidth:680 }}>
          <div className="card-header">
            <span className="card-title">Submit a support ticket</span>
          </div>
          <form onSubmit={submitTicket}>
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input value={form.title} onChange={set("title")}
                placeholder="Briefly describe the issue" required />
            </div>
            <div className="form-group">
              <label className="form-label">Description *</label>
              <textarea rows={4} value={form.description} onChange={set("description")}
                placeholder="What's happening? What have you already tried?" required />
            </div>
            <div className="grid-2" style={{ gap:12 }}>
              <div className="form-group" style={{ marginBottom:0 }}>
                <label className="form-label">
                  Category
                  <span style={{ color:"var(--text3)", fontWeight:400, marginLeft:4 }}>
                    · auto-detected if blank
                  </span>
                </label>
                <select value={form.category} onChange={set("category")}>
                  <option value="">Auto-detect from description</option>
                  {TICKET_CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom:0 }}>
                <label className="form-label">Priority</label>
                <select value={form.priority} onChange={set("priority")}>
                  {TICKET_PRIORITIES.map(p => <option key={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom:0 }}>
                <label className="form-label">Your name</label>
                <input value={form.reporter} onChange={set("reporter")}
                  placeholder="Field coordinator, data manager…" />
              </div>
              <div className="form-group" style={{ marginBottom:0 }}>
                <label className="form-label">Contact</label>
                <input value={form.contact} onChange={set("contact")}
                  placeholder="Email or Slack handle" />
              </div>
            </div>
            <button type="submit" className="btn btn-primary" style={{ marginTop:18 }}
              disabled={submitting}>
              {submitting
                ? <><div className="spinner spinner-sm"/>Submitting…</>
                : "Submit ticket →"}
            </button>
          </form>
        </div>
      )}

      {/* ── Knowledge base */}
      {tab === "kb" && (
        article ? (
          <div className="card animate-fade-up">
            <button className="btn btn-ghost btn-sm" style={{ marginBottom:16 }}
              onClick={() => setArticle(null)}>
              ← Back to articles
            </button>
            <h2 style={{ fontSize:18, fontWeight:700, color:"var(--text)", marginBottom:12 }}>
              {article.title}
            </h2>
            <p style={{ lineHeight:1.85, color:"var(--text2)", fontSize:14 }}>
              {article.content}
            </p>
            <div style={{ marginTop:14, display:"flex", gap:6, flexWrap:"wrap" }}>
              {(article.tags || "").split(",").map(t => (
                <span key={t} className="badge badge-info">{t.trim()}</span>
              ))}
            </div>
            <p style={{ fontSize:11, color:"var(--text3)", marginTop:12 }}>
              👁 {article.views} views
            </p>
          </div>
        ) : (
          <div className="card">
            <div className="card-header">
              <span className="card-title">Knowledge base ({kb.length} articles)</span>
            </div>
            <input value={kbQ}
              onChange={e => { setKbQ(e.target.value); loadKb(e.target.value); }}
              placeholder="Search articles…"
              style={{ marginBottom:16 }} />
            {kb.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">📚</div>
                <p>No articles found.</p>
              </div>
            ) : (
              kb.map(a => (
                <div key={a.id} className="kb-item" onClick={() => openArticle(a.id)}>
                  <div className="kb-title">{a.title}</div>
                  <div className="kb-preview">{a.content.slice(0, 110)}…</div>
                  <div style={{ marginTop:8, display:"flex", gap:4, flexWrap:"wrap" }}>
                    {(a.tags || "").split(",").map(t => (
                      <span key={t} className="badge badge-info" style={{ fontSize:10 }}>
                        {t.trim()}
                      </span>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )
      )}
    </div>
  );
}
