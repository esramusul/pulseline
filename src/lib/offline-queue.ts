import type { HybridTelemetry } from "./hybrid-ai";

/**
 * Durable offline queue (IndexedDB) for work that needs the cloud:
 * - the hazard photo and whether its Cloud Vision analysis is pending
 * - whether a Cloud SitRep was requested while offline (and its last result)
 * Survives page reloads so the queue can be processed when the network returns.
 */

export interface QueuedPhoto {
  id: string;
  dataUrl: string;
  mimeType: string;
  /** Context sent with the photo (protocol + situation at the time it was queued). */
  userNote: string;
  /** True when the user asked for analysis while offline; processed when online. */
  analysisRequested: boolean;
  assessment: string;
  telemetry: HybridTelemetry | null;
}

/** Snapshot of the form at the moment the SitRep was requested. */
export interface SitRepRequest {
  situation: string;
  protocolTitle: string;
  locationNote: string;
  peopleCount: string;
  gps?: string;
  survivorsSummary?: string;
}

export interface QueuedSitRep {
  /** Set when the user requested a SitRep while offline; processed when online. */
  pending: SitRepRequest | null;
  output: string;
  telemetry: HybridTelemetry | null;
}

const DB_NAME = "pulseline";
const DB_VERSION = 1;
const STORE = "queue";

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not available."));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }).catch((err) => {
    dbPromise = null;
    throw err;
  });
  return dbPromise;
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, "readonly").objectStore(STORE).get(key);
    req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
    req.onerror = () => reject(req.error);
  });
}

async function idbPut(key: string, value: unknown): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    if (value === null) {
      tx.objectStore(STORE).delete(key);
    } else {
      tx.objectStore(STORE).put(value, key);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function warn(err: unknown) {
  console.warn("[PulseLine] Offline queue storage error:", err);
}

export async function loadQueuedPhoto(): Promise<QueuedPhoto | null> {
  try {
    return await idbGet<QueuedPhoto>("photo");
  } catch (err) {
    warn(err);
    return null;
  }
}

export async function saveQueuedPhoto(photo: QueuedPhoto | null): Promise<void> {
  try {
    await idbPut("photo", photo);
  } catch (err) {
    warn(err);
  }
}

export async function loadQueuedSitRep(): Promise<QueuedSitRep | null> {
  try {
    return await idbGet<QueuedSitRep>("sitrep");
  } catch (err) {
    warn(err);
    return null;
  }
}

export async function saveQueuedSitRep(sitrep: QueuedSitRep | null): Promise<void> {
  try {
    await idbPut("sitrep", sitrep);
  } catch (err) {
    warn(err);
  }
}
