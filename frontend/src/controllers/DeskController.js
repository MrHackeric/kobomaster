/**
 * Controller — KoboDesk API calls.
 */
import { api } from "../api";

export const DeskController = {
  async getDashboard() {
    const r = await api.get("/api/desk/dashboard");
    return r.data;
  },

  async getTickets(filters = {}) {
    const params = new URLSearchParams({ limit: 60, ...filters }).toString();
    const r = await api.get(`/api/desk/tickets?${params}`);
    return r.data;
  },

  async createTicket(data) {
    const r = await api.post("/api/desk/tickets", data);
    return r.data;
  },

  async updateStatus(id, status) {
    const r = await api.patch(`/api/desk/tickets/${id}`, { status });
    return r.data;
  },

  async getKB(search = "") {
    const url = search ? `/api/desk/kb?search=${encodeURIComponent(search)}` : "/api/desk/kb";
    const r   = await api.get(url);
    return r.data;
  },

  async getArticle(id) {
    const r = await api.get(`/api/desk/kb/${id}`);
    return r.data;
  },
};
