import React, { useEffect, useState, useCallback } from "react";
import { FieldSyncController } from "../controllers/FieldSyncController";
import { DEMO_FORMS } from "../models/KoboModel";

export default function FieldSync() {
  const [online,   setOnline]   = useState(navigator.onLine);
  const [pending,  setPending]  = useState([]);
  const [stats,    setStats]    = useState(null);
  const [syncing,  setSyncing]  = useState(false);
  const [toast,    setToast]    = useState(null);
  const [formId,   setFormId]   = useState("health_screening");
  const [jsonData, setJsonData] = useState("");

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4500);
  };

  const reload = useCallback(async () => {
    setPending(await FieldSyncController.getPending());
  }, []);

  const reloadStats = useCallback(async () => {
    try { setStats(await FieldSyncController.getStats()); } catch {}
  }, []);

  useEffect(() => {
    reload();
    reloadStats();
    const goOnline  = () => { setOnline(true);  reloadStats(); };
    const goOffline = () =>   setOnline(false);
    window.addEventListener("online",  goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online",  goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, [reload, reloadStats]);

  const handleSave = async () => {
    if (!jsonData.trim()) { showToast("Enter JSON data first.", "error"); return; }
    try {
      await FieldSyncController.saveLocally(formId, jsonData);
      await reload();
      setJsonData("");
      showToast("Saved to local queue.");
    } catch (e) {
      showToast(e.message, "error");
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const result = await FieldSyncController.syncToServer(navigator.userAgent.slice(0, 40));
      await reload();
      await reloadStats();
      showToast(result.message);
    } catch (e) {
      showToast(e.message || "Sync failed — backend unreachable.", "error");
    } finally { setSyncing(false); }
  };

  const handleClear = async () => {
    await FieldSyncController.clearQueue();
    await reload();
    showToast("Local queue cleared.");
  };

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-title-row">
          <div className="page-icon" style={{ background:"rgba(245,158,11,0.15)" }}>📶</div>
          <h1 className="page-title">FieldSync</h1>
        </div>
        <p className="page-sub">
          Submit forms even without internet. Records queue in your browser (IndexedDB) and
          sync automatically when connectivity returns — with UUID deduplication so nothing
          is ever counted twice.
        </p>
      </div>

      {toast && (
        <div className={`toast toast-${toast.type}`}>
          <span>{toast.type === "success" ? "✓" : "⚠"}</span>{toast.msg}
        </div>
      )}

      {/* Status row */}
      <div className="stats-grid" style={{ gridTemplateColumns:"repeat(3,1fr)" }}>
        <div className="stat-card" style={{ "--stat-color": online ? "var(--green)" : "var(--red)" }}>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
            <div style={{
              width:10, height:10, borderRadius:"50%",
              background: online ? "var(--green)" : "var(--red)",
              animation: online ? "pulse 2s infinite" : "none",
            }}/>
            <span className="stat-lbl">{online ? "Online" : "Offline"}</span>
          </div>
          <div className="stat-val" style={{ fontSize:18 }}>
            {online ? "Connected" : "No network"}
          </div>
        </div>
        <div className="stat-card" style={{ "--stat-color":"var(--amber)" }}>
          <div className="stat-val">{pending.length}</div>
          <div className="stat-lbl">Pending sync</div>
        </div>
        <div className="stat-card" style={{ "--stat-color":"var(--accent)" }}>
          <div className="stat-val">{stats?.total_synced ?? "—"}</div>
          <div className="stat-lbl">Total synced to server</div>
        </div>
      </div>

      {/* Submit form */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Submit a record</span>
          <span className="badge" style={{
            background:"rgba(34,197,94,0.1)", color:"var(--green)",
            border:"1px solid rgba(34,197,94,0.2)" }}>
            Works offline
          </span>
        </div>
        <div className="grid-2" style={{ gap:12, marginBottom:14 }}>
          <div className="form-group" style={{ marginBottom:0 }}>
            <label className="form-label">Form</label>
            <select value={formId} onChange={e => setFormId(e.target.value)}>
              {DEMO_FORMS.map(f => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom:0 }}>
            <label className="form-label">Data (JSON)</label>
            <input
              value={jsonData}
              onChange={e => setJsonData(e.target.value)}
              placeholder='{"patient_name":"Jane","age":28,"region":"Nyeri"}'
              onKeyDown={e => e.key === "Enter" && handleSave()}
            />
          </div>
        </div>
        <button className="btn btn-primary" onClick={handleSave}>
          Save locally
        </button>
      </div>

      {/* Local queue */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Local queue ({pending.length})</span>
          <div style={{ display:"flex", gap:8 }}>
            {pending.length > 0 && (
              <button className="btn btn-ghost btn-sm" onClick={handleClear}>
                Clear all
              </button>
            )}
            <button className="btn btn-primary btn-sm" onClick={handleSync}
              disabled={!online || syncing || pending.length === 0}>
              {syncing
                ? <><div className="spinner spinner-sm"/>Syncing…</>
                : `↑ Sync ${pending.length} record${pending.length !== 1 ? "s" : ""}`}
            </button>
          </div>
        </div>

        {pending.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">✓</div>
            <p>Queue empty — all submissions synced.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>UUID</th><th>Form</th><th>Saved at</th><th>Status</th></tr>
              </thead>
              <tbody>
                {pending.map(p => (
                  <tr key={p._uuid}>
                    <td style={{ fontFamily:"monospace", fontSize:11, color:"var(--text3)" }}>
                      {p._uuid?.slice(0, 14)}…
                    </td>
                    <td className="td-main">{p.form_id}</td>
                    <td>{p.submitted_at?.slice(0, 16).replace("T", " ")}</td>
                    <td><span className="badge badge-warning">Pending</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Server-side stats */}
      {stats?.by_form?.length > 0 && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">Server sync stats</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Form</th><th>Synced submissions</th></tr></thead>
              <tbody>
                {stats.by_form.map((f, i) => (
                  <tr key={i}>
                    <td className="td-main">{f.form_id}</td>
                    <td style={{ fontWeight:700, color:"var(--text)" }}>{f.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* How it works */}
      <div className="card">
        <div className="card-header"><span className="card-title">How FieldSync works</span></div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))", gap:12 }}>
          {[
            ["1","Save",  "var(--accent)", "Click Save — data writes instantly to IndexedDB in your browser."],
            ["2","Queue", "var(--amber)",  "If offline, records stack locally. The app keeps working normally."],
            ["3","Sync",  "var(--green)",  "Back online? Click Sync. Server deduplicates by UUID — safe to retry."],
            ["4","Done",  "var(--teal)",   "Server confirms. Synced records clear from the local queue."],
          ].map(([n, title, color, desc]) => (
            <div key={n} style={{ padding:"14px 16px", background:"var(--bg3)",
              borderRadius:10, border:"1px solid var(--border)" }}>
              <div style={{ fontSize:11, fontWeight:700, color, marginBottom:6, letterSpacing:1 }}>
                STEP {n}
              </div>
              <div style={{ fontSize:14, fontWeight:700, color:"var(--text)", marginBottom:4 }}>
                {title}
              </div>
              <div style={{ fontSize:12, color:"var(--text2)", lineHeight:1.6 }}>{desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
