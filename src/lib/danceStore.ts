import type { SavedDanceMeta } from "./types";

// 本地舞蹈库：视频 Blob 与元数据分两个 store。
// 列表只读 meta（轻量），打开某支舞才按 id 读取对应的视频 Blob。
const DB_NAME = "dance-player";
const DB_VERSION = 1;
const META = "meta";
const BLOBS = "blobs";

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(META)) {
        db.createObjectStore(META, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(BLOBS)) {
        db.createObjectStore(BLOBS);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function reqToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function listDances(): Promise<SavedDanceMeta[]> {
  const db = await openDB();
  const store = db.transaction(META, "readonly").objectStore(META);
  const all = await reqToPromise(store.getAll() as IDBRequest<SavedDanceMeta[]>);
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveDance(meta: SavedDanceMeta, blob: Blob): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([META, BLOBS], "readwrite");
    tx.objectStore(META).put(meta);
    tx.objectStore(BLOBS).put(blob, meta.id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function updateDanceMeta(
  id: string,
  patch: Partial<SavedDanceMeta>,
): Promise<SavedDanceMeta | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(META, "readwrite");
    const store = tx.objectStore(META);
    const getReq = store.get(id) as IDBRequest<SavedDanceMeta | undefined>;
    getReq.onsuccess = () => {
      const existing = getReq.result;
      if (!existing) {
        resolve(null);
        return;
      }
      const merged = { ...existing, ...patch };
      store.put(merged);
      resolve(merged);
    };
    getReq.onerror = () => reject(getReq.error);
  });
}

export async function getDanceBlob(id: string): Promise<Blob | null> {
  const db = await openDB();
  const store = db.transaction(BLOBS, "readonly").objectStore(BLOBS);
  const blob = await reqToPromise(store.get(id) as IDBRequest<Blob | undefined>);
  return blob ?? null;
}

export async function deleteDance(id: string): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([META, BLOBS], "readwrite");
    tx.objectStore(META).delete(id);
    tx.objectStore(BLOBS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
