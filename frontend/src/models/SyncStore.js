/**
 * Model — FieldSync offline storage (IndexedDB via idb).
 *
 * BUG FIX: Previous build used store name "pending_submissions".
 * Current build uses "pending". Bumping DB_VER to 2 triggers the
 * upgrade callback which safely deletes the old store and creates
 * the new one, resolving the NotFoundError on transaction.
 */
import { openDB } from "idb";

const DB_NAME  = "kobomaster-fieldsync";
const DB_VER   = 2;                        // bumped from 1 → fixes stale store
const STORE    = "pending";
const OLD_STORE= "pending_submissions";    // name used in previous build

async function getDB() {
  return openDB(DB_NAME, DB_VER, {
    upgrade(db, oldVersion) {
      // Delete old store if it exists (migration from v1)
      if (db.objectStoreNames.contains(OLD_STORE)) {
        db.deleteObjectStore(OLD_STORE);
      }
      // Create current store if not present
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "_uuid" });
      }
    },
  });
}

export async function savePending(submission) {
  const db = await getDB();
  await db.put(STORE, submission);
}

export async function getPending() {
  const db = await getDB();
  return db.getAll(STORE);
}

export async function clearSynced(uuids) {
  const db = await getDB();
  const tx = db.transaction(STORE, "readwrite");
  await Promise.all(uuids.map(id => tx.store.delete(id)));
  await tx.done;
}

export async function clearAll() {
  const db = await getDB();
  await db.clear(STORE);
}

export function genUUID() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === "x" ? r : (r & 0x3 | 0x8)).toString(16);
  });
}
