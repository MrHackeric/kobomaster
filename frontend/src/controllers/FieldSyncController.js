/**
 * Controller — FieldSync.
 * Handles both local (IndexedDB) and remote (API) operations.
 */
import { api } from "../api";
import { savePending, getPending, clearSynced, clearAll, genUUID } from "../models/SyncStore";

export const FieldSyncController = {
  async saveLocally(formId, jsonString) {
    let payload;
    try {
      payload = JSON.parse(jsonString);
    } catch {
      throw new Error("Data must be valid JSON. Example: {\"name\":\"Jane\",\"age\":28}");
    }
    const submission = {
      _uuid:        genUUID(),
      form_id:      formId,
      submitted_at: new Date().toISOString(),
      ...payload,
    };
    await savePending(submission);
    return submission;
  },

  async getPending() {
    return getPending();
  },

  async syncToServer(deviceId) {
    const items = await getPending();
    if (!items.length) throw new Error("Nothing to sync.");

    const r = await api.post("/api/fieldsync/sync", {
      form_id:     items[0]?.form_id || "unknown",
      device_id:   deviceId,
      submissions: items,
    });

    await clearSynced(items.map(i => i._uuid));
    return r.data;
  },

  async clearQueue() {
    await clearAll();
  },

  async getStats() {
    const r = await api.get("/api/fieldsync/stats");
    return r.data;
  },
};
