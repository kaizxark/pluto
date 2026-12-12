export interface StoredOfflineTrack {
  id: string;
  title: string;
  artist: string;
  thumbnail?: string;
  fileName: string;
  mimeType: string;
  size: number;
  createdAt: number;
  blob: Blob;
}

export type StoredOfflineTrackMeta = Omit<StoredOfflineTrack, "blob">;

const DATABASE_NAME = "pluto-offline-audio";
const DATABASE_VERSION = 1;
const STORE_NAME = "tracks";
const UPDATED_EVENT = "pluto:downloads-updated";

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(
      new Error("This browser does not support offline audio storage.")
    );
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error("Could not open offline library."));
    request.onblocked = () =>
      reject(new Error("Offline storage is busy in another tab."));
  });
}

function notifyUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(UPDATED_EVENT));
  }
}

export function downloadStorageUpdatedEvent(): string {
  return UPDATED_EVENT;
}

export async function storeOfflineTrack(
  meta: StoredOfflineTrackMeta,
  blob: Blob
): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put({ ...meta, blob } satisfies StoredOfflineTrack);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error || new Error("Could not save track offline."));
      tx.onabort = () =>
        reject(tx.error || new Error("Saving offline track was interrupted."));
    });
    notifyUpdated();
  } finally {
    db.close();
  }
}

export async function listOfflineTracks(): Promise<StoredOfflineTrackMeta[]> {
  const db = await openDatabase();
  try {
    const records = await new Promise<StoredOfflineTrack[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve(req.result as StoredOfflineTrack[]);
      req.onerror = () =>
        reject(req.error || new Error("Could not read offline library."));
    });
    return records
      .map((r) => ({
        id: r.id,
        title: r.title,
        artist: r.artist,
        thumbnail: r.thumbnail,
        fileName: r.fileName,
        mimeType: r.mimeType,
        size: r.size,
        createdAt: r.createdAt,
      }))
      .sort((a, b) => b.createdAt - a.createdAt);
  } finally {
    db.close();
  }
}

export async function getOfflineTrack(
  id: string
): Promise<StoredOfflineTrack | null> {
  const db = await openDatabase();
  try {
    return await new Promise<StoredOfflineTrack | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () =>
        resolve((req.result as StoredOfflineTrack | undefined) || null);
      req.onerror = () =>
        reject(req.error || new Error("Could not open stored track."));
    });
  } finally {
    db.close();
  }
}

export async function removeOfflineTrack(id: string): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error || new Error("Could not remove stored track."));
      tx.onabort = () =>
        reject(tx.error || new Error("Removing track was interrupted."));
    });
    notifyUpdated();
  } finally {
    db.close();
  }
}
