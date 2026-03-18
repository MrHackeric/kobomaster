import React, { useEffect, useState } from "react";
import { RadialBarChart, RadialBar, ResponsiveContainer } from "recharts";
import { AuditController } from "../controllers/AuditController";
import { AUDIT_SEVERITY } from "../models/KoboModel";
import { useKobo } from "../context/KoboContext";

function ScoreGauge({ score, severity }) {
  const col  = AUDIT_SEVERITY[severity]?.color || "var(--accent)";
  const data = [{ value:score, fill:col }, { value:100-score, fill:"rgba(255,255,255,0.05)" }];
  return (
    <div style={{ textAlign:"center", minWidth:120 }}>
      <div style={{ position:"relative", width:120, height:120, margin:"0 auto" }}>
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart cx="50%" cy="50%" innerRadius="55%" outerRadius="95%"
            data={data} startAngle={90} endAngle={-270} barSize={10}>
            <RadialBar dataKey="value" cornerRadius={6} />
          </RadialBarChart>
        </ResponsiveContainer>
        <div style={{ position:"absolute", top:"50%", left:"50%",
          transform:"translate(-50%,-50%)", textAlign:"center", pointerEvents:"none" }}>
          <div style={{ fontSize:26, fontWeight:800, color:col, letterSpacing:"-0.5px" }}>{score}</div>
          <div style={{ fontSize:9, color:"var(--text3)", textTransform:"uppercase", letterSpacing:1 }}>/ 100</div>
        </div>
      </div>
      <span className={`badge ${AUDIT_SEVERITY[severity]?.badge}`} style={{ marginTop:8, display:"inline-flex" }}>
        {AUDIT_SEVERITY[severity]?.label || severity}
      </span>
    </div>
  );
}

function IssueRow({ item, type }) {
  return (
    <div className={`issue-item ${type}`}>
      <div style={{ minWidth:0 }}>
        <div className="issue-code">{item.code || "✓"}</div>
        <div className="issue-msg">{item.message || item}</div>
        {item.detail && <div className="issue-detail">{item.detail}</div>}
        {item.fields?.length > 0 && (
          <div style={{ marginTop:4, display:"flex", flexWrap:"wrap", gap:4 }}>
            {item.fields.map(f => (
              <code key={f} style={{ fontSize:10, background:"var(--bg4)",
                padding:"1px 6px", borderRadius:4, color:"var(--text2)" }}>{f}</code>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function KoboAudit() {
  const { isLive } = useKobo();
  const [forms,    setForms]    = useState([]);
  const [result,   setResult]   = useState(null);
  const [allRes,   setAllRes]   = useState(null);
  const [loadingId, setLoadId]  = useState(null);
  const [loadAll,  setLoadAll]  = useState(false);
  const [err,      setErr]      = useState("");

  useEffect(() => {
    AuditController.getForms()
      .then(d => setForms(d.forms || []))
      .catch(() => setErr("Could not load forms. Is the backend running?"));
  }, [isLive]);

  const runSingle = async uid => {
    setLoadId(uid); setResult(null); setAllRes(null); setErr("");
    try {
      const d = await AuditController.runAudit(uid);
      setResult(d);
    } catch (e) {
      setErr("Audit failed: " + (e.response?.data?.detail || e.message));
    } finally { setLoadId(null); }
  };

  const runAll = async () => {
    setLoadAll(true); setResult(null); setAllRes(null); setErr("");
    try {
      const d = await AuditController.runAll();
      setAllRes(d.results || []);
    } catch (e) {
      setErr("Audit failed: " + (e.response?.data?.detail || e.message));
    } finally { setLoadAll(false); }
  };

  const avgScore = allRes?.length
    ? Math.round(allRes.reduce((a,r) => a + r.score, 0) / allRes.length)
    : null;

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-title-row">
          <div className="page-icon" style={{ background:"rgba(79,142,247,0.15)" }}>🔍</div>
          <h1 className="page-title">KoboAudit</h1>
          {!isLive && <span className="badge badge-warning">Demo data</span>}
        </div>
        <p className="page-sub">
          Automated quality scanner for KoboToolbox forms. Detects duplicate field names,
          missing validation constraints, stale form versions, and unlabelled questions —
          each scored 0–100 with actionable fixes.
        </p>
      </div>

      {err && <div className="toast toast-error"><span>⚠</span>{err}</div>}

      {/* Forms table */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Your forms ({forms.length})</span>
          <button className="btn btn-primary btn-sm" onClick={runAll}
            disabled={loadAll || !forms.length}>
            {loadAll
              ? <><div className="spinner spinner-sm"/>Scanning…</>
              : "▶ Audit all forms"}
          </button>
        </div>

        {forms.length === 0 ? (
          <div className="loading-center">
            <div className="spinner" />
            <span>Loading forms…</span>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Form name</th>
                  <th>Submissions</th>
                  <th>Last modified</th>
                  <th>Languages</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {forms.map(f => (
                  <tr key={f.uid}>
                    <td className="td-main">{f.name}</td>
                    <td>{f.submissions?.toLocaleString() || "—"}</td>
                    <td>{f.modified || "—"}</td>
                    <td>
                      {(f.languages || []).filter(Boolean).slice(0,3).map(l => (
                        <span key={l} className="badge badge-info"
                          style={{ marginRight:3, fontSize:10 }}>{l}</span>
                      ))}
                    </td>
                    <td>
                      <button className="btn btn-ghost btn-xs"
                        onClick={() => runSingle(f.uid)}
                        disabled={loadingId === f.uid}>
                        {loadingId === f.uid
                          ? <div className="spinner spinner-sm"/>
                          : "Audit →"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Single audit result */}
      {result && (
        <div className="card animate-fade-up">
          <div className="card-header">
            <span className="card-title">{result.form_name}</span>
            <span className="badge badge-info">
              {result.field_count} fields · {result.submission_count?.toLocaleString()} submissions
            </span>
          </div>
          <div style={{ display:"flex", gap:28, alignItems:"flex-start", flexWrap:"wrap" }}>
            <ScoreGauge score={result.score} severity={result.severity} />
            <div style={{ flex:1, minWidth:220 }}>
              <div style={{ display:"flex", gap:24, marginBottom:16, flexWrap:"wrap" }}>
                {[
                  { n:result.issues?.length||0,   label:"critical issues", c:"var(--red)" },
                  { n:result.warnings?.length||0,  label:"warnings",       c:"var(--amber)" },
                  { n:result.passed?.length||0,    label:"checks passed",  c:"var(--green)" },
                ].map((s,i) => (
                  <div key={i}>
                    <span style={{ fontSize:22, fontWeight:800, color:s.c }}>{s.n}</span>
                    <span style={{ fontSize:12, color:"var(--text2)", marginLeft:5 }}>{s.label}</span>
                  </div>
                ))}
              </div>
              {result.issues?.map((iss,i)   => <IssueRow key={i} item={iss} type="issue" />)}
              {result.warnings?.map((w,i)   => <IssueRow key={i} item={w}   type="warning" />)}
              {result.passed?.map((p,i)     => <IssueRow key={i} item={{ message:p }} type="passed" />)}
            </div>
          </div>
        </div>
      )}

      {/* All-forms summary */}
      {allRes && (
        <div className="card animate-fade-up">
          <div className="card-header">
            <span className="card-title">All forms — audit summary</span>
            {avgScore !== null && (
              <span className={`badge badge-${avgScore>=80?"good":avgScore>=50?"warning":"critical"}`}>
                Avg score: {avgScore}/100
              </span>
            )}
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Form</th><th>Score</th><th>Critical</th>
                  <th>Warnings</th><th>Fields</th><th>Submissions</th>
                </tr>
              </thead>
              <tbody>
                {allRes.map((r,i) => (
                  <tr key={i} style={{ cursor:"pointer" }} onClick={() => setResult(r)}>
                    <td className="td-main">{r.form_name}</td>
                    <td><span className={`badge badge-${r.severity}`}>{r.score}/100</span></td>
                    <td style={{ color:r.issues?.length?"var(--red)":"var(--green)", fontWeight:600 }}>
                      {r.issues?.length||0}
                    </td>
                    <td style={{ color:r.warnings?.length?"var(--amber)":"var(--green)", fontWeight:600 }}>
                      {r.warnings?.length||0}
                    </td>
                    <td>{r.field_count}</td>
                    <td>{r.submission_count?.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ fontSize:11, color:"var(--text3)", marginTop:10 }}>
            Click any row to view the full audit report for that form.
          </p>
        </div>
      )}
    </div>
  );
}
