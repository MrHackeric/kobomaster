/**
 * Controller — KoboToolbox connection.
 */
import { api } from "../api";

export const KoboController = {
  async connect(token) {
    const r = await api.post("/api/kobo/connect", { token: token.trim() });
    return r.data;
  },

  async getConfig() {
    const r = await api.get("/api/kobo/config");
    return r.data;
  },
};
