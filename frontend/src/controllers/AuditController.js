/**
 * Controller — KoboAudit API calls.
 * Mediates between the View (KoboAudit.jsx) and the backend API.
 */
import { api } from "../api";

export const AuditController = {
  async getForms() {
    const r = await api.get("/api/audit/");
    return r.data;
  },

  async runAudit(uid) {
    const r = await api.get(`/api/audit/run/${uid}`);
    return r.data;
  },

  async runAll() {
    const r = await api.get("/api/audit/run-all");
    return r.data;
  },

  async getHistory() {
    const r = await api.get("/api/audit/history");
    return r.data;
  },
};
